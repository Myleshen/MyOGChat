package calendar

import (
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"strconv"
	"strings"
	"time"
)

// Google's OAuth, Calendar and Tasks endpoints and the scopes we request (3.3).
const (
	// GoogleAuthURL is the consent screen.
	GoogleAuthURL = "https://accounts.google.com/o/oauth2/v2/auth"
	// GoogleTokenURL exchanges a code and refreshes tokens.
	GoogleTokenURL = "https://oauth2.googleapis.com/token"
	// GoogleRevokeURL revokes an access or refresh token.
	GoogleRevokeURL = "https://oauth2.googleapis.com/revoke"
	// GoogleAPIBase is the Calendar v3 API root.
	GoogleAPIBase = "https://www.googleapis.com/calendar/v3"
	// GoogleTasksAPIBase is the Tasks v1 API root.
	GoogleTasksAPIBase = "https://tasks.googleapis.com/tasks/v1"
	// GoogleReadOnlyScope lets us list the account's calendars and read events.
	GoogleReadOnlyScope = "https://www.googleapis.com/auth/calendar.readonly"
	// GoogleEventsScope adds create/update/delete on events (not calendar
	// settings or sharing).
	GoogleEventsScope = "https://www.googleapis.com/auth/calendar.events"
	// GoogleFullScope is full calendar access; accepted if a token already has
	// it, though this app requests the narrower scopes above.
	GoogleFullScope = "https://www.googleapis.com/auth/calendar"
	// GoogleTasksScope adds read/write access to Google Tasks.
	GoogleTasksScope = "https://www.googleapis.com/auth/tasks"
	// GoogleScopes is the space-separated consent request: read calendars,
	// write events, and read/write tasks.
	GoogleScopes = GoogleReadOnlyScope + " " + GoogleEventsScope + " " + GoogleTasksScope
)

const (
	// googleTimeout bounds one Calendar API call.
	googleTimeout = 30 * time.Second
	// googleTokenTimeout bounds one token/revoke call.
	googleTokenTimeout = 15 * time.Second
	// googleRefreshSkew refreshes this long before the access token expires.
	googleRefreshSkew = 2 * time.Minute
	// googleMaxPages caps one List (250 events per page).
	//
	// shortcut: 10 pages per list; widen if a single window can hold more.
	googleMaxPages = 10
	// googleMaxBytes caps one API response body.
	googleMaxBytes = 8 << 20
)

// Token is the stored Google OAuth credential. It is encrypted into
// calendar_accounts.credential and never leaves the server.
type Token struct {
	AccessToken  string    `json:"access_token"`
	RefreshToken string    `json:"refresh_token,omitempty"`
	TokenType    string    `json:"token_type,omitempty"`
	Scope        string    `json:"scope,omitempty"`
	Expiry       time.Time `json:"expiry"` // RFC3339
}

// googleBackend reads and writes Google calendars through the Calendar v3 API
// with a stored OAuth token. Writes require the calendar.events scope.
type googleBackend struct {
	clientID     string
	clientSecret string
	token        Token
	saveToken    func(Token) error // persists a refreshed token; may be nil
	calendarID   string            // default calendar id ("primary" by default)

	tokenURL string
	apiBase  string
	hc       *http.Client
	now      func() time.Time
}

// newGoogle validates the stored token and returns a backend. No network I/O
// happens here.
func newGoogle(cfg Config) (*googleBackend, error) {
	if strings.TrimSpace(cfg.Token.AccessToken) == "" && strings.TrimSpace(cfg.Token.RefreshToken) == "" {
		return nil, fmt.Errorf("google calendar: no token stored — connect Google Calendar")
	}
	b := &googleBackend{
		clientID:     cfg.ClientID,
		clientSecret: cfg.ClientSecret,
		token:        cfg.Token,
		saveToken:    cfg.SaveToken,
		// CalendarPath is the per-request override (PATCH /api/me/calendar);
		// CalendarID is the account default.
		calendarID: strings.TrimSpace(cfg.CalendarPath),
		tokenURL:   cfg.TokenURL,
		apiBase:    cfg.APIBase,
		hc:         cfg.HTTPClient,
		now:        time.Now,
	}
	if b.calendarID == "" {
		b.calendarID = strings.TrimSpace(cfg.CalendarID)
	}
	if b.calendarID == "" {
		b.calendarID = "primary"
	}
	if b.tokenURL == "" {
		b.tokenURL = GoogleTokenURL
	}
	if b.apiBase == "" {
		b.apiBase = GoogleAPIBase
	}
	if b.hc == nil {
		b.hc = &http.Client{Timeout: googleTimeout}
	}
	return b, nil
}

// Writable reports whether the stored token was granted event write access.
// Tokens from before the calendar.events scope stay read-only until the user
// reconnects.
func (b *googleBackend) Writable() bool {
	return googleScopeHas(b.token.Scope, GoogleEventsScope, GoogleFullScope)
}

// googleScopeHas reports whether any space-separated granted scope matches.
func googleScopeHas(scope string, wanted ...string) bool {
	for _, got := range strings.Fields(scope) {
		for _, want := range wanted {
			if got == want {
				return true
			}
		}
	}
	return false
}

// calendar returns the calendar id to operate on: the per-call override or the
// account default.
func (b *googleBackend) calendar(override string) string {
	if id := strings.TrimSpace(override); id != "" {
		return id
	}
	return b.calendarID
}

func (b *googleBackend) Calendars(ctx context.Context) ([]Calendar, error) {
	ctx, cancel := context.WithTimeout(ctx, googleTimeout)
	defer cancel()
	var body googleCalendarList
	if err := b.getJSON(ctx, "/users/me/calendarList", nil, &body); err != nil {
		return nil, err
	}
	out := make([]Calendar, 0, len(body.Items))
	for _, it := range body.Items {
		id := it.ID
		// Google accepts "primary" wherever a calendar id goes, and the primary
		// calendar's real id is the account's email address. Store the stable
		// alias so the default survives an address change.
		if it.Primary {
			id = "primary"
		}
		if id == "" {
			continue
		}
		out = append(out, Calendar{
			ID: id, Name: it.Summary, Description: it.Description,
			Writable: b.Writable() && googleCalendarWritable(it.AccessRole),
		})
	}
	return out, nil
}

func (b *googleBackend) List(ctx context.Context, q ListQuery) ([]Event, error) {
	ctx, cancel := context.WithTimeout(ctx, googleTimeout)
	defer cancel()
	from, to := q.From, q.To
	if from.IsZero() || to.IsZero() || !to.After(from) {
		from = time.Now().AddDate(-1, 0, 0)
		to = time.Now().AddDate(1, 0, 0)
	}
	params := url.Values{
		"timeMin":      {from.Format(time.RFC3339)},
		"timeMax":      {to.Format(time.RFC3339)},
		"singleEvents": {"true"},
		"orderBy":      {"startTime"},
		"showDeleted":  {"false"},
		"maxResults":   {"250"},
	}
	events, err := b.listEvents(ctx, b.calendar(q.CalendarID), params)
	if err != nil {
		return nil, err
	}
	return applyQuery(events, q), nil
}

// listEvents pages through events.list. Recurring events arrive expanded
// (singleEvents=true), so no recurrence handling is needed here.
func (b *googleBackend) listEvents(ctx context.Context, calendarID string, params url.Values) ([]Event, error) {
	cal := url.PathEscape(calendarID)
	var out []Event
	pageToken := ""
	for page := 0; page < googleMaxPages; page++ {
		p := url.Values{}
		for k, v := range params {
			p[k] = v
		}
		if pageToken != "" {
			p.Set("pageToken", pageToken)
		}
		var body googleEventList
		if err := b.getJSON(ctx, "/calendars/"+cal+"/events", p, &body); err != nil {
			return nil, err
		}
		for _, it := range body.Items {
			ev, ok := googleToEvent(it, calendarID)
			if ok {
				out = append(out, ev)
			}
		}
		pageToken = body.NextPageToken
		if pageToken == "" {
			break
		}
	}
	return out, nil
}

// Get resolves one event by its iCalendar UID.
//
// shortcut: iCalUID only; an event Google never gave an iCalUID to is not
// found. Add a window scan if that ever matters.
func (b *googleBackend) Get(ctx context.Context, uid, calendarID string) (Event, error) {
	ctx, cancel := context.WithTimeout(ctx, googleTimeout)
	defer cancel()
	if strings.TrimSpace(uid) == "" {
		return Event{}, fmt.Errorf("event uid is required")
	}
	// singleEvents=false returns the master of a recurring series (the row
	// that carries the RRULE), not an expanded instance.
	events, err := b.listEvents(ctx, b.calendar(calendarID), url.Values{
		"iCalUID":      {uid},
		"singleEvents": {"false"},
		"maxResults":   {"1"},
	})
	if err != nil {
		return Event{}, err
	}
	for _, ev := range events {
		if ev.UID == uid {
			return ev, nil
		}
	}
	return Event{}, fmt.Errorf("event %q not found", uid)
}

// Create inserts an event into the target calendar.
func (b *googleBackend) Create(ctx context.Context, ev Event) (Event, error) {
	if !b.Writable() {
		return Event{}, ErrReadOnly
	}
	ctx, cancel := context.WithTimeout(ctx, googleTimeout)
	defer cancel()
	cal := b.calendar(ev.CalendarID)
	var out googleEventItem
	path := "/calendars/" + url.PathEscape(cal) + "/events"
	if err := b.doJSON(ctx, http.MethodPost, path, nil, googleEventBody(ev), &out); err != nil {
		return Event{}, err
	}
	created, ok := googleToEvent(out, cal)
	if !ok {
		return Event{}, fmt.Errorf("google calendar: the created event could not be read back")
	}
	return created, nil
}

// Update replaces the writable fields of an existing event (whole series).
func (b *googleBackend) Update(ctx context.Context, ev Event) (Event, error) {
	if !b.Writable() {
		return Event{}, ErrReadOnly
	}
	ctx, cancel := context.WithTimeout(ctx, googleTimeout)
	defer cancel()
	cal := b.calendar(ev.CalendarID)
	id := strings.TrimSpace(ev.ResourcePath)
	if id == "" {
		found, err := b.Get(ctx, ev.UID, ev.CalendarID)
		if err != nil {
			return Event{}, err
		}
		id, cal = found.ResourcePath, found.CalendarID
	}
	if id == "" {
		return Event{}, fmt.Errorf("google calendar: no event id to update")
	}
	var out googleEventItem
	path := "/calendars/" + url.PathEscape(cal) + "/events/" + url.PathEscape(id)
	if err := b.doJSON(ctx, http.MethodPatch, path, nil, googleEventBody(ev), &out); err != nil {
		return Event{}, err
	}
	updated, ok := googleToEvent(out, cal)
	if !ok {
		return Event{}, fmt.Errorf("google calendar: the updated event could not be read back")
	}
	return updated, nil
}

// Delete removes an event (whole series) by its iCalendar UID.
func (b *googleBackend) Delete(ctx context.Context, uid, calendarID, etag string) error {
	if !b.Writable() {
		return ErrReadOnly
	}
	ctx, cancel := context.WithTimeout(ctx, googleTimeout)
	defer cancel()
	ev, err := b.Get(ctx, uid, calendarID)
	if err != nil {
		return err
	}
	if ev.ResourcePath == "" {
		return fmt.Errorf("google calendar: no event id to delete")
	}
	path := "/calendars/" + url.PathEscape(b.calendar(ev.CalendarID)) + "/events/" + url.PathEscape(ev.ResourcePath)
	return b.doJSON(ctx, http.MethodDelete, path, nil, nil, nil)
}

// googleEventBody maps the normalized event to the Calendar v3 write shape.
func googleEventBody(ev Event) googleEventWrite {
	body := googleEventWrite{
		Summary:     ev.Title,
		Description: ev.Description,
		Location:    ev.Location,
		Start:       googleWhenFor(ev.Start, ev.AllDay, ev.TimeZone),
		End:         googleWhenFor(ev.End, ev.AllDay, ev.TimeZone),
		Recurrence:  ev.Recurrence,
		Attendees:   make([]googleAttendee, 0, len(ev.Attendees)),
	}
	if body.Recurrence == nil {
		// An explicit empty array clears recurrence on PATCH; null is rejected.
		body.Recurrence = []string{}
	}
	for _, email := range ev.Attendees {
		body.Attendees = append(body.Attendees, googleAttendee{Email: email})
	}
	// nil reminders means "use the calendar default"; a non-nil empty slice
	// means the event should have no reminders at all.
	body.Reminders = googleReminders{UseDefault: ev.Reminders == nil}
	for _, r := range ev.Reminders {
		body.Reminders.Overrides = append(body.Reminders.Overrides, googleReminder{
			Method: "popup", Minutes: r.Minutes,
		})
	}
	return body
}

// googleWhenFor renders a start/end in the API's date-or-dateTime shape.
func googleWhenFor(t time.Time, allDay bool, zone string) googleWhen {
	if allDay {
		return googleWhen{Date: t.Format("2006-01-02")}
	}
	return googleWhen{DateTime: t.Format(time.RFC3339), TimeZone: zone}
}

// getJSON issues an authenticated GET and decodes the JSON body.
func (b *googleBackend) getJSON(ctx context.Context, path string, q url.Values, v any) error {
	return b.doJSON(ctx, http.MethodGet, path, q, nil, v)
}

// doJSON issues an authenticated request with an optional JSON body and decodes
// the JSON response (when out is non-nil).
func (b *googleBackend) doJSON(ctx context.Context, method, path string, q url.Values, in, out any) error {
	access, err := b.accessToken(ctx)
	if err != nil {
		return err
	}
	target := strings.TrimRight(b.apiBase, "/") + path
	if len(q) > 0 {
		target += "?" + q.Encode()
	}
	var body io.Reader
	if in != nil {
		raw, err := json.Marshal(in)
		if err != nil {
			return fmt.Errorf("google API: encode request: %w", err)
		}
		body = strings.NewReader(string(raw))
	}
	req, err := http.NewRequestWithContext(ctx, method, target, body)
	if err != nil {
		return err
	}
	req.Header.Set("Authorization", "Bearer "+access)
	req.Header.Set("Accept", "application/json")
	req.Header.Set("User-Agent", "myogchat/1.0")
	if in != nil {
		req.Header.Set("Content-Type", "application/json")
	}
	resp, err := b.hc.Do(req)
	if err != nil {
		return fmt.Errorf("google API: %w", err)
	}
	defer resp.Body.Close()
	raw, err := io.ReadAll(io.LimitReader(resp.Body, googleMaxBytes))
	if err != nil {
		return fmt.Errorf("google API: read response: %w", err)
	}
	if resp.StatusCode < 200 || resp.StatusCode > 299 {
		return fmt.Errorf("google API: HTTP %d: %s", resp.StatusCode, strings.TrimSpace(truncateBody(raw)))
	}
	if out == nil || len(raw) == 0 {
		return nil
	}
	if err := json.Unmarshal(raw, out); err != nil {
		return fmt.Errorf("google API: decode response: %w", err)
	}
	return nil
}

// accessToken returns a usable access token, refreshing at most once per call.
func (b *googleBackend) accessToken(ctx context.Context) (string, error) {
	if strings.TrimSpace(b.token.AccessToken) != "" && b.now().Add(googleRefreshSkew).Before(b.token.Expiry) {
		return b.token.AccessToken, nil
	}
	if strings.TrimSpace(b.token.RefreshToken) == "" {
		return "", fmt.Errorf("google calendar: the access token expired and no refresh token is stored — reconnect Google Calendar")
	}
	return b.refresh(ctx)
}

// refresh trades the stored refresh token for a new access token and persists
// the result through saveToken, so the DB row never goes stale.
func (b *googleBackend) refresh(ctx context.Context) (string, error) {
	tr, err := postToken(ctx, b.hc, b.tokenURL, url.Values{
		"grant_type":    {"refresh_token"},
		"refresh_token": {b.token.RefreshToken},
		"client_id":     {b.clientID},
		"client_secret": {b.clientSecret},
	})
	if err != nil {
		return "", err
	}
	if tr.AccessToken == "" {
		return "", fmt.Errorf("google calendar: token refresh returned no access token — reconnect Google Calendar")
	}
	tok := b.token
	tok.AccessToken = tr.AccessToken
	if tr.RefreshToken != "" {
		tok.RefreshToken = tr.RefreshToken
	}
	if tr.TokenType != "" {
		tok.TokenType = tr.TokenType
	}
	if tr.Scope != "" {
		tok.Scope = tr.Scope
	}
	tok.Expiry = b.now().Add(time.Duration(tr.ExpiresIn) * time.Second)
	if b.saveToken != nil {
		if err := b.saveToken(tok); err != nil {
			return "", fmt.Errorf("google calendar: persist refreshed token: %w", err)
		}
	}
	b.token = tok
	return tok.AccessToken, nil
}

// ExchangeCode trades an OAuth authorization code for a token.
func ExchangeCode(ctx context.Context, hc *http.Client, tokenURL, clientID, clientSecret, redirectURI, code string) (Token, error) {
	tr, err := postToken(ctx, hc, tokenURL, url.Values{
		"grant_type":    {"authorization_code"},
		"code":          {code},
		"client_id":     {clientID},
		"client_secret": {clientSecret},
		"redirect_uri":  {redirectURI},
	})
	if err != nil {
		return Token{}, err
	}
	if tr.AccessToken == "" {
		return Token{}, fmt.Errorf("google calendar: the token endpoint returned no access token")
	}
	if tr.RefreshToken == "" {
		return Token{}, fmt.Errorf("google calendar: no refresh token was returned — remove MyOGChat at myaccount.google.com/permissions and connect again")
	}
	return Token{
		AccessToken:  tr.AccessToken,
		RefreshToken: tr.RefreshToken,
		TokenType:    tr.TokenType,
		Scope:        tr.Scope,
		Expiry:       time.Now().Add(time.Duration(tr.ExpiresIn) * time.Second),
	}, nil
}

// RevokeToken asks Google to revoke an access or refresh token.
func RevokeToken(ctx context.Context, hc *http.Client, revokeURL, token string) error {
	if strings.TrimSpace(revokeURL) == "" {
		revokeURL = GoogleRevokeURL
	}
	ctx, cancel := context.WithTimeout(ctx, googleTokenTimeout)
	defer cancel()
	if hc == nil {
		hc = &http.Client{Timeout: googleTokenTimeout}
	}
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, revokeURL,
		strings.NewReader(url.Values{"token": {token}}.Encode()))
	if err != nil {
		return err
	}
	req.Header.Set("Content-Type", "application/x-www-form-urlencoded")
	req.Header.Set("User-Agent", "myogchat/1.0")
	resp, err := hc.Do(req)
	if err != nil {
		return fmt.Errorf("google calendar: revoke request failed: %w", err)
	}
	defer resp.Body.Close()
	if resp.StatusCode < 200 || resp.StatusCode > 299 {
		return fmt.Errorf("google calendar: revoke HTTP %d", resp.StatusCode)
	}
	return nil
}

// tokenResponse is the OAuth token endpoint's JSON body (success or error).
type tokenResponse struct {
	AccessToken  string `json:"access_token"`
	RefreshToken string `json:"refresh_token"`
	ExpiresIn    int64  `json:"expires_in"`
	TokenType    string `json:"token_type"`
	Scope        string `json:"scope"`
	Error        string `json:"error"`
	ErrorDesc    string `json:"error_description"`
}

// postToken posts an OAuth form body and maps Google's error shape to a plain
// error.
func postToken(ctx context.Context, hc *http.Client, tokenURL string, form url.Values) (tokenResponse, error) {
	ctx, cancel := context.WithTimeout(ctx, googleTokenTimeout)
	defer cancel()
	if hc == nil {
		hc = &http.Client{Timeout: googleTokenTimeout}
	}
	if strings.TrimSpace(tokenURL) == "" {
		tokenURL = GoogleTokenURL
	}
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, tokenURL, strings.NewReader(form.Encode()))
	if err != nil {
		return tokenResponse{}, err
	}
	req.Header.Set("Content-Type", "application/x-www-form-urlencoded")
	req.Header.Set("Accept", "application/json")
	req.Header.Set("User-Agent", "myogchat/1.0")
	resp, err := hc.Do(req)
	if err != nil {
		return tokenResponse{}, fmt.Errorf("google calendar: token request failed: %w", err)
	}
	defer resp.Body.Close()
	body, err := io.ReadAll(io.LimitReader(resp.Body, 64<<10))
	if err != nil {
		return tokenResponse{}, fmt.Errorf("google calendar: read token response: %w", err)
	}
	var tr tokenResponse
	if err := json.Unmarshal(body, &tr); err != nil {
		return tokenResponse{}, fmt.Errorf("google calendar: token endpoint HTTP %d: %s", resp.StatusCode, strings.TrimSpace(truncateBody(body)))
	}
	if resp.StatusCode < 200 || resp.StatusCode > 299 || tr.Error != "" {
		msg := strings.TrimSpace(tr.ErrorDesc)
		if msg == "" {
			msg = strings.TrimSpace(tr.Error)
		}
		if msg == "" {
			msg = "HTTP " + strconv.Itoa(resp.StatusCode)
		}
		return tokenResponse{}, fmt.Errorf("google calendar: %s", msg)
	}
	return tr, nil
}

// googleCalendarList is calendarList.list (only the fields we map).
type googleCalendarList struct {
	Items []struct {
		ID          string `json:"id"`
		Summary     string `json:"summary"`
		Description string `json:"description"`
		AccessRole  string `json:"accessRole"`
		Primary     bool   `json:"primary"`
	} `json:"items"`
}

// googleCalendarWritable maps calendarList accessRole to write permission.
func googleCalendarWritable(role string) bool {
	switch role {
	case "owner", "writer", "writerWithoutPrivateAccess":
		return true
	}
	return false
}

// googleEventList is events.list.
type googleEventList struct {
	Items         []googleEventItem `json:"items"`
	NextPageToken string            `json:"nextPageToken"`
}

type googleEventItem struct {
	ID          string     `json:"id"`
	ICalUID     string     `json:"iCalUID"`
	Status      string     `json:"status"`
	Summary     string     `json:"summary"`
	Description string     `json:"description"`
	Location    string     `json:"location"`
	Etag        string     `json:"etag"`
	Start       googleWhen `json:"start"`
	End         googleWhen `json:"end"`
	Recurrence  []string   `json:"recurrence"`
	Attendees   []struct {
		Email string `json:"email"`
	} `json:"attendees"`
	Reminders struct {
		UseDefault bool `json:"useDefault"`
		Overrides  []struct {
			Method  string `json:"method"`
			Minutes int    `json:"minutes"`
		} `json:"overrides"`
	} `json:"reminders"`
}

// googleEventWrite is the writable subset of an event sent to the API.
type googleEventWrite struct {
	Summary     string           `json:"summary"`
	Description string           `json:"description"`
	Location    string           `json:"location"`
	Start       googleWhen       `json:"start"`
	End         googleWhen       `json:"end"`
	Recurrence  []string         `json:"recurrence"`
	Attendees   []googleAttendee `json:"attendees"`
	Reminders   googleReminders  `json:"reminders"`
}

type googleAttendee struct {
	Email string `json:"email"`
}

type googleReminders struct {
	UseDefault bool             `json:"useDefault"`
	Overrides  []googleReminder `json:"overrides,omitempty"`
}

type googleReminder struct {
	Method  string `json:"method"`
	Minutes int    `json:"minutes"`
}

// googleWhen is an event's start or end: date (all-day) or dateTime (timed).
type googleWhen struct {
	Date     string `json:"date,omitempty"`
	DateTime string `json:"dateTime,omitempty"`
	TimeZone string `json:"timeZone,omitempty"`
}

// parse returns the timestamp, whether it is an all-day date, and its zone.
func (w googleWhen) parse() (time.Time, bool, string, bool) {
	if w.Date != "" {
		t, err := time.Parse("2006-01-02", w.Date)
		if err != nil {
			return time.Time{}, false, "", false
		}
		return t, true, "", true
	}
	if w.DateTime == "" {
		return time.Time{}, false, "", false
	}
	t, err := time.Parse(time.RFC3339, w.DateTime)
	if err != nil {
		return time.Time{}, false, "", false
	}
	// Render in the event's own IANA zone when Google supplies one.
	if w.TimeZone != "" {
		t = t.In(loadLocation(w.TimeZone))
	}
	return t, false, w.TimeZone, true
}

// googleToEvent maps one API event to the normalized shape. Cancelled events
// and events with an unparsable start are dropped.
func googleToEvent(it googleEventItem, calendarID string) (Event, bool) {
	if it.Status == "cancelled" {
		return Event{}, false
	}
	start, allDay, zone, ok := it.Start.parse()
	if !ok {
		return Event{}, false
	}
	ev := Event{
		UID:          it.ICalUID,
		CalendarID:   calendarID,
		Title:        it.Summary,
		Start:        start,
		AllDay:       allDay,
		Recurrence:   it.Recurrence,
		ETag:         it.Etag,
		ResourcePath: it.ID,
	}
	for _, r := range it.Reminders.Overrides {
		ev.Reminders = append(ev.Reminders, Reminder{Minutes: r.Minutes, Action: r.Method})
	}
	if ev.UID == "" {
		ev.UID = it.ID
	}
	if it.Description != "" {
		ev.Description = it.Description
	}
	if it.Location != "" {
		ev.Location = it.Location
	}
	if !allDay {
		ev.TimeZone = zone
	}
	if end, _, _, ok := it.End.parse(); ok {
		ev.End = end
	}
	for _, a := range it.Attendees {
		if a.Email != "" {
			ev.Attendees = append(ev.Attendees, a.Email)
		}
	}
	return ev, true
}

// truncateBody keeps an error body short enough for a log line or an HTTP
// error message.
func truncateBody(body []byte) string {
	const max = 512
	s := string(body)
	if len(s) > max {
		return s[:max] + "…"
	}
	return s
}
