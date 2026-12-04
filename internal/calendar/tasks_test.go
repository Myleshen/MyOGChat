package calendar

import (
	"context"
	"encoding/json"
	"errors"
	"io"
	"net/http"
	"net/http/httptest"
	"strings"
	"sync"
	"testing"
	"time"
)

type fakeTasks struct {
	srv     *httptest.Server
	mu      sync.Mutex
	reqs    []recordedReq
	getBody string
}

func newFakeTasks(t *testing.T) *fakeTasks {
	t.Helper()
	f := &fakeTasks{getBody: `{"items":[]}`}
	f.srv = httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		raw, _ := io.ReadAll(r.Body)
		f.mu.Lock()
		f.reqs = append(f.reqs, recordedReq{
			method: r.Method, path: r.URL.Path, query: r.URL.Query(),
			auth: r.Header.Get("Authorization"), contentType: r.Header.Get("Content-Type"),
			body: string(raw),
		})
		body := f.getBody
		f.mu.Unlock()
		w.Header().Set("Content-Type", "application/json")
		if r.Method == http.MethodGet {
			_, _ = io.WriteString(w, body)
			return
		}
		if r.Method == http.MethodPost {
			_, _ = io.WriteString(w, `{"id":"task-1","title":"Buy milk","status":"needsAction","due":"2026-03-05T00:00:00Z"}`)
		}
	}))
	t.Cleanup(f.srv.Close)
	return f
}

func (f *fakeTasks) backend(t *testing.T, scope string) TaskBackend {
	t.Helper()
	b, err := NewGoogleTasks(Config{
		Token:        Token{AccessToken: "access-token", Expiry: time.Now().Add(time.Hour), Scope: scope},
		TasksAPIBase: f.srv.URL,
		HTTPClient:   f.srv.Client(),
	})
	if err != nil {
		t.Fatalf("NewGoogleTasks: %v", err)
	}
	return b
}

func TestGoogleTasksList(t *testing.T) {
	f := newFakeTasks(t)
	f.getBody = `{"items":[
	  {"id":"t1","title":"Buy milk","notes":"2 litres","due":"2026-03-05T00:00:00.000Z"},
	  {"id":"t2","title":"Call mum","status":"completed"}
	]}`
	b := f.backend(t, GoogleTasksScope)
	tasks, err := b.ListTasks(context.Background())
	if err != nil {
		t.Fatalf("ListTasks: %v", err)
	}
	if len(tasks) != 2 || tasks[0].Title != "Buy milk" || tasks[0].Notes != "2 litres" {
		t.Fatalf("tasks = %+v", tasks)
	}
	if got := tasks[0].Due.Format("2006-01-02"); got != "2026-03-05" {
		t.Errorf("due = %s", got)
	}
	if !tasks[1].Completed {
		t.Error("completed task not mapped")
	}
	req := f.reqs[0]
	if req.path != "/lists/@default/tasks" || req.query.Get("showCompleted") != "false" {
		t.Fatalf("request = %+v", req)
	}
}

func TestGoogleTasksCreateAndDelete(t *testing.T) {
	f := newFakeTasks(t)
	b := f.backend(t, GoogleTasksScope)
	ctx := context.Background()
	due := time.Date(2026, 3, 5, 0, 0, 0, 0, time.UTC)
	created, err := b.CreateTask(ctx, Task{Title: "Buy milk", Notes: "2 litres", Due: due})
	if err != nil {
		t.Fatalf("CreateTask: %v", err)
	}
	if created.ID != "task-1" || created.Title != "Buy milk" {
		t.Fatalf("created = %+v", created)
	}
	create := f.reqs[0]
	if create.method != http.MethodPost || create.path != "/lists/@default/tasks" {
		t.Fatalf("create = %+v", create)
	}
	var body googleTaskWrite
	if err := json.Unmarshal([]byte(create.body), &body); err != nil {
		t.Fatalf("body: %v", err)
	}
	if body.Title != "Buy milk" || body.Notes != "2 litres" || body.Due != "2026-03-05T00:00:00Z" {
		t.Fatalf("body = %+v", body)
	}
	if err := b.DeleteTask(ctx, "task-1"); err != nil {
		t.Fatalf("DeleteTask: %v", err)
	}
	del := f.reqs[1]
	if del.method != http.MethodDelete || del.path != "/lists/@default/tasks/task-1" {
		t.Fatalf("delete = %+v", del)
	}
}

func TestGoogleTasksReadOnly(t *testing.T) {
	f := newFakeTasks(t)
	b := f.backend(t, GoogleReadOnlyScope)
	if b.Writable() {
		t.Fatal("Writable() = true without the tasks scope")
	}
	if _, err := b.CreateTask(context.Background(), Task{Title: "x"}); !errors.Is(err, ErrReadOnly) {
		t.Errorf("CreateTask = %v, want ErrReadOnly", err)
	}
	if err := b.DeleteTask(context.Background(), "x"); !errors.Is(err, ErrReadOnly) {
		t.Errorf("DeleteTask = %v, want ErrReadOnly", err)
	}
	if len(f.reqs) != 0 {
		t.Errorf("write attempts hit the API %d times", len(f.reqs))
	}
}

func TestGoogleTasksRejectsEmptyDeleteID(t *testing.T) {
	f := newFakeTasks(t)
	b := f.backend(t, GoogleTasksScope)
	if err := b.DeleteTask(context.Background(), "  "); err == nil || !strings.Contains(err.Error(), "id is required") {
		t.Fatalf("DeleteTask = %v", err)
	}
}
