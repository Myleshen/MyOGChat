package server

// Calendar & Tasks page API: the SPA's agenda needs plain JSON endpoints for
// events and tasks, separate from the model tools.

import (
	"errors"
	"net/http"
	"strings"
	"time"

	"myogchat/internal/calendar"
)

// calendarTime parses an RFC3339 timestamp or a bare YYYY-MM-DD date.
func calendarTime(s string) (time.Time, bool, error) {
	s = strings.TrimSpace(s)
	if s == "" {
		return time.Time{}, false, errors.New("a date/time is required")
	}
	if len(s) == len("2006-01-02") && s[4] == '-' && s[7] == '-' {
		t, err := time.ParseInLocation("2006-01-02", s, time.UTC)
		return t, true, err
	}
	t, err := time.Parse(time.RFC3339, s)
	return t, false, err
}

// handleListCalendarEvents returns events in a range for the agenda page.
func (s *Server) handleListCalendarEvents(w http.ResponseWriter, r *http.Request) {
	u, ok := currentUser(w, r)
	if !ok {
		return
	}
	b, ok := s.calendarBackend(r.Context(), u.ID)
	if !ok {
		writeJSON(w, http.StatusOK, map[string]any{"connected": false, "events": []any{}})
		return
	}
	q := r.URL.Query()
	from, _, err := calendarTime(q.Get("from"))
	if err != nil {
		writeError(w, http.StatusBadRequest, "from: "+err.Error())
		return
	}
	to, _, err := calendarTime(q.Get("to"))
	if err != nil {
		writeError(w, http.StatusBadRequest, "to: "+err.Error())
		return
	}
	if !to.After(from) {
		writeError(w, http.StatusBadRequest, "to must be after from")
		return
	}
	events, err := b.List(r.Context(), calendar.ListQuery{From: from, To: to, Max: 250})
	if err != nil {
		writeError(w, http.StatusBadGateway, err.Error())
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"connected": true, "events": events})
}

// handleCreateCalendarEvent creates an event from the agenda form.
func (s *Server) handleCreateCalendarEvent(w http.ResponseWriter, r *http.Request) {
	u, ok := currentUser(w, r)
	if !ok {
		return
	}
	b, ok := s.calendarBackend(r.Context(), u.ID)
	if !ok {
		writeError(w, http.StatusNotFound, "no calendar connected")
		return
	}
	var in struct {
		Title       string `json:"title"`
		Start       string `json:"start"`
		End         string `json:"end"`
		Description string `json:"description"`
		Location    string `json:"location"`
		AllDay      bool   `json:"all_day"`
		TimeZone    string `json:"timezone"`
		CalendarID  string `json:"calendar_id"`
	}
	if err := decodeJSON(w, r, &in, 32*1024); err != nil {
		writeError(w, http.StatusBadRequest, "invalid request body")
		return
	}
	if strings.TrimSpace(in.Title) == "" {
		writeError(w, http.StatusBadRequest, "title is required")
		return
	}
	start, startAllDay, err := calendarTime(in.Start)
	if err != nil {
		writeError(w, http.StatusBadRequest, "start: "+err.Error())
		return
	}
	end, endAllDay, err := calendarTime(in.End)
	if err != nil {
		writeError(w, http.StatusBadRequest, "end: "+err.Error())
		return
	}
	allDay := in.AllDay || (startAllDay && endAllDay)
	if allDay {
		start = time.Date(start.Year(), start.Month(), start.Day(), 0, 0, 0, 0, time.UTC)
		end = time.Date(end.Year(), end.Month(), end.Day(), 0, 0, 0, 0, time.UTC)
		if !end.After(start) {
			end = start.Add(24 * time.Hour)
		}
	} else if !end.After(start) {
		writeError(w, http.StatusBadRequest, "end must be after start")
		return
	}
	ev, err := b.Create(r.Context(), calendar.Event{
		Title:       strings.TrimSpace(in.Title),
		Description: in.Description,
		Location:    in.Location,
		Start:       start,
		End:         end,
		TimeZone:    strings.TrimSpace(in.TimeZone),
		AllDay:      allDay,
		CalendarID:  in.CalendarID,
	})
	if err != nil {
		writeError(w, http.StatusBadGateway, err.Error())
		return
	}
	writeJSON(w, http.StatusCreated, ev)
}

// handleDeleteCalendarEvent deletes an event by uid.
func (s *Server) handleDeleteCalendarEvent(w http.ResponseWriter, r *http.Request) {
	u, ok := currentUser(w, r)
	if !ok {
		return
	}
	b, ok := s.calendarBackend(r.Context(), u.ID)
	if !ok {
		writeError(w, http.StatusNotFound, "no calendar connected")
		return
	}
	uid := strings.TrimSpace(r.URL.Query().Get("uid"))
	if uid == "" {
		writeError(w, http.StatusBadRequest, "uid is required")
		return
	}
	if err := b.Delete(r.Context(), uid, r.URL.Query().Get("calendar_id"), ""); err != nil {
		writeError(w, http.StatusBadGateway, err.Error())
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

// handleListTasks returns the open tasks in the default Google Tasks list.
func (s *Server) handleListTasks(w http.ResponseWriter, r *http.Request) {
	u, ok := currentUser(w, r)
	if !ok {
		return
	}
	b, ok := s.tasksBackend(r.Context(), u.ID)
	if !ok {
		writeJSON(w, http.StatusOK, map[string]any{"available": false, "tasks": []any{}})
		return
	}
	tasks, err := b.ListTasks(r.Context())
	if err != nil {
		writeError(w, http.StatusBadGateway, err.Error())
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"available": true, "tasks": tasks})
}

// handleCreateTask adds a task to the default Google Tasks list.
func (s *Server) handleCreateTask(w http.ResponseWriter, r *http.Request) {
	u, ok := currentUser(w, r)
	if !ok {
		return
	}
	b, ok := s.tasksBackend(r.Context(), u.ID)
	if !ok {
		writeError(w, http.StatusNotFound, "Google Tasks is not connected — reconnect Google in Settings")
		return
	}
	var in struct {
		Title string `json:"title"`
		Notes string `json:"notes"`
		Due   string `json:"due"`
	}
	if err := decodeJSON(w, r, &in, 16*1024); err != nil {
		writeError(w, http.StatusBadRequest, "invalid request body")
		return
	}
	if strings.TrimSpace(in.Title) == "" {
		writeError(w, http.StatusBadRequest, "title is required")
		return
	}
	task := calendar.Task{Title: strings.TrimSpace(in.Title), Notes: in.Notes}
	if strings.TrimSpace(in.Due) != "" {
		due, _, err := calendarTime(in.Due)
		if err != nil {
			writeError(w, http.StatusBadRequest, "due: "+err.Error())
			return
		}
		task.Due = due
	}
	created, err := b.CreateTask(r.Context(), task)
	if err != nil {
		writeError(w, http.StatusBadGateway, err.Error())
		return
	}
	writeJSON(w, http.StatusCreated, created)
}

// handleDeleteTask removes a task by id.
func (s *Server) handleDeleteTask(w http.ResponseWriter, r *http.Request) {
	u, ok := currentUser(w, r)
	if !ok {
		return
	}
	b, ok := s.tasksBackend(r.Context(), u.ID)
	if !ok {
		writeError(w, http.StatusNotFound, "Google Tasks is not connected — reconnect Google in Settings")
		return
	}
	id := strings.TrimSpace(r.URL.Query().Get("id"))
	if id == "" {
		writeError(w, http.StatusBadRequest, "id is required")
		return
	}
	if err := b.DeleteTask(r.Context(), id); err != nil {
		writeError(w, http.StatusBadGateway, err.Error())
		return
	}
	w.WriteHeader(http.StatusNoContent)
}
