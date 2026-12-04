// Package server wires the HTTP API (contract §3, §8, §9), auth middleware,
// request logging and static SPA serving from the embedded filesystem.
package server

import (
	"bytes"
	"context"
	"crypto/rand"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"io/fs"
	"log/slog"
	"net/http"
	"os"
	"path"
	"strings"
	"sync"
	"time"

	"myogchat/internal/auth"
	"myogchat/internal/models"
	"myogchat/internal/ocr"
	"myogchat/internal/push"
	"myogchat/internal/sandbox"
	"myogchat/internal/speech"
	"myogchat/internal/store"
	"myogchat/internal/upstream"
)

// Server holds the handler dependencies.
type Server struct {
	st     *store.Store
	up     *upstream.Client
	auth   *auth.Auth
	static fs.FS
	log    *slog.Logger

	// indexHTML is the SPA entry served with per-build cache-busting
	// (?v=<hash>) on its asset URLs + an inline service-worker registration, so
	// a CDN edge cache that caches .js/.css cannot serve a stale shell.
	indexHTML []byte

	encKey    []byte          // AES-256 key for per-user API keys (§2.1)
	serverKey string          // optional shared OpenCode Go key (may be empty)
	search    SearchDefaults  // env-derived web-search defaults (Phase 2.4)
	geo       GeoDefaults     // env-derived maps defaults (Phase 3.4)
	sbx       *sandbox.Runner // code sandbox runner; nil when disabled (2.6/2.7)
	ocrEngine ocr.Engine      // image OCR backend (feature 2.5/2.13); nil when disabled
	// ocrEngineName is the configured MYOGCHAT_OCR_ENGINE mode (tesseract |
	// vision | auto | none) for status reporting; ocrVisionAvailable records
	// whether a vision model was built.
	ocrEngineName      string
	ocrVisionAvailable bool

	// Speech (features 3.5 / 3.6). speechCfg holds env defaults; DB settings
	// override the URL/voice. newSTT/newTTS build an engine per request (so an
	// admin can repoint the services without a restart) and are injectable for
	// tests.
	speechCfg SpeechDefaults
	newSTT    func(speech.STTConfig) speech.Transcriber
	newTTS    func(speech.TTSConfig) speech.Synthesizer

	// Self-hosted image generation (feature 3.1) env defaults; DB settings
	// override the URL/token.
	imagegenURL   string
	imagegenToken string

	// Per-user Linkwarden (2.8) env fallback (LINKWARDEN_URL + LINKWARDEN_TOKEN,
	// both required). Each user can override with their own stored instance.
	linkwardenURL   string
	linkwardenToken string

	// Read-only Google Calendar OAuth client (3.3). Empty credentials disable
	// the feature entirely.
	google GoogleCalendar

	// mediaSem bounds concurrent background media-transcription workers (4.5b).
	mediaSem chan struct{}

	// freeBytes reports free disk space for the agent-mode pre-flight check. It
	// is a field so tests can force the low-disk path; production uses
	// sandbox.FreeBytes.
	freeBytes func(path string) (uint64, error)

	// jobs owns detached reply generations (Phase 5.7). It is created lazily so
	// test servers built with a struct literal still work.
	jobs     *jobHub
	jobsOnce sync.Once
	// streamAgentFn runs the upstream agent loop for a reply. It is a field so
	// tests can inject a deterministic stream; production uses up.StreamAgent.
	streamAgentFn func(ctx context.Context, p upstream.Params, exec upstream.ExecuteTool, opts upstream.AgentOptions) <-chan upstream.Event

	// chatOnceFn makes the one-shot auto-title call. A field for the same
	// reason; production uses up.ChatOnce.
	chatOnceFn func(ctx context.Context, apiKey, sessionID, model string, msgs []upstream.Message, maxTokens int) (string, error)

	// Calendar triggers (6.0): the scheduler's in-memory calendar health per
	// user — the last fetch error and when it was last logged.
	triggerMu     sync.Mutex
	triggerStates map[string]triggerState

	// Web Push (6.6). pushMu guards the lazy VAPID sender, the send semaphore
	// and the test-injected HTTP client; pushSnd is nil until first use.
	pushMu   sync.Mutex
	pushSnd  *push.Sender
	pushSem  chan struct{}
	pushHTTP *http.Client
}

// hub returns the reply-job hub, creating it on first use.
func (s *Server) hub() *jobHub {
	s.jobsOnce.Do(func() {
		if s.jobs == nil {
			s.jobs = newJobHub()
		}
	})
	return s.jobs
}

// New builds a Server. encKey encrypts per-user API keys; serverKey is the
// optional shared key (empty when the deployment is pure BYOK); search holds the
// env-derived web-search defaults (keys, provider, result count, region); geo
// holds the env-derived maps defaults (3.4); sbx runs the code sandbox tools
// (nil when the sandbox is disabled by env); ocrEngine enables image OCR and may
// be nil; ocrEngineName is the configured OCR engine mode and ocrVisionAvailable
// reports whether vision OCR is usable; speechDefaults configures the speech
// engines (features 3.5 / 3.6); imagegenURL/imagegenToken are the env defaults
// for self-hosted image generation (feature 3.1, both may be empty);
// linkwardenURL/linkwardenToken are the optional env fallback for the per-user
// Linkwarden integration (feature 2.8, both must be set to apply); google holds
// the OAuth client for the read-only Google Calendar backend (feature 3.3,
// disabled when either credential is empty).
func New(st *store.Store, up *upstream.Client, a *auth.Auth, staticFS fs.FS, log *slog.Logger, encKey []byte, serverKey string, search SearchDefaults, geo GeoDefaults, sbx *sandbox.Runner, ocrEngine ocr.Engine, ocrEngineName string, ocrVisionAvailable bool, speechDefaults SpeechDefaults, imagegenURL, imagegenToken, linkwardenURL, linkwardenToken string, google GoogleCalendar) *Server {
	s := &Server{
		st: st, up: up, auth: a, static: staticFS, log: log,
		streamAgentFn: up.StreamAgent,
		chatOnceFn:    up.ChatOnce,
		encKey:        encKey, serverKey: serverKey, search: search, geo: geo, sbx: sbx,
		ocrEngine: ocrEngine, ocrEngineName: ocrEngineName, ocrVisionAvailable: ocrVisionAvailable,
		speechCfg:       speechDefaults,
		imagegenURL:     imagegenURL,
		imagegenToken:   imagegenToken,
		linkwardenURL:   linkwardenURL,
		linkwardenToken: linkwardenToken,
		google:          google.withDefaults(),
		mediaSem:        make(chan struct{}, 2),
		freeBytes:       sandbox.FreeBytes,
	}
	// Build engines per request so DB URL/voice overrides take effect live.
	s.newSTT = func(cfg speech.STTConfig) speech.Transcriber { return speech.NewOpenAISTT(cfg) }
	if speechDefaults.TTSFormat == "piper" {
		s.newTTS = func(cfg speech.TTSConfig) speech.Synthesizer { return speech.NewPiperTTS(cfg) }
	} else {
		s.newTTS = func(cfg speech.TTSConfig) speech.Synthesizer { return speech.NewOpenAITTS(cfg) }
	}
	// Cache-bust the SPA shell with a content hash so an edge/CDN cache that
	// caches .js/.css (but not HTML) always misses after a deploy.
	if version := staticVersionOf(staticFS); version != "" {
		s.indexHTML = renderIndex(staticFS, version)
	}
	return s
}

// staticVersionOf returns a short content hash of the SPA shell files. It
// changes on every deploy that touches any shell asset.
func staticVersionOf(fsys fs.FS) string {
	if fsys == nil {
		return ""
	}
	h := sha256.New()
	for _, n := range []string{"index.html", "app.js", "style.css", "sw.js", "manifest.webmanifest"} {
		b, err := fs.ReadFile(fsys, n)
		if err != nil {
			continue
		}
		h.Write([]byte(n))
		h.Write(b)
	}
	return hex.EncodeToString(h.Sum(nil))[:10]
}

// renderIndex appends ?v=<version> to the shell's CSS/JS/manifest URLs and
// injects the app-version meta tag plus an inline service-worker registration
// (so the SW script URL itself is versioned and updates on every deploy).
func renderIndex(fsys fs.FS, version string) []byte {
	if fsys == nil {
		return nil
	}
	raw, err := fs.ReadFile(fsys, "index.html")
	if err != nil {
		return nil
	}
	v := "?v=" + version
	raw = bytes.Replace(raw, []byte(`href="style.css"`), []byte(`href="style.css`+v+`"`), 1)
	raw = bytes.Replace(raw, []byte(`src="app.js"`), []byte(`src="app.js`+v+`"`), 1)
	raw = bytes.Replace(raw, []byte(`href="manifest.webmanifest"`), []byte(`href="manifest.webmanifest`+v+`"`), 1)
	head := []byte(`<head>` +
		"\n  " + `<meta name="app-version" content="` + version + `">` +
		"\n  " + `<script>if("serviceWorker"in navigator&&window.isSecureContext){window.addEventListener("load",function(){navigator.serviceWorker.register("sw.js?v=` + version + `").catch(function(){})})}</script>`)
	raw = bytes.Replace(raw, []byte("<head>"), head, 1)
	return raw
}

// Handler returns the root handler: routes + auth + request logging.
func (s *Server) Handler() http.Handler {
	mux := http.NewServeMux()

	// Public auth endpoints (§9.3).
	mux.HandleFunc("GET /api/auth/status", s.auth.Status)
	mux.HandleFunc("POST /api/auth/setup", s.auth.Setup)
	mux.HandleFunc("POST /api/auth/register", s.auth.Register)
	mux.HandleFunc("POST /api/auth/login", s.auth.Login)
	mux.HandleFunc("POST /api/auth/logout", s.auth.Logout)
	mux.HandleFunc("GET /api/auth/me", s.handleMe)

	// Chat data (per-user).
	mux.HandleFunc("GET /api/models", s.handleModels)
	mux.HandleFunc("GET /api/me/key", s.handleGetMyKey)
	mux.HandleFunc("PUT /api/me/key", s.handlePutMyKey)
	// Per-user global memory (6.8).
	mux.HandleFunc("GET /api/me/memory", s.handleGetMyMemory)
	mux.HandleFunc("PUT /api/me/memory", s.handlePutMyMemory)
	// Per-user custom upstream providers (§22).
	mux.HandleFunc("GET /api/me/providers", s.handleListProviders)
	mux.HandleFunc("POST /api/me/providers", s.handleCreateProvider)
	mux.HandleFunc("PATCH /api/me/providers/{id}", s.handleUpdateProvider)
	mux.HandleFunc("POST /api/me/providers/{id}/models", s.handleRefreshProviderModels)
	mux.HandleFunc("DELETE /api/me/providers/{id}", s.handleDeleteProvider)
	// Usage & quotas (2.11).
	mux.HandleFunc("GET /api/me/usage", s.handleMyUsage)
	mux.HandleFunc("GET /api/users/usage", s.handleUsersUsage)
	// Agent-mode workspaces (per-user): list sizes and free one workspace.
	mux.HandleFunc("GET /api/me/agent/workspaces", s.handleListAgentWorkspaces)
	mux.HandleFunc("DELETE /api/conversations/{id}/workspace", s.handleDeleteAgentWorkspace)
	// Per-user Serper search key (2.12).
	mux.HandleFunc("GET /api/me/serper", s.handleGetMySerper)
	mux.HandleFunc("PUT /api/me/serper", s.handlePutMySerper)
	// Per-user Linkwarden (2.8).
	mux.HandleFunc("GET /api/me/linkwarden", s.handleGetMyLinkwarden)
	mux.HandleFunc("PUT /api/me/linkwarden", s.handlePutMyLinkwarden)
	mux.HandleFunc("DELETE /api/me/linkwarden", s.handleDeleteMyLinkwarden)
	// Web Push notifications (per-user, 6.6).
	mux.HandleFunc("GET /api/me/notifications", s.handleNotifications)
	mux.HandleFunc("POST /api/me/push/subscribe", s.handlePushSubscribe)
	mux.HandleFunc("DELETE /api/me/push/{id}", s.handlePushDelete)
	mux.HandleFunc("POST /api/me/push/test", s.handlePushTest)
	// Calendar (per-user, 3.3).
	mux.HandleFunc("GET /api/me/calendar", s.handleGetCalendar)
	mux.HandleFunc("PUT /api/me/calendar", s.handlePutCalendar)
	mux.HandleFunc("PATCH /api/me/calendar", s.handlePatchCalendar)
	mux.HandleFunc("GET /api/me/calendar/calendars", s.handleListCalendars)
	mux.HandleFunc("GET /api/me/calendar/events", s.handleListCalendarEvents)
	mux.HandleFunc("POST /api/me/calendar/events", s.handleCreateCalendarEvent)
	mux.HandleFunc("DELETE /api/me/calendar/events", s.handleDeleteCalendarEvent)
	mux.HandleFunc("GET /api/me/tasks", s.handleListTasks)
	mux.HandleFunc("POST /api/me/tasks", s.handleCreateTask)
	mux.HandleFunc("DELETE /api/me/tasks", s.handleDeleteTask)
	mux.HandleFunc("GET /api/me/calendar/google/start", s.handleGoogleCalendarStart)
	mux.HandleFunc("GET /api/me/calendar/google/callback", s.handleGoogleCalendarCallback)
	mux.HandleFunc("DELETE /api/me/calendar", s.handleDeleteCalendar)
	// Calendar-triggered conversations (per-user, 6.0).
	mux.HandleFunc("GET /api/me/calendar/trigger", s.handleGetCalendarTrigger)
	mux.HandleFunc("PUT /api/me/calendar/trigger", s.handlePutCalendarTrigger)
	mux.HandleFunc("DELETE /api/me/calendar/trigger", s.handleDeleteCalendarTrigger)
	mux.HandleFunc("GET /api/me/calendar/trigger/runs", s.handleListCalendarTriggerRuns)
	mux.HandleFunc("POST /api/me/calendar/trigger/preview", s.handlePreviewCalendarTrigger)
	// Groups & shared keys (§2.2).
	mux.HandleFunc("GET /api/groups", s.handleListGroups)
	mux.HandleFunc("POST /api/groups", s.handleCreateGroup)
	mux.HandleFunc("PATCH /api/groups/{id}", s.handlePatchGroup)
	mux.HandleFunc("DELETE /api/groups/{id}", s.handleDeleteGroup)
	mux.HandleFunc("POST /api/groups/{id}/members", s.handleAddGroupMember)
	mux.HandleFunc("DELETE /api/groups/{id}/members/{userId}", s.handleRemoveGroupMember)

	mux.HandleFunc("GET /api/projects", s.handleListProjects)
	mux.HandleFunc("GET /api/projects/{id}", s.handleGetProject)
	mux.HandleFunc("POST /api/projects", s.handleCreateProject)
	mux.HandleFunc("PATCH /api/projects/{id}", s.handlePatchProject)
	mux.HandleFunc("DELETE /api/projects/{id}", s.handleDeleteProject)
	mux.HandleFunc("GET /api/conversations", s.handleListConversations)
	mux.HandleFunc("POST /api/conversations", s.handleCreateConversation)
	// Cross-conversation search (feature A).
	mux.HandleFunc("GET /api/search", s.handleSearch)
	mux.HandleFunc("GET /api/conversations/{id}", s.handleGetConversation)
	mux.HandleFunc("PATCH /api/conversations/{id}", s.handlePatchConversation)
	mux.HandleFunc("DELETE /api/conversations/{id}", s.handleDeleteConversation)
	mux.HandleFunc("POST /api/conversations/{id}/messages", s.handlePostMessage)
	mux.HandleFunc("POST /api/conversations/{id}/messages/{messageId}/edit", s.handleEditMessage)
	mux.HandleFunc("POST /api/conversations/{id}/regenerate", s.handleRegenerate)
	// Continue from here: copy the transcript up to one message into a new chat.
	mux.HandleFunc("POST /api/conversations/{id}/fork", s.handleForkConversation)
	// Detached generation (Phase 5.7): snapshot for reattach/poll, and stop.
	mux.HandleFunc("GET /api/conversations/{id}/generation", s.handleGetGeneration)
	mux.HandleFunc("POST /api/conversations/{id}/generation/stop", s.handleStopGeneration)
	// Export & backup (§19).
	mux.HandleFunc("GET /api/conversations/{id}/export", s.handleExportConversation)
	mux.HandleFunc("GET /api/admin/backup", s.handleAdminBackup)

	// Attachments (per-user, 2.3).
	mux.HandleFunc("POST /api/attachments", s.handleUploadAttachment)
	mux.HandleFunc("GET /api/attachments/{id}", s.handleGetAttachment)
	mux.HandleFunc("DELETE /api/attachments/{id}", s.handleDeleteAttachment)

	// Speech: STT/TTS (features 3.5 / 3.6, per-user).
	mux.HandleFunc("POST /api/stt", s.handleSTT)
	mux.HandleFunc("POST /api/tts", s.handleTTS)
	mux.HandleFunc("GET /api/speech/status", s.handleSpeechStatus)
	// Read-only email mailbox (per-user, feature 3.2; multi-mailbox 5.11).
	// Plural endpoints are canonical; the singular ones are thin aliases to the
	// user's default mailbox.
	mux.HandleFunc("GET /api/me/mail/accounts", s.handleListMyMailAccounts)
	mux.HandleFunc("POST /api/me/mail/accounts", s.handleCreateMyMailAccount)
	mux.HandleFunc("PATCH /api/me/mail/accounts/{id}", s.handlePatchMyMailAccount)
	mux.HandleFunc("DELETE /api/me/mail/accounts/{id}", s.handleDeleteMyMailAccount)
	mux.HandleFunc("POST /api/me/mail/accounts/{id}/test", s.handleTestMyMailAccountByID)
	mux.HandleFunc("GET /api/me/mail", s.handleGetMyMail)
	mux.HandleFunc("PUT /api/me/mail", s.handlePutMyMail)
	mux.HandleFunc("PATCH /api/me/mail", s.handlePatchMyMail)
	mux.HandleFunc("DELETE /api/me/mail", s.handleDeleteMyMail)
	mux.HandleFunc("POST /api/me/mail/test", s.handleTestMyMail)
	// Image generation (per-user, 3.1).
	mux.HandleFunc("POST /api/images", s.handleCreateImage)
	mux.HandleFunc("POST /api/images/enhance", s.handleEnhanceImagePrompt)
	mux.HandleFunc("GET /api/images/{id}", s.handleGetImage)
	mux.HandleFunc("DELETE /api/images/{id}", s.handleDeleteImage)
	// Agent-produced artifacts (per-user, 5.8): opaque downloads only.
	mux.HandleFunc("GET /api/artifacts/{id}", s.handleGetArtifact)
	mux.HandleFunc("DELETE /api/artifacts/{id}", s.handleDeleteArtifact)

	// Admin: users and settings (§9.4).
	mux.HandleFunc("GET /api/users", s.handleListUsers)
	mux.HandleFunc("POST /api/users", s.handleCreateUser)
	mux.HandleFunc("PATCH /api/users/{id}", s.handlePatchUser)
	mux.HandleFunc("DELETE /api/users/{id}", s.handleDeleteUser)
	mux.HandleFunc("GET /api/settings", s.handleGetSettings)
	mux.HandleFunc("PATCH /api/settings", s.handlePatchSettings)

	mux.Handle("/", s.staticHandler())
	return s.loggingMiddleware(s.auth.Middleware(mux))
}

// currentUser returns the authenticated user attached by the middleware.
func currentUser(w http.ResponseWriter, r *http.Request) (store.User, bool) {
	u, ok := auth.UserFrom(r.Context())
	if !ok {
		writeError(w, http.StatusUnauthorized, "unauthorized")
		return store.User{}, false
	}
	return u, true
}

// handleModels returns the static registry sorted by output_per_m ascending,
// plus one entry per model of each of the caller's custom providers (§22).
func (s *Server) handleModels(w http.ResponseWriter, r *http.Request) {
	u, ok := currentUser(w, r)
	if !ok {
		return
	}
	list := models.Sorted()
	providers, err := s.st.ListUserProviders(r.Context(), u.ID)
	if err != nil {
		s.log.Error("list providers for models", "error", err)
		writeError(w, http.StatusInternalServerError, "failed to list models")
		return
	}
	for _, p := range providers {
		for _, pm := range p.Models {
			list = append(list, models.Model{
				ID:       p.Slug + "/" + pm.ID,
				Name:     pm.Name,
				Dialect:  models.DialectChat,
				Provider: p.Slug,
				// CostTracked stays false: the provider's prices are unknown.
			})
		}
	}
	writeJSON(w, http.StatusOK, list)
}

func (s *Server) handleListConversations(w http.ResponseWriter, r *http.Request) {
	u, ok := currentUser(w, r)
	if !ok {
		return
	}
	convs, err := s.st.ListConversations(r.Context(), u.ID)
	if err != nil {
		s.log.Error("list conversations", "error", err)
		writeError(w, http.StatusInternalServerError, "failed to list conversations")
		return
	}
	// Optional ?project_id=<id|none> filter (§8.3).
	if filter := r.URL.Query().Get("project_id"); filter != "" {
		out := convs[:0]
		for _, c := range convs {
			if filter == "none" {
				if c.ProjectID == nil {
					out = append(out, c)
				}
				continue
			}
			if c.ProjectID != nil && *c.ProjectID == filter {
				out = append(out, c)
			}
		}
		convs = out
	}
	writeJSON(w, http.StatusOK, convs)
}

// searchQueryMax bounds the search term (runes); longer input yields no
// results rather than a store query.
const searchQueryMax = 200

// searchResultLimit caps how many conversations one search returns.
const searchResultLimit = 50

// handleSearch returns the caller's conversations whose title or message
// content matches ?q=, most recently active first (feature A). An empty or
// oversized query returns an empty result set.
func (s *Server) handleSearch(w http.ResponseWriter, r *http.Request) {
	u, ok := currentUser(w, r)
	if !ok {
		return
	}
	type searchResponse struct {
		Results []store.ConversationHit `json:"results"`
	}
	q := strings.TrimSpace(r.URL.Query().Get("q"))
	if q == "" || len([]rune(q)) > searchQueryMax {
		writeJSON(w, http.StatusOK, searchResponse{Results: []store.ConversationHit{}})
		return
	}
	hits, err := s.st.SearchConversations(r.Context(), u.ID, q, searchResultLimit)
	if err != nil {
		s.log.Error("search conversations", "error", err)
		writeError(w, http.StatusInternalServerError, "search failed")
		return
	}
	if hits == nil {
		hits = []store.ConversationHit{}
	}
	writeJSON(w, http.StatusOK, searchResponse{Results: hits})
}

func (s *Server) handleCreateConversation(w http.ResponseWriter, r *http.Request) {
	u, ok := currentUser(w, r)
	if !ok {
		return
	}
	var req struct {
		Model      string  `json:"model"`
		Effort     string  `json:"effort"`
		ProjectID  *string `json:"project_id"`
		ReuseEmpty bool    `json:"reuse_empty"`
		AgentMode  bool    `json:"agent_mode"`
	}
	if err := decodeJSON(w, r, &req, 8*1024); err != nil {
		writeError(w, http.StatusBadRequest, "invalid request body")
		return
	}
	// A project id must exist and belong to the caller; its default_model can
	// supply a missing model.
	var project *store.Project
	if req.ProjectID != nil && *req.ProjectID != "" {
		p, err := s.st.GetProject(r.Context(), *req.ProjectID, u.ID)
		if errors.Is(err, store.ErrNotFound) {
			writeError(w, http.StatusBadRequest, "unknown project")
			return
		}
		if err != nil {
			s.log.Error("get project", "error", err)
			writeError(w, http.StatusInternalServerError, "failed to load project")
			return
		}
		project = &p
	}
	modelID := req.Model
	if modelID == "" && project != nil && project.DefaultModel != nil {
		modelID = *project.DefaultModel
	}
	m, _, err := s.resolveModel(r.Context(), u, modelID)
	if errors.Is(err, errUnknownModel) {
		writeError(w, http.StatusBadRequest, "unknown model")
		return
	}
	if err != nil {
		s.log.Error("resolve model", "error", err)
		writeError(w, http.StatusInternalServerError, "failed to resolve model")
		return
	}
	var effort *string
	if req.Effort != "" {
		if m.Dialect != models.DialectResponses {
			writeError(w, http.StatusBadRequest, "effort is only allowed for responses-dialect models")
			return
		}
		if !models.ValidEffort(req.Effort) {
			writeError(w, http.StatusBadRequest, "invalid effort")
			return
		}
		effort = &req.Effort
	}
	// Feature 5.10: an empty untitled draft in the same project scope is reused
	// instead of piling up "Untitled" rows. Normalise an empty project id to
	// NULL so the draft lookup matches the insert path below.
	if req.ReuseEmpty {
		draftProject := req.ProjectID
		if draftProject != nil && *draftProject == "" {
			draftProject = nil
		}
		draft, err := s.st.FindReusableDraft(r.Context(), u.ID, draftProject)
		switch {
		case err == nil:
			// When the caller explicitly picked a different model, align the
			// draft (and its effort) to the request so the picker does not snap
			// back to the draft's old model.
			if req.Model != "" && req.Model != draft.Model {
				draft.Model = m.ID
				draft.Effort = effort
				draft.UpdatedAt = time.Now().UnixMilli()
				if err := s.st.UpdateConversation(r.Context(), &draft); err != nil {
					s.log.Error("align reused draft", "error", err)
					writeError(w, http.StatusInternalServerError, "failed to update conversation")
					return
				}
			}
			writeJSON(w, http.StatusOK, draft)
			return
		case errors.Is(err, store.ErrNotFound):
			// No eligible draft: fall through to the normal create.
		default:
			s.log.Error("find reusable draft", "error", err)
			writeError(w, http.StatusInternalServerError, "failed to create conversation")
			return
		}
	}
	now := time.Now().UnixMilli()
	userID := u.ID
	conv := store.Conversation{
		ID:        newUUID(),
		UserID:    &userID,
		Title:     "",
		Model:     m.ID,
		Effort:    effort,
		ProjectID: req.ProjectID,
		AgentMode: req.AgentMode,
		CreatedAt: now,
		UpdatedAt: now,
	}
	if conv.ProjectID != nil && *conv.ProjectID == "" {
		conv.ProjectID = nil
	}
	if err := s.st.InsertConversation(r.Context(), &conv); err != nil {
		s.log.Error("create conversation", "error", err)
		writeError(w, http.StatusInternalServerError, "failed to create conversation")
		return
	}
	writeJSON(w, http.StatusCreated, conv)
}

func (s *Server) handleGetConversation(w http.ResponseWriter, r *http.Request) {
	u, ok := currentUser(w, r)
	if !ok {
		return
	}
	conv, ok := s.getConversation(w, r, u.ID)
	if !ok {
		return
	}
	msgs, err := s.st.ListMessages(r.Context(), conv.ID)
	if err != nil {
		s.log.Error("list messages", "error", err)
		writeError(w, http.StatusInternalServerError, "failed to load messages")
		return
	}
	writeJSON(w, http.StatusOK, struct {
		store.Conversation
		Messages []store.Message `json:"messages"`
	}{conv, msgs})
}

// titleMaxRunes bounds a stored conversation title (the fork marker included).
const titleMaxRunes = 200

func (s *Server) handlePatchConversation(w http.ResponseWriter, r *http.Request) {
	u, ok := currentUser(w, r)
	if !ok {
		return
	}
	conv, ok := s.getConversation(w, r, u.ID)
	if !ok {
		return
	}
	var req struct {
		Title     *string `json:"title"`
		Model     *string `json:"model"`
		Effort    *string `json:"effort"`
		ProjectID *string `json:"project_id"`
		Pinned    *bool   `json:"pinned"`
		AgentMode *bool   `json:"agent_mode"`
	}
	if err := decodeJSON(w, r, &req, 8*1024); err != nil {
		writeError(w, http.StatusBadRequest, "invalid request body")
		return
	}
	if req.ProjectID != nil {
		if *req.ProjectID == "" {
			conv.ProjectID = nil
		} else {
			if _, err := s.st.GetProject(r.Context(), *req.ProjectID, u.ID); errors.Is(err, store.ErrNotFound) {
				writeError(w, http.StatusBadRequest, "unknown project")
				return
			} else if err != nil {
				s.log.Error("get project", "error", err)
				writeError(w, http.StatusInternalServerError, "failed to load project")
				return
			}
			conv.ProjectID = req.ProjectID
		}
	}
	if req.Title != nil {
		if len([]rune(*req.Title)) > titleMaxRunes {
			writeError(w, http.StatusBadRequest, "title exceeds 200 characters")
			return
		}
		conv.Title = *req.Title
	}
	if req.Model != nil {
		m, _, err := s.resolveModel(r.Context(), u, *req.Model)
		if errors.Is(err, errUnknownModel) {
			writeError(w, http.StatusBadRequest, "unknown model")
			return
		}
		if err != nil {
			s.log.Error("resolve model", "error", err)
			writeError(w, http.StatusInternalServerError, "failed to resolve model")
			return
		}
		conv.Model = m.ID
	}
	if req.Effort != nil {
		if *req.Effort == "" {
			conv.Effort = nil
		} else {
			if !models.ValidEffort(*req.Effort) {
				writeError(w, http.StatusBadRequest, "invalid effort")
				return
			}
			m, _, err := s.resolveModel(r.Context(), u, conv.Model)
			if err != nil {
				writeError(w, http.StatusBadRequest, "unknown model")
				return
			}
			if m.Dialect != models.DialectResponses {
				writeError(w, http.StatusBadRequest, "effort is only valid for responses-dialect models")
				return
			}
			conv.Effort = req.Effort
		}
	}
	// Effort is meaningless on chat-dialect models; keep the row consistent
	// when the model was switched across dialects.
	if m, _, err := s.resolveModel(r.Context(), u, conv.Model); err == nil && m.Dialect != models.DialectResponses {
		conv.Effort = nil
	}
	// Pinned chats (feature B) are toggled through a dedicated owner-guarded
	// update so the flag round-trips even when no other field changes.
	if req.Pinned != nil {
		if err := s.st.SetConversationPinned(r.Context(), conv.ID, u.ID, *req.Pinned); err != nil {
			if errors.Is(err, store.ErrNotFound) {
				writeError(w, http.StatusNotFound, "conversation not found")
				return
			}
			s.log.Error("set conversation pinned", "error", err)
			writeError(w, http.StatusInternalServerError, "failed to update conversation")
			return
		}
		conv.Pinned = *req.Pinned
	}
	if req.AgentMode != nil {
		conv.AgentMode = *req.AgentMode
	}
	conv.UpdatedAt = time.Now().UnixMilli()
	if err := s.st.UpdateConversation(r.Context(), &conv); err != nil {
		s.log.Error("update conversation", "error", err)
		writeError(w, http.StatusInternalServerError, "failed to update conversation")
		return
	}
	writeJSON(w, http.StatusOK, conv)
}

func (s *Server) handleDeleteConversation(w http.ResponseWriter, r *http.Request) {
	u, ok := currentUser(w, r)
	if !ok {
		return
	}
	convID := r.PathValue("id")
	n, err := s.st.DeleteConversation(r.Context(), convID, u.ID)
	if err != nil {
		s.log.Error("delete conversation", "error", err)
		writeError(w, http.StatusInternalServerError, "failed to delete conversation")
		return
	}
	if n == 0 {
		writeError(w, http.StatusNotFound, "conversation not found")
		return
	}
	// Drop a waiting agent send for the deleted chat so it can never resurface.
	s.hub().removeQueued(convID)
	// Best-effort: once the row is gone the workspace is unreachable (the
	// workspace endpoint needs the conversation), so it would linger until the
	// idle sweep. Failures are logged, not surfaced, so the delete still
	// succeeds.
	if dir := s.agentWorkspaceDir(u.ID, convID); dir != "" {
		if err := os.RemoveAll(dir); err != nil {
			s.log.Warn("delete agent workspace with conversation", "conversation", convID, "error", err)
		}
	}
	w.WriteHeader(http.StatusNoContent)
}

// getConversation loads the {id} path conversation owned by userID, writing
// 404/500 on failure.
func (s *Server) getConversation(w http.ResponseWriter, r *http.Request, userID string) (store.Conversation, bool) {
	conv, err := s.st.GetConversation(r.Context(), r.PathValue("id"), userID)
	if errors.Is(err, store.ErrNotFound) {
		writeError(w, http.StatusNotFound, "conversation not found")
		return store.Conversation{}, false
	}
	if err != nil {
		s.log.Error("get conversation", "error", err)
		writeError(w, http.StatusInternalServerError, "failed to load conversation")
		return store.Conversation{}, false
	}
	return conv, true
}

// staticHandler serves the embedded SPA; unknown paths fall back to
// index.html. Static files are public (the SPA shows its own login screen).
func (s *Server) staticHandler() http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		name := strings.TrimPrefix(path.Clean("/"+r.URL.Path), "/")
		if name == "" {
			name = "index.html"
		}
		if info, err := fs.Stat(s.static, name); err != nil || info.IsDir() {
			name = "index.html"
		}
		// no-cache: the SPA shell must always revalidate so a deploy is visible
		// immediately (an edge/CDN cache must not hold app.js/style.css/sw.js).
		w.Header().Set("Cache-Control", "no-cache")
		if name == "index.html" && len(s.indexHTML) > 0 {
			w.Header().Set("Content-Type", "text/html; charset=utf-8")
			w.WriteHeader(http.StatusOK)
			_, _ = w.Write(s.indexHTML)
			return
		}
		if strings.HasSuffix(name, ".webmanifest") {
			w.Header().Set("Content-Type", "application/manifest+json")
		}
		http.ServeFileFS(w, r, s.static, name)
	})
}

func writeJSON(w http.ResponseWriter, status int, v any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	json.NewEncoder(w).Encode(v)
}

func writeError(w http.ResponseWriter, status int, msg string) {
	writeJSON(w, status, map[string]string{"error": msg})
}

func decodeJSON(w http.ResponseWriter, r *http.Request, v any, limit int64) error {
	r.Body = http.MaxBytesReader(w, r.Body, limit)
	return json.NewDecoder(r.Body).Decode(v)
}

// newUUID returns a random RFC 4122 version-4 UUID (crypto/rand, no deps).
func newUUID() string {
	var b [16]byte
	if _, err := rand.Read(b[:]); err != nil {
		panic(fmt.Sprintf("crypto/rand: %v", err))
	}
	b[6] = (b[6] & 0x0f) | 0x40
	b[8] = (b[8] & 0x3f) | 0x80
	return fmt.Sprintf("%x-%x-%x-%x-%x", b[0:4], b[4:6], b[6:8], b[8:10], b[10:16])
}

// logWriter captures the response status for the request log while
// preserving http.Flusher for SSE streaming.
type logWriter struct {
	http.ResponseWriter
	status int
}

func (w *logWriter) WriteHeader(code int) {
	w.status = code
	w.ResponseWriter.WriteHeader(code)
}

// Flush forwards to the underlying writer so SSE keeps working through the
// logging wrapper.
func (w *logWriter) Flush() {
	if f, ok := w.ResponseWriter.(http.Flusher); ok {
		f.Flush()
	}
}

func (s *Server) loggingMiddleware(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		start := time.Now()
		lw := &logWriter{ResponseWriter: w, status: http.StatusOK}
		next.ServeHTTP(lw, r)
		s.log.Info("request",
			"method", r.Method,
			"path", r.URL.Path,
			"status", lw.status,
			"ms", time.Since(start).Milliseconds(),
		)
	})
}
