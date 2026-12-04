/* MyOGChat — vanilla JS SPA (no build step). Depends on vendored marked + highlight.js. */
"use strict";

/* ============================== DOM refs ============================== */

const loginView = document.getElementById("login-view");
const loginForm = document.getElementById("login-form");
const loginIdentifier = document.getElementById("login-identifier");
const loginPassword = document.getElementById("login-password");
const loginError = document.getElementById("login-error");
const loginBtn = document.getElementById("login-btn");
const showRegisterBtn = document.getElementById("show-register-btn");

const setupForm = document.getElementById("setup-form");
const setupUsername = document.getElementById("setup-username");
const setupEmail = document.getElementById("setup-email");
const setupPassword = document.getElementById("setup-password");
const setupConfirm = document.getElementById("setup-confirm");
const setupError = document.getElementById("setup-error");
const setupBtn = document.getElementById("setup-btn");

const registerForm = document.getElementById("register-form");
const registerUsername = document.getElementById("register-username");
const registerEmail = document.getElementById("register-email");
const registerPassword = document.getElementById("register-password");
const registerConfirm = document.getElementById("register-confirm");
const registerPending = document.getElementById("register-pending");
const registerError = document.getElementById("register-error");
const registerBtn = document.getElementById("register-btn");
const showLoginBtn = document.getElementById("show-login-btn");

const appEl = document.getElementById("app");
const sidebar = document.getElementById("sidebar");
const backdrop = document.getElementById("backdrop");
const menuBtn = document.getElementById("menu-btn");
const collapseBtn = document.getElementById("collapse-btn");
const newChatBtn = document.getElementById("new-chat-btn");
const newChatLabel = document.getElementById("new-chat-label");
const logoutBtn = document.getElementById("logout-btn");
const userNameEl = document.getElementById("user-name");
const userAdminBadge = document.getElementById("user-admin-badge");
const newProjectBtn = document.getElementById("new-project-btn");
const projectsList = document.getElementById("projects-list");
const projectsEmpty = document.getElementById("projects-empty");
const convoList = document.getElementById("convo-list");
const convoEmpty = document.getElementById("convo-empty");
const convoLoading = document.getElementById("convo-loading");
const genCount = document.getElementById("gen-count");

const modelSelect = document.getElementById("model-select");
const modelThinkingBadge = document.getElementById("model-thinking-badge");
const effortSelect = document.getElementById("effort-select");
const totalCostEl = document.getElementById("total-cost");
const exportBtn = document.getElementById("export-btn");
const settingsBtn = document.getElementById("settings-btn");
const settingsPendingBadge = document.getElementById("settings-pending-badge");

const messagesEl = document.getElementById("messages");
const welcomeEl = document.getElementById("welcome");
const msgsLoading = document.getElementById("msgs-loading");

const composer = document.getElementById("composer");
const input = document.getElementById("input");
const sendBtn = document.getElementById("send-btn");
const stopBtn = document.getElementById("stop-btn");
const attachBtn = document.getElementById("attach-btn");
const fileInput = document.getElementById("file-input");
const attachmentsBar = document.getElementById("attachments-bar");
/* Voice (features 3.5 / 3.6). */
const micBtn = document.getElementById("mic-btn");
const audioInput = document.getElementById("audio-input");

/* Image generation (feature 3.1) — self-contained composer affordance. */
const imageBtn = document.getElementById("image-btn");
const imageBar = document.getElementById("image-bar");
const imagePrompt = document.getElementById("image-prompt");
const imageGenerate = document.getElementById("image-generate");
const imageCancel = document.getElementById("image-cancel");
/* Agent mode — composer chip + hint (self-contained). */
const agentBtn = document.getElementById("agent-btn");
const agentHint = document.getElementById("agent-hint");
/* Phone composer overflow menu (replaces the four secondary buttons < 640px). */
const composerMenuBtn = document.getElementById("composer-menu-btn");
/* Prompt preview & edit modal (feature 4.3). */
const imageModal = document.getElementById("image-modal");
const imageModalPrompt = document.getElementById("image-modal-prompt");
const imageModalNote = document.getElementById("image-modal-note");
const imageModalError = document.getElementById("image-modal-error");
const imageModalGenerate = document.getElementById("image-modal-generate");
const imageModalReenhance = document.getElementById("image-modal-reenhance");
const imageModalClose = document.getElementById("image-modal-close");

const toastEl = document.getElementById("toast");

const hljsDark = document.getElementById("hljs-dark");
const hljsLight = document.getElementById("hljs-light");

const settingsPage = document.getElementById("settings-page");
const settingsBack = document.getElementById("settings-back");
const settingShowTps = document.getElementById("setting-showTps");
const settingEnterToSend = document.getElementById("setting-enterToSend");
const accountUsername = document.getElementById("account-username");
const accountEmail = document.getElementById("account-email");
const accountLogout = document.getElementById("account-logout");
const appVersionEl = document.getElementById("app-version");
const backupRow = document.getElementById("backup-row");
const downloadBackup = document.getElementById("download-backup");

const usersSection = document.getElementById("users-section");
const usersTitle = document.getElementById("users-title");
const usersList = document.getElementById("users-list");
const addUserForm = document.getElementById("add-user-form");
const addUserUsername = document.getElementById("add-user-username");
const addUserEmail = document.getElementById("add-user-email");
const addUserPassword = document.getElementById("add-user-password");
const addUserAdmin = document.getElementById("add-user-admin");
const usersError = document.getElementById("users-error");
const settingAllowRegistration = document.getElementById("setting-allow-registration");

const keyStatus = document.getElementById("key-status");
const keyForm = document.getElementById("key-form");
const keyInput = document.getElementById("key-input");
const keyError = document.getElementById("key-error");
const keyRemove = document.getElementById("key-remove");
const shareKeyRow = document.getElementById("share-key-row");
const settingShareServerKey = document.getElementById("setting-share-server-key");

const groupsList = document.getElementById("groups-list");
const groupsEmpty = document.getElementById("groups-empty");
const groupForm = document.getElementById("group-form");
const groupName = document.getElementById("group-name");
const groupShareKey = document.getElementById("group-share-key");
const groupError = document.getElementById("group-error");

/* Custom providers (per-user) — self-contained block; safe to relocate. */
const providersList = document.getElementById("providers-list");
const providersEmpty = document.getElementById("providers-empty");
const providerAddToggle = document.getElementById("provider-add-toggle");
const providerForm = document.getElementById("provider-form");
const providerName = document.getElementById("provider-name");
const providerBaseUrl = document.getElementById("provider-base-url");
const providerKey = document.getElementById("provider-key");
const providerError = document.getElementById("provider-error");
const providerCancel = document.getElementById("provider-cancel");

/* Calendar (per-user, feature 3.3) — self-contained block; safe to relocate. */
const calendarSection = document.getElementById("calendar-section");
const calendarStatus = document.getElementById("calendar-status");
const calendarDefault = document.getElementById("calendar-default");
const calendarDefaultField = document.getElementById("calendar-default-field");
const calendarDefaultSelect = document.getElementById("calendar-default-select");
const calendarDefaultStatic = document.getElementById("calendar-default-static");
const calendarDefaultHint = document.getElementById("calendar-default-hint");
const calendarDefaultRetry = document.getElementById("calendar-default-retry");
const calendarKind = document.getElementById("calendar-kind");
const calendarTypeField = document.getElementById("calendar-type-field");
const calendarGoogle = document.getElementById("calendar-google");
const calendarProvider = document.getElementById("calendar-provider");
const calendarCaldavFields = document.getElementById("calendar-caldav-fields");
const calendarICSFields = document.getElementById("calendar-ics-fields");
const calendarEndpoint = document.getElementById("calendar-endpoint");
const calendarUsername = document.getElementById("calendar-username");
const calendarPassword = document.getElementById("calendar-password");
const calendarURL = document.getElementById("calendar-url");
const calendarError = document.getElementById("calendar-error");
const calendarSave = document.getElementById("calendar-save");
const calendarDisconnect = document.getElementById("calendar-disconnect");

/* Scheduled prompts (calendar-triggered chats) — the Calendar section's sub-block. */
const calendarTrigger = document.getElementById("calendar-trigger");
const calendarTriggerEnabled = document.getElementById("calendar-trigger-enabled");
const calendarTriggerOffline = document.getElementById("calendar-trigger-offline");
const calendarTriggerFields = document.getElementById("calendar-trigger-fields");
const calendarTriggerProject = document.getElementById("calendar-trigger-project");
const calendarTriggerModel = document.getElementById("calendar-trigger-model");
const calendarTriggerPrompt = document.getElementById("calendar-trigger-prompt");
const calendarTriggerQuietStart = document.getElementById("calendar-trigger-quiet-start");
const calendarTriggerQuietEnd = document.getElementById("calendar-trigger-quiet-end");
const calendarTriggerQuietClear = document.getElementById("calendar-trigger-quiet-clear");
const calendarTriggerPreviewBtn = document.getElementById("calendar-trigger-preview");
const calendarTriggerPreviewOut = document.getElementById("calendar-trigger-preview-out");
const calendarTriggerPreviewPrompt = document.getElementById("calendar-trigger-preview-prompt");
const calendarTriggerPreviewList = document.getElementById("calendar-trigger-preview-list");
const calendarTriggerPreviewEmpty = document.getElementById("calendar-trigger-preview-empty");
const calendarTriggerPreviewSkipped = document.getElementById("calendar-trigger-preview-skipped");
const calendarTriggerError = document.getElementById("calendar-trigger-error");
const calendarTriggerSave = document.getElementById("calendar-trigger-save");
const calendarTriggerRuns = document.getElementById("calendar-trigger-runs");
const calendarTriggerRunsEmpty = document.getElementById("calendar-trigger-runs-empty");

/* Integrations (admin only, Phase 2.4 / 2.8). */
const integrationsSection = document.getElementById("integrations-section");
const settingToolsEnabled = document.getElementById("setting-tools-enabled");
/* Web search block (self-contained; safe to relocate). */
const searchStatus = document.getElementById("search-status");
const searchProvider = document.getElementById("search-provider");
const searchBraveKey = document.getElementById("search-brave-key");
const searchBraveMode = document.getElementById("search-brave-mode");
const searchError = document.getElementById("search-error");
const searchSave = document.getElementById("search-save");
const searchClearKey = document.getElementById("search-clear-key");
/* Maps block (self-contained, 3.4; safe to relocate). */
const mapsStatus = document.getElementById("maps-status");
const mapsProvider = document.getElementById("maps-provider");
const mapsRegion = document.getElementById("maps-region");
const mapsUnits = document.getElementById("maps-units");
const mapsError = document.getElementById("maps-error");
const mapsSave = document.getElementById("maps-save");

/* Per-user web search block (2.12; visible to all users, not admin-only). */
const mySearchStatus = document.getElementById("my-search-status");
const mySerperForm = document.getElementById("my-serper-form");
const mySerperKey = document.getElementById("my-serper-key");
const mySerperError = document.getElementById("my-serper-error");
const mySerperClear = document.getElementById("my-serper-clear");
/* Per-user Linkwarden block (2.8; visible to all users, not admin-only). */
const linkwardenForm = document.getElementById("linkwarden-form");
const linkwardenUrl = document.getElementById("linkwarden-url");
const linkwardenToken = document.getElementById("linkwarden-token");
const linkwardenStatus = document.getElementById("linkwarden-status");
const linkwardenError = document.getElementById("linkwarden-error");
const linkwardenClear = document.getElementById("linkwarden-clear");

/* Image generation (feature 3.1) — self-contained settings block. */
const imagegenUrl = document.getElementById("imagegen-url");
const imagegenToken = document.getElementById("imagegen-token");
const imagegenStatus = document.getElementById("imagegen-status");
const imagegenError = document.getElementById("imagegen-error");
const imagegenSave = document.getElementById("imagegen-save");
const imagegenClear = document.getElementById("imagegen-clear");

/* ==== BEGIN code-sandbox tools (2.6/2.7) — self-contained, safe to relocate ==== */
const toolsSection = document.getElementById("tools-section");
const settingSandboxEnabled = document.getElementById("setting-sandbox-enabled");
const sandboxStatus = document.getElementById("sandbox-status");

/* Agent mode (per-user workspace list + admin-wide kill switch). */
const agentAdminBlock = document.getElementById("agent-admin-block");
const settingAgentEnabled = document.getElementById("setting-agent-enabled");
const agentStatus = document.getElementById("agent-status");
const agentWorkspaces = document.getElementById("agent-workspaces");
const agentWorkspacesEmpty = document.getElementById("agent-workspaces-empty");
const agentWorkspacesError = document.getElementById("agent-workspaces-error");
const agentUsage = document.getElementById("agent-usage");
/* ==== END code-sandbox tools ==== */

/* Image OCR (feature 2.5) — self-contained. */
const ocrSection = document.getElementById("ocr-section");
const settingOcrEnabled = document.getElementById("setting-ocr-enabled");
const ocrStatus = document.getElementById("ocr-status");

/* ===== Usage & quotas (2.11) — self-contained, safe to relocate ===== */
const usageSection = document.getElementById("usage-section");
const usageRange = document.getElementById("usage-range");
const usageTotals = document.getElementById("usage-totals");
const usageByModel = document.getElementById("usage-by-model");
const usageQuotaStatus = document.getElementById("usage-quota-status");
const usageAdmin = document.getElementById("usage-admin");
const settingDailyTokenLimit = document.getElementById("setting-daily-token-limit");
const settingMonthlyCostLimit = document.getElementById("setting-monthly-cost-limit");
const usageError = document.getElementById("usage-error");
const usageSave = document.getElementById("usage-save");
const usageUsersList = document.getElementById("usage-users-list");
/* ===== end Usage & quotas (2.11) ===== */

/* Voice / speech (features 3.5 / 3.6) — self-contained, safe to relocate. */
const voiceSection = document.getElementById("voice-section");
const settingSttEnabled = document.getElementById("setting-stt-enabled");
const settingSttUrl = document.getElementById("setting-stt-url");
const settingTtsEnabled = document.getElementById("setting-tts-enabled");
const settingTtsUrl = document.getElementById("setting-tts-url");
const settingTtsVoice = document.getElementById("setting-tts-voice");
const voiceStatus = document.getElementById("voice-status");
const voiceError = document.getElementById("voice-error");
const voiceSave = document.getElementById("voice-save");

/* Notifications for this device (6.6) — self-contained, safe to relocate. */
const notifStatus = document.getElementById("notif-status");
const notifNote = document.getElementById("notif-note");
const notifError = document.getElementById("notif-error");
const notifEnable = document.getElementById("notif-enable");
const notifTest = document.getElementById("notif-test");
const notifDisable = document.getElementById("notif-disable");

/* About you: per-user global memory (6.8) — self-contained, safe to relocate. */
const memoryText = document.getElementById("memory-text");
const memoryCount = document.getElementById("memory-count");
const memoryError = document.getElementById("memory-error");
const memoryStatus = document.getElementById("memory-status");
const memorySave = document.getElementById("memory-save");
const memoryClear = document.getElementById("memory-clear");

/* ==== BEGIN email (read-only IMAP, feature 3.2 / multi-mailbox 5.11) — self-contained, safe to relocate ==== */
const emailForm = document.getElementById("email-form");
const emailAccountsList = document.getElementById("email-accounts");
const emailAccountId = document.getElementById("email-account-id");
const emailLabel = document.getElementById("email-label");
const emailProvider = document.getElementById("email-provider");
const emailAddress = document.getElementById("email-address");
const emailHostField = document.getElementById("email-host-field");
const emailHost = document.getElementById("email-host");
const emailPortField = document.getElementById("email-port-field");
const emailPort = document.getElementById("email-port");
const emailPassword = document.getElementById("email-password");
const emailStatus = document.getElementById("email-status");
const emailError = document.getElementById("email-error");
const emailTest = document.getElementById("email-test");
const emailSave = document.getElementById("email-save");
const emailCancel = document.getElementById("email-cancel");
/* ==== END email ==== */

const projectModal = document.getElementById("project-modal");
const projectForm = document.getElementById("project-form");
const projectModalTitle = document.getElementById("project-modal-title");
const projectName = document.getElementById("project-name");
const projectInstructions = document.getElementById("project-instructions");
const projectModel = document.getElementById("project-model");
const projectMemoryBlock = document.getElementById("project-memory-block");
const projectMemory = document.getElementById("project-memory");
const projectMemoryAuto = document.getElementById("project-memory-auto");
const projectMemoryCount = document.getElementById("project-memory-count");
const projectMemoryClear = document.getElementById("project-memory-clear");
const projectMemoryError = document.getElementById("project-memory-error");
const projectMemoryStatus = document.getElementById("project-memory-status");
const projectClose = document.getElementById("project-close");
const projectCancel = document.getElementById("project-cancel");

/* ============================== State ============================== */

const state = {
  user: null,              // signed-in user {id, username, email, is_admin, status} from /api/auth/me
  registrationOpen: false, // GET /api/auth/status registration_open (remembered for login screen)
  pendingUsers: 0,         // GET /api/settings pending_users (admin badge)
  models: [],              // GET /api/models registry
  conversations: [],       // GET /api/conversations (server order)
  projects: [],            // GET /api/projects
  groups: [],              // GET /api/groups
  providers: [],           // GET /api/me/providers (custom upstreams)
  expandedProjects: new Set(), // project ids whose chats are shown inline
  activeProjectId: null,   // project new chats are filed into
  current: null,           // open conversation object (with messages)
  currentMessages: [],     // messages of the open conversation
  // Per-conversation generations (Phase 5.7): convId -> {controller, ui,
  // status, pollTimer}. A reply keeps running in the background while the user
  // is elsewhere; navigation never aborts it.
  gens: new Map(),
  pendingAttachments: [],  // uploaded files awaiting send: {id,name,mime,size,chars,uploading?}
  speech: {                // GET /api/speech/status (features 3.5 / 3.6)
    stt_available: false,
    stt_enabled: false,
    tts_available: false,
    tts_enabled: false,
    tts_voice: "",
  },
  mail: { accounts: [], presets: [], max_accounts: 10, connected: false }, // GET /api/me/mail/accounts (feature 3.2 / 5.11)
  agentDraft: false,       // Agent choice for a not-yet-created chat (applied on create)
  notifications: null,     // GET /api/me/notifications (6.6) — null until loaded
  pushSub: null,           // this browser's PushSubscription, if any
  flags: { toolsEnabled: true, agentEnabled: true }, // server switches (both from /api/auth/me; /api/settings repeats them for admins)
};

const JSON_HEADERS = { "Content-Type": "application/json" };

/* Shown in Settings → About. Bump alongside notable frontend changes. */
const APP_VERSION = "1.0";

const ICONS = {
  pencil:
    '<svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true">' +
    '<path d="M11.013 1.427a1.75 1.75 0 0 1 2.474 0l1.086 1.086a1.75 1.75 0 0 1 0 2.474l-8.61 8.61c-.21.21-.47.364-.756.445l-3.251.93a.75.75 0 0 1-.927-.928l.929-3.25c.081-.286.235-.547.445-.758l8.61-8.61Zm1.46 1.061a.25.25 0 0 0-.353 0l-8.61 8.61a.746.746 0 0 0-.126.167l-.722 2.528 2.529-.722a.75.75 0 0 0 .167-.126l8.61-8.61a.25.25 0 0 0 0-.353Z"/></svg>',
  trash:
    '<svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true">' +
    '<path d="M11 1.75V3h2.25a.75.75 0 0 1 0 1.5H2.75a.75.75 0 0 1 0-1.5H5V1.75C5 .784 5.784 0 6.75 0h2.5C10.216 0 11 .784 11 1.75ZM4.496 6.675l.66 6.6a.25.25 0 0 0 .249.225h5.19a.25.25 0 0 0 .249-.225l.66-6.6a.75.75 0 0 1 1.492.149l-.66 6.6A1.748 1.748 0 0 1 10.595 15h-5.19a1.75 1.75 0 0 1-1.741-1.575l-.66-6.6a.75.75 0 1 1 1.492-.15ZM6.75 2.5h2.5V1.75a.25.25 0 0 0-.25-.25h-2.5a.25.25 0 0 0-.25.25Z"/></svg>',
  more:
    '<svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true">' +
    '<circle cx="3" cy="8" r="1.5"/><circle cx="8" cy="8" r="1.5"/><circle cx="13" cy="8" r="1.5"/></svg>',
  folder:
    '<svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true">' +
    '<path d="M1.75 2.5A1.75 1.75 0 0 0 0 4.25v7.5c0 .966.784 1.75 1.75 1.75h12.5A1.75 1.75 0 0 0 16 11.75v-6.5A1.75 1.75 0 0 0 14.25 3.5H7.81L6.56 2.25A1.5 1.5 0 0 0 5.5 1.75H1.75Z"/></svg>',
  /* Pushpin (feature B): outline when unpinned, filled/accent when pinned. */
  pin:
    '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" ' +
    'stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M12 17v5"/>' +
    '<path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"/></svg>',
};

/* ============================== Settings ============================== */

/* Namespaced localStorage keys (contract §8.8). */
const settings = {
  theme: "system",        // myogchat.theme: system|light|dark
  thinking: "collapsed",  // myogchat.thinking: expanded|collapsed|hidden
  showTps: true,          // myogchat.showTps: 0|1
  enterToSend: true,      // myogchat.enterToSend: 0|1
  sidebarCollapsed: false, // myogchat.sidebarCollapsed: 0|1
};

const prefersLight = window.matchMedia("(prefers-color-scheme: light)");

function lsGet(key, fallback) {
  try {
    const v = localStorage.getItem(key);
    return v == null ? fallback : v;
  } catch {
    return fallback;
  }
}

function lsSet(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* storage unavailable */
  }
}

function loadSettings() {
  const theme = lsGet("myogchat.theme", "system");
  settings.theme = theme === "light" || theme === "dark" ? theme : "system";

  const thinking = lsGet("myogchat.thinking", "collapsed");
  settings.thinking =
    thinking === "expanded" || thinking === "hidden" ? thinking : "collapsed";

  settings.showTps = lsGet("myogchat.showTps", "1") === "1";
  settings.enterToSend = lsGet("myogchat.enterToSend", "1") === "1";
  settings.sidebarCollapsed = lsGet("myogchat.sidebarCollapsed", "0") === "1";
}

function effectiveTheme() {
  if (settings.theme === "system") return prefersLight.matches ? "light" : "dark";
  return settings.theme;
}

/* Set <html data-theme> and toggle the correct highlight stylesheet. */
function applyTheme() {
  const theme = effectiveTheme();
  document.documentElement.setAttribute("data-theme", theme);
  const dark = theme === "dark";
  if (hljsDark) hljsDark.disabled = !dark;
  if (hljsLight) hljsLight.disabled = dark;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", dark ? "#0d1117" : "#ffffff");
}

function applySidebarCollapsed() {
  appEl.classList.toggle("sidebar-collapsed", settings.sidebarCollapsed);
  collapseBtn.setAttribute("aria-expanded", settings.sidebarCollapsed ? "false" : "true");
  const label = settings.sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar";
  collapseBtn.setAttribute("aria-label", label);
  collapseBtn.title = label;
}

function applyEnterHint() {
  input.enterKeyHint = settings.enterToSend ? "send" : "enter";
}

/* ============================== Helpers ============================== */

class AuthError extends Error {}
class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}
function isForbidden(err) {
  return err instanceof ApiError && err.status === 403;
}

function el(tag, className) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  return node;
}

function enc(s) {
  return encodeURIComponent(s);
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[c]));
}

let toastTimer = null;
function toast(message) {
  toastEl.textContent = message;
  toastEl.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastEl.hidden = true;
  }, 4000);
}

function modelById(id) {
  return state.models.find((m) => m.id === id) || null;
}

function modelName(id) {
  const m = modelById(id);
  return m ? m.name : id || "";
}

function isFreeModel(id) {
  const m = modelById(id);
  return !!m && m.input_per_m === 0 && m.output_per_m === 0;
}

function isResponsesModel(id) {
  const m = modelById(id);
  return !!m && m.dialect === "responses";
}

function projectById(id) {
  return state.projects.find((p) => p.id === id) || null;
}

function modelOptionLabel(m) {
  let label = m.name + (m.thinking ? " · thinking" : "");
  if (m.cost_tracked === false) label += " · not tracked";
  return label;
}

/* micro-dollars -> display string; null when no cost info */
function fmtMicros(micros) {
  if (typeof micros !== "number") return null;
  if (micros > 0 && micros < 100) return "<$0.0001";
  return "$" + (micros / 1e6).toFixed(4);
}

function fmtMsgCost(micros, modelId) {
  const m = modelId ? modelById(modelId) : null;
  if (m && m.cost_tracked === false) return "not tracked";
  if (modelId && isFreeModel(modelId)) return "Free";
  return fmtMicros(micros);
}

/* duration_ms -> compact human string, e.g. 0.8s / 3.2s / 1m 12s */
function fmtDuration(ms) {
  if (typeof ms !== "number" || ms < 0) return "";
  if (ms < 1000) return (ms / 1000).toFixed(1) + "s";
  if (ms < 60000) {
    const s = (ms / 1000).toFixed(1);
    return (s.endsWith(".0") ? s.slice(0, -2) : s) + "s";
  }
  const m = Math.floor(ms / 60000);
  const s = Math.round((ms % 60000) / 1000);
  return m + "m " + s + "s";
}

function calcTps(m) {
  if (!settings.showTps) return null;
  if (typeof m.duration_ms !== "number" || m.duration_ms <= 0) return null;
  if (typeof m.completion_tokens !== "number") return null;
  const v = m.completion_tokens / (m.duration_ms / 1000);
  return isFinite(v) && v > 0 ? v : null;
}

function fmtTps(v) {
  if (v == null) return null;
  return (v >= 10 ? v.toFixed(1) : v.toFixed(2)) + " tok/s";
}

function footerMetaText(modelId, cost, tps) {
  const parts = [];
  const name = modelName(modelId);
  if (name) parts.push(name);
  if (cost) parts.push(cost);
  if (tps) parts.push(tps);
  return parts.join(" · ");
}

async function copyText(text) {
  if (navigator.clipboard && window.isSecureContext) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const ta = document.createElement("textarea");
  ta.value = text;
  ta.style.position = "fixed";
  ta.style.opacity = "0";
  document.body.appendChild(ta);
  ta.select();
  try {
    document.execCommand("copy");
  } catch {
    /* best effort */
  }
  ta.remove();
}

/* ============================== API ============================== */

async function api(path, options) {
  const res = await fetch(path, options);
  if (res.status === 401) {
    handleUnauthorized();
    throw new AuthError("unauthorized");
  }
  if (res.status === 204) return null;
  if (!res.ok) {
    let message = "Request failed (" + res.status + ")";
    try {
      const j = await res.json();
      if (j && j.error) message = j.error;
    } catch {
      /* keep default message */
    }
    throw new ApiError(message, res.status);
  }
  return res.json();
}

/* Read an error body's {error} message without throwing. */
async function readError(res) {
  try {
    const j = await res.json();
    if (j && j.error) return j.error;
  } catch {
    /* no JSON body */
  }
  return "";
}

function handleUnauthorized() {
  for (const gen of state.gens.values()) {
    if (gen.pollTimer) clearTimeout(gen.pollTimer);
    if (gen.agentTimer) clearTimeout(gen.agentTimer);
    if (gen.controller) {
      try {
        gen.controller.abort();
      } catch {
        /* already aborted */
      }
    }
  }
  state.gens.clear();
  state.user = null;
  userNameEl.textContent = "";
  userAdminBadge.hidden = true;
  usersSection.hidden = true;
  settingsPendingBadge.hidden = true;
  state.pendingUsers = 0;
  state.current = null;
  state.currentMessages = [];
  state.conversations = [];
  state.projects = [];
  state.groups = [];
  state.pendingAttachments = [];
  renderAttachments();
  stopSpeaking();
  state.agentDraft = false;
  state.notifications = null; /* 6.6: another account has its own devices */
  state.pushSub = null;
  state.flags = { toolsEnabled: true, agentEnabled: true };
  state.speech = { stt_available: false, stt_enabled: false, tts_available: false, tts_enabled: false, tts_voice: "" };
  appEl.hidden = true;
  hideSettingsPage();
  if (location.hash) history.replaceState(null, "", location.pathname + location.search);
  showLogin();
}

/* ============================== Auth ============================== */

/* Auth gate shows exactly one of: setup / login / register. */
function showAuthCard(card) {
  appEl.hidden = true;
  loginView.hidden = false;
  setupForm.hidden = card !== setupForm;
  loginForm.hidden = card !== loginForm;
  registerForm.hidden = card !== registerForm;
}

function setFormError(node, message) {
  if (message) {
    node.textContent = message;
    node.hidden = false;
  } else {
    node.hidden = true;
  }
}

/* First-run: no users exist yet. */
function showSetup() {
  showAuthCard(setupForm);
  setFormError(setupError, "");
  setTimeout(() => setupUsername.focus(), 0);
}

function showLogin(message) {
  showAuthCard(loginForm);
  setFormError(loginError, message || "");
  // "Create account" is only offered when registrations are open (§9.6).
  showRegisterBtn.hidden = !state.registrationOpen;
  setTimeout(() => loginIdentifier.focus(), 0);
}

function showRegister() {
  showAuthCard(registerForm);
  setFormError(registerError, "");
  setFormError(registerPending, "");
  setTimeout(() => registerUsername.focus(), 0);
}

/* §9.6: registration returns 202 pending — no session is created. */
function showRegisterPending(message) {
  showAuthCard(registerForm);
  setFormError(registerError, "");
  setFormError(registerPending, message || "Your account is awaiting admin approval.");
  setTimeout(() => showLoginBtn.focus(), 0);
}

/* Clear the session server-side (best effort) and return to the login screen. */
async function doLogout() {
  try {
    await fetch("/api/auth/logout", { method: "POST" });
  } catch {
    /* clear locally regardless */
  }
  handleUnauthorized();
}

/* GET /api/auth/me → sets state.user; returns true when signed in. */
async function loadMe() {
  const res = await fetch("/api/auth/me");
  if (res.ok) {
    state.user = await res.json();
    applyAgentSettings(state.user); /* both switches are per-session, not admin-only */
    return true;
  }
  if (res.status === 401) {
    state.user = null;
    return false;
  }
  throw new Error("Unexpected server response (" + res.status + ").");
}

/* After a successful setup/login/register cookie is set, pull /me and enter. */
async function afterAuth() {
  try {
    if (!(await loadMe())) {
      showLogin("Session not established. Please sign in again.");
      return;
    }
  } catch (err) {
    showLogin(err.message || "Cannot reach the server.");
    return;
  }
  enterApp();
}

/* Boot: status first, then me (§9.6). */
async function boot() {
  let status;
  try {
    const res = await fetch("/api/auth/status");
    if (!res.ok) {
      showLogin("Unexpected server response (" + res.status + ").");
      return;
    }
    status = await res.json();
  } catch {
    showLogin("Cannot reach the server. Check your connection and reload.");
    return;
  }
  state.registrationOpen = !!(status && status.registration_open);
  if (status && status.needs_setup) {
    showSetup();
    return;
  }
  try {
    if (await loadMe()) enterApp();
    else showLogin();
  } catch (err) {
    showLogin(err.message || "Cannot reach the server.");
  }
}

/* ============================== App bootstrap ============================== */

async function enterApp() {
  loginView.hidden = true;
  appEl.hidden = false;
  state.current = null;
  state.currentMessages = [];
  state.activeProjectId = null;
  renderUser();
  // Voice availability for the composer (non-admin friendly).
  loadSpeechStatus().catch(() => {});
  // Admins: prime the pending-users count for the gear badge (silent).
  if (state.user && state.user.is_admin) {
    loadSettingsInfo(true).catch(() => {});
  }
  // Providers first: /api/models names custom models by provider slug, and the
  // picker groups them under the provider's display name.
  await loadProviders();
  try {
    await loadModels();
  } catch (err) {
    if (!(err instanceof AuthError)) toast(err.message || "Failed to load models");
    return;
  }
  try {
    await loadProjects();
    await loadConversations();
  } catch (err) {
    if (!(err instanceof AuthError)) toast(err.message || "Failed to load conversations");
    return;
  }
  updateNewChatLabel();
  const deepLink = conversationIdFromHash();
  if (deepLink) {
    openConversation(deepLink); /* the chat the URL names wins over the newest one */
  } else if (state.conversations.length > 0) {
    openConversation(state.conversations[0].id);
  } else {
    showWelcome();
  }
  // Honour a deep link / reload on #/settings.
  applyRoute();
}

async function loadModels() {
  state.models = await api("/api/models");
  if (!Array.isArray(state.models) || state.models.length === 0) {
    throw new Error("No models available");
  }
  renderModelSelect();
  const prefs = loadPrefs();
  modelSelect.value = prefs.model && modelById(prefs.model) ? prefs.model : state.models[0].id;
  effortSelect.value = prefs.effort || "medium";
  updateEffortVisibility();
}

async function loadProjects() {
  try {
    const projects = await api("/api/projects");
    state.projects = Array.isArray(projects) ? projects : [];
  } catch (err) {
    if (err instanceof AuthError) throw err;
    // Degrade gracefully: conversations simply all render as unfiled.
    state.projects = [];
  }
}

/* ============================== Preferences (for next new chat) ============================== */

function loadPrefs() {
  try {
    return JSON.parse(localStorage.getItem("myogchat.prefs")) || {};
  } catch {
    return {};
  }
}

function savePrefs() {
  try {
    localStorage.setItem(
      "myogchat.prefs",
      JSON.stringify({ model: modelSelect.value, effort: effortSelect.value })
    );
  } catch {
    /* storage unavailable */
  }
}

/* ============================== Modals ============================== */

const openModals = [];

function openModal(node) {
  if (openModals.includes(node)) return;
  node.hidden = false;
  openModals.push(node);
  document.body.classList.add("modal-open");
}

function closeModal(node) {
  if (node.hidden) return;
  node.hidden = true;
  const i = openModals.indexOf(node);
  if (i !== -1) openModals.splice(i, 1);
  if (openModals.length === 0) document.body.classList.remove("modal-open");
}

function closeTopModal() {
  const node = openModals[openModals.length - 1];
  if (node) closeModal(node);
}

/* ============================== Settings page (route #/settings) ============================== */

/* Hash route for the settings surface. The browser/Android back button drives
   hashchange, so it always returns to the previous view; the in-page back
   button mirrors it (history.back) — or clears the hash when settings was the
   entry point (deep link / reload, where there is no earlier in-app entry). */
const SETTINGS_HASH = "#/settings";
let settingsPushed = false; // true when settings was opened from within the app

function isSettingsRoute() {
  return location.hash === SETTINGS_HASH;
}

function navigateToSettings() {
  if (isSettingsRoute()) return;
  settingsPushed = true;
  location.hash = SETTINGS_HASH; // pushes a history entry; hashchange applies it
}

function leaveSettings() {
  if (!isSettingsRoute()) {
    applyRoute();
    return;
  }
  if (settingsPushed) {
    history.back(); // hashchange hides the page and returns to the previous view
  } else {
    // Deep link / reload: no in-app entry to return to — clear the hash without
    // stacking another history entry.
    history.replaceState(null, "", location.pathname + location.search);
    applyRoute();
  }
}

/* Show/hide the settings page to match the current hash. */
function applyRoute() {
  if (state.user && isSettingsRoute()) {
    hideCalendarPage();
    showSettingsPage();
    return;
  }
  if (state.user && isCalendarRoute()) {
    hideSettingsPage();
    showCalendarPage();
    return;
  }
  hideSettingsPage();
  hideCalendarPage();
  if (!state.user) return;
  // #/c/<id> names a chat: a forked one, or one a notification opened. Any
  // other hash leaves the open chat alone.
  const id = conversationIdFromHash();
  if (id && (!state.current || state.current.id !== id)) openConversation(id).catch(() => {});
}

/* The conversation id in the #/c/<id> hash, or "" for any other route. */
function conversationIdFromHash() {
  const m = /^#\/c\/([^/]+)$/.exec(location.hash);
  if (!m) return "";
  try {
    return decodeURIComponent(m[1]);
  } catch {
    return "";
  }
}

/* Keep the URL naming the open chat, so a reload (or a tapped notification,
   whose URL is #/c/<id>) lands on the same one. replaceState, not a push: Back
   still means "leave settings", never "step back through chats". */
function syncChatHash(convId) {
  const hash = "#/c/" + enc(convId);
  if (location.hash === hash) return;
  history.replaceState(null, "", hash);
}

/* ============================== Settings categories (4.4) ============================== */
/* Group the settings sections into categories. Navigation is a left rail on
   desktop/tablet and a horizontal chip bar on mobile; only the active category
   is shown. Role visibility still uses the [hidden] attribute and is evaluated
   separately, so a section shows only when it is both role-visible AND in the
   active category. */
const SETTINGS_CATEGORIES = [
  { id: "account", label: "Account", icon: "👤", sections: ["account-section"] },
  { id: "appearance", label: "Appearance", icon: "🎨", sections: ["appearance-section"] },
  { id: "ai", label: "AI & access", icon: "🔑", sections: ["key-section", "providers-section", "memory-section", "groups-section"] },
  {
    id: "integrations",
    label: "Integrations",
    icon: "🔌",
    sections: ["my-search-section", "linkwarden-section", "calendar-section", "email-section"],
  },
  {
    id: "tools",
    label: "Tools",
    icon: "🧰",
    sections: ["tools-section", "agent-section", "integrations-section", "ocr-section"],
  },
  { id: "voice", label: "Voice & devices", icon: "🗣️", sections: ["voice-section", "notifications-section"] },
  { id: "usage", label: "Usage", icon: "📊", sections: ["usage-section"] },
  { id: "users", label: "Users", icon: "👥", sections: ["users-section"] },
  { id: "about", label: "About", icon: "ℹ️", sections: ["about-section"] },
];

let settingsCategory = "account";
let settingsNavBuilt = false;

/* Build the nav + content wrapper once, moving the existing sections into the
   content pane so their ids and BEGIN/END blocks stay intact. */
function buildSettingsNav() {
  if (settingsNavBuilt) return;
  const body = settingsPage.querySelector(".settings-body");
  if (!body) return;
  const nav = el("nav", "settings-nav");
  nav.setAttribute("aria-label", "Settings categories");
  const content = el("div", "settings-content");
  body.querySelectorAll(":scope > .settings-section").forEach((s) => content.appendChild(s));
  for (const cat of SETTINGS_CATEGORIES) {
    const btn = el("button", "settings-nav-item");
    btn.type = "button";
    btn.dataset.cat = cat.id;
    const icon = el("span", "settings-nav-icon");
    icon.setAttribute("aria-hidden", "true");
    icon.textContent = cat.icon;
    const label = el("span", "settings-nav-label");
    label.textContent = cat.label;
    btn.append(icon, label);
    btn.addEventListener("click", () => selectSettingsCategory(cat.id));
    nav.appendChild(btn);
  }
  body.append(nav, content);
  for (const cat of SETTINGS_CATEGORIES) {
    for (const id of cat.sections) {
      const node = document.getElementById(id);
      if (node) node.dataset.cat = cat.id;
    }
  }
  settingsNavBuilt = true;
}

/* A category is navigable when at least one of its sections is role-visible. */
function categoryHasVisibleSection(id) {
  const cat = SETTINGS_CATEGORIES.find((c) => c.id === id);
  if (!cat) return false;
  return cat.sections.some((sid) => {
    const n = document.getElementById(sid);
    return n && !n.hidden;
  });
}

/* Hide nav entries whose sections are all role-hidden (admin-only for others). */
function refreshSettingsNav() {
  for (const cat of SETTINGS_CATEGORIES) {
    const btn = settingsPage.querySelector('.settings-nav-item[data-cat="' + cat.id + '"]');
    if (btn) btn.hidden = !categoryHasVisibleSection(cat.id);
  }
}

/* Show only the chosen category's sections. */
function selectSettingsCategory(id) {
  if (!categoryHasVisibleSection(id)) {
    const first = SETTINGS_CATEGORIES.find((c) => categoryHasVisibleSection(c.id));
    if (first) id = first.id;
  }
  settingsCategory = id;
  settingsPage.querySelectorAll(".settings-nav-item").forEach((b) => {
    const on = b.dataset.cat === id;
    b.classList.toggle("active", on);
    if (on) b.setAttribute("aria-current", "true");
    else b.removeAttribute("aria-current");
  });
  settingsPage.querySelectorAll(".settings-section").forEach((s) => {
    s.classList.toggle("cat-hidden", s.dataset.cat !== id);
  });
  const activeBtn = settingsPage.querySelector('.settings-nav-item[data-cat="' + id + '"]');
  if (activeBtn && activeBtn.scrollIntoView) {
    try {
      activeBtn.scrollIntoView({ block: "nearest", inline: "center" });
    } catch (e) {
      /* scrollIntoView options unsupported — ignore */
    }
  }
  const body = settingsPage.querySelector(".settings-body");
  if (body) body.scrollTop = 0;
}

function showSettingsPage() {
  applySettingsToUI();
  renderAccount();
  const isAdmin = !!(state.user && state.user.is_admin);
  usersSection.hidden = !isAdmin;
  shareKeyRow.hidden = !isAdmin;
  integrationsSection.hidden = !isAdmin;
  toolsSection.hidden = !isAdmin; /* code-sandbox tools (2.6/2.7) */
  agentAdminBlock.hidden = !isAdmin; /* agent mode: the server switch is admin-only */
  ocrSection.hidden = !isAdmin;
  usageAdmin.hidden = !isAdmin; /* usage & quotas (2.11) */
  voiceSection.hidden = !isAdmin; /* voice / speech (3.5/3.6) */
  backupRow.hidden = !isAdmin; /* server backup (feature 5) */
  settingsPage.hidden = false;
  buildSettingsNav();
  refreshSettingsNav();
  selectSettingsCategory(settingsCategory);
  loadKeyStatus().catch(() => {});
  loadProviders().catch(() => {}); /* custom providers (per-user) */
  loadGroups().catch(() => {});
  loadUsage().catch(() => {}); /* usage & quotas (2.11) */
  loadMySearch().catch(() => {}); /* per-user web search (2.12) */
  loadMyLinkwarden().catch(() => {}); /* per-user Linkwarden (2.8) */
  loadCalendarStatus().catch(() => {});
  loadCalendarTrigger().catch(() => {}); /* scheduled prompts + recent runs */
  loadMail().catch(() => {}); /* email (feature 3.2) — per-user, all users */
  loadAgentWorkspaces().catch(() => {}); /* agent files (per-user, all users) */
  loadNotifications().catch(() => {}); /* push for this device (6.6) — never blocks the page */
  loadMemory().catch(() => {}); /* "about you" global memory (6.8) */
  if (isAdmin) {
    loadUsers().catch(() => {});
    loadSettingsInfo(false).catch(() => {});
    loadAllUsersUsage().catch(() => {});
  }
  setTimeout(() => settingsBack.focus({ preventScroll: true }), 0);
}

function hideSettingsPage() {
  if (settingsPage.hidden) return;
  settingsPage.hidden = true;
  settingsPushed = false;
}

/* Account section: username/email from the loaded session user + logout. */
function renderAccount() {
  const u = state.user;
  accountUsername.textContent = u ? u.username : "";
  accountEmail.textContent = u ? u.email || "" : "";
}

function applySettingsToUI() {
  settingsPage.querySelectorAll('input[name="theme"]').forEach((r) => {
    r.checked = r.value === settings.theme;
  });
  settingsPage.querySelectorAll('input[name="thinking"]').forEach((r) => {
    r.checked = r.value === settings.thinking;
  });
  settingShowTps.checked = settings.showTps;
  settingEnterToSend.checked = settings.enterToSend;
}

/* ============================== Auth: signed-in user ============================== */

/* Sidebar footer + admin-only settings visibility (contract §9.6). */
function renderUser() {
  const user = state.user;
  userNameEl.textContent = user ? user.username : "";
  const isAdmin = !!(user && user.is_admin);
  userAdminBadge.hidden = !isAdmin;
  usersSection.hidden = !isAdmin;
  ocrSection.hidden = !isAdmin;
  usageAdmin.hidden = !isAdmin;
  voiceSection.hidden = !isAdmin; /* voice / speech (3.5/3.6) */
  backupRow.hidden = !isAdmin; /* server backup (feature 5) */
}

/* ============================== Admin: users panel ============================== */

async function loadUsers() {
  try {
    const users = await api("/api/users");
    renderUsers(Array.isArray(users) ? users : []);
  } catch (err) {
    if (err instanceof AuthError) return;
    if (isForbidden(err)) {
      usersSection.hidden = true;
      toast("Admin access required");
      return;
    }
    toast(err.message);
  }
}

function userActionButton(label, onClick, danger) {
  const btn = el("button", "user-action" + (danger ? " danger" : ""));
  btn.type = "button";
  btn.textContent = label;
  btn.addEventListener("click", onClick);
  return btn;
}

function renderUsers(users) {
  usersList.innerHTML = "";
  if (users.length === 0) {
    const empty = el("li", "nav-empty");
    empty.textContent = "No users.";
    usersList.appendChild(empty);
    return;
  }
  // Pending registrations sort first so they are easy to act on.
  const rank = (s) => (s === "pending" ? 0 : s === "disabled" ? 2 : 1);
  const sorted = users.slice().sort((a, b) => rank(a.status) - rank(b.status));

  for (const u of sorted) {
    const status = u.status || "active";
    const isSelf = !!(state.user && state.user.id === u.id);
    const li = el("li", "user-item" + (status === "pending" ? " user-pending" : ""));

    const info = el("div", "user-item-info");
    const line = el("div", "user-item-line");
    const name = el("span", "user-item-name");
    name.textContent = u.username;
    line.appendChild(name);
    if (u.is_admin) {
      const adminBadge = el("span", "badge");
      adminBadge.textContent = "admin";
      line.appendChild(adminBadge);
    }
    const statusBadge = el("span", "badge user-status user-status-" + status);
    statusBadge.textContent = status;
    line.appendChild(statusBadge);

    const email = el("span", "user-item-email");
    email.textContent = u.email;
    info.append(line, email);

    const actions = el("div", "user-actions");
    // Never offer status changes on your own row (contract §9.6).
    if (!isSelf) {
      if (status === "pending") {
        actions.appendChild(userActionButton("Approve", () => patchUserStatus(u, "active")));
        actions.appendChild(userActionButton("Reject", () => deleteUser(u), true));
      } else if (status === "disabled") {
        actions.appendChild(userActionButton("Enable", () => patchUserStatus(u, "active")));
      } else {
        actions.appendChild(userActionButton("Disable", () => patchUserStatus(u, "disabled")));
      }
    }
    // Generic delete for non-pending rows (pending uses Reject); disabled on self.
    if (status !== "pending") {
      const del = el("button", "icon-btn user-delete");
      del.type = "button";
      del.innerHTML = ICONS.trash;
      del.setAttribute("aria-label", "Delete user " + u.username);
      if (isSelf) {
        del.disabled = true;
        del.title = "You cannot delete your own account";
      } else {
        del.addEventListener("click", () => deleteUser(u));
      }
      actions.appendChild(del);
    }

    li.append(info, actions);
    usersList.appendChild(li);
  }
}

async function patchUserStatus(user, status) {
  const wasPending = user.status === "pending";
  try {
    await api("/api/users/" + enc(user.id), {
      method: "PATCH",
      headers: JSON_HEADERS,
      body: JSON.stringify({ status }),
    });
  } catch (err) {
    if (err instanceof AuthError) return;
    toast(isForbidden(err) ? "Admin access required" : err.message);
    return;
  }
  await loadUsers();
  await loadSettingsInfo(true);
  if (status === "active") toast(wasPending ? "User approved" : "User enabled");
  else toast("User disabled");
}

async function deleteUser(user) {
  if (
    !window.confirm(
      'Delete user "' + user.username + '"? Their conversations and projects will be deleted.'
    )
  ) {
    return;
  }
  try {
    await api("/api/users/" + enc(user.id), { method: "DELETE" });
  } catch (err) {
    if (err instanceof AuthError) return;
    toast(isForbidden(err) ? "Admin access required" : err.message);
    return;
  }
  await loadUsers();
  await loadSettingsInfo(true);
  toast("User deleted");
}

async function addUser() {
  setFormError(usersError, "");
  const username = addUserUsername.value.trim();
  const email = addUserEmail.value.trim();
  const password = addUserPassword.value;
  if (password.length < 8) {
    setFormError(usersError, "Password must be at least 8 characters.");
    return;
  }
  try {
    await api("/api/users", {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({ username, email, password, is_admin: addUserAdmin.checked }),
    });
  } catch (err) {
    if (err instanceof AuthError) return;
    if (isForbidden(err)) {
      toast("Admin access required");
      return;
    }
    setFormError(usersError, err.message);
    return;
  }
  addUserForm.reset();
  await loadUsers();
  toast("User added");
}

async function loadSettingsInfo(silent) {
  try {
    const s = await api("/api/settings");
    settingAllowRegistration.checked = !!(s && s.allow_registration);
    if (settingShareServerKey) settingShareServerKey.checked = !!(s && s.share_server_key);
    setPendingCount(s && typeof s.pending_users === "number" ? s.pending_users : 0);
    applyIntegrationSettings(s);
    applySandboxSettings(s); /* code-sandbox tools (2.6/2.7) */
    applyOCRSettings(s);
    applyUsageSettings(s); /* usage & quotas (2.11) */
    applyMapsSettings(s); /* maps (3.4) */
    applyVoiceSettings(s); /* voice / speech (3.5/3.6) */
    applyImagegenSettings(s); /* image generation (3.1) */
    applyAgentSettings(s); /* agent mode (server-wide switch) */
  } catch (err) {
    if (err instanceof AuthError) return;
    if (isForbidden(err)) {
      usersSection.hidden = true;
      integrationsSection.hidden = true;
      toolsSection.hidden = true; /* code-sandbox tools (2.6/2.7) */
      agentAdminBlock.hidden = true;
      ocrSection.hidden = true;
      usageAdmin.hidden = true; /* usage & quotas (2.11) */
      voiceSection.hidden = true; /* voice / speech (3.5/3.6) */
      backupRow.hidden = true; /* server backup (feature 5) */
      return;
    }
    if (!silent) toast(err.message);
  }
}

/* Populate the admin Integrations section from GET /api/settings. */
function applyIntegrationSettings(s) {
  if (!s) return;
  if (settingToolsEnabled) settingToolsEnabled.checked = s.tools_enabled !== false;
  applySearchSettings(s);
}

/* Populate the self-contained web search block. */
function applySearchSettings(s) {
  if (searchProvider) searchProvider.value = s.search_provider || "auto";
  if (searchBraveKey) searchBraveKey.value = "";
  if (searchBraveMode) searchBraveMode.value = s.brave_mode || "web";
  if (!searchStatus) return;
  const providers = [
    "Tavily: " + (s.tavily_configured ? "configured" : "not configured"),
    "Brave: " + (s.brave_configured ? "configured" : "not configured"),
    "Serper: " + (s.serper_configured ? "configured" : "not configured"),
    "DuckDuckGo: always available",
  ];
  const active = s.search_active ? s.search_active : "none";
  searchStatus.textContent = "Server — active provider: " + active + " · " + providers.join(" · ");
}

/* Populate the self-contained maps block (3.4). */
function applyMapsSettings(s) {
  if (!s) return;
  if (mapsProvider) mapsProvider.value = s.maps_provider || "osm";
  if (mapsRegion) mapsRegion.value = s.maps_region || "";
  if (mapsUnits) mapsUnits.value = s.maps_units || "metric";
  if (mapsStatus) {
    const active = s.maps_active ? s.maps_active : "osm";
    mapsStatus.textContent =
      "Active provider: " + active + " · OpenStreetMap (keyless, © OpenStreetMap contributors)";
  }
}

async function saveMaps() {
  setFormError(mapsError, "");
  const body = {
    maps_provider: mapsProvider ? mapsProvider.value : "osm",
    maps_region: mapsRegion ? mapsRegion.value.trim() : "",
    maps_units: mapsUnits ? mapsUnits.value : "metric",
  };
  if (mapsSave) mapsSave.disabled = true;
  try {
    const s = await api("/api/settings", {
      method: "PATCH",
      headers: JSON_HEADERS,
      body: JSON.stringify(body),
    });
    applyMapsSettings(s);
    toast("Maps settings saved");
  } catch (err) {
    if (err instanceof AuthError) return;
    if (isForbidden(err)) {
      toast("Admin access required");
      return;
    }
    setFormError(mapsError, err.message);
  } finally {
    if (mapsSave) mapsSave.disabled = false;
  }
}

async function saveSearch() {
  setFormError(searchError, "");
  const body = { search_provider: searchProvider ? searchProvider.value : "auto" };
  const key = searchBraveKey ? searchBraveKey.value.trim() : "";
  // Only send the key when provided so saving the provider keeps the stored one.
  if (key) body.brave_key = key;
  if (searchBraveMode) body.brave_mode = searchBraveMode.value;
  if (searchSave) searchSave.disabled = true;
  try {
    const s = await api("/api/settings", {
      method: "PATCH",
      headers: JSON_HEADERS,
      body: JSON.stringify(body),
    });
    applyIntegrationSettings(s);
    toast("Web search saved");
  } catch (err) {
    if (err instanceof AuthError) return;
    if (isForbidden(err)) {
      toast("Admin access required");
      return;
    }
    setFormError(searchError, err.message);
  } finally {
    if (searchSave) searchSave.disabled = false;
  }
}

/* ==== BEGIN per-user web search (2.12) — self-contained, safe to relocate ==== */
/* Populate the per-user Serper key block from GET /api/me/serper (all users). */
async function loadMySearch() {
  if (!mySearchStatus) return;
  try {
    const s = await api("/api/me/serper");
    if (mySerperKey) mySerperKey.value = "";
    const providers = [
      "Tavily: " + (s.tavily_configured ? "configured" : "not configured"),
      "Brave: " + (s.brave_configured ? "configured" : "not configured"),
      "Serper: " + (s.serper_configured ? "configured" : "not configured"),
      "DuckDuckGo: always available",
    ];
    const active = s.search_active ? s.search_active : "none";
    const mine = s.has_key
      ? "your Serper key set" + (s.key_hint ? " (…" + s.key_hint + ")" : "")
      : s.server_key_present
        ? "using the server Serper key"
        : "no Serper key";
    mySearchStatus.textContent =
      "Active provider: " + active + " · " + providers.join(" · ") + " · " + mine + ".";
  } catch (err) {
    if (err instanceof AuthError) return;
    mySearchStatus.textContent = "Web search: " + err.message;
  }
}

async function saveMySerper() {
  setFormError(mySerperError, "");
  const key = mySerperKey ? mySerperKey.value.trim() : "";
  if (!key) {
    setFormError(mySerperError, "Enter a Serper API key (or use Clear key).");
    return;
  }
  try {
    await api("/api/me/serper", {
      method: "PUT",
      headers: JSON_HEADERS,
      body: JSON.stringify({ api_key: key }),
    });
    toast("Serper key saved");
    await loadMySearch();
  } catch (err) {
    if (err instanceof AuthError) return;
    setFormError(mySerperError, err.message);
  }
}

async function clearMySerper() {
  if (!confirm("Clear your stored Serper API key?")) return;
  setFormError(mySerperError, "");
  try {
    await api("/api/me/serper", {
      method: "PUT",
      headers: JSON_HEADERS,
      body: JSON.stringify({ api_key: "" }),
    });
    toast("Serper key cleared");
    await loadMySearch();
  } catch (err) {
    if (err instanceof AuthError) return;
    setFormError(mySerperError, err.message);
  }
}
/* ==== END per-user web search ==== */

/* ==== BEGIN code-sandbox tools (2.6/2.7) — self-contained, safe to relocate ==== */
/* Populate the admin Code sandbox section from GET /api/settings. */
function applySandboxSettings(s) {
  if (!s) return;
  if (settingSandboxEnabled) settingSandboxEnabled.checked = s.sandbox_enabled !== false;
  if (sandboxStatus) {
    sandboxStatus.textContent = s.sandbox_available
      ? "Sandbox: available (Docker reachable)."
      : "Sandbox: unavailable — Docker is not reachable, or images/network are missing (run deploy/sandbox-setup.sh).";
  }
}

async function clearBraveKey() {
  if (!confirm("Clear the stored Brave API key?")) return;
  setFormError(searchError, "");
  try {
    const s = await api("/api/settings", {
      method: "PATCH",
      headers: JSON_HEADERS,
      body: JSON.stringify({ brave_key: "" }),
    });
    applyIntegrationSettings(s);
    toast("Brave key cleared");
  } catch (err) {
    if (err instanceof AuthError) return;
    toast(isForbidden(err) ? "Admin access required" : err.message);
  }
}

async function saveSandboxEnabled() {
  const value = settingSandboxEnabled.checked;
  try {
    const s = await api("/api/settings", {
      method: "PATCH",
      headers: JSON_HEADERS,
      body: JSON.stringify({ sandbox_enabled: value }),
    });
    applySandboxSettings(s);
    toast(value ? "Code sandbox enabled" : "Code sandbox disabled");
  } catch (err) {
    if (err instanceof AuthError) return;
    settingSandboxEnabled.checked = !value;
    toast(isForbidden(err) ? "Admin access required" : err.message);
  }
}
/* ==== END code-sandbox tools ==== */

/* ==== BEGIN agent mode — self-contained, safe to relocate ==== */
/* Admin toggle from GET /api/settings; the workspace list is per-user. */
function applyAgentSettings(s) {
  if (!s) return;
  /* /api/auth/me carries both switches for every user; /api/settings (admin)
     repeats them alongside the rest of the admin state. */
  if (typeof s.tools_enabled === "boolean") state.flags.toolsEnabled = s.tools_enabled;
  state.flags.agentEnabled = s.agent_enabled !== false;
  if (settingAgentEnabled) settingAgentEnabled.checked = state.flags.agentEnabled;
  if (agentStatus) {
    agentStatus.textContent = state.flags.agentEnabled
      ? "Agent mode is available to everyone on this server."
      : "Agent mode is off for everyone on this server.";
  }
  syncAgentChip();
}

async function saveAgentEnabled() {
  const value = settingAgentEnabled.checked;
  try {
    const s = await api("/api/settings", {
      method: "PATCH",
      headers: JSON_HEADERS,
      body: JSON.stringify({ agent_enabled: value }),
    });
    applyAgentSettings(s);
    toast(value ? "Agent mode enabled" : "Agent mode disabled");
  } catch (err) {
    if (err instanceof AuthError) return;
    settingAgentEnabled.checked = !value;
    toast(isForbidden(err) ? "Admin access required" : err.message);
  }
}

/* "2h ago" from a Unix-millisecond timestamp (workspace last use). */
function fmtAgentAge(ms) {
  if (typeof ms !== "number" || ms <= 0) return "";
  const mins = Math.max(0, Math.round((Date.now() - ms) / 60000));
  if (mins < 1) return "just now";
  if (mins < 60) return mins + "m ago";
  const hours = Math.floor(mins / 60);
  if (hours < 24) return hours + "h ago";
  return Math.floor(hours / 24) + "d ago";
}

async function loadAgentWorkspaces() {
  if (!agentWorkspaces) return;
  setFormError(agentWorkspacesError, "");
  try {
    const list = await api("/api/me/agent/workspaces");
    renderAgentWorkspaces(Array.isArray(list) ? list : []);
  } catch (err) {
    if (err instanceof AuthError) return;
    agentWorkspaces.innerHTML = "";
    agentWorkspacesEmpty.hidden = true;
    agentUsage.textContent = "";
    setFormError(agentWorkspacesError, err.message || "Could not load saved agent files.");
  }
}

function renderAgentWorkspaces(list) {
  agentWorkspaces.innerHTML = "";
  agentWorkspacesEmpty.hidden = list.length > 0;
  let total = 0;
  for (const w of list) {
    const bytes = typeof w.bytes === "number" && w.bytes > 0 ? w.bytes : 0;
    total += bytes;
    const li = el("li", "agent-workspace");
    const info = el("div", "agent-workspace-info");
    const title = el("span", "agent-workspace-title");
    title.textContent = w.title || "Untitled";
    title.title = title.textContent;
    const meta = el("span", "agent-workspace-meta");
    meta.textContent = [fmtBytes(bytes) || "0 B", fmtAgentAge(w.updated_at)]
      .filter(Boolean)
      .join(" · ");
    info.append(title, meta);
    const del = el("button", "user-action danger agent-workspace-delete");
    del.type = "button";
    del.textContent = "Delete";
    del.setAttribute("aria-label", "Delete saved agent files for " + title.textContent);
    del.addEventListener("click", () => deleteAgentWorkspace(w, del));
    li.append(info, del);
    agentWorkspaces.appendChild(li);
  }
  agentUsage.textContent =
    list.length === 0
      ? ""
      : "Total: " +
        fmtBytes(total) +
        " across " +
        list.length +
        " chat" +
        (list.length === 1 ? "" : "s") +
        ".";
}

async function deleteAgentWorkspace(w, btn) {
  const title = w.title || "this chat";
  if (!window.confirm('Delete saved agent files for "' + title + '"?')) return;
  btn.disabled = true;
  try {
    await api("/api/conversations/" + enc(w.conversation_id) + "/workspace", { method: "DELETE" });
    toast("Agent files deleted");
    await loadAgentWorkspaces();
  } catch (err) {
    btn.disabled = false;
    if (!(err instanceof AuthError)) toast(err.message);
  }
}
/* ==== END agent mode ==== */

async function saveToolsEnabled() {
  const value = settingToolsEnabled.checked;
  try {
    const s = await api("/api/settings", {
      method: "PATCH",
      headers: JSON_HEADERS,
      body: JSON.stringify({ tools_enabled: value }),
    });
    applyIntegrationSettings(s);
    toast(value ? "Tools enabled" : "Tools disabled");
  } catch (err) {
    if (err instanceof AuthError) return;
    settingToolsEnabled.checked = !value;
    toast(isForbidden(err) ? "Admin access required" : err.message);
  }
}

/* Image OCR (feature 2.5) — populate the admin OCR block from GET /api/settings. */
function applyOCRSettings(s) {
  if (!s) return;
  if (settingOcrEnabled) settingOcrEnabled.checked = s.ocr_enabled !== false;
  if (ocrStatus) {
    if (s.ocr_available === false) {
      ocrStatus.textContent = "OCR engine not configured on the server.";
    } else {
      ocrStatus.textContent = s.ocr_enabled === false
        ? "Image OCR is off."
        : "Image OCR is on.";
    }
  }
}

async function saveOcrEnabled() {
  const value = settingOcrEnabled.checked;
  try {
    const s = await api("/api/settings", {
      method: "PATCH",
      headers: JSON_HEADERS,
      body: JSON.stringify({ ocr_enabled: value }),
    });
    applyOCRSettings(s);
    toast(value ? "Image OCR enabled" : "Image OCR disabled");
  } catch (err) {
    if (err instanceof AuthError) return;
    settingOcrEnabled.checked = !value;
    toast(isForbidden(err) ? "Admin access required" : err.message);
  }
}

/* ===== BEGIN Usage & quotas (2.11) — self-contained, safe to relocate ===== */

/* Load the signed-in user's usage for the selected range. */
async function loadUsage() {
  if (!usageTotals) return;
  const range = usageRange ? usageRange.value : "30d";
  usageTotals.textContent = "Loading…";
  try {
    const data = await api("/api/me/usage?range=" + enc(range));
    renderUsage(data);
  } catch (err) {
    if (err instanceof AuthError) return;
    usageTotals.textContent = "Could not load usage.";
  }
}

function fmtTokens(n) {
  return typeof n === "number" ? n.toLocaleString() : "0";
}

function fmtCost(micros) {
  return "$" + ((typeof micros === "number" ? micros : 0) / 1e6).toFixed(4);
}

function renderUsage(data) {
  if (!usageTotals) return;
  const t = (data && data.totals) || {};
  usageTotals.textContent =
    fmtTokens(t.prompt_tokens) + " prompt · " +
    fmtTokens(t.completion_tokens) + " completion · " +
    fmtTokens(t.cached_tokens) + " cached · " +
    fmtCost(t.cost_micros) + " · " +
    fmtTokens(t.messages) + " replies";

  if (usageByModel) {
    usageByModel.innerHTML = "";
    const rows = Array.isArray(data && data.by_model) ? data.by_model : [];
    for (const m of rows) {
      const line = el("div", "usage-model-line");
      line.textContent =
        (m.model || "unknown") + " · " +
        fmtTokens((m.prompt_tokens || 0) + (m.completion_tokens || 0)) + " tokens · " +
        fmtCost(m.cost_micros);
      usageByModel.appendChild(line);
    }
  }

  if (usageQuotaStatus) {
    const q = (data && data.quota) || {};
    const parts = [];
    if (q.daily_token_limit > 0) {
      parts.push(
        "Daily tokens: " + fmtTokens(q.today_tokens) + " / " + fmtTokens(q.daily_token_limit) +
        (q.daily_exceeded ? " (limit reached)" : "")
      );
    }
    if (q.monthly_cost_limit > 0) {
      parts.push(
        "Monthly cost: " + fmtCost(q.month_cost_micros) + " / " + fmtCost(q.monthly_cost_limit) +
        (q.monthly_exceeded ? " (limit reached)" : "")
      );
    }
    usageQuotaStatus.textContent = parts.length ? parts.join(" · ") : "No quota limits set.";
  }
}

/* Populate the admin quota controls from GET /api/settings. */
function applyUsageSettings(s) {
  if (!s) return;
  if (settingDailyTokenLimit) {
    settingDailyTokenLimit.value = typeof s.daily_token_limit === "number" ? s.daily_token_limit : 0;
  }
  if (settingMonthlyCostLimit) {
    const micros = typeof s.monthly_cost_limit === "number" ? s.monthly_cost_limit : 0;
    settingMonthlyCostLimit.value = (micros / 1e6).toString();
  }
}

async function saveUsageLimits() {
  setFormError(usageError, "");
  const daily = parseInt(settingDailyTokenLimit ? settingDailyTokenLimit.value : "0", 10);
  const monthlyDollars = parseFloat(settingMonthlyCostLimit ? settingMonthlyCostLimit.value : "0");
  if (isNaN(daily) || daily < 0 || isNaN(monthlyDollars) || monthlyDollars < 0) {
    setFormError(usageError, "Limits must be 0 or a positive number.");
    return;
  }
  const body = {
    daily_token_limit: daily,
    monthly_cost_limit: Math.round(monthlyDollars * 1e6),
  };
  if (usageSave) usageSave.disabled = true;
  try {
    const s = await api("/api/settings", {
      method: "PATCH",
      headers: JSON_HEADERS,
      body: JSON.stringify(body),
    });
    applyUsageSettings(s);
    await loadUsage();
    toast("Quota limits saved");
  } catch (err) {
    if (err instanceof AuthError) return;
    if (isForbidden(err)) {
      toast("Admin access required");
      return;
    }
    setFormError(usageError, err.message);
  } finally {
    if (usageSave) usageSave.disabled = false;
  }
}

/* Admin: all users' usage for the selected range. */
async function loadAllUsersUsage() {
  if (!usageUsersList) return;
  const range = usageRange ? usageRange.value : "30d";
  try {
    const data = await api("/api/users/usage?range=" + enc(range));
    renderAllUsersUsage(data);
  } catch (err) {
    if (err instanceof AuthError) return;
    if (isForbidden(err)) {
      if (usageAdmin) usageAdmin.hidden = true;
      return;
    }
    toast(err.message);
  }
}

function renderAllUsersUsage(data) {
  if (!usageUsersList) return;
  usageUsersList.innerHTML = "";
  const users = Array.isArray(data && data.users) ? data.users : [];
  if (users.length === 0) {
    const empty = el("li", "nav-empty");
    empty.textContent = "No usage yet.";
    usageUsersList.appendChild(empty);
    return;
  }
  for (const u of users) {
    const li = el("li", "usage-user-item");
    const name = el("span", "usage-user-name");
    name.textContent = u.username || u.user_id || "unknown";
    const detail = el("span", "usage-user-detail");
    detail.textContent =
      fmtTokens((u.prompt_tokens || 0) + (u.completion_tokens || 0)) + " tokens · " +
      fmtCost(u.cost_micros) + " · " + fmtTokens(u.messages) + " replies";
    li.append(name, detail);
    usageUsersList.appendChild(li);
  }
}

/* ===== end Usage & quotas (2.11) ===== */

/* Voice / speech (features 3.5 / 3.6) — populate the admin Voice block. */
function applyVoiceSettings(s) {
  if (!s) return;
  if (settingSttEnabled) settingSttEnabled.checked = s.stt_enabled !== false;
  if (settingTtsEnabled) settingTtsEnabled.checked = s.tts_enabled !== false;
  if (settingSttUrl) settingSttUrl.value = s.stt_url || "";
  if (settingTtsUrl) settingTtsUrl.value = s.tts_url || "";
  if (settingTtsVoice) settingTtsVoice.value = s.tts_voice || "";
  if (voiceStatus) {
    const stt = s.stt_available ? "STT ready" : "STT not configured";
    const tts = s.tts_available ? "TTS ready" : "TTS not configured";
    const voice = s.tts_voice ? " · voice " + s.tts_voice : "";
    voiceStatus.textContent = stt + " · " + tts + voice;
  }
}

async function saveVoiceSettings() {
  setFormError(voiceError, "");
  const body = {
    stt_enabled: !!(settingSttEnabled && settingSttEnabled.checked),
    tts_enabled: !!(settingTtsEnabled && settingTtsEnabled.checked),
    stt_url: settingSttUrl ? settingSttUrl.value.trim() : "",
    tts_url: settingTtsUrl ? settingTtsUrl.value.trim() : "",
    tts_voice: settingTtsVoice ? settingTtsVoice.value.trim() : "",
  };
  if (voiceSave) voiceSave.disabled = true;
  try {
    const s = await api("/api/settings", {
      method: "PATCH",
      headers: JSON_HEADERS,
      body: JSON.stringify(body),
    });
    applyVoiceSettings(s);
    loadSpeechStatus();
    toast("Voice settings saved");
  } catch (err) {
    if (err instanceof AuthError) return;
    if (isForbidden(err)) {
      toast("Admin access required");
      return;
    }
    setFormError(voiceError, err.message);
  } finally {
    if (voiceSave) voiceSave.disabled = false;
  }
}

/* ===== end Voice / speech (3.5/3.6) ===== */

/* ===== Notifications for this device (6.6) — self-contained, safe to relocate =====
   The server never returns push endpoints (they are bearer credentials), so the
   id of this browser's subscription is remembered locally: that is what "turn
   off on this device" needs. */
const PUSH_RECORD_KEY = "myogchat.push";

function pushRecord() {
  try {
    const r = JSON.parse(lsGet(PUSH_RECORD_KEY, "null"));
    return r && r.id && r.endpoint ? r : null;
  } catch {
    return null;
  }
}

/* base64url both ways: Web Push keys are raw bytes, the API speaks base64url. */
function b64UrlEncode(buf) {
  let s = "";
  for (const b of new Uint8Array(buf)) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function b64UrlDecode(text) {
  const b64 = String(text || "").replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(b64 + "=".repeat((4 - (b64.length % 4)) % 4));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

function pushApiReady() {
  return (
    "Notification" in window && "serviceWorker" in navigator && "PushManager" in window
  );
}

/* This browser's push subscription, or null. Best effort: a browser without
   push support simply has none. */
async function currentPushSubscription() {
  if (!pushApiReady()) return null;
  try {
    const reg = await navigator.serviceWorker.getRegistration();
    return reg ? await reg.pushManager.getSubscription() : null;
  } catch {
    return null;
  }
}

/* Why notifications cannot be switched on here, or "" when they can. Ordered
   from the things the user cannot fix to the ones they can. */
function pushBlockedReason(s) {
  if (!window.isSecureContext) return "Notifications need HTTPS (or localhost).";
  if (!pushApiReady()) return "This browser cannot show notifications.";
  if (s && !s.enabled) return "Notifications are turned off on this server.";
  if (s && !s.supported) return "Notifications are not configured on this server yet.";
  if (Notification.permission === "denied") {
    return "Notifications are blocked for this site — allow them in your browser's site settings, then reload.";
  }
  return "";
}

function isAppleMobile() {
  return /iP(hone|ad|od)/.test(navigator.userAgent);
}

async function loadNotifications() {
  const s = await api("/api/me/notifications");
  state.notifications = s;
  state.pushSub = await currentPushSubscription();
  renderNotifications();
}

/* One state line, plus exactly the buttons that state allows. */
function renderNotifications() {
  const s = state.notifications;
  const rec = pushRecord();
  const on = !!(
    rec &&
    s &&
    s.subscriptions > 0 &&
    state.pushSub &&
    state.pushSub.endpoint === rec.endpoint
  );
  const blocked = pushBlockedReason(s);
  const devices = s && s.subscriptions > 0 ? s.subscriptions : 0;

  notifError.hidden = true;
  // iOS only delivers Web Push to the installed home-screen app, so say it
  // there rather than letting the button fail.
  notifNote.hidden = !isAppleMobile();
  notifNote.textContent =
    "On iPhone and iPad, add this app to your home screen first — iOS only delivers notifications to the installed app.";

  let status;
  if (!s) status = "Notifications: loading…";
  else if (blocked) status = blocked;
  else if (on) {
    status =
      "Notifications on for this device" +
      (devices > 1 ? " (" + devices + " devices in total)." : ".");
  } else if (devices > 0) {
    status =
      "Notifications are on for " +
      devices +
      (devices === 1 ? " other device" : " other devices") +
      " — turn them on here too?";
  } else {
    status = "Notifications are off on this device.";
  }
  notifStatus.textContent = status;

  notifEnable.hidden = !!blocked || on || !s;
  notifDisable.hidden = !(on || (rec && rec.id && state.pushSub));
  notifTest.hidden = devices === 0;
}

async function enableNotifications() {
  notifError.hidden = true;
  notifEnable.disabled = true;
  try {
    const s = state.notifications || (await api("/api/me/notifications"));
    if (!s.supported || !s.public_key) {
      throw new Error("Notifications are not configured on this server yet.");
    }
    const permission = await Notification.requestPermission();
    if (permission !== "granted") {
      // Re-render first: a denial hides the button and the status line says
      // what to do about it, so nothing is left looking broken.
      renderNotifications();
      if (permission !== "denied") throw new Error("Permission was not granted — try again.");
      return;
    }
    const reg = await navigator.serviceWorker.ready;
    const sub = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: b64UrlDecode(s.public_key),
    });
    const saved = await api("/api/me/push/subscribe", {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({
        endpoint: sub.endpoint,
        p256dh: b64UrlEncode(sub.getKey("p256dh")),
        auth: b64UrlEncode(sub.getKey("auth")),
        user_agent: navigator.userAgent,
      }),
    });
    lsSet(
      PUSH_RECORD_KEY,
      JSON.stringify({ id: saved && saved.id ? saved.id : "", endpoint: sub.endpoint })
    );
    state.pushSub = sub;
    await loadNotifications();
    toast("Notifications on for this device");
  } catch (err) {
    if (err instanceof AuthError) return;
    notifError.textContent = err.message || "Could not enable notifications";
    notifError.hidden = false;
  } finally {
    notifEnable.disabled = false;
  }
}

async function disableNotifications() {
  notifError.hidden = true;
  notifDisable.disabled = true;
  try {
    const rec = pushRecord();
    if (state.pushSub) await state.pushSub.unsubscribe();
    if (rec && rec.id) {
      await api("/api/me/push/" + enc(rec.id), { method: "DELETE" });
    }
    lsSet(PUSH_RECORD_KEY, "");
    state.pushSub = null;
    await loadNotifications();
    toast("Notifications off for this device");
  } catch (err) {
    if (err instanceof AuthError) return;
    /* The browser side may already be gone; say what did happen rather than
       leaving a button that looks stuck. */
    notifError.textContent = err.message || "Could not turn notifications off";
    notifError.hidden = false;
  } finally {
    notifDisable.disabled = false;
  }
}

async function sendTestNotification() {
  notifError.hidden = true;
  notifTest.disabled = true;
  try {
    const out = await api("/api/me/push/test", { method: "POST" });
    const sent = (out && out.sent) || 0;
    const failed = (out && out.failed) || 0;
    if (sent === 0 && failed === 0) toast("No devices are subscribed yet");
    else if (failed > 0) toast("Test sent to " + sent + ", failed for " + failed);
    else toast("Test notification sent");
  } catch (err) {
    if (err instanceof AuthError) return;
    notifError.textContent = err.message || "Could not send a test";
    notifError.hidden = false;
  } finally {
    notifTest.disabled = false;
  }
}

/* ===== end Notifications (6.6) ===== */

/* ===== About you: per-user global memory (6.8) — self-contained, safe to relocate =====
   Written only by its owner, injected into the system prompt of every chat. */
function syncMemoryCount() {
  const n = [...memoryText.value].length;
  memoryCount.textContent = n + " / 8000";
  memoryCount.classList.toggle("over", n > 8000);
}

async function loadMemory() {
  memoryError.hidden = true;
  memoryStatus.hidden = true;
  try {
    const m = await api("/api/me/memory");
    memoryText.value = (m && typeof m.memory === "string" && m.memory) || "";
    syncMemoryCount();
  } catch (err) {
    if (err instanceof AuthError) return;
    memoryError.textContent = err.message || "Could not load your notes";
    memoryError.hidden = false;
  }
}

async function saveMemory() {
  memoryError.hidden = true;
  memoryError.textContent = "";
  memoryStatus.hidden = true;
  memorySave.disabled = true;
  try {
    const m = await api("/api/me/memory", {
      method: "PUT",
      headers: JSON_HEADERS,
      body: JSON.stringify({ memory: memoryText.value }),
    });
    memoryText.value = (m && typeof m.memory === "string" && m.memory) || "";
    syncMemoryCount();
    if (state.user) state.user.memory_set = memoryText.value.trim() !== "";
    memoryStatus.textContent = memoryText.value.trim()
      ? "Saved — added to every chat from now on."
      : "Cleared — nothing is added to your chats any more.";
    memoryStatus.hidden = false;
  } catch (err) {
    if (err instanceof AuthError) return;
    memoryError.textContent = err.message || "Could not save your notes";
    memoryError.hidden = false;
  } finally {
    memorySave.disabled = false;
  }
}

async function clearMemory() {
  if (!memoryText.value.trim()) {
    memoryText.focus();
    return;
  }
  if (!confirm("Clear the notes the assistant knows about you?")) return;
  memoryText.value = "";
  await saveMemory();
}

/* ===== end About you (6.8) ===== */

/* ==== BEGIN email (read-only IMAP, feature 3.2 / multi-mailbox 5.11) — self-contained, safe to relocate ==== */
/* Load the caller's mailboxes (per-user, not admin-gated). */
async function loadMail() {
  try {
    const m = await api("/api/me/mail/accounts");
    state.mail = m || { accounts: [], presets: [], max_accounts: 10 };
    populateEmailProviders(state.mail.presets);
    renderMailAccounts();
  } catch (err) {
    if (err instanceof AuthError) return;
    if (!isForbidden(err)) toast(err.message);
  }
}

function populateEmailProviders(presets) {
  if (!emailProvider) return;
  const list = Array.isArray(presets) && presets.length ? presets : state.mail.presets || [];
  // Rebuild only when the option set changes, so the current selection is kept.
  if (emailProvider.options.length === list.length) return;
  const current = emailProvider.value;
  emailProvider.innerHTML = "";
  list.forEach((p) => {
    const opt = document.createElement("option");
    opt.value = p.id;
    opt.textContent = p.name || p.id;
    opt.dataset.host = p.host || "";
    opt.dataset.port = p.port ? String(p.port) : "";
    emailProvider.appendChild(opt);
  });
  if (current) emailProvider.value = current;
}

function providerLabel(id) {
  const opt = emailProvider
    ? Array.from(emailProvider.options).find((o) => o.value === id)
    : null;
  return opt ? opt.textContent : id || "";
}

function updateEmailCustomFields() {
  const custom = emailProvider && emailProvider.value === "custom";
  if (emailHostField) emailHostField.hidden = !custom;
  if (emailPortField) emailPortField.hidden = !custom;
}

/* Render the accounts list with per-account actions (5.11). */
function renderMailAccounts() {
  const accounts = (state.mail && state.mail.accounts) || [];
  if (emailStatus) {
    emailStatus.textContent = accounts.length
      ? accounts.length + " mailbox(es) connected."
      : "No mailboxes connected.";
  }
  if (!emailAccountsList) return;
  emailAccountsList.innerHTML = "";
  accounts.forEach((a) => {
    const row = el("div", "email-account");
    const info = el("div", "email-account-info");
    const title = el("div", "email-account-title");
    title.textContent = (a.label || a.email || "Mailbox") + (a.is_default ? " · default" : "");
    const meta = el("div", "email-account-meta");
    const bits = [a.email || "", providerLabel(a.provider) || a.provider || ""];
    if (!a.enabled) bits.push("tools off");
    meta.textContent = bits.filter(Boolean).join(" · ");
    info.append(title, meta);

    const actions = el("div", "email-account-actions");
    actions.append(
      emailActionButton("Edit", () => editMailAccount(a.id)),
      emailActionButton("Test", () => testMailAccount(a.id)),
    );
    if (!a.is_default) {
      actions.append(emailActionButton("Make default", () => setMailDefault(a.id)));
    }
    actions.append(
      emailActionButton(a.enabled ? "Disable" : "Enable", () => toggleMailAccount(a.id, !a.enabled)),
      emailActionButton("Remove", () => removeMailAccount(a.id)),
    );
    row.append(info, actions);
    emailAccountsList.appendChild(row);
  });
}

function emailActionButton(text, onClick) {
  const b = el("button", "btn btn-ghost email-account-btn");
  b.type = "button";
  b.textContent = text;
  b.addEventListener("click", onClick);
  return b;
}

function findMailAccount(id) {
  return ((state.mail && state.mail.accounts) || []).find((a) => a.id === id) || null;
}

/* Fill the form from the first account (convenience) or clear it. */
function resetMailForm() {
  if (!emailForm) return;
  emailForm.reset();
  if (emailAccountId) emailAccountId.value = "";
  if (emailLabel) emailLabel.value = "";
  if (emailSave) emailSave.textContent = "Add mailbox";
  if (emailCancel) emailCancel.hidden = true;
  updateEmailCustomFields();
}

function editMailAccount(id) {
  const a = findMailAccount(id);
  if (!a || !emailForm) return;
  if (emailAccountId) emailAccountId.value = a.id;
  if (emailLabel) emailLabel.value = a.label || "";
  emailAddress.value = a.email || "";
  if (a.provider) emailProvider.value = a.provider;
  if (emailHost) emailHost.value = a.imap_host || "";
  if (emailPort) emailPort.value = a.imap_port ? String(a.imap_port) : "";
  emailPassword.value = "";
  if (emailSave) emailSave.textContent = "Save changes";
  if (emailCancel) emailCancel.hidden = false;
  updateEmailCustomFields();
  setFormError(emailError, "");
  emailForm.scrollIntoView({ block: "nearest" });
}

function emailPayload() {
  return {
    label: emailLabel ? emailLabel.value.trim() : "",
    provider: emailProvider ? emailProvider.value : "custom",
    email: emailAddress ? emailAddress.value.trim() : "",
    password: emailPassword ? emailPassword.value : "",
    imap_host: emailHost ? emailHost.value.trim() : "",
    imap_port: emailPort && emailPort.value ? parseInt(emailPort.value, 10) : 0,
  };
}

async function saveMail(e) {
  if (e) e.preventDefault();
  setFormError(emailError, "");
  const payload = emailPayload();
  const editingID = emailAccountId ? emailAccountId.value : "";
  if (!payload.email) {
    setFormError(emailError, "Enter the mailbox email address.");
    return;
  }
  if (!editingID && !payload.password) {
    setFormError(emailError, "Enter the app-specific password.");
    return;
  }
  const btn = emailSave || emailForm.querySelector('button[type="submit"]');
  const original = btn.textContent;
  btn.disabled = true;
  btn.textContent = "Testing…";
  try {
    if (editingID) {
      await api("/api/me/mail/accounts/" + encodeURIComponent(editingID), {
        method: "PATCH",
        headers: JSON_HEADERS,
        body: JSON.stringify(payload),
      });
      toast("Mailbox updated");
    } else {
      await api("/api/me/mail/accounts", {
        method: "POST",
        headers: JSON_HEADERS,
        body: JSON.stringify(payload),
      });
      toast("Mailbox connected");
    }
    resetMailForm();
    await loadMail();
  } catch (err) {
    if (err instanceof AuthError) return;
    setFormError(emailError, err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = original;
  }
}

async function testMail() {
  setFormError(emailError, "");
  const editingID = emailAccountId ? emailAccountId.value : "";
  emailTest.disabled = true;
  emailTest.textContent = "Testing…";
  try {
    if (editingID) {
      await api("/api/me/mail/accounts/" + encodeURIComponent(editingID) + "/test", {
        method: "POST",
      });
    } else {
      const payload = emailPayload();
      if (!payload.email || !payload.password) {
        setFormError(emailError, "Enter the email address and app-specific password.");
        return;
      }
      await api("/api/me/mail/test", {
        method: "POST",
        headers: JSON_HEADERS,
        body: JSON.stringify(payload),
      });
    }
    toast("Connection OK");
  } catch (err) {
    if (err instanceof AuthError) return;
    setFormError(emailError, err.message);
  } finally {
    emailTest.disabled = false;
    emailTest.textContent = "Test connection";
  }
}

async function testMailAccount(id) {
  try {
    await api("/api/me/mail/accounts/" + encodeURIComponent(id) + "/test", { method: "POST" });
    toast("Connection OK");
  } catch (err) {
    if (err instanceof AuthError) return;
    toast(isForbidden(err) ? "Not allowed" : err.message);
  }
}

async function setMailDefault(id) {
  try {
    await api("/api/me/mail/accounts/" + encodeURIComponent(id), {
      method: "PATCH",
      headers: JSON_HEADERS,
      body: JSON.stringify({ is_default: true }),
    });
    toast("Default mailbox updated");
    await loadMail();
  } catch (err) {
    if (err instanceof AuthError) return;
    toast(isForbidden(err) ? "Not allowed" : err.message);
  }
}

async function toggleMailAccount(id, enabled) {
  try {
    await api("/api/me/mail/accounts/" + encodeURIComponent(id), {
      method: "PATCH",
      headers: JSON_HEADERS,
      body: JSON.stringify({ enabled: enabled }),
    });
    toast(enabled ? "Email tools enabled" : "Email tools disabled");
    await loadMail();
  } catch (err) {
    if (err instanceof AuthError) return;
    toast(isForbidden(err) ? "Not allowed" : err.message);
  }
}

async function removeMailAccount(id) {
  if (!confirm("Disconnect this mailbox and delete its stored password?")) return;
  try {
    await api("/api/me/mail/accounts/" + encodeURIComponent(id), { method: "DELETE" });
    if (emailAccountId && emailAccountId.value === id) resetMailForm();
    toast("Mailbox disconnected");
    await loadMail();
  } catch (err) {
    if (err instanceof AuthError) return;
    toast(isForbidden(err) ? "Not allowed" : err.message);
  }
}
/* ==== END email ==== */

/* ==== BEGIN per-user Linkwarden (2.8) — self-contained, safe to relocate ==== */
/* Populate the per-user Linkwarden block from GET /api/me/linkwarden (all users). */
async function loadMyLinkwarden() {
  if (!linkwardenStatus) return;
  try {
    const s = await api("/api/me/linkwarden");
    if (linkwardenUrl) linkwardenUrl.value = s.url || "";
    if (linkwardenToken) linkwardenToken.value = "";
    linkwardenStatus.textContent = s.configured
      ? "Configured" + (s.token_hint ? " (token …" + s.token_hint + ")" : "") + "."
      : "Not configured.";
  } catch (err) {
    if (err instanceof AuthError) return;
    linkwardenStatus.textContent = "Linkwarden: " + err.message;
  }
}

async function saveLinkwarden(e) {
  if (e) e.preventDefault();
  setFormError(linkwardenError, "");
  const url = linkwardenUrl.value.trim();
  const token = linkwardenToken.value.trim();
  if (!url) {
    setFormError(linkwardenError, "Enter the Linkwarden instance URL.");
    return;
  }
  const body = { url };
  // Only send the token when provided so saving the URL keeps the stored one.
  if (token) body.token = token;
  const btn = linkwardenForm.querySelector('button[type="submit"]');
  if (btn) btn.disabled = true;
  try {
    await api("/api/me/linkwarden", {
      method: "PUT",
      headers: JSON_HEADERS,
      body: JSON.stringify(body),
    });
    toast("Linkwarden saved");
    await loadMyLinkwarden();
  } catch (err) {
    if (err instanceof AuthError) return;
    setFormError(linkwardenError, err.message);
  } finally {
    if (btn) btn.disabled = false;
  }
}

async function clearLinkwarden() {
  if (!confirm("Disconnect Linkwarden and clear your stored URL and token?")) return;
  setFormError(linkwardenError, "");
  try {
    await api("/api/me/linkwarden", { method: "DELETE" });
    toast("Linkwarden disconnected");
    await loadMyLinkwarden();
  } catch (err) {
    if (err instanceof AuthError) return;
    setFormError(linkwardenError, err.message);
  }
}
/* ==== END per-user Linkwarden ==== */

/* ===== Image generation (feature 3.1) — self-contained settings block ===== */
/* Populate the admin Image generation block from GET /api/settings. */
function applyImagegenSettings(s) {
  if (!s) return;
  if (imagegenUrl) imagegenUrl.value = s.imagegen_url || "";
  if (imagegenToken) imagegenToken.value = "";
  if (imagegenStatus) {
    if (!s.imagegen_configured) {
      imagegenStatus.textContent = "Not configured.";
    } else if (s.imagegen_available) {
      imagegenStatus.textContent =
        "Configured and online." +
        (s.imagegen_token_hint ? " (token …" + s.imagegen_token_hint + ")" : "");
    } else {
      imagegenStatus.textContent = "Configured, but the backend is unreachable.";
    }
  }
}

async function saveImagegen() {
  setFormError(imagegenError, "");
  const url = imagegenUrl ? imagegenUrl.value.trim() : "";
  if (!url) {
    setFormError(imagegenError, "Enter the ComfyUI URL.");
    return;
  }
  const body = { imagegen_url: url };
  // Only send the token when provided so saving the URL keeps the stored one.
  const token = imagegenToken ? imagegenToken.value.trim() : "";
  if (token) body.imagegen_token = token;
  if (imagegenSave) imagegenSave.disabled = true;
  try {
    const s = await api("/api/settings", {
      method: "PATCH",
      headers: JSON_HEADERS,
      body: JSON.stringify(body),
    });
    applyImagegenSettings(s);
    toast("Image generation saved");
  } catch (err) {
    if (err instanceof AuthError) return;
    if (isForbidden(err)) {
      toast("Admin access required");
      return;
    }
    setFormError(imagegenError, err.message);
  } finally {
    if (imagegenSave) imagegenSave.disabled = false;
  }
}

async function clearImagegen() {
  if (!confirm("Clear the image generation URL and token?")) return;
  setFormError(imagegenError, "");
  try {
    const s = await api("/api/settings", {
      method: "PATCH",
      headers: JSON_HEADERS,
      body: JSON.stringify({ imagegen_url: "", imagegen_token: "" }),
    });
    applyImagegenSettings(s);
    toast("Image generation cleared");
  } catch (err) {
    if (err instanceof AuthError) return;
    toast(isForbidden(err) ? "Admin access required" : err.message);
  }
}
/* ===== end image generation settings ===== */

/* Users section header "Users (N pending)" + optional gear badge. */
function setPendingCount(n) {
  state.pendingUsers = n;
  const pending = n > 0;
  if (usersTitle) usersTitle.textContent = pending ? "Users (" + n + " pending)" : "Users";
  settingsPendingBadge.hidden = !pending;
  settingsPendingBadge.textContent = String(n);
  settingsBtn.title = pending ? pending + " user(s) awaiting approval" : "Settings";
}

async function saveRegistrationSetting() {
  const value = settingAllowRegistration.checked;
  try {
    const s = await api("/api/settings", {
      method: "PATCH",
      headers: JSON_HEADERS,
      body: JSON.stringify({ allow_registration: value }),
    });
    const now = !!(s && s.allow_registration);
    settingAllowRegistration.checked = now;
    state.registrationOpen = now;
    setPendingCount(s && typeof s.pending_users === "number" ? s.pending_users : state.pendingUsers);
    toast(now ? "Registrations open" : "Registrations closed");
  } catch (err) {
    if (err instanceof AuthError) return;
    settingAllowRegistration.checked = !value;
    toast(isForbidden(err) ? "Admin access required" : err.message);
  }
}

/* ============================== OpenCode Go key (BYOK, §2.1) ============================== */

async function loadKeyStatus() {
  try {
    const k = await api("/api/me/key");
    keyRemove.hidden = !(k && k.has_key);
    if (k && k.has_key) {
      keyStatus.textContent = "Using your own key" + (k.key_hint ? " (…" + k.key_hint + ")" : "");
    } else if (k && k.using_group_key) {
      const who = k.group_name ? k.group_name + "'s" : "your group's";
      keyStatus.textContent = "Using " + who + " shared key.";
    } else if (k && k.using_shared_key) {
      keyStatus.textContent = "Using the shared server key.";
    } else if (k && k.server_key_present && !k.shared_key_available) {
      keyStatus.textContent = "No key set. The server key exists but sharing is off — add your own key.";
    } else {
      keyStatus.textContent = "No key set. Add your OpenCode Go key to start chatting.";
    }
  } catch (err) {
    if (err instanceof AuthError) return;
    keyStatus.textContent = "Could not load key status.";
  }
}

function showKeyError(msg) {
  keyError.textContent = msg;
  keyError.hidden = false;
}

async function saveKey(e) {
  if (e) e.preventDefault();
  const value = keyInput.value.trim();
  if (!value) {
    showKeyError("Enter a key, or use Remove.");
    return;
  }
  keyError.hidden = true;
  const btn = keyForm.querySelector('button[type="submit"]');
  btn.disabled = true;
  btn.textContent = "Checking…";
  try {
    await api("/api/me/key", {
      method: "PUT",
      headers: JSON_HEADERS,
      body: JSON.stringify({ api_key: value }),
    });
    keyInput.value = "";
    await loadKeyStatus();
    toast("Key saved");
  } catch (err) {
    if (err instanceof AuthError) return;
    showKeyError(err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = "Save key";
  }
}

async function removeKey() {
  if (!confirm("Remove your stored key? Chats will use the shared key if available.")) return;
  try {
    await api("/api/me/key", {
      method: "PUT",
      headers: JSON_HEADERS,
      body: JSON.stringify({ api_key: "" }),
    });
    await loadKeyStatus();
    toast("Key removed");
  } catch (err) {
    if (err instanceof AuthError) return;
    toast(err.message);
  }
}

async function saveShareServerKey() {
  const value = settingShareServerKey.checked;
  try {
    const s = await api("/api/settings", {
      method: "PATCH",
      headers: JSON_HEADERS,
      body: JSON.stringify({ share_server_key: value }),
    });
    settingShareServerKey.checked = !!(s && s.share_server_key);
    await loadKeyStatus();
    toast(value ? "Server key shared with users" : "Server key not shared");
  } catch (err) {
    if (err instanceof AuthError) return;
    settingShareServerKey.checked = !value;
    toast(isForbidden(err) ? "Admin access required" : err.message);
  }
}

/* ============================== Custom providers (per-user) ============================== */

async function loadProviders() {
  try {
    const r = await api("/api/me/providers");
    state.providers = r && Array.isArray(r.providers) ? r.providers : [];
    renderProviders();
  } catch (err) {
    if (err instanceof AuthError) return;
    toast(err.message || "Could not load providers");
  }
}

function renderProviders() {
  providersList.textContent = "";
  providersEmpty.hidden = state.providers.length !== 0;
  for (const p of state.providers) providersList.appendChild(buildProviderRow(p));
}

function buildProviderRow(p) {
  const li = el("li", "provider-item");
  const n = (p.models || []).length;

  const head = el("div", "provider-head");
  const name = el("span", "provider-name");
  name.textContent = p.name;
  const count = el("span", "badge");
  count.textContent = n === 0 ? "no models" : n + (n === 1 ? " model" : " models");
  head.append(name, count);
  li.appendChild(head);

  const url = el("p", "provider-url");
  url.textContent = p.base_url;
  li.appendChild(url);

  const status = el("p", "provider-status");
  if (!p.has_key) {
    status.textContent = "No API key stored.";
  } else if (n === 0) {
    status.textContent = "Key stored — no models loaded yet. Refresh models to fetch them.";
  } else {
    status.textContent = "Models listed by the provider; a wrong key shows its error on your first message.";
  }
  li.appendChild(status);

  const actions = el("div", "provider-actions");
  const edit = el("button", "user-action");
  edit.type = "button";
  edit.textContent = "Edit";
  edit.setAttribute("aria-label", "Edit " + p.name);
  edit.addEventListener("click", () => openProviderForm(p));
  const refresh = el("button", "user-action");
  refresh.type = "button";
  refresh.textContent = "Refresh models";
  refresh.setAttribute("aria-label", "Refresh models for " + p.name);
  refresh.addEventListener("click", () => refreshProviderModels(p, status, refresh));
  const del = el("button", "user-action danger");
  del.type = "button";
  del.textContent = "Delete";
  del.setAttribute("aria-label", "Delete " + p.name);
  del.addEventListener("click", () => deleteProvider(p));
  actions.append(edit, refresh, del);
  li.appendChild(actions);
  return li;
}

/* Null when the form is adding a provider; the provider id when editing one. */
let editingProviderId = null;

function openProviderForm(p) {
  providerForm.reset();
  setFormError(providerError, "");
  editingProviderId = p ? p.id : null;
  providerName.value = p ? p.name : "";
  providerBaseUrl.value = p ? p.base_url : "";
  providerKey.value = "";
  providerKey.required = !p;
  providerKey.placeholder = p ? "Leave blank to keep the current key" : "nvapi-…";
  providerForm.querySelector('button[type="submit"]').textContent = p ? "Save changes" : "Save";
  providerForm.hidden = false;
  providerAddToggle.hidden = true;
  providerName.focus();
}

function closeProviderForm() {
  providerForm.reset();
  setFormError(providerError, "");
  editingProviderId = null;
  providerKey.required = true;
  providerKey.placeholder = "nvapi-…";
  providerForm.querySelector('button[type="submit"]').textContent = "Save";
  providerForm.hidden = true;
  providerAddToggle.hidden = false;
  providerAddToggle.focus();
}

/* Re-read /api/models after a provider change, keeping the current selection. */
async function reloadModels() {
  const prev = modelSelect.value;
  const models = await api("/api/models");
  if (!Array.isArray(models) || models.length === 0) return;
  state.models = models;
  renderModelSelect();
  modelSelect.value = modelById(prev) ? prev : models[0].id;
  updateEffortVisibility();
}

async function saveProvider(e) {
  if (e) e.preventDefault();
  setFormError(providerError, "");
  const name = providerName.value.trim();
  const baseUrl = providerBaseUrl.value.trim();
  const key = providerKey.value.trim();
  const original = editingProviderId ? state.providers.find((x) => x.id === editingProviderId) : null;
  if (!name || !baseUrl || (!key && !original)) {
    setFormError(
      providerError,
      original
        ? "Name and base URL are required; leave the key blank to keep the current one."
        : "Name, base URL and API key are all required."
    );
    return;
  }
  // A blank key is never sent: omitting the field is how "keep the stored key"
  // is expressed, and an empty string would be rejected.
  const body = original ? {} : { name: name.slice(0, 120), base_url: baseUrl, api_key: key };
  if (original) {
    if (name !== original.name) body.name = name.slice(0, 120);
    if (baseUrl !== original.base_url) body.base_url = baseUrl;
    if (key) body.api_key = key;
    if (Object.keys(body).length === 0) {
      setFormError(providerError, "Nothing to save — change the name, base URL or key first.");
      return;
    }
  }
  const btn = providerForm.querySelector('button[type="submit"]');
  btn.disabled = true;
  btn.textContent = "Saving…";
  try {
    if (original) {
      const updated = await api("/api/me/providers/" + enc(original.id), {
        method: "PATCH",
        headers: JSON_HEADERS,
        body: JSON.stringify(body),
      });
      const i = state.providers.findIndex((x) => x.id === updated.id);
      if (i >= 0) state.providers[i] = updated;
      closeProviderForm();
      renderProviders();
      await reloadModels().catch(() => {});
      toast("Provider updated");
      return;
    }
    const created = await api("/api/me/providers", {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({ name: name.slice(0, 120), base_url: baseUrl, api_key: key }),
    });
    state.providers.unshift(created);
    closeProviderForm();
    renderProviders();
    await reloadModels().catch(() => {});
    toast("Provider added — refresh models to list them");
  } catch (err) {
    if (err instanceof AuthError) return;
    setFormError(providerError, err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = original ? "Save changes" : "Save";
  }
}

async function refreshProviderModels(p, statusEl, btn) {
  statusEl.classList.remove("provider-status-error");
  statusEl.removeAttribute("role");
  statusEl.textContent = "Fetching models…";
  btn.disabled = true;
  try {
    const r = await api("/api/me/providers/" + enc(p.id) + "/models", { method: "POST" });
    p.models = r && Array.isArray(r.models) ? r.models : [];
    await reloadModels();
    renderProviders();
    toast("Models refreshed — " + p.models.length + " found");
  } catch (err) {
    if (err instanceof AuthError) return;
    statusEl.textContent = err.message;
    statusEl.classList.add("provider-status-error");
    statusEl.setAttribute("role", "alert");
  } finally {
    btn.disabled = false;
  }
}

async function deleteProvider(p) {
  if (!confirm('Delete provider "' + p.name + '"? Its models disappear from the picker.')) return;
  try {
    await api("/api/me/providers/" + enc(p.id), { method: "DELETE" });
    state.providers = state.providers.filter((x) => x.id !== p.id);
    renderProviders();
    await reloadModels().catch(() => {});
    toast("Provider deleted");
  } catch (err) {
    if (err instanceof AuthError) return;
    toast(err.message);
  }
}

/* ============================== Calendar (feature 3.3) ============================== */

/* Default CalDAV endpoints per provider preset; discovery refines them. */
const CALENDAR_ENDPOINTS = {
  apple: "https://caldav.icloud.com",
  zoho: "https://calendar.zoho.com",
  custom: "",
};

function updateCalendarFieldVisibility() {
  /* A Google account has no CalDAV/ICS form: hide the type switch entirely. */
  const kind = calendarGoogleConnected ? "google" : calendarKind ? calendarKind.value : "caldav";
  calendarCaldavFields.hidden = kind !== "caldav";
  calendarICSFields.hidden = kind !== "ics";
  calendarTypeField.hidden = kind === "google";
}

function applyCalendarProviderPreset() {
  const preset = CALENDAR_ENDPOINTS[calendarProvider.value];
  if (preset && !calendarEndpoint.value.trim()) calendarEndpoint.value = preset;
}

function showCalendarError(msg) {
  calendarError.textContent = msg;
  calendarError.hidden = false;
}

/* Last confirmed default calendar, so a failed PATCH can revert the select. */
let calendarDefaultValue = "";

/* Google Calendar state: whether the server has an OAuth client, and whether
   the connected account is Google (which has no CalDAV/ICS form). */
let calendarGoogleAvailable = false;
let calendarGoogleConnected = false;

function hideCalendarDefaultNote() {
  calendarDefaultHint.hidden = true;
  calendarDefaultRetry.hidden = true;
}

function showCalendarDefaultNote(msg, showRetry) {
  calendarDefaultHint.textContent = msg;
  calendarDefaultHint.hidden = false;
  calendarDefaultRetry.hidden = !showRetry;
}

/* Fill the picker from {default, calendars:[{id,name,writable}]}. */
function renderCalendarDefaultOptions(calendars, current) {
  const list = Array.isArray(calendars) ? calendars : [];
  if (!list.length) {
    calendarDefaultField.hidden = true;
    showCalendarDefaultNote("This account returned no calendars.", false);
    return;
  }
  const prev = calendarDefaultValue;
  calendarDefaultSelect.innerHTML = "";
  list.forEach((c) => {
    const opt = document.createElement("option");
    opt.value = c.id;
    opt.textContent = c.name || c.id;
    calendarDefaultSelect.appendChild(opt);
  });
  const wanted = current || prev;
  calendarDefaultSelect.value = list.some((c) => c.id === wanted) ? wanted : list[0].id;
  calendarDefaultValue = calendarDefaultSelect.value;
  calendarDefaultSelect.disabled = false;
  calendarDefaultField.hidden = false;
  hideCalendarDefaultNote();
}

/* Fetch the account's calendars for the picker (CalDAV and Google; ICS is one feed). */
async function loadCalendarCalendars() {
  if (!calendarDefault) return;
  calendarDefaultField.hidden = true;
  calendarDefaultSelect.disabled = true;
  showCalendarDefaultNote("Loading calendars…", false);
  try {
    const data = await api("/api/me/calendar/calendars");
    if (!data || !data.connected) {
      calendarDefault.hidden = true;
      return;
    }
    renderCalendarDefaultOptions(data.calendars, data.default);
  } catch (err) {
    if (err instanceof AuthError) {
      calendarDefault.hidden = true;
      return;
    }
    showCalendarDefaultNote(err.message, true);
  }
}

/* Change the default calendar in place — no credential re-entry (§3.3). */
async function saveCalendarDefault() {
  const previous = calendarDefaultValue;
  const next = calendarDefaultSelect.value;
  if (!next || next === previous) return;
  calendarDefaultSelect.disabled = true;
  hideCalendarDefaultNote();
  try {
    const s = await api("/api/me/calendar", {
      method: "PATCH",
      headers: JSON_HEADERS,
      body: JSON.stringify({ calendar_id: next }),
    });
    calendarDefaultValue = next;
    applyCalendarStatus(s);
    toast("Default calendar updated");
  } catch (err) {
    if (err instanceof AuthError) return;
    calendarDefaultSelect.value = previous;
    showCalendarDefaultNote(err.message, false);
  } finally {
    calendarDefaultSelect.disabled = false;
  }
}

/* Render the connected state (never shows the secret). */
function applyCalendarStatus(s) {
  if (s && typeof s.google_available === "boolean") calendarGoogleAvailable = s.google_available;
  const connected = !!(s && s.connected);
  calendarGoogleConnected = connected && s.kind === "google";
  if (calendarGoogleConnected) {
    calendarStatus.textContent = s.can_write
      ? "Connected to Google Calendar — read/write events."
      : "Connected to Google Calendar — read-only. Reconnect to enable adding events.";
    calendarDisconnect.hidden = false;
    calendarSave.hidden = true;
  } else if (connected) {
    const kindLabel = s.kind === "ics" ? "Google ICS (read-only)" : "CalDAV";
    const who = s.username ? " as " + s.username : "";
    calendarStatus.textContent =
      "Connected: " + (s.provider ? s.provider + " " : "") + kindLabel + who +
      (s.can_write ? " — read/write." : " — read-only.");
    calendarDisconnect.hidden = false;
    calendarSave.hidden = false;
    calendarKind.value = s.kind === "ics" ? "ics" : "caldav";
    if (s.provider) calendarProvider.value = s.provider;
    if (s.kind === "caldav") {
      if (s.endpoint) calendarEndpoint.value = s.endpoint;
      if (s.username) calendarUsername.value = s.username;
    }
    calendarSave.textContent = "Update";
  } else {
    calendarStatus.textContent = "Not connected. The assistant cannot read your calendar.";
    calendarDisconnect.hidden = true;
    calendarSave.hidden = false;
    calendarSave.textContent = "Connect";
  }
  /* The Google sign-in link is only an entry point, never a control on a
     connected account. */
  calendarGoogle.hidden = connected || !calendarGoogleAvailable;
  applyCalendarDefaultVisibility(s);
  updateCalendarFieldVisibility();
}

/* The picker only exists for a connected account; ICS feeds are single and
   read-only, so they render as a label instead of a select. */
function applyCalendarDefaultVisibility(s) {
  if (!calendarDefault) return;
  const connected = !!(s && s.connected);
  calendarDefault.hidden = !connected;
  if (!connected) {
    hideCalendarDefaultNote();
    return;
  }
  const ics = s.kind === "ics";
  calendarDefaultField.hidden = ics || !calendarDefaultSelect.options.length;
  calendarDefaultStatic.hidden = !ics;
  if (ics) {
    calendarDefaultStatic.textContent =
      "Calendar feed: " + (s.calendar_id || "read-only feed") + " (read-only).";
    hideCalendarDefaultNote();
  }
}

async function loadCalendarStatus() {
  try {
    const s = await api("/api/me/calendar");
    applyCalendarStatus(s);
    if (s && s.connected && s.kind !== "ics") await loadCalendarCalendars();
  } catch (err) {
    if (err instanceof AuthError) return;
    calendarStatus.textContent = "Could not load calendar status.";
  }
}

async function saveCalendar() {
  calendarError.hidden = true;
  const kind = calendarKind.value;
  const body = { kind };
  if (kind === "caldav") {
    body.provider = calendarProvider.value;
    body.endpoint = calendarEndpoint.value.trim();
    body.username = calendarUsername.value.trim();
    body.password = calendarPassword.value;
    if (!body.endpoint) return showCalendarError("Enter the CalDAV server URL.");
    if (!body.username) return showCalendarError("Enter your username (Apple ID / Zoho email).");
    if (!body.password) return showCalendarError("Enter your app-specific password.");
  } else {
    body.provider = "google";
    body.url = calendarURL.value.trim();
    if (!body.url) return showCalendarError("Enter the secret ICS URL.");
  }
  const original = calendarSave.textContent;
  calendarSave.disabled = true;
  calendarSave.textContent = "Connecting…";
  try {
    const s = await api("/api/me/calendar", {
      method: "PUT",
      headers: JSON_HEADERS,
      body: JSON.stringify(body),
    });
    calendarPassword.value = "";
    calendarURL.value = "";
    applyCalendarStatus(s);
    /* The connect response already lists the calendars — no second request. */
    if (s && s.connected && s.kind !== "ics") {
      if (Array.isArray(s.calendars)) renderCalendarDefaultOptions(s.calendars, s.calendar_id);
      else loadCalendarCalendars().catch(() => {});
    }
    toast("Calendar connected");
  } catch (err) {
    if (err instanceof AuthError) return;
    calendarSave.textContent = original;
    showCalendarError(err.message);
  } finally {
    calendarSave.disabled = false;
  }
}

async function disconnectCalendar() {
  if (!confirm("Disconnect this calendar?")) return;
  try {
    await api("/api/me/calendar", { method: "DELETE" });
    calendarEndpoint.value = "";
    calendarUsername.value = "";
    calendarPassword.value = "";
    calendarURL.value = "";
    applyCalendarStatus({ connected: false });
    toast("Calendar disconnected");
  } catch (err) {
    if (err instanceof AuthError) return;
    toast(err.message);
  }
}

/* ============================== Scheduled prompts (calendar trigger) ============================== */
/* Calendar-triggered chats, shown inside the Calendar section: 15 minutes before
   an event the server starts a new chat from the event using the template below.
   The block stays hidden when the server predates /api/me/calendar/trigger, so a
   mixed deploy never shows dead controls. */

const CALENDAR_TRIGGER_SKIP_TEXT = {
  skipped_late: "Skipped — it was too close to the start time.",
  skipped_quiet: "Skipped — it fell inside your quiet hours.",
  skipped_busy: "Skipped — you were already running a long job.",
  skipped_quota: "Skipped — the monthly quota was used up.",
};

let calendarTriggerConnected = false;

const calendarRelFormat = new Intl.RelativeTimeFormat(undefined, { numeric: "auto" });

/* "in 12 minutes" / "yesterday" for an ISO timestamp. */
function calendarRelative(iso) {
  const ms = Date.parse(iso || "");
  if (Number.isNaN(ms)) return "";
  const mins = Math.round((ms - Date.now()) / 60000);
  if (Math.abs(mins) < 60) return calendarRelFormat.format(mins, "minute");
  const hours = Math.round(mins / 60);
  if (Math.abs(hours) < 24) return calendarRelFormat.format(hours, "hour");
  return calendarRelFormat.format(Math.round(hours / 24), "day");
}

/* <time> with a relative label and the absolute timestamp in the tooltip. */
function buildCalendarTime(iso, className) {
  const time = el("time", className);
  const ms = Date.parse(iso || "");
  time.dateTime = Number.isNaN(ms) ? "" : new Date(ms).toISOString();
  if (!Number.isNaN(ms)) time.title = new Date(ms).toLocaleString();
  time.textContent = calendarRelative(iso) || String(iso || "");
  return time;
}

function renderCalendarTriggerProjects(selected) {
  calendarTriggerProject.textContent = "";
  const none = el("option");
  none.value = "";
  none.textContent = "No project";
  calendarTriggerProject.appendChild(none);
  for (const project of state.projects) {
    const opt = el("option");
    opt.value = String(project.id);
    opt.textContent = project.name || "Untitled project";
    calendarTriggerProject.appendChild(opt);
  }
  calendarTriggerProject.value = state.projects.some((p) => String(p.id) === String(selected))
    ? String(selected)
    : "";
}

function calendarTriggerRunNote(run) {
  if (run.status === "failed") return run.reason ? "Failed — " + run.reason : "Failed.";
  return CALENDAR_TRIGGER_SKIP_TEXT[run.status] || "";
}

function renderCalendarTriggerRuns(runs) {
  const list = Array.isArray(runs) ? runs : [];
  calendarTriggerRuns.textContent = "";
  calendarTriggerRunsEmpty.hidden = list.length !== 0;
  for (const run of list) {
    const li = el("li", "calendar-trigger-run");
    const head = el("div", "calendar-trigger-run-head");
    const summary = String(run.summary || "Untitled event");
    if (run.status === "fired" && run.conversation_id) {
      const open = el("button", "calendar-trigger-run-link");
      open.type = "button";
      open.textContent = summary;
      open.title = "Open the chat this event started";
      open.addEventListener("click", () => {
        leaveSettings();
        openConversation(run.conversation_id);
      });
      head.appendChild(open);
    } else {
      const title = el("span", "calendar-trigger-run-title");
      title.textContent = summary;
      head.appendChild(title);
    }
    const chip = el("span", "badge calendar-trigger-status");
    chip.textContent = run.status === "fired" ? "Fired" : run.status === "failed" ? "Failed" : "Skipped";
    if (run.status === "fired") chip.classList.add("calendar-trigger-status-ok");
    else if (run.status === "failed") chip.classList.add("calendar-trigger-status-bad");
    head.appendChild(chip);
    li.appendChild(head);

    const meta = el("p", "calendar-trigger-run-meta");
    meta.appendChild(buildCalendarTime(run.start || run.created_at));
    const note = calendarTriggerRunNote(run);
    if (note) meta.append(" · " + note);
    li.appendChild(meta);
    calendarTriggerRuns.appendChild(li);
  }
}

async function loadCalendarTriggerRuns() {
  const data = await api("/api/me/calendar/trigger/runs?limit=20");
  renderCalendarTriggerRuns(data && data.runs);
}

function applyCalendarTrigger(s) {
  const connected = !!(s && s.connected);
  calendarTriggerConnected = connected;
  calendarTriggerOffline.hidden = connected;
  calendarTriggerEnabled.checked = !!(s && s.enabled);
  renderCalendarTriggerProjects(s ? s.project_id : "");
  fillModelSelect(calendarTriggerModel, s ? s.model : "");
  calendarTriggerPrompt.value = (s && s.prompt_template) || "";
  calendarTriggerQuietStart.value = (s && s.quiet_start) || "";
  calendarTriggerQuietEnd.value = (s && s.quiet_end) || "";
  calendarTriggerFields.hidden = !calendarTriggerEnabled.checked;
  calendarTriggerPreviewOut.hidden = true;
  for (const control of [
    calendarTriggerEnabled,
    calendarTriggerProject,
    calendarTriggerModel,
    calendarTriggerPrompt,
    calendarTriggerQuietStart,
    calendarTriggerQuietEnd,
    calendarTriggerQuietClear,
    calendarTriggerPreviewBtn,
    calendarTriggerSave,
  ]) {
    control.disabled = !connected;
  }
  setFormError(calendarTriggerError, "");
}

async function loadCalendarTrigger() {
  if (!calendarTrigger) return;
  calendarTrigger.hidden = true;
  try {
    applyCalendarTrigger(await api("/api/me/calendar/trigger"));
    calendarTrigger.hidden = false;
  } catch {
    return; // older server without the route — leave the block hidden
  }
  loadCalendarTriggerRuns().catch(() => {});
}

async function saveCalendarTrigger() {
  setFormError(calendarTriggerError, "");
  const enabled = calendarTriggerEnabled.checked;
  const quietStart = calendarTriggerQuietStart.value;
  const quietEnd = calendarTriggerQuietEnd.value;
  if (enabled && Boolean(quietStart) !== Boolean(quietEnd)) {
    setFormError(calendarTriggerError, "Set both quiet-hour times, or clear them.");
    return;
  }
  /* Only send what the form can show: an untouched prompt or project is left
     out so the server's defaults apply (turning the toggle on alone works). */
  const body = { enabled };
  if (enabled) {
    body.project_id = calendarTriggerProject.value || null;
    if (calendarTriggerModel.value) body.model = calendarTriggerModel.value;
    if (calendarTriggerPrompt.value.trim()) body.prompt_template = calendarTriggerPrompt.value;
    body.quiet_start = quietStart || null;
    body.quiet_end = quietEnd || null;
  }
  const label = calendarTriggerSave.textContent;
  calendarTriggerSave.disabled = true;
  calendarTriggerSave.textContent = "Saving…";
  try {
    applyCalendarTrigger(
      await api("/api/me/calendar/trigger", {
        method: "PUT",
        headers: JSON_HEADERS,
        body: JSON.stringify(body),
      })
    );
    toast("Scheduled prompts saved");
  } catch (err) {
    if (err instanceof AuthError) return;
    setFormError(calendarTriggerError, err.message);
  } finally {
    calendarTriggerSave.disabled = !calendarTriggerConnected;
    calendarTriggerSave.textContent = label;
  }
}

function renderCalendarTriggerPreview(data) {
  calendarTriggerPreviewOut.hidden = false;
  calendarTriggerPreviewPrompt.textContent = (data && data.prompt) || "";
  calendarTriggerPreviewList.textContent = "";
  const events = data && Array.isArray(data.events) ? data.events : [];
  for (const event of events) {
    const li = el("li", "calendar-trigger-event");
    li.appendChild(buildCalendarTime(event.start, "calendar-trigger-event-time"));
    const name = el("span", "calendar-trigger-event-summary");
    name.textContent = event.summary || "Untitled event";
    li.appendChild(name);
    calendarTriggerPreviewList.appendChild(li);
  }
  calendarTriggerPreviewEmpty.hidden = events.length !== 0;
  calendarTriggerPreviewEmpty.textContent = "No matching events coming up.";
  const skipped = Number(data && data.skipped) || 0;
  calendarTriggerPreviewSkipped.hidden = !skipped;
  calendarTriggerPreviewSkipped.textContent = skipped
    ? skipped + (skipped === 1 ? " event skipped" : " events skipped") + " (quiet hours or already started)."
    : "";
}

async function previewCalendarTrigger() {
  setFormError(calendarTriggerError, "");
  const label = calendarTriggerPreviewBtn.textContent;
  calendarTriggerPreviewBtn.disabled = true;
  calendarTriggerPreviewBtn.textContent = "Previewing…";
  try {
    /* The unsaved form is sent so the preview reflects what is on screen; blank
       fields are omitted so the server's defaults apply. */
    const body = { project_id: calendarTriggerProject.value || null };
    if (calendarTriggerModel.value) body.model = calendarTriggerModel.value;
    if (calendarTriggerPrompt.value.trim()) body.prompt_template = calendarTriggerPrompt.value;
    renderCalendarTriggerPreview(
      await api("/api/me/calendar/trigger/preview", {
        method: "POST",
        headers: JSON_HEADERS,
        body: JSON.stringify(body),
      })
    );
  } catch (err) {
    if (err instanceof AuthError) return;
    calendarTriggerPreviewOut.hidden = true;
    setFormError(calendarTriggerError, err.message);
  } finally {
    calendarTriggerPreviewBtn.disabled = !calendarTriggerConnected;
    calendarTriggerPreviewBtn.textContent = label;
  }
}

/* ============================== Groups & shared keys (§2.2) ============================== */

function groupById(id) {
  return state.groups.find((g) => g.id === id) || null;
}

async function loadGroups() {
  try {
    const groups = await api("/api/groups");
    state.groups = Array.isArray(groups) ? groups : [];
    renderGroups();
  } catch (err) {
    if (err instanceof AuthError) return;
    toast(err.message);
  }
}

function renderGroups() {
  groupsList.innerHTML = "";
  groupsEmpty.hidden = state.groups.length !== 0;
  for (const g of state.groups) groupsList.appendChild(buildGroupCard(g));
}

function buildGroupCard(g) {
  const isAdmin = !!(state.user && state.user.is_admin);
  const li = el("li", "group-item");

  const head = el("div", "group-head");
  const name = el("span", "group-name");
  name.textContent = g.name;
  head.appendChild(name);
  if (g.is_owner) {
    const ownerBadge = el("span", "badge");
    ownerBadge.textContent = "owner";
    head.appendChild(ownerBadge);
  }
  const shareBadge = el("span", "badge" + (g.share_key ? "" : " group-share-off"));
  shareBadge.textContent = g.share_key ? "sharing key" : "not sharing";
  head.appendChild(shareBadge);
  li.appendChild(head);

  const members = el("ul", "group-members");
  const list = g.members || [];
  for (const m of list) {
    const row = el("li", "group-member");
    const info = el("span", "group-member-info");
    info.textContent = m.username + (m.role && m.role !== "member" ? " (" + m.role + ")" : "");
    info.title = m.email || "";
    row.appendChild(info);
    if (g.is_owner || isAdmin) {
      const rm = el("button", "icon-btn group-member-remove");
      rm.type = "button";
      rm.innerHTML = ICONS.trash;
      rm.setAttribute("aria-label", "Remove " + m.username + " from " + g.name);
      rm.addEventListener("click", () => removeGroupMember(g, m));
      row.appendChild(rm);
    }
    members.appendChild(row);
  }
  if (list.length === 0) {
    const none = el("li", "group-member group-member-empty");
    none.textContent = "No members yet.";
    members.appendChild(none);
  }
  li.appendChild(members);

  if (g.is_owner) {
    const controls = el("div", "group-controls");

    const shareToggle = el("label", "setting-toggle group-share-toggle");
    const shareLabel = el("span");
    shareLabel.textContent = "Share my key with this group";
    const shareBox = document.createElement("input");
    shareBox.type = "checkbox";
    shareBox.checked = !!g.share_key;
    shareBox.addEventListener("change", () => patchGroup(g.id, { share_key: shareBox.checked }));
    shareToggle.append(shareLabel, shareBox);
    controls.appendChild(shareToggle);

    const addForm = el("form", "group-add-form");
    addForm.autocomplete = "off";
    const addInput = el("input", "group-add-input");
    addInput.type = "text";
    addInput.placeholder = "username or email";
    addInput.setAttribute("aria-label", "Add member to " + g.name);
    const addBtn = el("button", "btn btn-ghost");
    addBtn.type = "submit";
    addBtn.textContent = "Add";
    addForm.append(addInput, addBtn);
    addForm.addEventListener("submit", (e) => {
      e.preventDefault();
      addGroupMember(g.id, addInput.value.trim());
    });
    controls.appendChild(addForm);

    const actions = el("div", "user-actions");
    actions.appendChild(userActionButton("Rename", () => renameGroup(g.id)));
    actions.appendChild(userActionButton("Delete", () => deleteGroup(g.id), true));
    controls.appendChild(actions);
    li.appendChild(controls);
  }
  return li;
}

function replaceGroup(updated) {
  if (!updated || !updated.id) return;
  const idx = state.groups.findIndex((g) => g.id === updated.id);
  if (idx !== -1) state.groups[idx] = updated;
  renderGroups();
}

async function createGroup(e) {
  if (e) e.preventDefault();
  setFormError(groupError, "");
  const name = groupName.value.trim();
  if (!name) {
    setFormError(groupError, "Enter a group name.");
    return;
  }
  try {
    const created = await api("/api/groups", {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({ name: name.slice(0, 120), share_key: groupShareKey.checked }),
    });
    groupForm.reset();
    groupShareKey.checked = true;
    if (created && created.id) state.groups.push(created);
    renderGroups();
    await loadKeyStatus();
    toast("Group created");
  } catch (err) {
    if (err instanceof AuthError) return;
    setFormError(groupError, err.message);
  }
}

async function patchGroup(id, body) {
  try {
    const updated = await api("/api/groups/" + enc(id), {
      method: "PATCH",
      headers: JSON_HEADERS,
      body: JSON.stringify(body),
    });
    replaceGroup(updated);
    await loadKeyStatus();
  } catch (err) {
    if (err instanceof AuthError) return;
    toast(err.message);
    await loadGroups();
  }
}

async function renameGroup(id) {
  const g = groupById(id);
  if (!g) return;
  const name = window.prompt("Rename group", g.name || "");
  if (name === null || !name.trim()) return;
  await patchGroup(id, { name: name.trim().slice(0, 120) });
}

async function deleteGroup(id) {
  const g = groupById(id);
  if (!g) return;
  if (!window.confirm('Delete group "' + g.name + '"? Members will stop sharing keys.')) return;
  try {
    await api("/api/groups/" + enc(id), { method: "DELETE" });
  } catch (err) {
    if (!(err instanceof AuthError)) toast(err.message);
    return;
  }
  state.groups = state.groups.filter((x) => x.id !== id);
  renderGroups();
  await loadKeyStatus();
  toast("Group deleted");
}

async function addGroupMember(id, identifier) {
  if (!identifier) return;
  try {
    const updated = await api("/api/groups/" + enc(id) + "/members", {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({ identifier }),
    });
    replaceGroup(updated);
    toast("Member added");
  } catch (err) {
    if (!(err instanceof AuthError)) toast(err.message);
  }
}

async function removeGroupMember(group, member) {
  if (!window.confirm('Remove "' + member.username + '" from ' + group.name + "?")) return;
  try {
    await api("/api/groups/" + enc(group.id) + "/members/" + enc(member.user_id), {
      method: "DELETE",
    });
  } catch (err) {
    if (!(err instanceof AuthError)) toast(err.message);
    return;
  }
  await loadGroups();
  await loadKeyStatus();
  toast("Member removed");
}

/* ============================== Popup menus ============================== */

let activeMenu = null;
let activeMenuAnchor = null;

function closeMenu() {
  if (!activeMenu) return;
  if (activeMenuAnchor) activeMenuAnchor.setAttribute("aria-expanded", "false");
  activeMenu.remove();
  activeMenu = null;
  activeMenuAnchor = null;
  document.removeEventListener("click", onDocClickForMenu, true);
  document.removeEventListener("contextmenu", onDocClickForMenu, true);
  window.removeEventListener("resize", closeMenu);
  window.removeEventListener("scroll", closeMenu, true);
}

function onDocClickForMenu(e) {
  if (!activeMenu) return;
  // The anchor toggles itself (see its click handler), so don't close first.
  if (activeMenu.contains(e.target) || activeMenuAnchor.contains(e.target)) return;
  closeMenu();
}

function showMenu(anchor, items) {
  closeMenu();
  const menu = el("div", "menu");
  menu.setAttribute("role", "menu");
  for (const item of items) {
    if (item.separator) {
      menu.appendChild(el("div", "menu-sep"));
      continue;
    }
    const btn = el("button", "menu-item" + (item.danger ? " danger" : ""));
    btn.type = "button";
    btn.setAttribute("role", "menuitem");
    btn.textContent = item.label;
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      closeMenu();
      item.onClick();
    });
    menu.appendChild(btn);
  }
  // Roving focus across the items (ArrowUp/ArrowDown/Home/End) and Esc closes:
  // a keyboard user can open the menu and pick an item without a mouse.
  menu.addEventListener("keydown", (e) => {
    const items = Array.from(menu.querySelectorAll(".menu-item"));
    if (items.length === 0) return;
    const i = items.indexOf(document.activeElement);
    let next;
    if (e.key === "ArrowDown") next = i < 0 ? 0 : (i + 1) % items.length;
    else if (e.key === "ArrowUp") next = i <= 0 ? items.length - 1 : i - 1;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = items.length - 1;
    else return;
    e.preventDefault();
    items[next].focus({ preventScroll: true });
  });
  document.body.appendChild(menu);
  // The anchor owns aria-expanded; mark it open and move focus into the menu.
  anchor.setAttribute("aria-expanded", "true");
  const firstItem = menu.querySelector(".menu-item");
  if (firstItem) firstItem.focus({ preventScroll: true });

  const r = anchor.getBoundingClientRect();
  const mw = menu.offsetWidth;
  const mh = menu.offsetHeight;
  let left = r.left;
  let top = r.bottom + 4;
  if (left + mw > window.innerWidth - 8) left = Math.max(8, window.innerWidth - mw - 8);
  // Composer menus sit at the bottom of the screen, so flip above the anchor
  // when there is no room below, then clamp so no item ends up off-screen.
  if (top + mh > window.innerHeight - 8) top = r.top - mh - 4;
  top = Math.max(8, Math.min(top, window.innerHeight - mh - 8));
  menu.style.left = left + "px";
  menu.style.top = top + "px";
  activeMenu = menu;
  activeMenuAnchor = anchor;

  setTimeout(() => {
    document.addEventListener("click", onDocClickForMenu, true);
    document.addEventListener("contextmenu", onDocClickForMenu, true);
    window.addEventListener("resize", closeMenu);
    window.addEventListener("scroll", closeMenu, true);
  }, 0);
}

/* ============================== Sidebar ============================== */

function openSidebar() {
  sidebar.classList.add("open");
  backdrop.hidden = false;
  menuBtn.setAttribute("aria-expanded", "true");
}

function closeSidebar() {
  sidebar.classList.remove("open");
  backdrop.hidden = true;
  menuBtn.setAttribute("aria-expanded", "false");
}

async function loadConversations() {
  convoLoading.hidden = false;
  try {
    state.conversations = await api("/api/conversations");
    if (!Array.isArray(state.conversations)) state.conversations = [];
    renderConvoList();
  } finally {
    convoLoading.hidden = true;
  }
}

function updateNewChatLabel() {
  const project = state.activeProjectId ? projectById(state.activeProjectId) : null;
  newChatLabel.textContent = project ? "New chat in " + project.name : "New chat";
  newChatBtn.title = project ? "New chat in " + project.name : "New chat";
}

function buildConvoItem(conv) {
  const title = conv.title || "Untitled";
  const li = el("li", "convo-item");
  if (state.current && state.current.id === conv.id) li.classList.add("active");
  if (conv.pinned) li.classList.add("pinned");
  li.dataset.id = conv.id;

  const link = el("button", "convo-link");
  link.type = "button";
  link.textContent = title;
  link.title = title;

  /* Pin toggle (feature B): hover/focus on pointer devices, always tappable. */
  const pinBtn = el("button", "icon-btn convo-pin");
  pinBtn.type = "button";
  pinBtn.innerHTML = ICONS.pin;
  pinBtn.setAttribute("aria-pressed", conv.pinned ? "true" : "false");
  pinBtn.setAttribute("aria-label", (conv.pinned ? "Unpin " : "Pin ") + title);
  pinBtn.title = conv.pinned ? "Unpin" : "Pin";

  const menuBtn2 = el("button", "icon-btn convo-menu");
  menuBtn2.type = "button";
  menuBtn2.innerHTML = ICONS.more;
  menuBtn2.setAttribute("aria-label", "Options for " + title);

  li.append(link);
  /* A reply generating in the background gets a small spinner (Phase 5.7). */
  if (state.gens.has(conv.id)) {
    const sp = el("span", "convo-spinner");
    sp.setAttribute("role", "status");
    sp.setAttribute("aria-label", "Generating reply");
    li.appendChild(sp);
  }
  li.append(pinBtn, menuBtn2);
  return li;
}

function buildProjectItem(project, chats) {
  const expanded = state.expandedProjects.has(project.id);
  const li = el("li", "project-item");
  if (expanded) li.classList.add("expanded");
  if (state.activeProjectId === project.id) li.classList.add("active");
  li.dataset.projectId = project.id;

  const row = el("div", "project-row");
  const link = el("button", "project-link");
  link.type = "button";
  link.setAttribute("aria-expanded", expanded ? "true" : "false");

  const caret = el("span", "project-caret");
  caret.textContent = expanded ? "▾" : "▸";

  const name = el("span", "project-name");
  name.textContent = project.name;

  const count = el("span", "project-count");
  if (chats.length) count.textContent = String(chats.length);
  else count.hidden = true;

  link.append(caret, name, count);

  const menuBtn2 = el("button", "icon-btn project-menu");
  menuBtn2.type = "button";
  menuBtn2.innerHTML = ICONS.more;
  menuBtn2.setAttribute("aria-label", "Options for project " + project.name);

  row.append(link, menuBtn2);
  li.appendChild(row);

  if (expanded) {
    const ul = el("ul", "convo-list project-chats");
    ul.setAttribute("aria-label", project.name + " chats");
    for (const conv of chats) ul.appendChild(buildConvoItem(conv));
    li.appendChild(ul);
  }
  return li;
}

function renderConvoList() {
  projectsList.innerHTML = "";
  convoList.innerHTML = "";

  const byProject = new Map();
  const unfiled = [];
  const knownProjects = new Set(state.projects.map((p) => p.id));
  for (const conv of state.conversations) {
    if (conv.project_id && knownProjects.has(conv.project_id)) {
      if (!byProject.has(conv.project_id)) byProject.set(conv.project_id, []);
      byProject.get(conv.project_id).push(conv);
    } else {
      // No project, or a project we don't know about (e.g. projects failed to
      // load) — keep it visible under "Chats" rather than dropping it.
      unfiled.push(conv);
    }
  }

  projectsEmpty.hidden = state.projects.length !== 0;
  for (const project of state.projects) {
    projectsList.appendChild(buildProjectItem(project, byProject.get(project.id) || []));
  }

  convoEmpty.hidden = unfiled.length !== 0;
  for (const conv of unfiled) convoList.appendChild(buildConvoItem(conv));
}

function toggleProject(id) {
  const project = projectById(id);
  if (!project) return;
  if (state.expandedProjects.has(id)) {
    state.expandedProjects.delete(id);
    if (state.activeProjectId === id) state.activeProjectId = null;
  } else {
    state.expandedProjects.add(id);
    state.activeProjectId = id;
    if (project.default_model && modelById(project.default_model)) {
      modelSelect.value = project.default_model;
      updateEffortVisibility();
    }
  }
  updateNewChatLabel();
  renderConvoList();
}

/* ============================== Conversation row menu ============================== */

function openConvoMenu(id, anchor) {
  const conv = state.conversations.find((c) => c.id === id);
  if (!conv) return;
  const items = [{ label: "Rename", onClick: () => renameConversation(id) }];
  if (state.gens.has(id)) {
    items.push({ label: "Stop generating", onClick: () => stopGeneration(id) });
  }
  items.push(
    { label: "Move to project…", onClick: () => openMoveMenu(id, anchor) },
    { separator: true },
    { label: "Delete", danger: true, onClick: () => deleteConversation(id) }
  );
  showMenu(anchor, items);
}

function openMoveMenu(id, anchor) {
  const conv = state.conversations.find((c) => c.id === id);
  if (!conv) return;
  const items = [{ label: "Remove from project", onClick: () => moveConversationToProject(id, "") }];
  if (state.projects.length > 0) items.push({ separator: true });
  for (const p of state.projects) {
    items.push({ label: p.name, onClick: () => moveConversationToProject(id, p.id) });
  }
  showMenu(anchor, items);
}

async function moveConversationToProject(id, projectId) {
  try {
    const updated = await api("/api/conversations/" + enc(id), {
      method: "PATCH",
      headers: JSON_HEADERS,
      body: JSON.stringify({ project_id: projectId || "" }),
    });
    applyConvUpdate(updated);
  } catch (err) {
    if (!(err instanceof AuthError)) toast(err.message);
  }
}

async function renameConversation(id) {
  const conv = state.conversations.find((c) => c.id === id);
  if (!conv) return;
  const title = window.prompt("Rename conversation", conv.title || "");
  if (title === null) return;
  try {
    const updated = await api("/api/conversations/" + enc(id), {
      method: "PATCH",
      headers: JSON_HEADERS,
      body: JSON.stringify({ title: title.trim().slice(0, 200) }),
    });
    applyConvUpdate(updated);
  } catch (err) {
    if (!(err instanceof AuthError)) toast(err.message);
  }
}

async function deleteConversation(id) {
  const conv = state.conversations.find((c) => c.id === id);
  if (!conv) return;
  if (!window.confirm('Delete "' + (conv.title || "Untitled") + '"? This cannot be undone.')) return;
  try {
    await api("/api/conversations/" + enc(id), { method: "DELETE" });
  } catch (err) {
    if (!(err instanceof AuthError)) toast(err.message);
    return;
  }
  state.conversations = state.conversations.filter((c) => c.id !== id);
  if (state.current && state.current.id === id) {
    state.current = null;
    state.currentMessages = [];
    showWelcome();
  }
  renderConvoList();
  toast("Conversation deleted");
}

/* ===== BEGIN pinned chats (feature B) — self-contained, safe to relocate ===== */

/* Re-sort locally to mirror the server's ListConversations order
   (pinned DESC, updated_at DESC) after a toggle. */
function sortConversationsPinnedFirst() {
  state.conversations.sort((a, b) => {
    const pinned = (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0);
    if (pinned !== 0) return pinned;
    return (b.updated_at || 0) - (a.updated_at || 0);
  });
  renderConvoList();
}

async function togglePinned(id) {
  const conv = state.conversations.find((c) => c.id === id);
  if (!conv) return;
  const next = !conv.pinned;
  try {
    const updated = await api("/api/conversations/" + enc(id), {
      method: "PATCH",
      headers: JSON_HEADERS,
      body: JSON.stringify({ pinned: next }),
    });
    applyConvUpdate(updated);
    sortConversationsPinnedFirst();
  } catch (err) {
    if (!(err instanceof AuthError)) toast(err.message);
  }
}

/* ===== END pinned chats ===== */

/* ============================== Projects ============================== */

function openProjectMenu(id, anchor) {
  const project = projectById(id);
  if (!project) return;
  showMenu(anchor, [
    { label: "Rename", onClick: () => renameProject(id) },
    { label: "Edit instructions", onClick: () => openProjectEditor(project) },
    { label: "Set default model", onClick: () => openProjectModelMenu(id, anchor) },
    { separator: true },
    { label: "Delete", danger: true, onClick: () => deleteProject(id) },
  ]);
}

function openProjectModelMenu(id, anchor) {
  const items = [{ label: "(none)", onClick: () => patchProject(id, { default_model: "" }) }];
  for (const m of state.models) {
    items.push({ label: modelOptionLabel(m), onClick: () => patchProject(id, { default_model: m.id }) });
  }
  showMenu(anchor, items);
}

function replaceProject(updated) {
  if (!updated) return;
  const idx = state.projects.findIndex((p) => p.id === updated.id);
  if (idx !== -1) state.projects[idx] = updated;
  renderConvoList();
  updateNewChatLabel();
}

async function patchProject(id, body) {
  try {
    const updated = await api("/api/projects/" + enc(id), {
      method: "PATCH",
      headers: JSON_HEADERS,
      body: JSON.stringify(body),
    });
    replaceProject(updated);
  } catch (err) {
    if (!(err instanceof AuthError)) toast(err.message);
  }
}

async function renameProject(id) {
  const project = projectById(id);
  if (!project) return;
  const name = window.prompt("Rename project", project.name || "");
  if (name === null || !name.trim()) return;
  await patchProject(id, { name: name.trim().slice(0, 120) });
}

async function deleteProject(id) {
  const project = projectById(id);
  if (!project) return;
  if (!window.confirm('Delete project "' + project.name + '"? Its chats will be moved out of the project.')) {
    return;
  }
  try {
    await api("/api/projects/" + enc(id), { method: "DELETE" });
  } catch (err) {
    if (!(err instanceof AuthError)) toast(err.message);
    return;
  }
  state.projects = state.projects.filter((p) => p.id !== id);
  state.expandedProjects.delete(id);
  if (state.activeProjectId === id) state.activeProjectId = null;
  // Chats were unfiled server-side; re-pull the list so ordering/sections match.
  try {
    await loadConversations();
  } catch (err) {
    if (!(err instanceof AuthError)) toast(err.message);
  }
  if (state.current && state.current.project_id === id) {
    state.current.project_id = null;
    renderMessages();
  }
  updateNewChatLabel();
  renderConvoList();
  toast("Project deleted");
}

let editingProjectId = null;

function renderProjectModelOptions(selected) {
  projectModel.innerHTML = "";
  const none = document.createElement("option");
  none.value = "";
  none.textContent = "(none)";
  projectModel.appendChild(none);
  for (const m of state.models) {
    const opt = document.createElement("option");
    opt.value = m.id;
    opt.textContent = modelOptionLabel(m);
    projectModel.appendChild(opt);
  }
  projectModel.value = selected && modelById(selected) ? selected : "";
}

function openProjectEditor(project) {
  editingProjectId = project ? project.id : null;
  projectModalTitle.textContent = project ? "Edit project" : "New project";
  projectName.value = project ? project.name : "";
  projectInstructions.value = project ? project.instructions || "" : "";
  projectMemory.value = project ? project.memory || "" : "";
  projectMemoryAuto.checked = !project || project.memory_auto !== false;
  // Collapsed for a fresh project on a phone; open when there is memory to
  // review or the dialog has room.
  projectMemoryBlock.open = projectMemory.value !== "" || window.innerWidth >= 640;
  projectMemoryError.hidden = true;
  projectMemoryStatus.hidden = true;
  syncProjectMemoryCount();
  renderProjectModelOptions(project ? project.default_model : "");
  openModal(projectModal);
  setTimeout(() => projectName.focus(), 0);
}

function syncProjectMemoryCount() {
  const n = projectMemory.value.length;
  projectMemoryCount.textContent = n + " / 32000";
  projectMemoryCount.classList.toggle("over", n > 32000);
}

function clearProjectMemory() {
  if (!projectMemory.value) {
    projectMemory.focus();
    return;
  }
  if (!window.confirm("Clear this project's memory? Save to apply the change.")) return;
  projectMemory.value = "";
  syncProjectMemoryCount();
  projectMemoryError.hidden = true;
  projectMemoryStatus.textContent = "Memory cleared — Save to apply.";
  projectMemoryStatus.hidden = false;
  projectMemory.focus();
}

async function saveProject() {
  const name = projectName.value.trim();
  if (!name) {
    projectName.focus();
    return;
  }
  const body = {
    name: name.slice(0, 120),
    instructions: projectInstructions.value.slice(0, 8000),
    memory: projectMemory.value,
    memory_auto: projectMemoryAuto.checked,
  };
  if (projectModel.value) {
    body.default_model = projectModel.value;
  } else if (editingProjectId) {
    body.default_model = ""; // clear on edit
  }
  const editing = editingProjectId;
  try {
    if (editing) {
      const updated = await api("/api/projects/" + enc(editing), {
        method: "PATCH",
        headers: JSON_HEADERS,
        body: JSON.stringify(body),
      });
      replaceProject(updated);
    } else {
      const created = await api("/api/projects", {
        method: "POST",
        headers: JSON_HEADERS,
        body: JSON.stringify(body),
      });
      if (created && created.id) state.projects.push(created);
      renderConvoList();
    }
    closeModal(projectModal);
    // Re-pull so sort_order / conversation_count / defaults match the server.
    await loadProjects();
    renderConvoList();
    updateNewChatLabel();
    toast(editing ? "Project updated" : "Project created");
  } catch (err) {
    if (err instanceof AuthError) return;
    if (err.status === 400) {
      projectMemoryBlock.open = true;
      projectMemoryStatus.hidden = true;
      projectMemoryError.textContent = err.message;
      projectMemoryError.hidden = false;
      projectMemory.focus();
      return;
    }
    toast(err.message);
  }
}

/* ============================== Model / effort pickers ============================== */

function renderModelSelect() {
  fillModelSelect(modelSelect, modelSelect.value);
}

/* Fill any model <select> from the registry: price tiers for built-ins, then one
   group per custom provider. Shared by the composer picker and the calendar
   trigger's model picker so both list the same models. */
function fillModelSelect(select, selected) {
  select.innerHTML = "";
  // Built-ins keep the price-tier grouping; custom provider models carry a
  // `provider` slug and get their own group under the provider's name.
  const builtins = state.models.filter((m) => !m.provider);
  const groups = [
    ["Free", (m) => m.output_per_m === 0],
    ["Budget", (m) => m.output_per_m > 0 && m.output_per_m <= 0.6],
    ["Mid", (m) => m.output_per_m > 0.6 && m.output_per_m <= 2],
    ["Premium", (m) => m.output_per_m > 2],
  ];
  for (const [label, pred] of groups) {
    const models = builtins.filter(pred);
    if (models.length === 0) continue;
    const og = document.createElement("optgroup");
    og.label = label;
    for (const m of models) {
      const opt = document.createElement("option");
      opt.value = m.id;
      opt.textContent = modelOptionLabel(m);
      og.appendChild(opt);
    }
    select.appendChild(og);
  }
  const byProvider = new Map();
  for (const m of state.models) {
    if (!m.provider) continue;
    if (!byProvider.has(m.provider)) byProvider.set(m.provider, []);
    byProvider.get(m.provider).push(m);
  }
  for (const [slug, models] of byProvider) {
    const p = state.providers.find((x) => x.slug === slug);
    const og = document.createElement("optgroup");
    og.label = p && p.name ? p.name : slug;
    for (const m of models) {
      const opt = document.createElement("option");
      opt.value = m.id;
      opt.textContent = modelOptionLabel(m);
      og.appendChild(opt);
    }
    select.appendChild(og);
  }
  select.value =
    selected && modelById(selected) ? selected : select.options.length ? select.options[0].value : "";
}

function updateEffortVisibility() {
  effortSelect.hidden = !isResponsesModel(modelSelect.value);
  const m = modelById(modelSelect.value);
  modelThinkingBadge.hidden = !(m && m.thinking);
}

async function patchConversation(body) {
  return api("/api/conversations/" + enc(state.current.id), {
    method: "PATCH",
    headers: JSON_HEADERS,
    body: JSON.stringify(body),
  });
}

function applyConvUpdate(updated) {
  if (!updated) return;
  if (state.current && state.current.id === updated.id) {
    Object.assign(state.current, updated);
    if ("project_id" in updated) {
      state.activeProjectId = updated.project_id || null;
      if (state.activeProjectId) state.expandedProjects.add(state.activeProjectId);
      updateNewChatLabel();
    }
  }
  const idx = state.conversations.findIndex((c) => c.id === updated.id);
  if (idx !== -1) state.conversations[idx] = Object.assign({}, state.conversations[idx], updated);
  else state.conversations.unshift(updated);
  renderConvoList();
  updateEffortVisibility();
  renderTotalCost();
  syncAgentChip();
}

/* ============================== Conversation view ============================== */

function showWelcome() {
  clearMessages();
  welcomeEl.hidden = false;
  totalCostEl.hidden = true;
  exportBtn.hidden = true;
  const prefs = loadPrefs();
  if (prefs.model && modelById(prefs.model)) modelSelect.value = prefs.model;
  effortSelect.value = prefs.effort || "medium";
  updateEffortVisibility();
  updateNewChatLabel();
  renderConvoList();
  syncAgentChip();
}

async function openConversation(id) {
  closeSidebar();
  clearMessages();
  welcomeEl.hidden = true;
  msgsLoading.hidden = false;
  try {
    const conv = await api("/api/conversations/" + enc(id));
    setCurrentConversation(conv);
  } catch (err) {
    if (!(err instanceof AuthError)) {
      toast(err.message || "Failed to load conversation");
      showWelcome();
    }
  } finally {
    msgsLoading.hidden = true;
  }
}

function setCurrentConversation(conv) {
  state.current = conv;
  state.currentMessages = Array.isArray(conv.messages) ? conv.messages : [];
  syncChatHash(conv.id);
  state.activeProjectId = conv.project_id || null;
  if (state.activeProjectId) state.expandedProjects.add(state.activeProjectId);
  if (modelById(conv.model)) {
    modelSelect.value = conv.model;
  } else if (state.models.length > 0) {
    modelSelect.value = state.models[0].id;
  }
  updateEffortVisibility();
  effortSelect.value = conv.effort || "medium";
  renderMessages();
  // A reply may already be running for this conversation (started here, or from
  // another device / before a reload). Re-render the live bubble, or probe the
  // server snapshot to reattach.
  const gen = state.gens.get(conv.id);
  if (gen) {
    renderStream(gen.ui);
  } else {
    probeGeneration(conv.id);
  }
  renderConvoList();
  updateNewChatLabel();
  renderTotalCost();
  syncComposerState();
  syncAgentChip();
  if (!currentGenerating() && settingsPage.hidden) input.focus({ preventScroll: true });
}

/* Build the POST /api/conversations body for a new chat. When a project is
   active, send its id and (per contract §8.3) omit `model` so the backend
   applies the project's default_model; only send a model if the project has no
   usable default. Otherwise send the picker's model explicitly. */
function buildNewChatBody() {
  const body = {};
  const project = state.activeProjectId ? projectById(state.activeProjectId) : null;
  const model = modelSelect.value;
  if (project) {
    body.project_id = project.id;
    if (!(project.default_model && modelById(project.default_model))) {
      body.model = model;
    }
  } else {
    body.model = model;
  }
  const effective = body.model || (project ? project.default_model : model);
  if (isResponsesModel(effective)) body.effort = effortSelect.value || "medium";
  // Reuse an existing empty untitled draft in this project scope rather than
  // creating yet another "Untitled" row (5.10).
  body.reuse_empty = true;
  return body;
}

async function createConversation() {
  const conv = await api("/api/conversations", {
    method: "POST",
    headers: JSON_HEADERS,
    body: JSON.stringify(buildNewChatBody()),
  });
  // A reused draft is already in the list, so drop any stale row for this id
  // before prepending the fresh copy.
  state.conversations = state.conversations.filter((c) => c.id !== conv.id);
  state.conversations.unshift(conv);
  if (conv.project_id) state.expandedProjects.add(conv.project_id);
  setCurrentConversation(Object.assign({ messages: [] }, conv));
  // A draft toggle made before the chat existed applies now. Agent mode stays
  // opt-in per conversation, so the next new chat starts off again.
  if (state.agentDraft) {
    state.agentDraft = false;
    if (!conv.agent_mode) {
      try {
        applyConvUpdate(await patchConversation({ agent_mode: true }));
      } catch (err) {
        if (!(err instanceof AuthError)) toast(err.message);
      }
    }
  }
  syncAgentChip();
  return conv;
}

async function ensureConversation() {
  if (state.current) return state.current;
  return createConversation();
}

/* Re-pull the open conversation so server-computed fields (reasoning_tokens,
   duration_ms, cost, title) are reflected. Resolves true only when the rendered
   transcript was actually replaced (false on a navigated-away or failed fetch,
   e.g. the conversation was deleted). */
async function refreshCurrentConversation() {
  if (!state.current) return false;
  const id = state.current.id;
  let applied = false;
  try {
    const conv = await api("/api/conversations/" + enc(id));
    if (!state.current || state.current.id !== id) return false;
    state.current = conv;
    state.currentMessages = Array.isArray(conv.messages) ? conv.messages : [];
    renderMessages();
    renderTotalCost();
    applied = true;
  } catch (err) {
    if (!(err instanceof AuthError)) {
      /* keep the optimistic rendering */
    }
  }
  loadConversations().catch((err) => {
    if (!(err instanceof AuthError)) toast(err.message);
  });
  return applied;
}

/* ============================== Message rendering ============================== */

function clearMessages() {
  messagesEl.querySelectorAll(".msg").forEach((n) => n.remove());
}

function renderMessages() {
  clearMessages();
  welcomeEl.hidden = true;
  exportBtn.hidden = !state.current;
  let lastAssistant = -1;
  state.currentMessages.forEach((m, i) => {
    if (m.role === "assistant") lastAssistant = i;
  });
  const last = state.currentMessages.length - 1;
  state.currentMessages.forEach((m, i) => {
    if (m.role === "user") {
      const node = buildUserMessage(m);
      // A conversation that ends on a user message (e.g. a restart interrupted
      // the reply) gets a Retry affordance so the turn is recoverable — unless a
      // reply is currently generating for it (5.7).
      const generating = state.current && state.gens.has(state.current.id);
      if (i === last && lastAssistant < i && !generating) {
        const actions = node.querySelector(".msg-actions");
        if (actions) actions.appendChild(actionButton("Retry", () => regenerate()));
      }
      messagesEl.appendChild(node);
    } else {
      messagesEl.appendChild(buildAssistantMessage(m, i === lastAssistant));
    }
  });
  messagesEl.scrollTop = messagesEl.scrollHeight;
}

/* Re-render the visible conversation, then re-attach the live reply bubble if
   one is generating for it (5.7). */
function renderMessagesWithStream() {
  renderMessages();
  const gen = state.current ? state.gens.get(state.current.id) : null;
  if (gen) renderStream(gen.ui);
}

/* ============================== Export ============================== */

/* Pull the filename out of a Content-Disposition header (quoted or RFC 5987). */
function filenameFromDisposition(header) {
  if (!header) return "";
  const star = /filename\*=UTF-8''([^;]+)/i.exec(header);
  if (star) {
    try {
      return decodeURIComponent(star[1]);
    } catch {
      /* malformed — fall through to the plain form */
    }
  }
  const m = /filename="?([^";]+)"?/i.exec(header);
  return m ? m[1].trim() : "";
}

/* Download a URL as a file. Fetches first so an error body (e.g. an expired
   session's JSON) is never saved as the file: 401 re-prompts for login, any
   other failure toasts, and only a successful response is blob-downloaded using
   the server's Content-Disposition filename. */
async function downloadUrl(url) {
  let res;
  try {
    res = await fetch(url, { credentials: "same-origin" });
  } catch {
    toast("Download failed — network error");
    return;
  }
  if (res.status === 401) {
    handleUnauthorized();
    return;
  }
  if (!res.ok) {
    toast((await readError(res)) || "Download failed (" + res.status + ")");
    return;
  }
  const blob = await res.blob();
  const href = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = href;
  a.rel = "noopener";
  a.download = filenameFromDisposition(res.headers.get("Content-Disposition"));
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(href), 0);
}

/* Conversation export menu (feature 5): Markdown transcript or raw JSON. */
function openExportMenu() {
  if (!state.current) return;
  showMenu(exportBtn, [
    {
      label: "Export Markdown",
      onClick: () => downloadUrl("/api/conversations/" + enc(state.current.id) + "/export?format=md"),
    },
    {
      label: "Export JSON",
      onClick: () => downloadUrl("/api/conversations/" + enc(state.current.id) + "/export?format=json"),
    },
  ]);
}

/* File-type glyph for an attachment chip, from MIME then extension. */
function fileGlyph(name, mime) {
  const m = (mime || "").toLowerCase();
  if (m.startsWith("image/")) return "🖼️";
  if (m.startsWith("audio/")) return "🎵";
  if (m.startsWith("video/")) return "🎬";
  if (m === "application/pdf") return "📕";
  const ext = (name || "").toLowerCase().split(".").pop();
  switch (ext) {
    case "png": case "jpg": case "jpeg": case "gif": case "webp": case "bmp":
      case "tif": case "tiff": case "svg": return "🖼️";
    case "mp3": case "wav": case "m4a": case "ogg": case "flac": case "opus": case "aac":
      return "🎵";
    case "mp4": case "mov": case "webm": case "mkv": case "avi": return "🎬";
    case "pdf": return "📕";
    case "doc": case "docx": case "odt": case "rtf": case "txt": case "md": return "📄";
    case "xls": case "xlsx": case "ods": case "csv": case "tsv": return "📊";
    case "ppt": case "pptx": case "odp": return "📈";
    case "zip": case "rar": case "7z": case "tar": case "gz": return "🗜️";
    case "json": case "xml": case "yaml": case "yml": case "toml":
      case "go": case "py": case "js": case "ts": case "java": case "rs": case "c":
      case "cpp": case "h": case "sh": case "sql": case "html": case "css":
      return "🧩";
    default: return "📎";
  }
}

/* A read-only chip for a file attached to a sent message (metadata only). */
function attachmentChip(a) {
  const chip = el("span", "attachment-chip");
  chip.title = (a.mime ? a.mime + " · " : "") + (a.name || "file");
  const icon = el("span", "attachment-chip-icon");
  icon.textContent = fileGlyph(a.name, a.mime);
  const name = el("span", "attachment-chip-name");
  name.textContent = a.name || "file";
  chip.append(icon, name);
  const size = fmtBytes(a.size);
  if (size) {
    const s = el("span", "attachment-chip-size");
    s.textContent = size;
    chip.appendChild(s);
  }
  return chip;
}

function buildUserMessage(m) {
  const wrap = el("div", "msg msg-user");
  const bubble = el("div", "msg-bubble");
  const text = el("div", "msg-text");
  text.textContent = m.content;
  bubble.appendChild(text);
  const atts = Array.isArray(m.attachments) ? m.attachments : [];
  if (atts.length > 0) {
    const row = el("div", "msg-attachments");
    for (const a of atts) row.appendChild(attachmentChip(a));
    bubble.appendChild(row);
  }
  const footer = el("div", "msg-footer");
  const actions = el("span", "msg-actions");
  // Copy sits before Edit, mirroring the assistant row (Copy before Retry).
  // Nothing to copy for a media-only message, so the action is not offered.
  if (typeof m.content === "string" && m.content.trim() !== "") actions.appendChild(copyButton(m));
  actions.appendChild(actionButton("Edit", () => startEditUserMessage(m, text, bubble, footer)));
  footer.appendChild(actions);
  bubble.appendChild(footer);
  wrap.appendChild(bubble);
  return wrap;
}

/* Inline edit of a user message (feature 5). On Save: POST the edit, drop the
   trailing messages, then reuse regenerate() to stream a fresh reply. */
function startEditUserMessage(m, textEl, bubble, footer) {
  if (currentGenerating()) {
    toast("Wait for the current reply to finish");
    return;
  }
  const ta = el("textarea", "msg-edit-input");
  ta.value = m.content;
  ta.rows = Math.min(10, Math.max(2, (m.content.match(/\n/g) || []).length + 1));
  const editActions = el("div", "msg-edit-actions");
  const save = el("button", "btn btn-primary msg-edit-save");
  save.type = "button";
  save.textContent = "Save";
  const cancel = el("button", "btn btn-ghost msg-edit-cancel");
  cancel.type = "button";
  cancel.textContent = "Cancel";
  editActions.append(save, cancel);

  textEl.hidden = true;
  footer.hidden = true;
  bubble.insertBefore(ta, textEl.nextSibling);
  bubble.appendChild(editActions);
  ta.focus();
  ta.setSelectionRange(ta.value.length, ta.value.length);

  // Escape cancels the editor from anywhere — the textarea, Save, or Cancel —
  // so a document-level handler (removed in restore) is used rather than a
  // keydown scoped to the textarea.
  function onEditKeydown(e) {
    if (e.key !== "Escape") return;
    e.preventDefault();
    restore();
  }

  function restore() {
    document.removeEventListener("keydown", onEditKeydown, true);
    ta.remove();
    editActions.remove();
    textEl.hidden = false;
    footer.hidden = false;
  }

  document.addEventListener("keydown", onEditKeydown, true);
  cancel.addEventListener("click", restore);
  save.addEventListener("click", async () => {
    const content = ta.value.trim();
    if (!content) {
      toast("Message cannot be empty");
      return;
    }
    save.disabled = true;
    cancel.disabled = true;
    try {
      await api(
        "/api/conversations/" + enc(state.current.id) + "/messages/" + enc(m.id) + "/edit",
        { method: "POST", headers: JSON_HEADERS, body: JSON.stringify({ content }) }
      );
      m.content = content;
      const idx = state.currentMessages.indexOf(m);
      if (idx >= 0) state.currentMessages = state.currentMessages.slice(0, idx + 1);
      renderMessages();
      await regenerate();
    } catch (err) {
      save.disabled = false;
      cancel.disabled = false;
      if (!(err instanceof AuthError)) toast(err.message || "Failed to edit message");
    }
  });
}

function thinkingSummary(opts) {
  if (typeof opts.durationMs === "number" && typeof opts.reasoningTokens === "number") {
    return "Thought for " + fmtDuration(opts.durationMs) + " · " + opts.reasoningTokens + " tokens";
  }
  return "Thought";
}

function buildThinking(text, opts) {
  opts = opts || {};
  const details = el("details", "thinking");
  if (settings.thinking === "expanded") details.open = true;
  if (settings.thinking === "hidden") details.classList.add("thinking-hidden");
  const summary = document.createElement("summary");
  summary.textContent = opts.summary || thinkingSummary(opts);
  const body = el("div", "thinking-body");
  body.textContent = text;
  details.append(summary, body);
  return details;
}

function actionButton(label, onClick) {
  const btn = el("button", "msg-action");
  btn.type = "button";
  btn.textContent = label;
  btn.addEventListener("click", (e) => {
    e.preventDefault();
    onClick(btn);
  });
  return btn;
}

async function copyMessage(m, btn) {
  const raw = typeof m.content === "string" ? m.content : "";
  if (!raw.trim()) {
    toast("Nothing to copy");
    return;
  }
  try {
    await copyText(raw);
  } catch {
    toast("Copy failed");
    return;
  }
  toast("Copied");
  btn.textContent = "Copied!";
  setTimeout(() => {
    btn.textContent = "Copy";
  }, 1500);
}

/* Copy action shared by user and assistant footers, so both look and behave
   the same. Only the message text is copied — never the footer labels or the
   attachment chips. */
function copyButton(m) {
  const btn = actionButton("Copy", () => copyMessage(m, btn));
  btn.title = "Copy message text";
  btn.setAttribute("aria-label", "Copy message text");
  return btn;
}

function buildAssistantFooter(m, isLast) {
  const footer = el("div", "msg-footer");
  const meta = el("span", "msg-meta");
  meta.textContent = footerMetaText(
    m.model,
    fmtMsgCost(m.cost_micros, m.model),
    fmtTps(calcTps(m))
  );
  footer.appendChild(meta);

  const actions = el("span", "msg-actions");
  // Speak/stop: server TTS when configured, else the on-device Web Speech API.
  if (speechReady("tts") || window.speechSynthesis) {
    const speakId = m.id || m.role + ":" + (m.content || "").slice(0, 40);
    actions.appendChild(
      actionButton(currentSpeakId === speakId ? "Stop" : "Speak", (btn) => speakMessage(m, btn))
    );
  }
  actions.appendChild(copyButton(m));
  // Continue from here (fork): needs the server-side message id, which an
  // optimistic (just-streamed) message only gains after the refresh below.
  if (m.id && state.current) {
    const fork = actionButton("Continue from here", (btn) => forkFromMessage(m, btn));
    fork.title = "Copy this chat up to here into a new chat";
    fork.setAttribute("aria-label", fork.title);
    fork.disabled = currentGenerating();
    actions.appendChild(fork);
  }
  if (isLast) actions.appendChild(actionButton("Retry", () => regenerate()));
  footer.appendChild(actions);
  return footer;
}

function buildAssistantMessage(m, isLast) {
  const wrap = el("div", "msg msg-assistant");
  const bubble = el("div", "msg-bubble");
  if (m.reasoning) {
    bubble.appendChild(
      buildThinking(m.reasoning, {
        durationMs: typeof m.duration_ms === "number" ? m.duration_ms : null,
        reasoningTokens: typeof m.reasoning_tokens === "number" ? m.reasoning_tokens : null,
      })
    );
  }
  if (Array.isArray(m.tools) && m.tools.length > 0) {
    bubble.appendChild(buildToolsBlock(m.tools));
  }
  // The reply text comes first; produced media/files follow it, at the bottom of
  // the message where the user actually looks for them (5.x fix).
  const hasText = typeof m.content === "string" && m.content.trim() !== "";
  if (hasText) {
    const content = el("div", "msg-content markdown");
    content.innerHTML = renderMarkdown(m.content);
    enhanceMarkdown(content);
    renderDiagrams(content);
    bubble.appendChild(content);
  }
  const hasImages = Array.isArray(m.images) && m.images.length > 0;
  if (hasImages) bubble.appendChild(buildImagesBlock(m.images));
  const hasArtifacts = Array.isArray(m.artifacts) && m.artifacts.length > 0;
  if (hasArtifacts) bubble.appendChild(buildArtifactsBlock(m.artifacts));
  // A media-only message (image/artifact, no text) has no cost/model footer
  // (and no Retry, which would replace it with a text reply).
  if (hasText || !(hasImages || hasArtifacts)) bubble.appendChild(buildAssistantFooter(m, isLast));
  wrap.appendChild(bubble);
  return wrap;
}

/* Render generated images (feature 3.1) referenced by an assistant message.
   Bytes are served by GET /api/images/{id}; clicking opens the full size. */
function buildImagesBlock(images) {
  const wrap = el("div", "msg-images");
  for (const img of images) {
    if (!img || !img.id) continue;
    const link = document.createElement("a");
    link.href = "/api/images/" + enc(img.id);
    link.target = "_blank";
    link.rel = "noopener";
    const pic = document.createElement("img");
    pic.className = "msg-image";
    pic.src = "/api/images/" + enc(img.id);
    pic.alt = img.prompt || "Generated image";
    pic.loading = "lazy";
    link.appendChild(pic);
    wrap.appendChild(link);
  }
  return wrap;
}

/* Render agent-produced files (feature 5.8) referenced by an assistant message
   as download chips. Bytes are served by GET /api/artifacts/{id} as an
   attachment, so the chip is a plain download link. */
function buildArtifactsBlock(artifacts) {
  const wrap = el("div", "msg-artifacts");
  for (const a of artifacts) {
    if (!a || !a.id) continue;
    wrap.appendChild(artifactChip(a));
  }
  return wrap;
}

/* A download chip for one produced file, reusing the attachment-chip styling. */
function artifactChip(a) {
  const link = document.createElement("a");
  link.className = "attachment-chip";
  link.href = "/api/artifacts/" + enc(a.id);
  link.setAttribute("download", a.name || "file");
  link.title = "Download " + (a.mime ? a.mime + " · " : "") + (a.name || "file");
  const icon = el("span", "attachment-chip-icon");
  icon.textContent = fileGlyph(a.name, a.mime);
  const name = el("span", "attachment-chip-name");
  name.textContent = a.name || "file";
  link.append(icon, name);
  const size = fmtBytes(a.size);
  if (size) {
    const s = el("span", "attachment-chip-size");
    s.textContent = size;
    link.appendChild(s);
  }
  return link;
}

function renderTotalCost() {
  const hasCost = state.currentMessages.some((m) => typeof m.cost_micros === "number");
  if (!state.current || !hasCost) {
    totalCostEl.hidden = true;
    return;
  }
  const total = state.currentMessages.reduce(
    (sum, m) => sum + (typeof m.cost_micros === "number" ? m.cost_micros : 0),
    0
  );
  const free = total === 0 && state.current && isFreeModel(state.current.model);
  totalCostEl.textContent = "Total: " + (free ? "Free" : fmtMicros(total));
  totalCostEl.hidden = false;
}

/* ============================== Markdown ============================== */

function configureMarked() {
  marked.use({
    gfm: true,
    breaks: true,
    renderer: {
      /* Neutralize raw HTML in model output (no sanitizer vendored). */
      html(token) {
        return escapeHtml(token.text);
      },
      link(token) {
        const text = this.parser.parseInline(token.tokens);
        const title = token.title ? ' title="' + escapeHtml(token.title) + '"' : "";
        return (
          '<a href="' +
          escapeHtml(sanitizeUrl(token.href)) +
          '"' +
          title +
          ' target="_blank" rel="noopener noreferrer">' +
          text +
          "</a>"
        );
      },
    },
    extensions: [
      {
        /* Markdown eats the backslash in \( \) \[ \], which would leave the
           maths delimiters as plain brackets before KaTeX ever sees them. Keep
           the raw text; code spans and fences are separate tokens, so they are
           never touched. */
        name: "mathDelimiters",
        level: "inline",
        start(src) {
          const paren = src.indexOf("\\(");
          const bracket = src.indexOf("\\[");
          if (paren < 0) return bracket < 0 ? undefined : bracket;
          if (bracket < 0) return paren;
          return Math.min(paren, bracket);
        },
        tokenizer(src) {
          const m = /^(\\\([\s\S]+?\\\)|\\\[[\s\S]+?\\\])/.exec(src);
          if (!m) return undefined;
          /* Escaped for the same reason renderer.html escapes: this token
             bypasses marked's own text handling, and KaTeX reads the DOM's
             textContent, so entities decode back before typesetting. */
          return { type: "text", raw: m[0], text: escapeHtml(m[0]) };
        },
      },
    ],
  });
}

function sanitizeUrl(url) {
  const u = String(url || "").trim();
  if (/^(https?:|mailto:|#|\/)/i.test(u)) return u;
  return "#";
}

function renderMarkdown(text) {
  try {
    return marked.parse(text || "");
  } catch {
    return "<p>" + escapeHtml(text) + "</p>";
  }
}

function enhanceMarkdown(container) {
  container.querySelectorAll("pre code").forEach((code) => {
    // Mermaid source is diagram input, not code to highlight (and highlight.js
    // has no such language, so it warns on every streaming render).
    if (code.dataset.highlighted || code.classList.contains("language-mermaid")) return;
    try {
      hljs.highlightElement(code);
    } catch {
      /* highlighting is best-effort */
    }
  });
  container.querySelectorAll("pre").forEach((pre) => {
    if (pre.querySelector(".copy-btn")) return;
    const btn = el("button", "copy-btn");
    btn.type = "button";
    btn.textContent = "Copy";
    btn.setAttribute("aria-label", "Copy code to clipboard");
    btn.addEventListener("click", async () => {
      const code = pre.querySelector("code");
      await copyText(code ? code.innerText : pre.innerText);
      btn.textContent = "Copied!";
      setTimeout(() => {
        btn.textContent = "Copy";
      }, 1500);
    });
    pre.appendChild(btn);
  });
  typesetMath(container);
}

/* ============================== Maths + diagrams ============================== */
/* KaTeX and Mermaid are vendored, not CDN, and loaded on first need: inject the
   tag, remember the promise. Plain paths are correct — the static handler
   serves them under the shell's content hash, so a new app.js (which is what a
   vendored upgrade changes) rotates the SW cache that holds them. They are
   deliberately absent from sw.js ASSETS: a chat with no maths must not pay for
   them. Versions are recorded in static/vendor/README.md. */
const KATEX_ASSETS = [
  "vendor/katex/katex.min.css",
  "vendor/katex/katex.min.js",
  "vendor/katex/contrib/auto-render.min.js",
];
const MERMAID_ASSETS = ["vendor/mermaid/mermaid.min.js"];
const vendorPending = new Map();

function loadAsset(url) {
  return new Promise((resolve, reject) => {
    const css = url.endsWith(".css");
    const node = document.createElement(css ? "link" : "script");
    if (css) {
      node.rel = "stylesheet";
      node.href = url;
    } else {
      node.src = url;
    }
    node.onload = () => resolve();
    node.onerror = () => reject(new Error("Could not load " + url));
    document.head.appendChild(node);
  });
}

function loadVendor(key, urls) {
  if (!vendorPending.has(key)) {
    // In order, not in parallel: auto-render binds window.katex as it loads.
    vendorPending.set(
      key,
      urls.reduce((p, url) => p.then(() => loadAsset(url)), Promise.resolve())
    );
  }
  return vendorPending.get(key);
}

/* Cheap guard so a chat without maths never loads KaTeX (or scans the DOM). */
const MATH_HINT = /\$|\\\(|\\\[/;

/* Typeset on every markdown render: auto-render only touches text nodes and
   skips pre/code by default, so code spans and blocks are never parsed. */
function typesetMath(container) {
  if (!MATH_HINT.test(container.textContent || "")) return;
  loadVendor("katex", KATEX_ASSETS)
    .then(() => {
      if (!container.isConnected) return;
      try {
        renderMathInElement(container, {
          delimiters: [
            { left: "$$", right: "$$", display: true },
            { left: "\\[", right: "\\]", display: true },
            { left: "$", right: "$", display: false },
            { left: "\\(", right: "\\)", display: false },
          ],
          throwOnError: false,
          // Malformed maths keeps the text the model wrote, in the text colour.
          errorColor: "inherit",
          strict: "ignore",
        });
      } catch {
        /* never let a formula break the message */
      }
    })
    .catch(() => {});
}

/* Diagrams render only once a reply is finished — every streaming delta would
   otherwise re-layout the whole diagram. The source stays a code block until
   then, and forever if Mermaid is missing or rejects it. */
let mermaidSeq = 0;

function renderDiagrams(container) {
  const blocks = [...container.querySelectorAll("pre > code.language-mermaid")];
  if (blocks.length === 0) return;
  loadVendor("mermaid", MERMAID_ASSETS)
    .then(async () => {
      try {
        // "default" on a light panel: one rendering that is legible in both
        // themes, instead of re-rendering every diagram on a theme switch.
        mermaid.initialize({ startOnLoad: false, securityLevel: "strict", theme: "default" });
      } catch {
        return;
      }
      for (const code of blocks) {
        const pre = code.parentElement;
        const src = code.textContent;
        if (!pre || !pre.isConnected) continue;
        try {
          const { svg } = await mermaid.render("mmd" + ++mermaidSeq, src);
          const box = el("div", "msg-mermaid");
          box.innerHTML = svg;
          pre.replaceWith(box);
        } catch {
          /* malformed diagram: leave the code block (and its copy button) alone */
        }
      }
    })
    .catch(() => {});
}

/* ============================== Scrolling ============================== */

function isNearBottom() {
  return messagesEl.scrollHeight - messagesEl.scrollTop - messagesEl.clientHeight < 120;
}

function scrollToBottom() {
  messagesEl.scrollTop = messagesEl.scrollHeight;
}

/* ============================== SSE parsing ============================== */

/* Manual SSE frame parser: lines "event: X" / "data: Y", blank line dispatches,
   ": comment" lines (keepalives) are ignored. */
function createSSEParser(onEvent) {
  let buf = "";
  let eventType = "message";
  let dataLines = [];

  function dispatch() {
    if (dataLines.length > 0) {
      onEvent(eventType, dataLines.join("\n"));
    }
    eventType = "message";
    dataLines = [];
  }

  function handleLine(line) {
    if (line === "") {
      dispatch();
      return;
    }
    if (line.startsWith(":")) return; // comment / keepalive
    const colon = line.indexOf(":");
    let field = line;
    let value = "";
    if (colon !== -1) {
      field = line.slice(0, colon);
      value = line.slice(colon + 1);
      if (value.startsWith(" ")) value = value.slice(1);
    }
    if (field === "event") eventType = value;
    else if (field === "data") dataLines.push(value);
  }

  return {
    feed(chunk) {
      buf += chunk;
      let idx;
      while ((idx = buf.indexOf("\n")) !== -1) {
        let line = buf.slice(0, idx);
        buf = buf.slice(idx + 1);
        if (line.endsWith("\r")) line = line.slice(0, -1);
        handleLine(line);
      }
    },
    end() {
      if (buf.length > 0) {
        let line = buf;
        if (line.endsWith("\r")) line = line.slice(0, -1);
        handleLine(line);
        buf = "";
      }
      dispatch();
    },
  };
}

/* ============================== Streaming chat ============================== */

/* ==== Generation bookkeeping (Phase 5.7): per-conversation, never aborted on
   navigation. A reply keeps streaming (or polling) in the background. ==== */

function isVisibleConv(convId) {
  return !!state.current && state.current.id === convId;
}

/* True when this conversation runs as an agent (from the open conv or the list). */
function convAgentMode(convId) {
  if (state.current && state.current.id === convId) return !!state.current.agent_mode;
  const conv = state.conversations.find((c) => c.id === convId);
  return !!(conv && conv.agent_mode);
}

function genFor(convId) {
  return state.gens.get(convId) || null;
}

/* Display title for a conversation id (for background-completion toasts). */
function convTitle(convId) {
  const conv = state.conversations.find((c) => c.id === convId);
  if (conv && conv.title) return conv.title;
  if (state.current && state.current.id === convId && state.current.title) {
    return state.current.title;
  }
  return "chat";
}

/* True when the conversation currently on screen is generating a reply. */
function currentGenerating() {
  return !!(state.current && state.gens.has(state.current.id));
}

/* The composer (send/stop/attach/mic) reflects the visible conversation only. */
function syncComposerState() {
  const on = currentGenerating();
  input.disabled = on;
  sendBtn.hidden = on;
  stopBtn.hidden = !on;
  updateSendBtn();
  updateAttachBtn();
  updateMicBtn();
}

/* Refresh the "N generating" chip and the sidebar (per-row spinners). */
function updateGenIndicators() {
  if (genCount) {
    const n = state.gens.size;
    genCount.hidden = n === 0;
    genCount.textContent = n + " generating";
  }
  renderConvoList();
}

function updateSendBtn() {
  // An attachment with no text is a valid message (image-only sends), so the
  // button enables on either typed text or a pending attachment.
  const hasText = input.value.trim() !== "";
  sendBtn.disabled =
    currentGenerating() || isUploading() || (!hasText && state.pendingAttachments.length === 0);
}

/* ============================== Agent mode (composer) ============================== */

/* The chip reflects the open conversation; before one exists it reflects the
   local draft choice, which is applied right after the chat is created. */
function agentActive() {
  return state.current ? !!state.current.agent_mode : !!state.agentDraft;
}

function agentAvailable() {
  return state.flags.agentEnabled && state.flags.toolsEnabled;
}

function agentUnavailableReason() {
  if (!state.flags.agentEnabled) return "Agent mode is turned off on this server.";
  if (!state.flags.toolsEnabled) return "Agent mode needs tools, which are turned off on this server.";
  return "";
}

function syncAgentChip() {
  if (!agentBtn) return;
  const available = agentAvailable();
  const reason = agentUnavailableReason();
  agentBtn.hidden = !available;
  agentBtn.disabled = !available;
  const on = available && agentActive();
  agentBtn.setAttribute("aria-pressed", on ? "true" : "false");
  agentBtn.title = available
    ? on
      ? "Agent mode on — long jobs, files persist between steps"
      : "Turn on agent mode"
    : reason;
  /* Same state, mirrored on the phone overflow menu that hides this chip. */
  if (composerMenuBtn) {
    composerMenuBtn.classList.toggle("is-on", on);
    composerMenuBtn.setAttribute(
      "aria-label",
      on ? "More actions, agent mode on" : "More actions"
    );
  }
  if (agentHint) {
    agentHint.hidden = !reason && !on;
    // Only touch the live region when the text actually changes, so a screen
    // reader announces the reason once instead of on every sync.
    const hintText = reason || "Long jobs, files persist between steps";
    if (agentHint.textContent !== hintText) agentHint.textContent = hintText;
  }
}

async function toggleAgentMode() {
  if (!agentAvailable()) return;
  const on = !agentActive();
  if (!state.current) {
    state.agentDraft = on;
    syncAgentChip();
    return;
  }
  const prev = !!state.current.agent_mode;
  state.current.agent_mode = on;
  syncAgentChip();
  try {
    const updated = await patchConversation({ agent_mode: on });
    applyConvUpdate(updated);
  } catch (err) {
    state.current.agent_mode = prev;
    if (!(err instanceof AuthError)) toast(err.message);
  }
  syncAgentChip();
}

function newStreamUI() {
  return {
    convId: null,
    bubble: null,
    contentEl: null,
    thinkingEl: null,
    thinkingBody: null,
    toolsEl: null,
    tools: [],
    footerEl: null,
    footerMeta: null,
    agentEl: null,
    agent: null,
    queued: 0,
    textBuf: "",
    reasoningBuf: "",
    usage: null,
    model: null,
    messageId: null,
    done: false,
    failed: false,
    reattaching: false,
    errorText: "",
    firstTokenAt: 0,
    durationMs: null,
  };
}

/* Ensure the live bubble exists AND is attached to the visible conversation.
   Returns false when the conversation is not on screen (nothing is rendered) or
   when the bubble was detached by a re-render (it is rebuilt). */
function ensureStreamBubble(ui) {
  if (!isVisibleConv(ui.convId)) return false;
  if (ui.bubble && ui.bubble.isConnected) return true;
  ui.bubble = null;
  ui.contentEl = null;
  ui.thinkingEl = null;
  ui.thinkingBody = null;
  ui.toolsEl = null;
  ui.footerEl = null;
  ui.footerMeta = null;
  ui.agentEl = null;
  const wrap = el("div", "msg msg-assistant");
  ui.bubble = el("div", "msg-bubble");
  wrap.appendChild(ui.bubble);
  messagesEl.appendChild(wrap);
  return true;
}

function renderStreamThinking(ui) {
  if (!ensureStreamBubble(ui)) return;
  if (!ui.thinkingEl) {
    ui.thinkingEl = buildThinking("", { summary: "Thinking…" });
    ui.thinkingBody = ui.thinkingEl.querySelector(".thinking-body");
    // Keep the agent progress caption above everything else in the bubble.
    ui.bubble.insertBefore(ui.thinkingEl, ui.agentEl || ui.bubble.firstChild);
  }
  ui.thinkingBody.textContent = ui.reasoningBuf;
}

/* Rebuild the live bubble from accumulated buffers. Used when returning to a
   conversation that is still generating, or after a reattach poll. */
function renderStream(ui, keepScroll) {
  if (!ensureStreamBubble(ui)) return;
  // Follow the bottom only when the user has not scrolled away. A background job
  // is polled ~1s; forcing the bottom would fight the user's scroll (5.x fix).
  const stick = keepScroll ? isNearBottom() : true;
  // Preserve what the user expanded across the rebuild.
  const prevTools = ui.bubble.querySelector(".msg-tools");
  const toolState = prevTools
    ? {
        outerOpen: prevTools.open,
        openIdx: [...prevTools.querySelectorAll(".msg-tool")].flatMap((d, i) => (d.open ? [i] : [])),
      }
    : null;
  ui.bubble.innerHTML = "";
  ui.thinkingEl = null;
  ui.thinkingBody = null;
  ui.toolsEl = null;
  ui.contentEl = null;
  ui.footerEl = null;
  ui.footerMeta = null;
  ui.agentEl = null;
  if (ui.reasoningBuf) renderStreamThinking(ui);
  if (ui.tools && ui.tools.length) renderStreamTools(ui, toolState);
  if (ui.textBuf) {
    ui.contentEl = el("div", "msg-content markdown");
    ui.contentEl.innerHTML = renderMarkdown(ui.textBuf);
    enhanceMarkdown(ui.contentEl);
    ui.bubble.appendChild(ui.contentEl);
  }
  renderStreamFooter(ui);
  renderAgentCaption(ui);
  if (stick) scrollToBottom();
}

/* One subtle caption at the top of the live bubble: agent step progress, or a
   queued notice while another agent job from this user is still running. */
function renderAgentCaption(ui) {
  ui.agentEl = null;
  let text = "";
  if (ui.queued) {
    text =
      "Queued — your next agent job starts when the current one finishes (position " +
      ui.queued +
      ")";
  } else if (
    ui.agent &&
    ui.agent.enabled &&
    typeof ui.agent.step === "number" &&
    ui.agent.step > 0
  ) {
    text = "Step " + ui.agent.step + "/" + (ui.agent.max_steps || 60);
  }
  // The stream dropped but the job is still running server-side, so the caption
  // says we are catching up rather than that anything failed.
  if (ui.reattaching) text = text ? "Reconnecting… · " + text : "Reconnecting…";
  if (!text || !ensureStreamBubble(ui)) return;
  const caption = el("p", "agent-caption");
  caption.textContent = text;
  if (ui.queued || ui.reattaching) caption.setAttribute("role", "status");
  ui.agentEl = caption;
  ui.bubble.insertBefore(caption, ui.bubble.firstChild);
}

/* Cheap signature of the live buffers, so the poll only re-renders (and only
   follows the bottom) when something actually changed. */
function genSignature(ui) {
  return (
    (ui.textBuf || "").length +
    "|" +
    (ui.reasoningBuf || "").length +
    "|" +
    (ui.tools || []).map((t) => t.name + ":" + t.status + ":" + (t.output || "").length).join(",") +
    "|" +
    (ui.agent ? "a" + ui.agent.step : "") +
    (ui.queued ? "q" + ui.queued : "")
  );
}

/* ============================== Tool activity (Phase 2.4, collapsible 4.1) ============================== */

function toolIcon(status) {
  if (status === "done") return "🔧";
  if (status === "error") return "⚠️";
  return "⏳";
}

/* Pretty-print a tool's JSON arguments; fall back to the raw string. */
function fmtToolArgs(args) {
  if (!args) return "";
  const s = String(args);
  try {
    return JSON.stringify(JSON.parse(s), null, 2);
  } catch {
    return s;
  }
}

/* One labelled, monospace block (Input / Output / Error). */
function toolSection(label, text, isError) {
  const sec = el("div", "msg-tool-section");
  const head = el("div", "msg-tool-label");
  head.textContent = label;
  const pre = el("pre", "msg-tool-pre" + (isError ? " msg-tool-pre-error" : ""));
  pre.textContent = text; // textContent → never inject markup (XSS-safe)
  sec.append(head, pre);
  return sec;
}

/* One tool call as a collapsible <details> with Input/Output sections. Errors
   auto-expand so a failure is visible without a tap. */
function buildToolItem(t) {
  const item = el("details", "msg-tool");
  if (t.status === "error") item.classList.add("msg-tool-error");
  const summary = document.createElement("summary");
  summary.className = "msg-tool-summary";
  const dur = t.duration_ms ? " · " + fmtDuration(t.duration_ms) : "";
  summary.textContent =
    toolIcon(t.status) +
    " " +
    (t.name || "tool") +
    " · " +
    (t.status || "") +
    dur +
    (t.summary ? " · " + t.summary : "");
  item.appendChild(summary);

  const body = el("div", "msg-tool-body");
  const argsText = fmtToolArgs(t.args);
  if (argsText) body.appendChild(toolSection("Input", argsText));
  if (t.output) body.appendChild(toolSection("Output", t.output));
  if (t.error) body.appendChild(toolSection("Error", t.error, true));
  if (t.truncated) {
    const note = el("p", "msg-tool-note");
    note.textContent = "Truncated for display.";
    body.appendChild(note);
  }
  if (body.childElementCount > 0) item.appendChild(body);
  return item;
}

/* Collapsible wrapper for a message's tool calls. Shows a count/status line and
   auto-expands when any call errored. */
function buildToolsBlock(tools) {
  const wrap = el("details", "msg-tools");
  const done = tools.filter((t) => t.status === "done").length;
  const errs = tools.filter((t) => t.status === "error").length;
  const running = tools.filter((t) => t.status === "running").length;
  const parts = [];
  if (done) parts.push(done + " done");
  if (errs) parts.push(errs + " error" + (errs === 1 ? "" : "s"));
  if (running) parts.push(running + " running");
  const summary = document.createElement("summary");
  summary.className = "msg-tools-summary";
  summary.textContent =
    "🔧 " + tools.length + " tool" + (tools.length === 1 ? "" : "s") +
    (parts.length ? " · " + parts.join(", ") : "");
  wrap.appendChild(summary);

  const body = el("div", "msg-tools-body");
  for (const t of tools) body.appendChild(buildToolItem(t));
  wrap.appendChild(body);
  if (errs > 0) wrap.classList.add("msg-tools-error");
  return wrap;
}

/* Upsert a tool activity entry from an SSE "tool" event and re-render. */
function updateToolActivity(ui, payload) {
  if (!ui.tools) ui.tools = [];
  const name = payload.name || "tool";
  const status = payload.status || "running";
  const entry = {
    name,
    status,
    summary: payload.summary || "",
    args: payload.args || "",
    output: payload.output || "",
    error: payload.error || "",
    duration_ms: payload.duration_ms || 0,
    truncated: !!payload.truncated,
  };
  if (status === "running") {
    ui.tools.push(entry);
  } else {
    let updated = false;
    // Close the FIRST matching running entry (tools run in call order), so two
    // calls to the same tool in one turn keep their own args/output.
    for (let i = 0; i < ui.tools.length; i++) {
      if (ui.tools[i].name === name && ui.tools[i].status === "running") {
        ui.tools[i] = entry;
        updated = true;
        break;
      }
    }
    if (!updated) ui.tools.push(entry);
  }
  renderStreamTools(ui);
}

function renderStreamTools(ui, state) {
  if (!ui.tools || ui.tools.length === 0) return;
  if (!ensureStreamBubble(ui)) return;
  if (!ui.toolsEl) {
    ui.toolsEl = el("div", "msg-tools-slot");
    // Keep the live tool block after the thinking block and before the reply
    // text, matching the final render order.
    const anchor =
      ui.contentEl ||
      (ui.thinkingEl
        ? ui.thinkingEl.nextSibling
        : ui.agentEl
          ? ui.agentEl.nextSibling
          : ui.bubble.firstChild);
    ui.bubble.insertBefore(ui.toolsEl, anchor);
  }
  // Preserve what the user expanded across the live rebuild, so a tool they
  // opened does not snap shut on the next tool event.
  const prev = ui.toolsEl.querySelector(".msg-tools");
  const outerOpen = state ? state.outerOpen : prev ? prev.open : false;
  const openIdx = state
    ? state.openIdx
    : prev
      ? [...prev.querySelectorAll(".msg-tool")].flatMap((d, i) => (d.open ? [i] : []))
      : [];
  ui.toolsEl.innerHTML = "";
  const block = buildToolsBlock(ui.tools);
  block.open = outerOpen;
  const items = block.querySelectorAll(".msg-tool");
  for (const i of openIdx) if (items[i]) items[i].open = true;
  ui.toolsEl.appendChild(block);
}

/* chars/4 tokens over elapsed seconds — approximate, marked with "~". */
function liveTps(ui) {
  if (!settings.showTps || !ui.firstTokenAt) return null;
  const elapsed = (performance.now() - ui.firstTokenAt) / 1000;
  if (elapsed <= 0) return null;
  const tokens = (ui.textBuf.length + ui.reasoningBuf.length) / 4;
  const v = tokens / elapsed;
  if (!isFinite(v) || v <= 0) return null;
  return (v >= 10 ? v.toFixed(1) : v.toFixed(2)) + " tok/s";
}

function renderStreamFooter(ui) {
  if (!ensureStreamBubble(ui)) return;
  if (!ui.footerEl) {
    ui.footerEl = el("div", "msg-footer");
    ui.footerMeta = el("span", "msg-meta");
    ui.footerEl.appendChild(ui.footerMeta);
    ui.bubble.appendChild(ui.footerEl);
  }
  const cost = ui.usage ? fmtMsgCost(ui.usage.cost_micros, ui.model) : null;
  const live = liveTps(ui);
  ui.footerMeta.textContent = footerMetaText(ui.model, cost, live ? "~" + live : null);
}

function showStreamError(ui, message) {
  if (!ensureStreamBubble(ui)) return;
  const err = el("div", "msg-error");
  err.textContent = "⚠ " + message;
  ui.bubble.appendChild(err);
  if (isNearBottom()) scrollToBottom();
}

function markStopped(ui) {
  if (!ensureStreamBubble(ui)) return;
  const note = el("div", "msg-footer");
  note.textContent = "Stopped";
  ui.bubble.appendChild(note);
}

function handleStreamEvent(type, data, ui) {
  let payload = {};
  if (data) {
    try {
      payload = JSON.parse(data);
    } catch {
      payload = {};
    }
  }
  const visible = isVisibleConv(ui.convId);
  switch (type) {
    case "meta":
      ui.messageId = payload.message_id || null;
      ui.model = payload.model || null;
      if (visible) ensureStreamBubble(ui);
      break;
    case "reasoning":
      if (!ui.firstTokenAt) ui.firstTokenAt = performance.now();
      ui.reasoningBuf += payload.delta || "";
      if (visible) {
        renderStreamThinking(ui);
        renderStreamFooter(ui);
      }
      break;
    case "text": {
      if (!ui.firstTokenAt) ui.firstTokenAt = performance.now();
      const stick = visible && isNearBottom();
      ui.textBuf += payload.delta || "";
      if (visible) {
        ensureStreamBubble(ui);
        if (!ui.contentEl) {
          ui.contentEl = el("div", "msg-content markdown");
          if (ui.footerEl) ui.bubble.insertBefore(ui.contentEl, ui.footerEl);
          else ui.bubble.appendChild(ui.contentEl);
        }
        ui.contentEl.innerHTML = renderMarkdown(ui.textBuf);
        enhanceMarkdown(ui.contentEl);
        renderStreamFooter(ui);
        if (stick) scrollToBottom();
      }
      break;
    }
    case "usage":
      ui.usage = payload;
      if (visible) renderStreamFooter(ui);
      break;
    case "tool": {
      const stick = visible && isNearBottom();
      updateToolActivity(ui, payload);
      if (stick) scrollToBottom();
      break;
    }
    case "done":
      ui.done = true;
      ui.durationMs = ui.firstTokenAt ? Math.round(performance.now() - ui.firstTokenAt) : null;
      if (payload.title) {
        const conv = state.conversations.find((c) => c.id === ui.convId);
        if (conv) conv.title = payload.title;
        if (state.current && state.current.id === ui.convId) state.current.title = payload.title;
      }
      finalizeStream(ui);
      renderConvoList();
      if (!visible) toast("Reply ready in " + convTitle(ui.convId));
      break;
    case "error":
      ui.failed = true;
      ui.errorText = payload.message || "Something went wrong";
      if (visible) showStreamError(ui, ui.errorText);
      else toast("Reply failed in " + convTitle(ui.convId));
      break;
  }
}

function finalizeStream(ui) {
  // Ignore a stream that finished after the user navigated elsewhere.
  if (!state.current || (ui.convId && state.current.id !== ui.convId)) return;
  const usage = ui.usage || {};
  state.currentMessages.push({
    role: "assistant",
    content: ui.textBuf,
    reasoning: ui.reasoningBuf || null,
    model: ui.model,
    cost_micros: typeof usage.cost_micros === "number" ? usage.cost_micros : null,
    prompt_tokens: typeof usage.prompt_tokens === "number" ? usage.prompt_tokens : null,
    completion_tokens: typeof usage.completion_tokens === "number" ? usage.completion_tokens : null,
    cached_tokens: typeof usage.cached_tokens === "number" ? usage.cached_tokens : null,
    reasoning_tokens:
      typeof usage.reasoning_tokens === "number" ? usage.reasoning_tokens : null,
    duration_ms: ui.durationMs,
    // Tool activity is persisted server-side (2.10) using the same
    // running→done collapse, so this optimistic copy converges with the
    // refresh below without a flicker.
    tools: ui.tools && ui.tools.length ? ui.tools.slice() : null,
  });
  // Rebuild so Copy/Retry + footers appear, then enrich with server fields.
  renderMessages();
  renderTotalCost();
  refreshCurrentConversation();
}

function rollbackOptimisticUserMessage(text) {
  state.currentMessages.pop();
  const nodes = messagesEl.querySelectorAll(".msg");
  if (nodes.length > 0) nodes[nodes.length - 1].remove();
  input.value = text;
  autosizeInput();
  updateSendBtn();
}

/* Shared SSE POST path. `body` is JSON-encoded when present. `onFatal` runs
   when the request fails before/without streaming (rollback hook). */
async function streamAssistant(opts) {
  const convId = opts.convId;
  if (!convId) return;
  if (state.gens.has(convId)) {
    toast("A reply is already generating in this chat");
    if (opts.onFatal) opts.onFatal();
    return;
  }
  const controller = new AbortController();
  const ui = newStreamUI();
  ui.convId = convId;
  const gen = { convId, controller, ui, status: "running", pollTimer: null, agentTimer: null };
  state.gens.set(convId, gen);
  updateGenIndicators();
  syncComposerState();

  let res;
  try {
    res = await fetch(opts.path, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "text/event-stream" },
      body: opts.body ? JSON.stringify(opts.body) : undefined,
      signal: controller.signal,
    });
  } catch (err) {
    endGeneration(convId);
    if (err.name !== "AbortError") {
      toast("Network error — message not sent");
      if (opts.onFatal) opts.onFatal();
    }
    return;
  }

  if (res.status === 401) {
    endGeneration(convId);
    handleUnauthorized();
    return;
  }

  // Agent queue: another agent job from this user is running, so the server
  // accepted the message without a stream. The reply starts on its own; the
  // snapshot poll below transitions it to running without a reload.
  if (res.status === 202) {
    let position = 1;
    try {
      const j = await res.json();
      if (j && typeof j.position === "number" && j.position > 0) position = j.position;
    } catch {
      /* keep position 1 */
    }
    gen.status = "queued";
    gen.ui.queued = position;
    if (isVisibleConv(convId)) renderStream(gen.ui);
    schedulePoll(convId);
    return;
  }

  if (!res.ok || !res.body) {
    let message = "Request failed (" + res.status + ")";
    try {
      const j = await res.json();
      if (j && j.error) message = j.error;
    } catch {
      /* keep default */
    }
    endGeneration(convId);
    toast(message);
    if (opts.onFatal) opts.onFatal();
    return;
  }

  // Agent step progress is only in the snapshot, so poll it beside the stream.
  if (convAgentMode(convId)) {
    gen.agentTimer = setTimeout(() => pollAgentProgress(convId), 1000);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  const parser = createSSEParser((type, data) => handleStreamEvent(type, data, ui));
  let aborted = false;
  try {
    for (;;) {
      const chunk = await reader.read();
      if (chunk.done) break;
      parser.feed(decoder.decode(chunk.value, { stream: true }));
    }
    parser.feed(decoder.decode());
    parser.end();
  } catch (err) {
    // Only a Stop the user asked for is a verdict. A frozen-and-restored page
    // aborts the body too, and that reply is still running server-side.
    if (err.name === "AbortError" && gen.stoppedByUser) {
      aborted = true;
      markStopped(ui);
    }
    // Any other read error is not a verdict: the job keeps running server-side,
    // so the finally block asks the snapshot before calling the turn failed.
  } finally {
    if (!ui.done && !ui.failed && !aborted) {
      await reattachAfterDrop(convId, gen, ui);
    } else {
      endGeneration(convId);
      // The live bubble is thrown away either way: a reply stopped without a
      // terminal frame, or one that ended in an error, both need the server's
      // rows so the optimistic user message gets its real id (Edit/Retry use it).
      if (!ui.done && isVisibleConv(convId)) {
        refreshCurrentConversation().then((applied) => {
          // The refresh rebuilds from server rows, dropping the failure notice;
          // re-attach it. `applied === false` (e.g. the chat was deleted) still
          // has the notice on screen, so there is nothing to restore.
          if (applied && ui.errorText) showStreamError(ui, ui.errorText);
        });
      }
    }
  }
}

/* The read loop ended without a terminal frame (network drop, or a body that
   just closed). Replies run server-side (internal/server/jobs.go relayJob: "A
   disconnect only unsubscribes"), so this is not a failed turn: ask the
   snapshot, and while the job still runs hand the generation to the same poll
   path a page reload uses. */
async function reattachAfterDrop(convId, gen, ui) {
  let snap = null;
  try {
    snap = await api("/api/conversations/" + enc(convId) + "/generation");
  } catch (err) {
    if (err instanceof AuthError) {
      endGeneration(convId);
      return;
    }
  }
  // Stop, a delete or a fresh send may have replaced this generation meanwhile.
  if (state.gens.get(convId) !== gen) return;
  if (snap && !(snap.active || snap.status === "queued")) {
    // The turn is over (or never started): rebuild from server rows so the
    // optimistic user message gets its real id, then report the drop only when
    // nothing landed for it.
    endGeneration(convId);
    const applied = await refreshCurrentConversation();
    if (!applied) return;
    const last = state.currentMessages[state.currentMessages.length - 1];
    if (last && last.role === "user" && snap.status !== "stopped") {
      const text = snap.error || "Connection interrupted";
      if (isVisibleConv(convId)) showStreamError(ui, text);
      else toast("Reply failed in " + convTitle(convId) + ": " + text);
    }
    return;
  }
  // Still running — or the server did not answer at all, in which case the poll
  // retries and three misses in a row show the "connection lost" notice.
  // pollGeneration applies the whole snapshot, agent step included, so the
  // stream's progress timer must not run beside it (two timers = two GET/s).
  if (gen.agentTimer) clearTimeout(gen.agentTimer);
  gen.agentTimer = null;
  gen.controller = null;
  gen.status = snap && snap.status === "queued" ? "queued" : "running";
  if (!snap) gen.snapFails = 1;
  ui.reattaching = true;
  if (snap) applySnapshot(ui, snap);
  if (isVisibleConv(convId)) renderStream(ui, true);
  schedulePoll(convId);
}

/* Drop a generation record and refresh the composer/indicators. */
function endGeneration(convId) {
  const gen = state.gens.get(convId);
  if (!gen) return;
  if (gen.pollTimer) clearTimeout(gen.pollTimer);
  if (gen.agentTimer) clearTimeout(gen.agentTimer);
  state.gens.delete(convId);
  updateGenIndicators();
  syncComposerState();
  applyShellUpdate();
}

/* Explicitly stop the reply generating in convId (server-side cancel + local
   abort of the relay fetch). */
async function stopGeneration(convId) {
  if (!convId) return;
  const gen = state.gens.get(convId);
  try {
    await api("/api/conversations/" + enc(convId) + "/generation/stop", { method: "POST" });
  } catch (err) {
    if (err instanceof AuthError) return;
    /* 404 = already finished; fall through and clean up locally */
  }
  if (gen && gen.controller) {
    // Marks the abort as the user's, so the read loop does not mistake a
    // transport abort (page frozen) for a Stop.
    gen.stoppedByUser = true;
    try {
      gen.controller.abort();
    } catch {
      /* already aborted */
    }
  } else if (gen) {
    markStopped(gen.ui);
    endGeneration(convId);
    if (isVisibleConv(convId)) refreshCurrentConversation();
  }
}

/* ==== Reattach after a reload: poll the server snapshot for a running reply. ==== */

function applySnapshot(ui, snap) {
  ui.messageId = snap.message_id || null;
  ui.model = snap.model || null;
  ui.reasoningBuf = snap.reasoning || "";
  ui.tools = Array.isArray(snap.tools) ? snap.tools : [];
  ui.textBuf = snap.content || "";
  ui.usage = snap.usage || null;
  applyAgentProgress(ui, snap);
  if (ui.textBuf && !ui.firstTokenAt) ui.firstTokenAt = performance.now();
}

/* Agent step / queue position come only from the snapshot (SSE frames carry no
   step count). Kept separate so the streaming path can poll just this. */
function applyAgentProgress(ui, snap) {
  ui.agent = snap && snap.agent ? snap.agent : null;
  ui.queued =
    snap && snap.status === "queued" ? (snap.agent && snap.agent.queue_position) || 1 : 0;
}

async function probeGeneration(convId) {
  if (state.gens.has(convId)) return;
  let snap;
  try {
    snap = await api("/api/conversations/" + enc(convId) + "/generation");
  } catch {
    return;
  }
  if (!snap || !(snap.active || snap.status === "queued")) {
    // The job finished between the conversation load and this probe: pull the
    // persisted reply (the load may have raced it).
    if (snap && snap.status === "done" && isVisibleConv(convId)) refreshCurrentConversation();
    return;
  }
  if (state.gens.has(convId)) return;
  const ui = newStreamUI();
  ui.convId = convId;
  applySnapshot(ui, snap);
  state.gens.set(convId, {
    convId,
    controller: null,
    ui,
    status: snap.status === "queued" ? "queued" : "running",
    pollTimer: null,
    agentTimer: null,
  });
  updateGenIndicators();
  if (isVisibleConv(convId)) {
    renderMessages();
    renderStream(ui);
    syncComposerState();
  }
  schedulePoll(convId);
}

function schedulePoll(convId) {
  const gen = state.gens.get(convId);
  if (!gen) return;
  gen.pollTimer = setTimeout(() => pollGeneration(convId), 1000);
}

async function pollGeneration(convId) {
  const gen = state.gens.get(convId);
  if (!gen) return;
  let snap;
  try {
    snap = await api("/api/conversations/" + enc(convId) + "/generation");
  } catch (err) {
    if (err instanceof AuthError) return;
    // A hidden page's probes fail without the server being down: a suspended
    // page wakes with dead timers and a sleeping radio. Give up only while the
    // page is visible (visibilitychange also resets the count on return).
    if (document.hidden) {
      gen.snapFails = 0;
      schedulePoll(convId);
      return;
    }
    // Three snapshot requests in a row with no answer means the server is down
    // or restarting: stop polling and say so instead of spinning forever.
    gen.snapFails = (gen.snapFails || 0) + 1;
    if (gen.snapFails >= 3) {
      const wasVisible = isVisibleConv(convId);
      // Drop the caption first: "Reconnecting…" would contradict the notice.
      gen.ui.reattaching = false;
      if (gen.ui.agentEl) gen.ui.agentEl.remove();
      endGeneration(convId);
      const msg = "Connection lost — reload to resume";
      if (wasVisible) showStreamError(gen.ui, msg);
      else toast(convTitle(convId) + ": " + msg);
      return;
    }
    schedulePoll(convId);
    return;
  }
  gen.snapFails = 0;
  if (!snap || !(snap.active || snap.status === "queued")) {
    const status = snap ? snap.status : "none";
    const wasVisible = isVisibleConv(convId);
    endGeneration(convId);
    if (wasVisible) refreshCurrentConversation();
    else if (status === "done") toast("Reply ready in " + convTitle(convId));
    return;
  }
  applySnapshot(gen.ui, snap);
  // Only re-render (and only follow the bottom) when something actually changed,
  // so a ~1s poll never fights the user's scroll.
  const sig = genSignature(gen.ui);
  if (isVisibleConv(convId) && sig !== gen.ui.lastSig) {
    gen.ui.lastSig = sig;
    renderStream(gen.ui, true);
  }
  schedulePoll(convId);
}

/* Agent jobs report step progress only in the generation snapshot, so an SSE
   reply in an agent conversation polls it alongside the stream. Only the
   agent/queue fields are touched — never the streaming text buffers. */
async function pollAgentProgress(convId) {
  const gen = state.gens.get(convId);
  // Only the live-stream path needs this: after a reattach there is no stream
  // (controller is null) and pollGeneration carries the agent fields, so a
  // second timer would just double the request rate.
  if (!gen || !gen.controller || gen.ui.done || gen.ui.failed) return;
  let snap;
  try {
    snap = await api("/api/conversations/" + enc(convId) + "/generation");
  } catch {
    if (state.gens.get(convId) === gen && gen.controller) {
      gen.agentTimer = setTimeout(() => pollAgentProgress(convId), 1000);
    }
    return;
  }
  // The stream may have finished while this request was in flight; a late
  // render here would resurrect a stale live bubble over the persisted reply.
  if (state.gens.get(convId) !== gen || gen.ui.done || gen.ui.failed) return;
  const before = genSignature(gen.ui);
  applyAgentProgress(gen.ui, snap);
  if (isVisibleConv(convId) && genSignature(gen.ui) !== before) renderStream(gen.ui, true);
  if (state.gens.get(convId) === gen && gen.controller && !gen.ui.done && !gen.ui.failed) {
    gen.agentTimer = setTimeout(() => pollAgentProgress(convId), 1000);
  }
}

async function sendMessage(conv, text) {
  const attachments = state.pendingAttachments.filter((a) => a && a.id);
  const userMsg = {
    role: "user",
    content: text,
    cost_micros: null,
    attachments: attachments.map((a) => ({ id: a.id, name: a.name, mime: a.mime, size: a.size })),
  };
  state.currentMessages.push(userMsg);
  messagesEl.appendChild(buildUserMessage(userMsg));
  scrollToBottom();

  const snapshot = state.pendingAttachments.slice();
  clearPendingAttachments();

  const body = { content: text };
  if (attachments.length > 0) body.attachment_ids = attachments.map((a) => a.id);
  // Vision input (5.1, hardened): include the inline bytes of image attachments
  // only when the conversation's model is vision-capable; for any other model
  // the server ignores them and folds the OCR text instead. The count + total
  // inline-byte caps keep the request under the server limits so a send can
  // never fail with 400 on the 5th image or an oversized payload. Bytes are
  // never persisted.
  const vmodel = modelById(conv.model);
  if (vmodel && vmodel.vision) {
    const images = [];
    let total = 0;
    let dropped = 0;
    for (const a of attachments) {
      if (!a || !a.dataUrl) continue;
      if (images.length >= MAX_VISION_IMAGES || total + a.dataUrl.length > MAX_VISION_TOTAL_BYTES) {
        dropped++;
        continue;
      }
      images.push(a.dataUrl);
      total += a.dataUrl.length;
    }
    if (images.length > 0) body.images = images;
    if (dropped > 0) {
      toast("Dropped " + dropped + " image" + (dropped === 1 ? "" : "s") + " over the inline limit");
    }
  }

  await streamAssistant({
    path: "/api/conversations/" + enc(conv.id) + "/messages",
    convId: conv.id,
    body,
    onFatal: () => {
      rollbackOptimisticUserMessage(text);
      // Restore the chips so the user can retry without re-uploading.
      state.pendingAttachments = snapshot;
      renderAttachments();
    },
  });
}

async function regenerate() {
  if (!state.current || currentGenerating()) return;
  const msgs = state.currentMessages;
  let lastUser = -1;
  for (let i = msgs.length - 1; i >= 0; i--) {
    if (msgs[i].role === "user") {
      lastUser = i;
      break;
    }
  }
  if (lastUser === -1) {
    toast("Nothing to retry");
    return;
  }
  // Server deletes assistant messages after the last user message.
  state.currentMessages = msgs.slice(0, lastUser + 1);
  renderMessages();
  await streamAssistant({
    path: "/api/conversations/" + enc(state.current.id) + "/regenerate",
    convId: state.current.id,
    onFatal: () => refreshCurrentConversation(),
  });
}

/* "Continue from here" (fork): copy this chat up to one message into a new chat,
   then land on it. The server caps the copy, so a huge chat answers 413. */
async function forkFromMessage(m, btn) {
  if (!state.current || !m.id) return;
  if (currentGenerating()) {
    toast("Wait for the current reply to finish");
    return;
  }
  const source = state.current.id;
  btn.disabled = true;
  try {
    const fork = await api("/api/conversations/" + enc(source) + "/fork", {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({ message_id: m.id }),
    });
    await loadConversations();
    await openConversation(fork.id);
    toast("Continued in a new chat");
  } catch (err) {
    if (err instanceof AuthError) return;
    if (err instanceof ApiError && err.status === 413) {
      toast("This chat is too large to fork");
    } else {
      toast(err.message || "Could not continue from here");
    }
  } finally {
    btn.disabled = false;
  }
}

/* ============================== Attachments (2.3) ============================== */

const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024;
const MAX_ATTACHMENTS = 20;

function fmtBytes(n) {
  if (typeof n !== "number" || n < 0) return "";
  if (n < 1024) return n + " B";
  if (n < 1024 * 1024) return (n / 1024).toFixed(n < 10 * 1024 ? 1 : 0) + " KB";
  if (n < 1024 * 1024 * 1024) return (n / (1024 * 1024)).toFixed(1) + " MB";
  return (n / (1024 * 1024 * 1024)).toFixed(n < 10 * 1024 * 1024 * 1024 ? 1 : 0) + " GB";
}

function isUploading() {
  // True while any attachment is uploading OR being transcribed in the
  // background (async media, 4.5b) — the send button stays disabled until ready.
  return state.pendingAttachments.some((a) => a && (a.uploading || a.status === "pending"));
}

function updateAttachBtn() {
  attachBtn.disabled =
    currentGenerating() ||
    isUploading() ||
    state.pendingAttachments.length >= MAX_ATTACHMENTS;
}

/* POST multipart/form-data to /api/attachments; returns the stored metadata. */
async function uploadAttachment(file, filename) {
  const fd = new FormData();
  fd.append("file", file, filename || file.name || "image");
  const res = await fetch("/api/attachments", { method: "POST", body: fd });
  if (res.status === 401) {
    handleUnauthorized();
    throw new AuthError("unauthorized");
  }
  if (!res.ok) {
    throw new ApiError((await readError(res)) || "Upload failed (" + res.status + ")", res.status);
  }
  return res.json();
}

// Poll a pending media attachment until its background transcription finishes
// (or fails), updating its chip in place. Bounded to ~10 minutes.
async function pollAttachment(a) {
  for (let i = 0; i < 300; i++) {
    await new Promise((r) => setTimeout(r, 2000));
    if (state.pendingAttachments.indexOf(a) === -1) return; // removed by the user
    let meta;
    try {
      meta = await api("/api/attachments/" + enc(a.id));
    } catch (err) {
      if (err instanceof AuthError) return;
      continue; // transient — keep polling
    }
    if (meta.status && meta.status !== "pending") {
      a.status = meta.status;
      a.chars = meta.chars || 0;
      a.error = meta.error || "";
      renderAttachments();
      return;
    }
  }
  if (state.pendingAttachments.indexOf(a) !== -1) {
    a.status = "error";
    a.error = "transcription timed out";
    renderAttachments();
  }
}

function renderAttachments() {
  const atts = state.pendingAttachments;
  attachmentsBar.innerHTML = "";
  attachmentsBar.hidden = atts.length === 0;
  for (const a of atts) {
    const failed = a.status === "error";
    const chip = el(
      "span",
      "attachment-chip" + (a.uploading ? " uploading" : "") + (failed ? " error" : "")
    );
    if (a.isImage && a.dataUrl) {
      chip.classList.add("attachment-chip-image");
      const thumb = el("img", "attachment-thumb");
      thumb.src = a.dataUrl;
      thumb.alt = "";
      chip.appendChild(thumb);
    }
    const name = el("span", "attachment-chip-name");
    name.textContent = a.name;
    name.title = failed && a.error ? a.name + " — " + a.error : a.name;
    chip.appendChild(name);
    const meta = el("span", "attachment-chip-size");
    if (a.uploading) meta.textContent = "uploading…";
    else if (a.status === "pending") meta.textContent = "transcribing…";
    else if (failed) meta.textContent = "failed";
    else meta.textContent = fmtBytes(a.size);
    chip.appendChild(meta);
    if (!a.uploading) {
      const remove = el("button", "attachment-remove");
      remove.type = "button";
      remove.setAttribute("aria-label", "Remove " + a.name);
      remove.textContent = "✕";
      remove.addEventListener("click", () => removeAttachment(a));
      chip.appendChild(remove);
    }
    attachmentsBar.appendChild(chip);
  }
  updateSendBtn();
  updateAttachBtn();
}

/* Removing a pending chip deletes the server copy to free storage. Attachments
   that were already sent are never removed here. */
function removeAttachment(a) {
  const i = state.pendingAttachments.indexOf(a);
  if (i !== -1) state.pendingAttachments.splice(i, 1);
  renderAttachments();
  if (a.id) {
    fetch("/api/attachments/" + enc(a.id), { method: "DELETE" }).catch(() => {});
  }
}

function clearPendingAttachments() {
  state.pendingAttachments = [];
  renderAttachments();
}

async function onFilesSelected() {
  const files = Array.from(fileInput.files || []);
  fileInput.value = "";
  await addFiles(files);
}

/* ===== Vision input helpers (5.1): browser-side image downscale + data URI ===== */

// Largest edge kept before sending an image inline; long edge beyond this adds
// cost without helping the model much. Mirrors the OCR downscale convention.
const MAX_IMAGE_DIM = 1568;
// Vision send caps (mirror the server: <=4 images, <=16 MB total inline). The
// browser budget is a touch smaller (12 MB) so the request stays comfortably
// under the server's limit even with JSON overhead.
const MAX_VISION_IMAGES = 4;
const MAX_VISION_TOTAL_BYTES = 12 * 1024 * 1024;

/* Read a Blob as a base64 data URI (the wire shape both dialects accept). */
function blobToDataURL(blob) {
  return new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => resolve(fr.result);
    fr.onerror = () => reject(fr.error || new Error("could not read the image"));
    fr.readAsDataURL(blob);
  });
}

/* Downscale an image so the upload and the inline vision payload stay small.
   Returns a Blob; a non-image, a small enough image, or any failure returns the
   original file. Animated GIFs and SVGs are left untouched. */
async function downscaleImage(file) {
  const type = file.type || "";
  if (!type.startsWith("image/") || type === "image/gif" || type === "image/svg+xml") {
    return file;
  }
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_IMAGE_DIM / Math.max(bitmap.width, bitmap.height));
    if (scale >= 1 && file.size <= 1.5 * 1024 * 1024) {
      if (bitmap.close) bitmap.close();
      return file;
    }
    const w = Math.max(1, Math.round(bitmap.width * scale));
    const h = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    canvas.getContext("2d").drawImage(bitmap, 0, 0, w, h);
    if (bitmap.close) bitmap.close();
    const outType = type === "image/png" ? "image/png" : "image/jpeg";
    const blob = await new Promise((res) => canvas.toBlob(res, outType, 0.9));
    return blob && blob.size < file.size ? blob : file;
  } catch (_) {
    return file; // fall back to the original bytes
  }
}

/* Upload a batch of files (picker, paste, or drop), adding a chip per file. */
async function addFiles(files) {
  if (!files || files.length === 0 || currentGenerating()) return;

  const room = MAX_ATTACHMENTS - state.pendingAttachments.length;
  if (room <= 0) {
    toast("At most " + MAX_ATTACHMENTS + " files per message");
    return;
  }
  const chosen = files.slice(0, room);
  if (files.length > chosen.length) {
    toast("Only the first " + MAX_ATTACHMENTS + " files were added");
  }

  // Cap image attachments at the vision limit so the send path can never exceed
  // the server's 4-image cap. Non-image files are unaffected.
  let imageCount = state.pendingAttachments.filter((a) => a && a.isImage).length;
  let imagesDropped = false;
  for (const original of chosen) {
    if (original.size > MAX_ATTACHMENT_BYTES) {
      toast(original.name + " is larger than 10 MB");
      continue;
    }
    const isImage = (original.type || "").startsWith("image/");
    if (isImage && imageCount >= MAX_VISION_IMAGES) {
      imagesDropped = true;
      continue;
    }
    if (isImage) imageCount++;
    let file = original;
    if (isImage) {
      file = await downscaleImage(original);
    }
    const name = original.name || (isImage ? "image.png" : "file");
    const placeholder = {
      id: null, name, size: file.size, mime: file.type || original.type,
      uploading: true, isImage,
    };
    state.pendingAttachments.push(placeholder);
    renderAttachments();
    try {
      // Capture the (downscaled) bytes for inline vision use before uploading;
      // the server keeps only metadata, so these bytes live only in this tab.
      const dataUrl = isImage ? await blobToDataURL(file) : null;
      const meta = await uploadAttachment(file, name);
      meta.dataUrl = dataUrl;
      meta.isImage = isImage;
      const i = state.pendingAttachments.indexOf(placeholder);
      if (i !== -1) {
        state.pendingAttachments[i] = meta;
        if (meta.status === "pending") pollAttachment(meta);
      }
    } catch (err) {
      const i = state.pendingAttachments.indexOf(placeholder);
      if (i !== -1) state.pendingAttachments.splice(i, 1);
      if (!(err instanceof AuthError)) toast(err.message);
    }
    renderAttachments();
  }
  if (imagesDropped) toast("At most " + MAX_VISION_IMAGES + " images per message");
}

/* Paste an image (e.g. a screenshot) straight into the composer (5.1/5.6). */
function onComposerPaste(e) {
  const items = (e.clipboardData && e.clipboardData.items) || [];
  const files = [];
  for (const it of items) {
    if (it.kind === "file" && (it.type || "").startsWith("image/")) {
      const f = it.getAsFile();
      if (f) files.push(f);
    }
  }
  if (files.length > 0) {
    e.preventDefault();
    addFiles(files);
  }
}

/* ============================== Voice: STT + TTS (3.5 / 3.6) ============================== */

const MAX_TTS_CHARS = 4000;
const ttsCache = new Map(); // message id -> Blob
let mediaRecorder = null;
let recordedChunks = [];
let micState = "idle"; // idle | recording | transcribing
let currentAudio = null; // <audio> currently playing
let currentSpeakBtn = null; // button to reset when playback ends
let currentSpeakId = null; // message id currently being spoken

/* speechReady reports whether the server has the feature configured + enabled. */
function speechReady(kind) {
  return kind === "stt"
    ? !!(state.speech.stt_available && state.speech.stt_enabled)
    : !!(state.speech.tts_available && state.speech.tts_enabled);
}

function canRecord() {
  return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder);
}

/* Load availability for the composer buttons (any signed-in user). */
async function loadSpeechStatus() {
  try {
    const s = await api("/api/speech/status");
    state.speech = {
      stt_available: !!(s && s.stt_available),
      stt_enabled: !!(s && s.stt_enabled),
      tts_available: !!(s && s.tts_available),
      tts_enabled: !!(s && s.tts_enabled),
      tts_voice: (s && s.tts_voice) || "",
    };
  } catch {
    /* leave the defaults (off) */
  }
  updateMicBtn();
  // Re-render so the per-message speak buttons reflect availability.
  if (state.currentMessages.length) renderMessages();
}

function updateMicBtn() {
  if (!micBtn) return;
  micBtn.hidden = !speechReady("stt");
  micBtn.disabled = currentGenerating() || micState === "transcribing";
}

function setMicState(next) {
  micState = next;
  if (!micBtn) return;
  micBtn.classList.toggle("recording", next === "recording");
  micBtn.classList.toggle("transcribing", next === "transcribing");
  const label =
    next === "recording"
      ? "Stop recording"
      : next === "transcribing"
        ? "Transcribing…"
        : "Record voice message";
  micBtn.setAttribute("aria-label", label);
  micBtn.title = label;
  micBtn.disabled = currentGenerating() || next === "transcribing";
}

function toggleMic() {
  if (!speechReady("stt") || currentGenerating()) return;
  if (micState === "recording") {
    stopRecording();
    return;
  }
  if (micState === "transcribing") return;
  startRecording();
}

async function startRecording() {
  // No MediaRecorder (or a locked-down browser): fall back to a file picker.
  if (!canRecord()) {
    audioInput.click();
    return;
  }
  let stream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  } catch {
    toast("Microphone permission denied");
    return;
  }
  recordedChunks = [];
  try {
    mediaRecorder = new MediaRecorder(stream);
  } catch {
    stream.getTracks().forEach((t) => t.stop());
    audioInput.click();
    return;
  }
  mediaRecorder.addEventListener("dataavailable", (e) => {
    if (e.data && e.data.size > 0) recordedChunks.push(e.data);
  });
  mediaRecorder.addEventListener("stop", () => {
    stream.getTracks().forEach((t) => t.stop());
    const type = mediaRecorder && mediaRecorder.mimeType ? mediaRecorder.mimeType : "audio/webm";
    const blob = new Blob(recordedChunks, { type });
    recordedChunks = [];
    if (blob.size === 0) {
      setMicState("idle");
      return;
    }
    transcribeBlob(blob);
  });
  mediaRecorder.start();
  setMicState("recording");
}

function stopRecording() {
  if (mediaRecorder && mediaRecorder.state !== "inactive") {
    setMicState("transcribing");
    mediaRecorder.stop();
  } else {
    setMicState("idle");
  }
}

function audioExtension(type) {
  const t = String(type || "").toLowerCase();
  if (t.includes("mp4") || t.includes("aac") || t.includes("m4a")) return "m4a";
  if (t.includes("ogg")) return "ogg";
  if (t.includes("wav")) return "wav";
  if (t.includes("mpeg") || t.includes("mp3")) return "mp3";
  return "webm";
}

async function transcribeBlob(blob, name) {
  if (!speechReady("stt")) {
    setMicState("idle");
    return;
  }
  setMicState("transcribing");
  try {
    const fd = new FormData();
    fd.append("audio", blob, name || "recording." + audioExtension(blob.type));
    const res = await fetch("/api/stt", { method: "POST", body: fd });
    if (res.status === 401) {
      handleUnauthorized();
      throw new AuthError("unauthorized");
    }
    if (!res.ok) {
      throw new ApiError(
        (await readError(res)) || "Transcription failed (" + res.status + ")",
        res.status
      );
    }
    const data = await res.json();
    insertTranscript(data && data.text ? data.text : "");
  } catch (err) {
    if (!(err instanceof AuthError)) toast(err.message);
  } finally {
    setMicState("idle");
  }
}

/* Append the transcript to the composer (never clobber what is typed). */
function insertTranscript(text) {
  text = String(text || "").trim();
  if (!text) return;
  const cur = input.value;
  const sep = cur && !/\s$/.test(cur) ? " " : "";
  input.value = cur + sep + text;
  autosizeInput();
  updateSendBtn();
  input.focus();
}

function onAudioFileSelected() {
  const file = audioInput.files && audioInput.files[0];
  audioInput.value = "";
  if (!file) return;
  transcribeBlob(file, file.name);
}

/* Strip markdown/code so Piper reads prose, not syntax. */
function plainTextForSpeech(md) {
  let s = String(md || "");
  s = s.replace(/```[\s\S]*?```/g, " ");
  s = s.replace(/~~~[\s\S]*?~~~/g, " ");
  s = s.replace(/`([^`]*)`/g, "$1");
  s = s.replace(/!\[[^\]]*\]\([^)]*\)/g, " ");
  s = s.replace(/\[([^\]]*)\]\([^)]*\)/g, "$1");
  s = s.replace(/^\s{0,3}#{1,6}\s+/gm, "");
  s = s.replace(/^\s{0,3}>\s?/gm, "");
  s = s.replace(/^\s*[-*+]\s+/gm, "");
  s = s.replace(/^\s*\d+\.\s+/gm, "");
  s = s.replace(/^\s*\|.*\|\s*$/gm, (line) => line.replace(/\|/g, " "));
  s = s.replace(/[*_~]{1,3}/g, "");
  s = s.replace(/[ \t]+/g, " ");
  s = s.replace(/\n{3,}/g, "\n\n");
  return s.trim().slice(0, MAX_TTS_CHARS);
}

function stopSpeaking() {
  if (currentAudio) {
    try {
      currentAudio.pause();
    } catch {
      /* ignore */
    }
    currentAudio = null;
  }
  if (window.speechSynthesis) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      /* ignore */
    }
  }
  if (currentSpeakBtn) currentSpeakBtn.textContent = "Speak";
  currentSpeakBtn = null;
  currentSpeakId = null;
}

/* On-device fallback (Web Speech API) when no server TTS is configured. */
function speakWithBrowser(text) {
  if (!window.speechSynthesis) {
    toast("Text-to-speech is not available");
    return;
  }
  const utter = new SpeechSynthesisUtterance(text);
  utter.onend = () => stopSpeaking();
  utter.onerror = () => stopSpeaking();
  window.speechSynthesis.speak(utter);
}

async function speakMessage(m, btn) {
  const id = m.id || m.role + ":" + (m.content || "").slice(0, 40);
  if (currentSpeakId === id) {
    stopSpeaking();
    return;
  }
  stopSpeaking();
  const text = plainTextForSpeech(m.content);
  if (!text) {
    toast("Nothing to read aloud");
    return;
  }
  if (!speechReady("tts")) {
    if (window.speechSynthesis) {
      currentSpeakId = id;
      currentSpeakBtn = btn;
      btn.textContent = "Stop";
      speakWithBrowser(text);
    } else {
      toast("Text-to-speech is not available");
    }
    return;
  }
  btn.textContent = "…";
  try {
    let blob = ttsCache.get(id);
    if (!blob) {
      const res = await fetch("/api/tts", {
        method: "POST",
        headers: JSON_HEADERS,
        body: JSON.stringify({ text }),
      });
      if (res.status === 401) {
        handleUnauthorized();
        throw new AuthError("unauthorized");
      }
      if (!res.ok) {
        throw new ApiError((await readError(res)) || "Speech failed (" + res.status + ")", res.status);
      }
      blob = await res.blob();
      ttsCache.set(id, blob);
    }
    playSpeechBlob(id, blob, btn);
  } catch (err) {
    btn.textContent = "Speak";
    if (!(err instanceof AuthError)) toast(err.message);
  }
}

function playSpeechBlob(id, blob, btn) {
  const url = URL.createObjectURL(blob);
  const audio = new Audio(url);
  currentAudio = audio;
  currentSpeakId = id;
  currentSpeakBtn = btn;
  btn.textContent = "Stop";
  const done = () => {
    URL.revokeObjectURL(url);
    if (currentAudio === audio) {
      currentAudio = null;
      currentSpeakId = null;
      if (currentSpeakBtn === btn) {
        btn.textContent = "Speak";
        currentSpeakBtn = null;
      }
    }
  };
  audio.addEventListener("ended", done);
  audio.addEventListener("error", () => {
    done();
    toast("Could not play audio");
  });
  audio.play().catch(() => {
    done();
    toast("Could not play audio");
  });
}

/* ============================== Image generation (3.1) ============================== */

/* Show/hide the inline image-prompt bar; prefill it from the composer text. */
function setImageBar(open) {
  if (!imageBar) return;
  imageBar.hidden = !open;
  if (imageBtn) imageBtn.classList.toggle("active", open);
  if (open && imagePrompt) {
    if (!imagePrompt.value && input.value.trim()) imagePrompt.value = input.value.trim();
    imagePrompt.focus({ preventScroll: true });
  }
}

/* ===== Prompt enhancement + preview (feature 4.3) ===== */
let imageGenConv = null;

/* Open the preview modal: ensure a conversation, enhance the brief, and let the
   user edit the resulting prompt before generating. */
async function openImageGen(brief) {
  brief = (brief || "").trim();
  if (!brief) {
    toast("Enter an image prompt");
    return;
  }
  if (currentGenerating()) {
    toast("Wait for the current reply to finish");
    return;
  }
  try {
    imageGenConv = await ensureConversation();
  } catch (err) {
    if (!(err instanceof AuthError)) toast(err.message);
    return;
  }
  setImageBar(false);
  if (imageModalPrompt) imageModalPrompt.value = brief;
  setFormError(imageModalError, "");
  openModal(imageModal);
  await enhanceImagePrompt(brief);
}

/* Ask the server to rewrite a brief into a rich diffusion prompt (4.3). */
async function enhanceImagePrompt(brief) {
  if (!imageModalPrompt) return;
  const b = (brief || imageModalPrompt.value || "").trim();
  if (!b) {
    setFormError(imageModalError, "Enter an image prompt.");
    return;
  }
  if (imageModalNote) imageModalNote.textContent = "Enhancing the prompt for the image model…";
  setFormError(imageModalError, "");
  if (imageModalGenerate) imageModalGenerate.disabled = true;
  if (imageModalReenhance) imageModalReenhance.disabled = true;
  try {
    const res = await api("/api/images/enhance", {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({
        brief: b,
        conversation_id: imageGenConv ? imageGenConv.id : "",
      }),
    });
    if (res && res.prompt) imageModalPrompt.value = res.prompt;
    if (imageModalNote) {
      imageModalNote.textContent =
        res && res.enhanced
          ? "Prompt enhanced for the image model — edit it if you like, then generate."
          : "Using a basic prompt (enhancer unavailable) — edit it if you like, then generate.";
    }
  } catch (err) {
    if (err instanceof AuthError) return;
    setFormError(imageModalError, err.message);
    if (imageModalNote) {
      imageModalNote.textContent =
        "Could not enhance the prompt — edit it and generate anyway.";
    }
  } finally {
    if (imageModalGenerate) imageModalGenerate.disabled = false;
    if (imageModalReenhance) imageModalReenhance.disabled = false;
  }
}

/* Generate an image into the open conversation. The server persists the prompt
   and the resulting image as messages, so a refresh renders them. */
async function runImageGeneration(prompt) {
  prompt = (prompt || "").trim();
  if (!prompt) {
    toast("Enter an image prompt");
    return;
  }
  if (currentGenerating()) {
    toast("Wait for the current reply to finish");
    return;
  }

  let conv = imageGenConv;
  if (!conv) {
    try {
      conv = await ensureConversation();
    } catch (err) {
      if (!(err instanceof AuthError)) toast(err.message);
      return;
    }
  }
  imageGenConv = null;

  setImageBar(false);
  if (imageGenerate) imageGenerate.disabled = true;
  // Optimistic placeholder bubble (replaced by the persisted messages below).
  const wrap = el("div", "msg msg-assistant");
  const bubble = el("div", "msg-bubble");
  const note = el("div", "msg-content image-generating");
  note.textContent = "🎨 Generating image…";
  bubble.appendChild(note);
  wrap.appendChild(bubble);
  messagesEl.appendChild(wrap);
  scrollToBottom();

  try {
    await api("/api/images", {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({ prompt: prompt, conversation_id: conv.id }),
    });
    if (state.current && state.current.id === conv.id) {
      await refreshCurrentConversation();
    }
  } catch (err) {
    wrap.remove();
    if (!(err instanceof AuthError)) toast(err.message || "Image generation failed");
  } finally {
    if (imageGenerate) imageGenerate.disabled = false;
    if (imagePrompt) imagePrompt.value = "";
  }
}

/* ============================== Composer ============================== */

function autosizeInput() {
  // An empty textarea must not be measured: Chrome counts the wrapped
  // placeholder in scrollHeight, which grew the box and clipped it.
  if (input.value === "") {
    input.style.height = "";
    return;
  }
  input.style.height = "auto";
  input.style.height = Math.min(input.scrollHeight, 200) + "px";
}

/* ============================== Sidebar nav delegation ============================== */

function onNavClick(e) {
  const projectMenu = e.target.closest(".project-menu");
  if (projectMenu) {
    const item = projectMenu.closest(".project-item");
    if (item) openProjectMenu(item.dataset.projectId, projectMenu);
    return;
  }
  const projectLink = e.target.closest(".project-link");
  if (projectLink) {
    const item = projectLink.closest(".project-item");
    if (item) toggleProject(item.dataset.projectId);
    return;
  }
  const convoMenu = e.target.closest(".convo-menu");
  if (convoMenu) {
    const item = convoMenu.closest(".convo-item");
    if (item) openConvoMenu(item.dataset.id, convoMenu);
    return;
  }
  const convoPin = e.target.closest(".convo-pin");
  if (convoPin) {
    const item = convoPin.closest(".convo-item");
    if (item) togglePinned(item.dataset.id);
    return;
  }
  const convoLink = e.target.closest(".convo-link");
  if (convoLink) {
    const item = convoLink.closest(".convo-item");
    if (!item) return;
    const id = item.dataset.id;
    if (!state.current || state.current.id !== id) openConversation(id);
    else closeSidebar();
  }
}

/* ===== BEGIN chat search (feature A) — self-contained, safe to relocate ===== */

const searchInput = document.getElementById("search-input");
const searchClear = document.getElementById("search-clear");
const searchResults = document.getElementById("search-results");
const searchResultsList = document.getElementById("search-results-list");
const searchEmpty = document.getElementById("search-empty");
const searchLoading = document.getElementById("search-loading");
const convoNav = document.querySelector(".convo-nav");

const SEARCH_DEBOUNCE_MS = 250;
let searchDebounceTimer = null;
let searchSeq = 0; // guards against out-of-order responses

/* Toggle the "searching" mode: results replace the Projects/Chats sections. */
function setSearching(active) {
  searchResults.hidden = !active;
  searchClear.hidden = !active;
  if (convoNav) convoNav.classList.toggle("searching", active);
}

function clearSearch() {
  if (searchDebounceTimer) {
    clearTimeout(searchDebounceTimer);
    searchDebounceTimer = null;
  }
  searchSeq++;
  searchInput.value = "";
  searchResultsList.innerHTML = "";
  searchEmpty.hidden = true;
  searchLoading.hidden = true;
  setSearching(false);
}

function buildSearchHit(hit) {
  const li = el("li", "convo-item search-result-item");
  li.dataset.id = hit.id;

  const link = el("button", "convo-link search-hit");
  link.type = "button";

  const title = el("span", "search-hit-title");
  title.textContent = hit.title || "Untitled";
  link.appendChild(title);

  if (hit.snippet) {
    const snippet = el("span", "search-hit-snippet");
    snippet.textContent = hit.snippet;
    link.appendChild(snippet);
  }

  li.appendChild(link);
  return li;
}

function renderSearchResults(hits) {
  searchResultsList.innerHTML = "";
  for (const hit of hits) searchResultsList.appendChild(buildSearchHit(hit));
  searchEmpty.hidden = hits.length !== 0;
}

async function runSearch(rawQuery) {
  const q = (rawQuery || "").trim();
  if (!q) {
    clearSearch();
    return;
  }
  setSearching(true);
  searchEmpty.hidden = true;
  searchLoading.hidden = false;
  const seq = ++searchSeq;
  try {
    const data = await api("/api/search?q=" + enc(q));
    if (seq !== searchSeq) return; // a newer query started meanwhile
    const hits = data && Array.isArray(data.results) ? data.results : [];
    renderSearchResults(hits);
  } catch (err) {
    if (seq !== searchSeq) return;
    if (!(err instanceof AuthError)) {
      searchResultsList.innerHTML = "";
      searchEmpty.hidden = false;
      toast(err.message || "Search failed");
    }
  } finally {
    if (seq === searchSeq) searchLoading.hidden = true;
  }
}

function onSearchInput() {
  if (searchDebounceTimer) clearTimeout(searchDebounceTimer);
  const value = searchInput.value;
  if (!value.trim()) {
    clearSearch();
    return;
  }
  setSearching(true);
  searchEmpty.hidden = true;
  searchLoading.hidden = false;
  searchDebounceTimer = setTimeout(() => runSearch(value), SEARCH_DEBOUNCE_MS);
}

searchInput.addEventListener("input", onSearchInput);
searchInput.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    e.preventDefault();
    clearSearch();
    searchInput.blur();
  }
});
searchClear.addEventListener("click", () => {
  clearSearch();
  searchInput.focus();
});
searchResultsList.addEventListener("click", (e) => {
  const item = e.target.closest(".search-result-item");
  if (!item) return;
  const id = item.dataset.id;
  clearSearch();
  closeSidebar();
  openConversation(id);
});

/* ===== END chat search ===== */

/* ============================== Events ============================== */

function wireEvents() {
  /* Login: identifier (username or email) + password. */
  loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    setFormError(loginError, "");
    loginBtn.disabled = true;
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: JSON_HEADERS,
        body: JSON.stringify({
          identifier: loginIdentifier.value.trim(),
          password: loginPassword.value,
        }),
      });
      if (res.ok) {
        loginPassword.value = "";
        await afterAuth();
      } else if (res.status === 403) {
        // §9.3: pending approval or disabled account.
        const message = await readError(res);
        if (/approval|pending/i.test(message)) {
          setFormError(loginError, "Your account is awaiting admin approval.");
        } else if (/disabled/i.test(message)) {
          setFormError(loginError, "This account has been disabled.");
        } else {
          setFormError(loginError, message || "Access denied (403).");
        }
      } else if (res.status === 401) {
        setFormError(loginError, "Incorrect username/email or password.");
      } else {
        setFormError(loginError, (await readError(res)) || "Login failed (" + res.status + ").");
      }
    } catch {
      setFormError(loginError, "Cannot reach the server.");
    } finally {
      loginBtn.disabled = false;
    }
  });

  /* First-run admin creation. */
  setupForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    setFormError(setupError, "");
    if (setupPassword.value !== setupConfirm.value) {
      setFormError(setupError, "Passwords do not match.");
      return;
    }
    if (setupPassword.value.length < 8) {
      setFormError(setupError, "Password must be at least 8 characters.");
      return;
    }
    setupBtn.disabled = true;
    try {
      const res = await fetch("/api/auth/setup", {
        method: "POST",
        headers: JSON_HEADERS,
        body: JSON.stringify({
          username: setupUsername.value.trim(),
          email: setupEmail.value.trim(),
          password: setupPassword.value,
        }),
      });
      if (res.ok) {
        setupForm.reset();
        await afterAuth();
      } else if (res.status === 409) {
        setFormError(
          setupError,
          (await readError(res)) || "That username or email is already taken."
        );
      } else if (res.status === 403) {
        setFormError(setupError, "Setup is no longer available — an account already exists.");
      } else {
        setFormError(setupError, (await readError(res)) || "Setup failed (" + res.status + ").");
      }
    } catch {
      setFormError(setupError, "Cannot reach the server.");
    } finally {
      setupBtn.disabled = false;
    }
  });

  /* Self-registration. */
  registerForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    setFormError(registerError, "");
    if (registerPassword.value !== registerConfirm.value) {
      setFormError(registerError, "Passwords do not match.");
      return;
    }
    if (registerPassword.value.length < 8) {
      setFormError(registerError, "Password must be at least 8 characters.");
      return;
    }
    registerBtn.disabled = true;
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: JSON_HEADERS,
        body: JSON.stringify({
          username: registerUsername.value.trim(),
          email: registerEmail.value.trim(),
          password: registerPassword.value,
        }),
      });
      if (res.status === 202) {
        // Self-registration is now pending admin approval; no session is set.
        let message = "Your account is awaiting admin approval.";
        try {
          const j = await res.json();
          if (j && j.message) message = j.message;
        } catch {
          /* keep default */
        }
        registerForm.reset();
        showRegisterPending(message);
      } else if (res.ok) {
        registerForm.reset();
        await afterAuth();
      } else if (res.status === 403) {
        setFormError(registerError, "Registration is currently closed.");
      } else if (res.status === 409) {
        setFormError(
          registerError,
          (await readError(res)) || "That username or email is already taken."
        );
      } else {
        setFormError(
          registerError,
          (await readError(res)) || "Registration failed (" + res.status + ")."
        );
      }
    } catch {
      setFormError(registerError, "Cannot reach the server.");
    } finally {
      registerBtn.disabled = false;
    }
  });

  showRegisterBtn.addEventListener("click", showRegister);
  showLoginBtn.addEventListener("click", () => showLogin());

  logoutBtn.addEventListener("click", doLogout);
  accountLogout.addEventListener("click", doLogout);

  /* Notifications for this device (6.6). */
  notifEnable.addEventListener("click", enableNotifications);
  notifDisable.addEventListener("click", disableNotifications);
  notifTest.addEventListener("click", sendTestNotification);

  /* About you: global memory (6.8). */
  memorySave.addEventListener("click", saveMemory);
  memoryClear.addEventListener("click", clearMemory);
  memoryText.addEventListener("input", () => {
    syncMemoryCount();
    memoryError.hidden = true;
    memoryStatus.hidden = true;
  });

  menuBtn.addEventListener("click", () => {
    if (sidebar.classList.contains("open")) closeSidebar();
    else openSidebar();
  });
  backdrop.addEventListener("click", closeSidebar);

  collapseBtn.addEventListener("click", () => {
    settings.sidebarCollapsed = !settings.sidebarCollapsed;
    lsSet("myogchat.sidebarCollapsed", settings.sidebarCollapsed ? "1" : "0");
    applySidebarCollapsed();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (openModals.length > 0) {
      closeTopModal();
      return;
    }
    if (activeMenu) {
      const anchor = activeMenuAnchor;
      closeMenu();
      if (anchor) anchor.focus({ preventScroll: true });
      return;
    }
    if (sidebar.classList.contains("open")) {
      closeSidebar();
      return;
    }
    if (isSettingsRoute()) leaveSettings();
  });

  /* Settings page (route #/settings). */
  settingsBtn.addEventListener("click", navigateToSettings);
  exportBtn.addEventListener("click", openExportMenu);
  if (downloadBackup) downloadBackup.addEventListener("click", () => downloadUrl("/api/admin/backup"));
  settingsBack.addEventListener("click", leaveSettings);
  settingsPage.querySelectorAll('input[name="theme"]').forEach((r) => {
    r.addEventListener("change", () => {
      if (!r.checked) return;
      settings.theme = r.value;
      lsSet("myogchat.theme", r.value);
      applyTheme();
    });
  });
  settingsPage.querySelectorAll('input[name="thinking"]').forEach((r) => {
    r.addEventListener("change", () => {
      if (!r.checked) return;
      settings.thinking = r.value;
      lsSet("myogchat.thinking", r.value);
      if (state.current) renderMessagesWithStream();
    });
  });
  settingShowTps.addEventListener("change", () => {
    settings.showTps = settingShowTps.checked;
    lsSet("myogchat.showTps", settings.showTps ? "1" : "0");
    if (state.current) renderMessagesWithStream();
  });
  settingEnterToSend.addEventListener("change", () => {
    settings.enterToSend = settingEnterToSend.checked;
    lsSet("myogchat.enterToSend", settings.enterToSend ? "1" : "0");
    applyEnterHint();
  });

  /* Admin: users panel (contract §9.6). */
  addUserForm.addEventListener("submit", (e) => {
    e.preventDefault();
    addUser();
  });
  settingAllowRegistration.addEventListener("change", saveRegistrationSetting);

  /* OpenCode Go key (BYOK, §2.1). */
  keyForm.addEventListener("submit", saveKey);
  keyRemove.addEventListener("click", removeKey);
  settingShareServerKey.addEventListener("change", saveShareServerKey);

  /* Custom providers (per-user). */
  providerForm.addEventListener("submit", saveProvider);
  providerAddToggle.addEventListener("click", () => openProviderForm());
  providerCancel.addEventListener("click", closeProviderForm);

  /* Groups & shared keys (§2.2). */
  groupForm.addEventListener("submit", createGroup);

  /* Calendar (feature 3.3). */
  if (calendarKind) calendarKind.addEventListener("change", updateCalendarFieldVisibility);
  if (calendarProvider) calendarProvider.addEventListener("change", applyCalendarProviderPreset);
  if (calendarSave) calendarSave.addEventListener("click", saveCalendar);
  if (calendarDisconnect) calendarDisconnect.addEventListener("click", disconnectCalendar);
  if (calendarDefaultSelect) calendarDefaultSelect.addEventListener("change", saveCalendarDefault);
  if (calendarDefaultRetry) calendarDefaultRetry.addEventListener("click", () => loadCalendarCalendars().catch(() => {}));

  /* Scheduled prompts (calendar-triggered chats). */
  if (calendarTriggerEnabled) {
    calendarTriggerEnabled.addEventListener("change", () => {
      calendarTriggerFields.hidden = !calendarTriggerEnabled.checked;
      if (!calendarTriggerFields.hidden) setFormError(calendarTriggerError, "");
    });
  }
  if (calendarTriggerQuietClear) {
    calendarTriggerQuietClear.addEventListener("click", () => {
      calendarTriggerQuietStart.value = "";
      calendarTriggerQuietEnd.value = "";
      calendarTriggerQuietStart.focus();
    });
  }
  if (calendarTriggerPreviewBtn) calendarTriggerPreviewBtn.addEventListener("click", previewCalendarTrigger);
  if (calendarTriggerSave) calendarTriggerSave.addEventListener("click", saveCalendarTrigger);

  /* Integrations: tools toggle + Linkwarden (admin, Phase 2.4 / 2.8). */
  settingToolsEnabled.addEventListener("change", saveToolsEnabled);
  linkwardenForm.addEventListener("submit", saveLinkwarden);
  linkwardenClear.addEventListener("click", clearLinkwarden);

  /* Image generation settings block (admin, feature 3.1). */
  if (imagegenSave) imagegenSave.addEventListener("click", saveImagegen);
  if (imagegenClear) imagegenClear.addEventListener("click", clearImagegen);

  /* Web search block (self-contained; safe to relocate). */
  if (searchSave) searchSave.addEventListener("click", saveSearch);
  if (searchClearKey) searchClearKey.addEventListener("click", clearBraveKey);

  /* Maps block (self-contained, 3.4; safe to relocate). */
  if (mapsSave) mapsSave.addEventListener("click", saveMaps);

  /* ==== BEGIN per-user web search (2.12) — self-contained, safe to relocate ==== */
  if (mySerperForm) mySerperForm.addEventListener("submit", (e) => {
    e.preventDefault();
    saveMySerper();
  });
  if (mySerperClear) mySerperClear.addEventListener("click", clearMySerper);
  /* ==== END per-user web search ==== */

  /* ==== BEGIN code-sandbox tools (2.6/2.7) — self-contained, safe to relocate ==== */
  if (settingSandboxEnabled) settingSandboxEnabled.addEventListener("change", saveSandboxEnabled);
  /* ==== END code-sandbox tools ==== */

  /* ==== BEGIN agent mode — self-contained, safe to relocate ==== */
  if (settingAgentEnabled) settingAgentEnabled.addEventListener("change", saveAgentEnabled);
  /* ==== END agent mode ==== */

  /* Image OCR toggle (admin, feature 2.5). */
  settingOcrEnabled.addEventListener("change", saveOcrEnabled);

  /* ===== Usage & quotas (2.11) — self-contained, safe to relocate ===== */
  if (usageRange) {
    usageRange.addEventListener("change", () => {
      loadUsage().catch(() => {});
      if (state.user && state.user.is_admin) loadAllUsersUsage().catch(() => {});
    });
  }
  if (usageSave) usageSave.addEventListener("click", saveUsageLimits);
  /* ===== end Usage & quotas (2.11) ===== */

  /* Voice / speech (features 3.5 / 3.6). */
  if (voiceSave) voiceSave.addEventListener("click", saveVoiceSettings);

  /* ==== BEGIN email (read-only IMAP, feature 3.2 / 5.11) — self-contained, safe to relocate ==== */
  if (emailProvider) emailProvider.addEventListener("change", updateEmailCustomFields);
  if (emailForm) emailForm.addEventListener("submit", saveMail);
  if (emailTest) emailTest.addEventListener("click", testMail);
  if (emailCancel) emailCancel.addEventListener("click", resetMailForm);
  /* ==== END email ==== */

  prefersLight.addEventListener("change", () => {
    if (settings.theme === "system") applyTheme();
  });

  /* Projects */
  newProjectBtn.addEventListener("click", () => openProjectEditor(null));
  projectClose.addEventListener("click", () => closeModal(projectModal));
  projectCancel.addEventListener("click", () => closeModal(projectModal));
  projectModal.addEventListener("click", (e) => {
    if (e.target === projectModal) closeModal(projectModal);
  });
  projectForm.addEventListener("submit", (e) => {
    e.preventDefault();
    saveProject();
  });
  projectMemoryClear.addEventListener("click", clearProjectMemory);
  projectMemory.addEventListener("input", () => {
    syncProjectMemoryCount();
    projectMemoryError.hidden = true;
    projectMemoryStatus.hidden = true;
  });

  newChatBtn.addEventListener("click", async () => {
    closeSidebar();
    // Reuse the open empty conversation when it belongs to the active project.
    if (
      state.current &&
      state.currentMessages.length === 0 &&
      (state.current.project_id || null) === state.activeProjectId
    ) {
      input.focus();
      return;
    }
    try {
      await createConversation();
    } catch (err) {
      if (!(err instanceof AuthError)) toast(err.message);
    }
  });

  projectsList.addEventListener("click", onNavClick);
  convoList.addEventListener("click", onNavClick);

  modelSelect.addEventListener("change", async () => {
    updateEffortVisibility();
    savePrefs();
    if (!state.current) return;
    const newModel = modelSelect.value;
    try {
      const updated = await patchConversation({ model: newModel });
      applyConvUpdate(updated);
    } catch (err) {
      if (!(err instanceof AuthError)) {
        toast(err.message);
        modelSelect.value = state.current.model;
        updateEffortVisibility();
      }
    }
  });

  effortSelect.addEventListener("change", async () => {
    savePrefs();
    if (!state.current) return;
    const newEffort = effortSelect.value;
    try {
      const updated = await patchConversation({ effort: newEffort });
      applyConvUpdate(updated);
    } catch (err) {
      if (!(err instanceof AuthError)) {
        toast(err.message);
        effortSelect.value = state.current.effort || "medium";
      }
    }
  });

  composer.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (currentGenerating() || isUploading()) return;
    const text = input.value.trim();
    // Allow an empty composer when an attachment is present: an image-only
    // message ("what's in this image?") needs no prompt.
    if (!text && state.pendingAttachments.length === 0) return;
    input.value = "";
    autosizeInput();
    updateSendBtn();
    try {
      const conv = await ensureConversation();
      await sendMessage(conv, text);
    } catch (err) {
      if (!(err instanceof AuthError)) toast(err.message);
    }
  });

  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
      if (settings.enterToSend) {
        e.preventDefault();
        composer.requestSubmit();
      }
      // else: allow the default newline
    }
  });
  input.addEventListener("input", () => {
    autosizeInput();
    updateSendBtn();
  });

  stopBtn.addEventListener("click", () => {
    stopGeneration(state.current && state.current.id);
  });

  /* Attachments: paperclip opens the picker, chips render above the composer. */
  attachBtn.addEventListener("click", () => {
    if (!attachBtn.disabled) fileInput.click();
  });
  fileInput.addEventListener("change", onFilesSelected);
  /* Paste a screenshot straight into the composer as an attachment (5.6). */
  input.addEventListener("paste", onComposerPaste);

  /* Voice: mic toggles MediaRecorder; the hidden input is the no-MediaRecorder
     fallback (and accepts an uploaded audio file). */
  if (micBtn) micBtn.addEventListener("click", toggleMic);
  if (audioInput) audioInput.addEventListener("change", onAudioFileSelected);

  /* Agent mode: the chip toggles agent mode on the open conversation (or the
     next new chat when none is open yet). */
  if (agentBtn) agentBtn.addEventListener("click", toggleAgentMode);

  /* Phones (< 640px) collapse attach/image/agent/voice into one menu. The
     buttons stay in the DOM and are the single source of truth: each item just
     clicks its button, so the handlers above (and their disabled guards) apply. */
  if (composerMenuBtn) {
    composerMenuBtn.innerHTML = ICONS.more;
    composerMenuBtn.addEventListener("click", () => {
      if (composerMenuBtn.getAttribute("aria-expanded") === "true") {
        closeMenu();
        return;
      }
      const items = [];
      if (!attachBtn.disabled) {
        items.push({ label: "Attach files", onClick: () => attachBtn.click() });
      }
      items.push({ label: "Generate image", onClick: () => imageBtn.click() });
      if (agentAvailable()) {
        items.push({
          label: "Agent mode: " + (agentActive() ? "on" : "off"),
          onClick: () => agentBtn.click(),
        });
      }
      // Only offer voice when STT is configured; while recording the item must
      // stay reachable or the microphone would be left running.
      if (micBtn && !micBtn.hidden && (micState === "recording" || !micBtn.disabled)) {
        items.push({
          label: micState === "recording" ? "Stop recording" : "Voice message",
          onClick: () => micBtn.click(),
        });
      }
      showMenu(composerMenuBtn, items);
    });
  }

  /* Image generation (feature 3.1/4.3): the image button toggles the prompt bar;
     Generate opens the enhance + preview modal. */
  if (imageBtn) imageBtn.addEventListener("click", () => setImageBar(imageBar.hidden));
  if (imageCancel) imageCancel.addEventListener("click", () => setImageBar(false));
  if (imageGenerate) imageGenerate.addEventListener("click", () => openImageGen(imagePrompt.value));
  if (imagePrompt) {
    imagePrompt.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.isComposing) {
        e.preventDefault();
        openImageGen(imagePrompt.value);
      }
    });
  }
  if (imageModalClose) imageModalClose.addEventListener("click", () => closeModal(imageModal));
  if (imageModalReenhance) {
    imageModalReenhance.addEventListener("click", () => enhanceImagePrompt(imageModalPrompt.value));
  }
  if (imageModalGenerate) {
    imageModalGenerate.addEventListener("click", () => {
      const p = imageModalPrompt.value.trim();
      if (!p) {
        setFormError(imageModalError, "Enter an image prompt.");
        return;
      }
      closeModal(imageModal);
      runImageGeneration(p);
    });
  }
}

/* ============================== Service worker ============================== */

/* A replacement worker (a deploy) took over. The page still runs the JS it was
   loaded with, so reload once to pick up the fresh shell — but never while a
   reply is generating: endGeneration() retries once the last one finishes. */
let shellUpdateReady = false;
/* One deploy check per foreground: an installed PWA is resumed, never reloaded,
   so the resume is the only chance to notice a deploy. */
let shellCheckDone = false;

function applyShellUpdate() {
  if (!shellUpdateReady || state.gens.size > 0) return;
  shellUpdateReady = false;
  try {
    // One reload per tab, so a worker that keeps claiming cannot loop.
    if (sessionStorage.getItem("myogchat.swReloaded")) return;
    sessionStorage.setItem("myogchat.swReloaded", "1");
  } catch {
    return; // no storage: never reload rather than risk a loop
  }
  location.reload();
}

/* The server injects <meta name="app-version"> with the shell's content hash. */
function shellVersion() {
  const meta = document.querySelector('meta[name="app-version"]');
  return meta ? meta.getAttribute("content") : "";
}

/* The shell hash a service worker URL was registered with ("" when there is
   none, e.g. an uncontrolled first load). */
function versionOf(worker) {
  return worker ? new URL(worker.scriptURL).searchParams.get("v") || "" : "";
}

/* An installed PWA is resumed, never reloaded, so the foreground is the only
   chance to notice a deploy. The worker URL carries the shell hash and only a
   fresh index.html knows the new one — compare it and register that worker;
   install, controllerchange and the one-shot reload do the rest. */
async function checkForShellUpdate() {
  try {
    const res = await fetch("/", { cache: "no-store" });
    if (!res.ok) return;
    const m = /name="app-version" content="([^"]+)"/.exec(await res.text());
    if (!m || m[1] === shellVersion()) return;
    await navigator.serviceWorker.register("sw.js?v=" + encodeURIComponent(m[1]));
  } catch {
    /* offline: the next foreground tries again */
  }
}

function registerSW() {
  if ("serviceWorker" in navigator && window.isSecureContext) {
    // The server injects <meta name="app-version">; registering sw.js?v=<hash>
    // makes the worker URL change on every deploy so it always updates (and the
    // inline registration in index.html covers the first load after a deploy).
    const version = shellVersion();
    const url = version ? "sw.js?v=" + encodeURIComponent(version) : "sw.js";
    // This document is the build the worker in charge serves, so a later deploy
    // may reload it again: re-arm the one-reload breaker.
    const ctrlVersion = versionOf(navigator.serviceWorker.controller);
    if (version && ctrlVersion === version) {
      try {
        sessionStorage.removeItem("myogchat.swReloaded");
      } catch {
        /* storage unavailable */
      }
    }
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      const v = versionOf(navigator.serviceWorker.controller);
      // A worker serving a different shell hash than this document means the
      // page's JS is stale (a deploy, or a first install this page predates).
      if (v && v !== shellVersion()) {
        shellUpdateReady = true;
        applyShellUpdate();
      }
    });
    window.addEventListener("load", () => {
      navigator.serviceWorker.register(url).catch(() => {
        /* offline shell is a progressive enhancement */
      });
    });
  }
}

/* ============================== Visual viewport (mobile keyboard) ============================== */

// Pin the app to the *visual* viewport so the composer stays above the
// on-screen keyboard. Android Chrome honours
// interactive-widget=resizes-content (the layout viewport shrinks); this also
// covers iOS Safari, which does not support that hint.
function syncViewport() {
  const root = document.documentElement;
  const vv = window.visualViewport;
  if (!vv) {
    root.style.removeProperty("--app-h");
    root.style.removeProperty("--app-top");
    return;
  }
  root.style.setProperty("--app-h", vv.height + "px");
  root.style.setProperty("--app-top", vv.offsetTop + "px");
}

function wireViewport() {
  syncViewport();
  // Phones: the composer pill is ~156px wide, so the full placeholder would be
  // cut mid-word. Desktop keeps it.
  const narrow = window.matchMedia("(max-width: 640px)");
  const applyPlaceholder = () => {
    input.placeholder = narrow.matches ? "Message…" : "Message MyOGChat…";
  };
  applyPlaceholder();
  narrow.addEventListener("change", applyPlaceholder);
  const vv = window.visualViewport;
  if (vv) {
    vv.addEventListener("resize", syncViewport);
    vv.addEventListener("scroll", syncViewport);
  }
  window.addEventListener("resize", syncViewport);
  window.addEventListener("orientationchange", () => setTimeout(syncViewport, 200));
}

/* ============================== Init ============================== */

loadSettings();
applyTheme();
applySidebarCollapsed();
applyEnterHint();
applySettingsToUI();
if (appVersionEl) appVersionEl.textContent = APP_VERSION;
configureMarked();
wireEvents();
wireViewport();
registerSW();
/* Returning to a visible page restarts the give-up count: the failed probes a
   suspended page woke with are not evidence that the server is down. The same
   moment is the only chance to notice a deploy, since an installed PWA is
   resumed rather than reloaded — one check per foreground, never on a timer. */
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    shellCheckDone = false;
    return;
  }
  for (const gen of state.gens.values()) gen.snapFails = 0;
  if (shellCheckDone || !navigator.serviceWorker || !navigator.serviceWorker.controller) return;
  shellCheckDone = true;
  checkForShellUpdate();
});
/* ============================== Calendar & Tasks page (route #/calendar) ============================== */

const CALENDAR_HASH = "#/calendar";
let calendarPushed = false; // true when opened from within the app

const calendarPage = document.getElementById("calendar-page");
const calendarBack = document.getElementById("calendar-back");
const calendarBtn = document.getElementById("calendar-btn");
const calpageStatus = document.getElementById("calpage-status");
const calpageError = document.getElementById("calpage-error");
const calpageEvents = document.getElementById("calpage-events");
const calpageTasksStatus = document.getElementById("calpage-tasks-status");
const calpageTaskList = document.getElementById("calpage-task-list");
const calpageAddEvent = document.getElementById("calpage-add-event");
const calpageTasksSection = document.getElementById("calpage-tasks");
const calpageEventForm = document.getElementById("calpage-event-form");
const calpageEventTitle = document.getElementById("calpage-event-title");
const calpageEventDate = document.getElementById("calpage-event-date");
const calpageEventStart = document.getElementById("calpage-event-start");
const calpageEventEnd = document.getElementById("calpage-event-end");
const calpageEventLocation = document.getElementById("calpage-event-location");
const calpageEventSubmit = document.getElementById("calpage-event-submit");
const calpageTaskForm = document.getElementById("calpage-task-form");
const calpageTaskTitle = document.getElementById("calpage-task-title");
const calpageTaskDue = document.getElementById("calpage-task-due");
const calpageTaskSubmit = document.getElementById("calpage-task-submit");

function isCalendarRoute() {
  return location.hash === CALENDAR_HASH;
}

function navigateToCalendar() {
  if (isCalendarRoute()) return;
  calendarPushed = true;
  location.hash = CALENDAR_HASH;
}

function leaveCalendar() {
  if (!isCalendarRoute()) {
    applyRoute();
    return;
  }
  if (calendarPushed) {
    history.back();
  } else {
    history.replaceState(null, "", location.pathname + location.search);
    applyRoute();
  }
}

function showCalendarPage() {
  calendarPage.hidden = false;
  loadCalendarPage().catch(() => {});
  setTimeout(() => calendarBack.focus({ preventScroll: true }), 0);
}

function hideCalendarPage() {
  calendarPage.hidden = true;
}

function showCalError(message) {
  calpageError.textContent = message || "";
  calpageError.hidden = !message;
}

function dateInputValue(d) {
  const pad = (n) => String(n).padStart(2, "0");
  return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
}

function nextDateValue(dateStr) {
  const d = new Date(dateStr + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}

function eventWhen(ev) {
  if (ev.all_day) return { day: ev.start.slice(0, 10), label: "All day" };
  const start = new Date(ev.start);
  const end = new Date(ev.end);
  const day = dateInputValue(start);
  const opts = { hour: "2-digit", minute: "2-digit" };
  let label = start.toLocaleTimeString([], opts);
  if (!isNaN(end) && end > start) label += "–" + end.toLocaleTimeString([], opts);
  return { day, label };
}

function calItem(title, meta, onDelete, deleteLabel) {
  const li = document.createElement("li");
  li.className = "cal-item";
  const main = document.createElement("div");
  main.className = "cal-item-main";
  const t = document.createElement("div");
  t.className = "cal-item-title";
  t.textContent = title;
  main.appendChild(t);
  if (meta) {
    const m = document.createElement("div");
    m.className = "cal-item-meta";
    m.textContent = meta;
    main.appendChild(m);
  }
  const del = document.createElement("button");
  del.type = "button";
  del.className = "cal-del";
  del.textContent = "Delete";
  del.setAttribute("aria-label", deleteLabel);
  del.addEventListener("click", onDelete);
  li.append(main, del);
  return li;
}

function renderCalendarEvents(events) {
  calpageEvents.textContent = "";
  if (!events.length) {
    const li = document.createElement("li");
    li.className = "cal-empty";
    li.textContent = "No events in the next 30 days.";
    calpageEvents.appendChild(li);
    return;
  }
  let currentDay = "";
  for (const ev of events) {
    const when = eventWhen(ev);
    if (when.day !== currentDay) {
      currentDay = when.day;
      const day = document.createElement("li");
      day.className = "cal-day";
      const d = new Date(when.day + "T00:00:00");
      day.textContent = isNaN(d) ? when.day : d.toLocaleDateString(undefined, {
        weekday: "long", month: "short", day: "numeric",
      });
      calpageEvents.appendChild(day);
    }
    const meta = [when.label, ev.location].filter(Boolean).join(" · ");
    calpageEvents.appendChild(calItem(ev.title || "(untitled)", meta, async () => {
      if (!confirm("Delete \"" + (ev.title || "this event") + "\"?")) return;
      try {
        await api("/api/me/calendar/events?uid=" + encodeURIComponent(ev.uid), { method: "DELETE" });
        toast("Event deleted");
        loadCalendarPage();
      } catch (err) {
        if (!(err instanceof AuthError)) showCalError(err.message);
      }
    }, "Delete event " + (ev.title || "")));
  }
}

function renderCalendarTasks(tasks) {
  calpageTaskList.textContent = "";
  if (!tasks.length) {
    const li = document.createElement("li");
    li.className = "cal-empty";
    li.textContent = "No open tasks.";
    calpageTaskList.appendChild(li);
    return;
  }
  for (const task of tasks) {
    const due = task.due ? "Due " + String(task.due).slice(0, 10) : "";
    const meta = [due, task.notes].filter(Boolean).join(" · ");
    calpageTaskList.appendChild(calItem(task.title || "(untitled)", meta, async () => {
      if (!confirm("Delete task \"" + (task.title || "this task") + "\"?")) return;
      try {
        await api("/api/me/tasks?id=" + encodeURIComponent(task.id), { method: "DELETE" });
        toast("Task deleted");
        loadCalendarPage();
      } catch (err) {
        if (!(err instanceof AuthError)) showCalError(err.message);
      }
    }, "Delete task " + (task.title || "")));
  }
}

async function loadCalendarPage() {
  showCalError("");
  const from = new Date();
  from.setHours(0, 0, 0, 0);
  const to = new Date(from);
  to.setDate(to.getDate() + 30);
  const qs = "?from=" + encodeURIComponent(from.toISOString()) +
             "&to=" + encodeURIComponent(to.toISOString());
  const [eventsResult, tasksResult] = await Promise.allSettled([
    api("/api/me/calendar/events" + qs),
    api("/api/me/tasks"),
  ]);

  let connected = false;
  if (eventsResult.status === "fulfilled") {
    const data = eventsResult.value || {};
    connected = !!data.connected;
    if (connected) {
      calpageStatus.textContent = "Next 30 days.";
      renderCalendarEvents(data.events || []);
    } else {
      calpageStatus.textContent = "No calendar connected. Connect Google Calendar in Settings.";
      calpageEvents.textContent = "";
    }
  } else if (!(eventsResult.reason instanceof AuthError)) {
    calpageStatus.textContent = "Could not load events.";
    showCalError(eventsResult.reason.message);
  }
  calpageAddEvent.hidden = !connected;

  let tasksOK = false;
  if (tasksResult.status === "fulfilled") {
    const data = tasksResult.value || {};
    tasksOK = !!data.available;
    if (tasksOK) {
      calpageTasksStatus.textContent = "Default Google Tasks list.";
      renderCalendarTasks(data.tasks || []);
    } else {
      calpageTasksStatus.textContent = "Google Tasks is not connected — reconnect Google in Settings.";
      calpageTaskList.textContent = "";
    }
  } else if (!(tasksResult.reason instanceof AuthError)) {
    calpageTasksStatus.textContent = "Could not load tasks.";
    showCalError(tasksResult.reason.message);
  }
  calpageTasksSection.hidden = false;
  calpageTaskForm.hidden = !tasksOK;
}

async function submitCalendarEvent(e) {
  e.preventDefault();
  showCalError("");
  const date = calpageEventDate.value;
  const startTime = calpageEventStart.value;
  const endTime = calpageEventEnd.value;
  let start = date;
  let end = nextDateValue(date);
  let allDay = true;
  if (startTime) {
    const s = new Date(date + "T" + startTime + ":00");
    let en = new Date(date + "T" + (endTime || startTime) + ":00");
    if (!endTime) en = new Date(s.getTime() + 60 * 60 * 1000);
    if (!(en > s)) {
      showCalError("End time must be after start time.");
      return;
    }
    start = s.toISOString();
    end = en.toISOString();
    allDay = false;
  }
  calpageEventSubmit.disabled = true;
  try {
    await api("/api/me/calendar/events", {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({
        title: calpageEventTitle.value,
        start,
        end,
        all_day: allDay,
        location: calpageEventLocation.value,
      }),
    });
    calpageEventForm.reset();
    toast("Event added");
    loadCalendarPage();
  } catch (err) {
    if (!(err instanceof AuthError)) showCalError(err.message);
  } finally {
    calpageEventSubmit.disabled = false;
  }
}

async function submitCalendarTask(e) {
  e.preventDefault();
  showCalError("");
  calpageTaskSubmit.disabled = true;
  try {
    await api("/api/me/tasks", {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({
        title: calpageTaskTitle.value,
        due: calpageTaskDue.value,
      }),
    });
    calpageTaskForm.reset();
    toast("Task added");
    loadCalendarPage();
  } catch (err) {
    if (!(err instanceof AuthError)) showCalError(err.message);
  } finally {
    calpageTaskSubmit.disabled = false;
  }
}

calendarBack.addEventListener("click", leaveCalendar);
calendarBtn.addEventListener("click", navigateToCalendar);
// The Settings link is a plain anchor so it also works before JS binds; mark
// the in-app entry so the page's back button returns to Settings.
const calendarOpenLink = document.getElementById("calendar-open-link");
if (calendarOpenLink) calendarOpenLink.addEventListener("click", () => { calendarPushed = true; });
calpageEventForm.addEventListener("submit", submitCalendarEvent);
calpageTaskForm.addEventListener("submit", submitCalendarTask);

/* Route changes from the URL bar or the browser/Android back button. */
window.addEventListener("hashchange", () => {
  if (!isSettingsRoute()) settingsPushed = false;
  if (!isCalendarRoute()) calendarPushed = false;
  applyRoute();
});
updateSendBtn();
updateAttachBtn();
updateNewChatLabel();
renderUser();
boot();
