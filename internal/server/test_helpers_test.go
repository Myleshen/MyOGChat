package server

import (
	"bytes"
	"context"
	"encoding/json"
	"io"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"path/filepath"
	"testing"

	"myogchat/internal/auth"
	"myogchat/internal/store"
	"myogchat/internal/upstream"
)

func newTestServer(t *testing.T) (*Server, *store.Store) {
	t.Helper()
	st, err := store.Open(filepath.Join(t.TempDir(), "test.db"))
	if err != nil {
		t.Fatalf("store.Open: %v", err)
	}
	t.Cleanup(func() { st.Close() })
	a := auth.New(st, []byte("test-session-secret"))
	srv := New(st, upstream.NewClient(), a, nil, slog.Default(), testEncKey(), "", SearchDefaults{}, GeoDefaults{}, nil, nil, "", false, SpeechDefaults{}, "", "", GoogleCalendar{})
	return srv, st
}

// seedActiveUser inserts an active user with a known password.
func seedActiveUser(t *testing.T, st *store.Store, id, username string, admin bool) {
	t.Helper()
	hash, err := auth.HashPassword("password123")
	if err != nil {
		t.Fatalf("HashPassword: %v", err)
	}
	u := &store.User{
		ID: id, Username: username, Email: username + "@example.com",
		PasswordHash: hash, IsAdmin: admin, Status: "active", CreatedAt: 1, UpdatedAt: 1,
	}
	if err := st.InsertUser(context.Background(), u); err != nil {
		t.Fatalf("InsertUser(%s): %v", username, err)
	}
}

// login returns the session cookie for a seeded user.
func login(t *testing.T, h http.Handler, username string) *http.Cookie {
	t.Helper()
	body, _ := json.Marshal(map[string]string{"identifier": username, "password": "password123"})
	req := httptest.NewRequest(http.MethodPost, "/api/auth/login", bytes.NewReader(body))
	req.Header.Set("Content-Type", "application/json")
	rr := httptest.NewRecorder()
	h.ServeHTTP(rr, req)
	if rr.Code != http.StatusNoContent {
		t.Fatalf("login status = %d, body %s", rr.Code, rr.Body.String())
	}
	for _, c := range rr.Result().Cookies() {
		if c.Name == "myogchat" {
			return c
		}
	}
	t.Fatal("login set no session cookie")
	return nil
}

func doJSON(t *testing.T, h http.Handler, cookie *http.Cookie, method, path string, body any) *httptest.ResponseRecorder {
	t.Helper()
	var r io.Reader
	if body != nil {
		b, _ := json.Marshal(body)
		r = bytes.NewReader(b)
	}
	req := httptest.NewRequest(method, path, r)
	if body != nil {
		req.Header.Set("Content-Type", "application/json")
	}
	if cookie != nil {
		req.AddCookie(cookie)
	}
	rr := httptest.NewRecorder()
	h.ServeHTTP(rr, req)
	return rr
}

func strptr(s string) *string { return &s }
