package server

import (
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"strings"
	"time"

	"myogchat/internal/secret"
	"myogchat/internal/store"
	"myogchat/internal/tools"
	"myogchat/internal/upstream"
)

// Settings keys for the tools/integrations feature (Phase 2.4 / 2.8 / 2.6-2.7).
const (
	settingToolsEnabled = "tools_enabled"
	// Web-search provider selection + Brave key (Phase 2.4).
	settingSearchProvider = "search_provider"
	settingBraveKey       = "brave_key"
	settingBraveMode      = "brave_mode" // web | context (2.12)
	settingSandboxEnabled = "sandbox_enabled"
	// Agent mode (persistent workspaces + long jobs) admin kill switch.
	settingAgentEnabled = "agent_enabled"
)

// SearchDefaults holds the env-derived web-search configuration. DB settings
// (search_provider, brave_key, brave_mode) override these per request.
type SearchDefaults struct {
	Provider     string // tavily | brave | serper | ddg | auto
	TavilyKey    string
	BraveKey     string
	SerperKey    string // optional server-wide Serper key (SERPER_API_KEY)
	BraveContext bool   // Brave llm/context mode (MYOGCHAT_BRAVE_MODE=context)
	MaxResults   int
	Region       string
	SafeSearch   string
}

// searchConfig resolves the effective web-search configuration: env defaults
// overlaid with the DB provider selection and (decrypted) Brave key. It does not
// include any per-user key; use searchConfigFor for a specific caller.
func (s *Server) searchConfig(ctx context.Context) tools.SearchConfig {
	cfg := tools.SearchConfig{
		Provider:     s.search.Provider,
		TavilyKey:    s.search.TavilyKey,
		SerperKey:    s.search.SerperKey,
		BraveContext: s.search.BraveContext,
		MaxResults:   s.search.MaxResults,
		Region:       s.search.Region,
		SafeSearch:   s.search.SafeSearch,
	}
	if v, ok, err := s.st.GetSetting(ctx, settingSearchProvider); err == nil && ok && strings.TrimSpace(v) != "" {
		cfg.Provider = v
	}
	if v, ok, err := s.st.GetSetting(ctx, settingBraveMode); err == nil && ok {
		cfg.BraveContext = strings.EqualFold(strings.TrimSpace(v), "context")
	}
	if key, ok := s.braveKey(ctx); ok {
		cfg.BraveKey = key
	}
	return cfg
}

// searchConfigFor is searchConfig with the caller's own Serper key overlaid:
// own key → optional server-wide SERPER_API_KEY (2.12).
func (s *Server) searchConfigFor(ctx context.Context, u store.User) tools.SearchConfig {
	cfg := s.searchConfig(ctx)
	if key, ok := s.userSerperKey(ctx, u); ok {
		cfg.SerperKey = key
	}
	return cfg
}

// userSerperKey returns the caller's own (decrypted) Serper key, if set. ok is
// false when the user has not stored one.
func (s *Server) userSerperKey(ctx context.Context, u store.User) (string, bool) {
	if u.SerperKeyEnc != nil && *u.SerperKeyEnc != "" {
		if raw, err := secret.Decrypt(s.encKey, *u.SerperKeyEnc); err == nil {
			if k := strings.TrimSpace(string(raw)); k != "" {
				return k, true
			}
		}
	}
	return "", false
}

// braveKey returns the Brave API key from the DB setting (decrypted) or, when
// unset, the env default. ok is false when neither is present.
func (s *Server) braveKey(ctx context.Context) (string, bool) {
	if enc, ok, _ := s.st.GetSetting(ctx, settingBraveKey); ok && enc != "" {
		if raw, err := secret.Decrypt(s.encKey, enc); err == nil {
			if k := strings.TrimSpace(string(raw)); k != "" {
				return k, true
			}
		}
	}
	if k := strings.TrimSpace(s.search.BraveKey); k != "" {
		return k, true
	}
	return "", false
}

// setSearchProvider persists the provider selector (normalized; unknown → auto).
func (s *Server) setSearchProvider(ctx context.Context, provider string) error {
	return s.st.SetSetting(ctx, settingSearchProvider, tools.NormalizeProvider(provider))
}

// setBraveKey persists the encrypted Brave API key. An empty value clears it.
func (s *Server) setBraveKey(ctx context.Context, key string) error {
	plain := strings.TrimSpace(key)
	if plain == "" {
		return s.st.SetSetting(ctx, settingBraveKey, "")
	}
	enc, err := secret.Encrypt(s.encKey, []byte(plain))
	if err != nil {
		return err
	}
	return s.st.SetSetting(ctx, settingBraveKey, enc)
}

// setBraveMode persists the Brave retrieval mode ("web" | "context"). Unknown
// values normalize to "web".
func (s *Server) setBraveMode(ctx context.Context, mode string) error {
	if strings.EqualFold(strings.TrimSpace(mode), "context") {
		return s.st.SetSetting(ctx, settingBraveMode, "context")
	}
	return s.st.SetSetting(ctx, settingBraveMode, "web")
}

// setUserSerperKey persists the caller's encrypted Serper key (2.12). An empty
// value clears it. It mirrors setBraveKey but is stored per user.
func (s *Server) setUserSerperKey(ctx context.Context, u store.User, key string) error {
	plain := strings.TrimSpace(key)
	now := time.Now().UnixMilli()
	if plain == "" {
		return s.st.SetUserSerperKey(ctx, u.ID, nil, now)
	}
	enc, err := secret.Encrypt(s.encKey, []byte(plain))
	if err != nil {
		return err
	}
	return s.st.SetUserSerperKey(ctx, u.ID, &enc, now)
}

// toolsEnabled reports whether tool calling is on (default true).
func (s *Server) toolsEnabled(ctx context.Context) bool {
	v, ok, err := s.st.GetSetting(ctx, settingToolsEnabled)
	if err != nil || !ok {
		return true
	}
	return v == "1"
}

// sandboxEnabled reports whether the code sandbox tools are on (default true).
// This is the DB-backed admin toggle; the MYOGCHAT_SANDBOX env var is a hard
// kill switch applied at startup (it leaves s.sbx nil).
func (s *Server) sandboxEnabled(ctx context.Context) bool {
	v, ok, err := s.st.GetSetting(ctx, settingSandboxEnabled)
	if err != nil || !ok {
		return true
	}
	return v == "1"
}

// setSandboxEnabled persists the global sandbox toggle.
func (s *Server) setSandboxEnabled(ctx context.Context, enabled bool) error {
	v := "0"
	if enabled {
		v = "1"
	}
	return s.st.SetSetting(ctx, settingSandboxEnabled, v)
}

// agentEnabled reports whether agent mode is on (default true). When off, an
// agent-mode conversation behaves like a normal chat: ephemeral sandbox tools,
// normal timeouts, no queue.
func (s *Server) agentEnabled(ctx context.Context) bool {
	v, ok, err := s.st.GetSetting(ctx, settingAgentEnabled)
	if err != nil || !ok {
		return true
	}
	return v == "1"
}

// setAgentEnabled persists the global agent-mode toggle.
func (s *Server) setAgentEnabled(ctx context.Context, enabled bool) error {
	v := "0"
	if enabled {
		v = "1"
	}
	return s.st.SetSetting(ctx, settingAgentEnabled, v)
}

// userLinkwardenConfig returns the caller's own stored Linkwarden URL and
// decrypted token (2.8). ok is false when the user has not configured both.
func (s *Server) userLinkwardenConfig(u store.User) (rawURL, token string, ok bool) {
	if u.LinkwardenURL == nil || strings.TrimSpace(*u.LinkwardenURL) == "" {
		return "", "", false
	}
	if u.LinkwardenTokenEnc == nil || *u.LinkwardenTokenEnc == "" {
		return "", "", false
	}
	raw, err := secret.Decrypt(s.encKey, *u.LinkwardenTokenEnc)
	if err != nil {
		return "", "", false
	}
	tok := strings.TrimSpace(string(raw))
	if tok == "" {
		return "", "", false
	}
	return strings.TrimSpace(*u.LinkwardenURL), tok, true
}

// linkwardenConfigFor resolves the effective Linkwarden configuration for a
// caller: the user's own stored instance first, then the optional server-wide
// env fallback (LINKWARDEN_URL + LINKWARDEN_TOKEN, both required). ok is false
// when neither is usable.
func (s *Server) linkwardenConfigFor(ctx context.Context, u store.User) (rawURL, token string, ok bool) {
	if url, tok, ok := s.userLinkwardenConfig(u); ok {
		return url, tok, true
	}
	envURL := strings.TrimSpace(s.linkwardenURL)
	envToken := strings.TrimSpace(s.linkwardenToken)
	if envURL != "" && envToken != "" {
		return envURL, envToken, true
	}
	return "", "", false
}

// linkwardenClientFor builds a client for the caller when Linkwarden is
// configured (their own instance or the env fallback).
func (s *Server) linkwardenClientFor(ctx context.Context, u store.User) (*tools.LinkwardenClient, bool) {
	rawURL, token, ok := s.linkwardenConfigFor(ctx, u)
	if !ok {
		return nil, false
	}
	c, err := tools.NewLinkwardenClient(rawURL, token)
	if err != nil {
		s.log.Warn("linkwarden client unavailable", "error", err)
		return nil, false
	}
	return c, true
}

// setUserLinkwarden persists the caller's per-user Linkwarden instance (2.8).
// An empty url (with nil token) clears both fields; a non-empty token is
// encrypted before storage.
func (s *Server) setUserLinkwarden(ctx context.Context, u store.User, rawURL string, token *string, now int64) error {
	url := strings.TrimSpace(rawURL)
	var enc *string
	if token != nil {
		plain := strings.TrimSpace(*token)
		if plain != "" {
			e, err := secret.Encrypt(s.encKey, []byte(plain))
			if err != nil {
				return err
			}
			enc = &e
		}
	}
	return s.st.SetUserLinkwarden(ctx, u.ID, url, enc, now)
}

// toolRegistry builds the per-request set of tools with no image collector.
func (s *Server) toolRegistry(ctx context.Context, u store.User) *tools.Registry {
	return s.toolRegistryWith(ctx, u, nil, nil)
}

// toolRegistryWithImage builds the per-request set of tools, reporting generated
// images through onImage (and no sandbox artifacts). Retained for callers that
// do not collect artifacts.
func (s *Server) toolRegistryWithImage(ctx context.Context, u store.User, onImage func(store.GeneratedImage)) *tools.Registry {
	return s.toolRegistryWith(ctx, u, onImage, nil)
}

// toolRegistryWith builds the per-request set of tools with no persistent
// workspace (the ephemeral sandbox tools).
func (s *Server) toolRegistryWith(ctx context.Context, u store.User, onImage func(store.GeneratedImage), onArtifact tools.ArtifactCollector) *tools.Registry {
	return s.toolRegistryWithWorkspace(ctx, u, onImage, onArtifact, nil)
}

// toolRegistryWithWorkspace builds the per-request set of tools. It is empty when
// tools are disabled. web_search is present whenever any search provider is
// usable (DuckDuckGo needs no key, so it is always available); fetch_url is
// always available; Linkwarden tools require the integration; the read-only
// email tools require the user to have connected a mailbox (feature 3.2). u
// supplies the caller's per-user search credentials (Serper key, 2.12) and
// connected calendar (3.3). When onImage is non-nil and a ComfyUI backend is
// configured, the generate_image tool (4.3b) is registered and reports generated
// images through onImage. onArtifact (5.8) reports files produced by the code
// sandbox. A non-nil ws binds run_bash/run_python to a persistent agent workspace.
func (s *Server) toolRegistryWithWorkspace(ctx context.Context, u store.User, onImage func(store.GeneratedImage), onArtifact tools.ArtifactCollector, ws *tools.Workspace) *tools.Registry {
	reg := tools.NewRegistry()
	if !s.toolsEnabled(ctx) {
		return reg
	}
	cfg := s.searchConfigFor(ctx, u)
	if providers := tools.BuildSearchProviders(cfg); len(providers) > 0 {
		reg.Add(tools.NewWebSearchTool(providers, cfg.Options()))
	}
	reg.Add(tools.NewFetchURLTool())
	// Chat references (6.3): the model can read the caller's other chats when
	// the user mentions one. Always on with tools; every read is owner-scoped.
	chats := chatSource{st: s.st, userID: u.ID}
	reg.Add(tools.NewListChatsTool(chats))
	reg.Add(tools.NewReadChatTool(chats))
	// Maps (Phase 3.4): the keyless OSM stack is always available, so the four
	// maps_* tools are registered whenever tools are enabled.
	geo := s.geoConfig(ctx)
	if providers := tools.BuildGeoProviders(geo); len(providers) > 0 {
		reg.Add(tools.NewGeocodeTool(providers, geo.Options()))
		reg.Add(tools.NewReverseTool(providers, geo.Options()))
		reg.Add(tools.NewDirectionsTool(providers, geo.Options()))
		reg.Add(tools.NewPlacesTool(providers, geo.Options()))
	}
	// Linkwarden (2.8) is per-user: registered from the caller's own instance
	// (or the optional env fallback).
	if c, ok := s.linkwardenClientFor(ctx, u); ok {
		reg.Add(tools.NewLinkwardenSearchTool(c))
		reg.Add(tools.NewLinkwardenTagsTool(c))
		reg.Add(tools.NewLinkwardenCollectionsTool(c))
		reg.Add(tools.NewLinkwardenSaveTool(c))
	}
	if b, ok := s.calendarBackend(ctx, u.ID); ok {
		reg.Add(tools.NewCalendarListTool(b))
		reg.Add(tools.NewCalendarCreateTool(b))
		reg.Add(tools.NewCalendarUpdateTool(b))
		reg.Add(tools.NewCalendarDeleteTool(b))
	}
	if tb, ok := s.tasksBackend(ctx, u.ID); ok {
		reg.Add(tools.NewTaskListTool(tb))
		reg.Add(tools.NewTaskCreateTool(tb))
		reg.Add(tools.NewTaskDeleteTool(tb))
	}
	// Code sandbox (Phase 2.6 / 2.7): registered only when the DB toggle is on
	// AND Docker is reachable. Missing images surface a clear error at call time.
	// Agent mode swaps in the workspace variants (persistent /work).
	if s.sbx != nil && s.sandboxEnabled(ctx) && s.sbx.Available(ctx) {
		if ws != nil {
			reg.Add(tools.NewRunBashToolForWorkspace(s.sbx, onArtifact, *ws))
			reg.Add(tools.NewRunPythonToolForWorkspace(s.sbx, onArtifact, *ws))
		} else {
			reg.Add(tools.NewRunBashToolWithCollect(s.sbx, onArtifact))
			reg.Add(tools.NewRunPythonToolWithCollect(s.sbx, onArtifact))
		}
	}
	// Read-only email (feature 3.2, multi-mailbox 5.11): registered only when the
	// user has at least one enabled mailbox. The connector resolves an optional
	// account reference per call; email_accounts lists the choices and
	// email_digest (5.9) summarizes across all of them by default.
	if connect, ok := s.mailConnector(ctx, u.ID); ok {
		accounts, _ := s.mailToolAccounts(ctx, u.ID)
		reg.Add(tools.NewEmailFoldersTool(connect))
		reg.Add(tools.NewEmailSearchTool(connect))
		reg.Add(tools.NewEmailReadTool(connect))
		reg.Add(tools.NewEmailAccountsTool(accounts))
		reg.Add(tools.NewEmailDigestTool(connect, accounts))
	}
	// Image generation (4.3b): the model-facing generate_image tool, registered
	// only when a ComfyUI backend is configured and the caller supplied a
	// collector for the finished image.
	if onImage != nil {
		if _, ok := s.imagegenClient(ctx); ok {
			reg.Add(&imageTool{s: s, u: u, collect: onImage})
		}
	}
	return reg
}

// chatSource adapts the store to tools.ChatSource for one caller (6.3). Every
// read goes through owner-scoped store accessors, so another user's chat is
// indistinguishable from a missing one.
type chatSource struct {
	st     *store.Store
	userID string
}

// Chats lists the caller's conversations with their project names.
func (c chatSource) Chats(ctx context.Context) ([]tools.ChatInfo, error) {
	convs, err := c.st.ListConversations(ctx, c.userID)
	if err != nil {
		return nil, err
	}
	projects, err := c.st.ListProjects(ctx, c.userID)
	if err != nil {
		return nil, err
	}
	names := make(map[string]string, len(projects))
	for _, p := range projects {
		names[p.ID] = p.Name
	}
	out := make([]tools.ChatInfo, 0, len(convs))
	for _, conv := range convs {
		info := tools.ChatInfo{ID: conv.ID, Title: conv.Title, CreatedAt: conv.CreatedAt, UpdatedAt: conv.UpdatedAt}
		if conv.ProjectID != nil {
			info.Project = names[*conv.ProjectID]
		}
		out = append(out, info)
	}
	return out, nil
}

// SearchIDs reuses the server's conversation search (title or message content).
func (c chatSource) SearchIDs(ctx context.Context, query string) ([]string, error) {
	hits, err := c.st.SearchConversations(ctx, c.userID, query, searchResultLimit)
	if err != nil {
		return nil, err
	}
	ids := make([]string, 0, len(hits))
	for _, h := range hits {
		ids = append(ids, h.ConversationID)
	}
	return ids, nil
}

// Messages returns one caller-owned chat's messages, including persisted
// thinking, tool activity and file metadata. The ownership check up front keeps
// the un-scoped ListMessages behind the owner gate.
func (c chatSource) Messages(ctx context.Context, id string) ([]tools.ChatMessage, error) {
	if _, err := c.st.GetConversation(ctx, id, c.userID); err != nil {
		return nil, err
	}
	msgs, err := c.st.ListMessages(ctx, id)
	if err != nil {
		return nil, err
	}
	out := make([]tools.ChatMessage, 0, len(msgs))
	for _, m := range msgs {
		cm := tools.ChatMessage{Role: m.Role, Content: m.Content}
		if m.Reasoning != nil {
			cm.Reasoning = *m.Reasoning
		}
		for _, tool := range m.Tools {
			cm.Tools = append(cm.Tools, tools.ChatTool{
				Name: tool.Name, Status: tool.Status, Args: tool.Args,
				Output: tool.Output, Error: tool.Error, DurationMs: tool.DurationMs,
			})
		}
		for _, f := range m.Attachments {
			cm.Attachments = append(cm.Attachments, tools.ChatFile{Kind: "attached", Name: f.Name, Mime: f.Mime, Size: f.Size})
		}
		for _, img := range m.Images {
			name := img.Prompt
			if name == "" {
				name = img.ID
			}
			cm.Attachments = append(cm.Attachments, tools.ChatFile{Kind: "image", Name: name, Mime: img.Mime, Size: img.Size})
		}
		for _, a := range m.Artifacts {
			cm.Attachments = append(cm.Attachments, tools.ChatFile{Kind: "artifact", Name: a.Name, Mime: a.Mime, Size: a.Size})
		}
		out = append(out, cm)
	}
	return out, nil
}

// upstreamToolSpecs converts registry specs to the adapter's wire format.
func upstreamToolSpecs(specs []tools.Spec) []upstream.ToolSpec {
	out := make([]upstream.ToolSpec, 0, len(specs))
	for _, sp := range specs {
		out = append(out, upstream.ToolSpec{
			Type: "function",
			Function: upstream.ToolFunctionSpec{
				Name:        sp.Name,
				Description: sp.Description,
				Parameters:  sp.Parameters,
			},
		})
	}
	return out
}

// toolExecutor adapts the registry to upstream.ExecuteTool, producing a short
// UI summary from the tool result. A positive timeout bounds each tool call so a
// hung tool cannot eat the whole job.
func (s *Server) toolExecutor(reg *tools.Registry, timeout time.Duration) upstream.ExecuteTool {
	return func(ctx context.Context, call upstream.ToolCall) (string, string, error) {
		t, ok := reg.Get(call.Name)
		if !ok {
			// Feed the miss back to the model as a normal tool error, listing
			// what it can actually call (models do hallucinate names).
			names := make([]string, 0, reg.Len())
			for _, sp := range reg.Specs() {
				names = append(names, sp.Name)
			}
			return "", "", fmt.Errorf("unknown tool %q; available tools: %s", call.Name, strings.Join(names, ", "))
		}
		if timeout > 0 {
			var cancel context.CancelFunc
			ctx, cancel = context.WithTimeout(ctx, timeout)
			defer cancel()
		}
		result, err := t.Run(ctx, json.RawMessage(call.Arguments))
		if err != nil {
			s.log.Warn("tool failed", "tool", call.Name, "error", err)
			return "", "", err
		}
		return result, toolSummary(result), nil
	}
}

// toolSummary is a compact one-line description of a tool result for the UI.
func toolSummary(result string) string {
	s := strings.TrimSpace(result)
	if i := strings.IndexAny(s, "\r\n"); i >= 0 {
		s = s[:i]
	}
	return truncateRunes(strings.TrimSpace(s), 80)
}

// integrationSettings returns the admin-facing tools/integrations state.
func (s *Server) integrationSettings(ctx context.Context) map[string]any {
	cfg := s.searchConfig(ctx)
	_, braveConfigured := s.braveKey(ctx)
	sandboxAvailable := s.sbx != nil && s.sbx.Available(ctx)
	return map[string]any{
		"tools_enabled":     s.toolsEnabled(ctx),
		"tavily_configured": strings.TrimSpace(cfg.TavilyKey) != "",
		"brave_configured":  braveConfigured,
		"serper_configured": strings.TrimSpace(cfg.SerperKey) != "",
		"search_provider":   tools.NormalizeProvider(cfg.Provider),
		"search_active":     tools.SearchActive(cfg),
		"brave_mode":        braveMode(cfg.BraveContext),
		"sandbox_enabled":   s.sandboxEnabled(ctx),
		"sandbox_available": sandboxAvailable,
		"agent_enabled":     s.agentEnabled(ctx),
	}
}

// braveMode renders the Brave retrieval mode for the API/UI.
func braveMode(useContext bool) string {
	if useContext {
		return "context"
	}
	return "web"
}

// setToolsEnabled persists the global tool toggle.
func (s *Server) setToolsEnabled(ctx context.Context, enabled bool) error {
	v := "0"
	if enabled {
		v = "1"
	}
	return s.st.SetSetting(ctx, settingToolsEnabled, v)
}

// handleGetMySerper reports the caller's per-user Serper key status plus a
// provider list (2.12). Visible to all users, not just admins.
func (s *Server) handleGetMySerper(w http.ResponseWriter, r *http.Request) {
	u, ok := currentUser(w, r)
	if !ok {
		return
	}
	cfg := s.searchConfigFor(r.Context(), u)
	hasOwn := u.SerperKeyEnc != nil && *u.SerperKeyEnc != ""
	hint := ""
	if key, ok := s.userSerperKey(r.Context(), u); ok {
		hint = keyHint(key)
	}
	writeJSON(w, http.StatusOK, map[string]any{
		"has_key":            hasOwn,
		"key_hint":           hint,
		"server_key_present": strings.TrimSpace(s.search.SerperKey) != "",
		"serper_configured":  strings.TrimSpace(cfg.SerperKey) != "",
		"tavily_configured":  strings.TrimSpace(cfg.TavilyKey) != "",
		"brave_configured":   strings.TrimSpace(cfg.BraveKey) != "",
		"ddg_configured":     true,
		"search_active":      tools.SearchActive(cfg),
	})
}

// handlePutMySerper sets or clears the caller's per-user Serper key (2.12). An
// empty value clears it; no upstream validation (Serper has no cheap probe).
func (s *Server) handlePutMySerper(w http.ResponseWriter, r *http.Request) {
	u, ok := currentUser(w, r)
	if !ok {
		return
	}
	var req struct {
		APIKey string `json:"api_key"`
	}
	if err := decodeJSON(w, r, &req, 8*1024); err != nil {
		writeError(w, http.StatusBadRequest, "invalid request body")
		return
	}
	if err := s.setUserSerperKey(r.Context(), u, req.APIKey); err != nil {
		s.log.Error("set serper key", "error", err)
		writeError(w, http.StatusInternalServerError, "failed to update key")
		return
	}
	key := strings.TrimSpace(req.APIKey)
	writeJSON(w, http.StatusOK, map[string]any{"has_key": key != "", "key_hint": keyHint(key)})
}
