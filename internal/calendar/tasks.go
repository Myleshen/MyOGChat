package calendar

import (
	"context"
	"fmt"
	"net/http"
	"net/url"
	"strings"
	"time"
)

// googleDefaultTaskList is Google Tasks' alias for the account's primary list.
const googleDefaultTaskList = "@default"

// Task is a normalized Google Task. Due is date-only in Google's UI; a zero
// Due means the task has no date.
type Task struct {
	ID        string    `json:"id"`
	Title     string    `json:"title"`
	Notes     string    `json:"notes,omitempty"`
	Due       time.Time `json:"due,omitempty"`
	Completed bool      `json:"completed,omitempty"`
}

// TaskBackend reads and writes the caller's default Google Tasks list.
type TaskBackend interface {
	// ListTasks returns the open tasks in the default list.
	ListTasks(ctx context.Context) ([]Task, error)
	// CreateTask adds a task to the default list and returns it.
	CreateTask(ctx context.Context, t Task) (Task, error)
	// DeleteTask removes a task by id from the default list.
	DeleteTask(ctx context.Context, id string) error
	// Writable reports whether the token was granted the tasks scope.
	Writable() bool
}

// googleTasksBackend reuses the Google OAuth token flow from googleBackend but
// talks to the Tasks v1 API.
type googleTasksBackend struct{ g *googleBackend }

// NewGoogleTasks builds the Tasks backend from a stored Google token. No
// network I/O happens here.
func NewGoogleTasks(cfg Config) (TaskBackend, error) {
	g, err := newGoogle(cfg)
	if err != nil {
		return nil, err
	}
	g.apiBase = GoogleTasksAPIBase
	if strings.TrimSpace(cfg.TasksAPIBase) != "" {
		g.apiBase = strings.TrimSpace(cfg.TasksAPIBase)
	}
	return &googleTasksBackend{g: g}, nil
}

// Writable reports whether the stored token includes the tasks scope.
func (b *googleTasksBackend) Writable() bool {
	return googleScopeHas(b.g.token.Scope, GoogleTasksScope)
}

func (b *googleTasksBackend) ListTasks(ctx context.Context) ([]Task, error) {
	ctx, cancel := context.WithTimeout(ctx, googleTimeout)
	defer cancel()
	var body googleTaskList
	if err := b.g.getJSON(ctx, "/lists/"+url.PathEscape(googleDefaultTaskList)+"/tasks", url.Values{
		"showCompleted": {"false"},
		"maxResults":    {"100"},
	}, &body); err != nil {
		return nil, err
	}
	out := make([]Task, 0, len(body.Items))
	for _, it := range body.Items {
		out = append(out, taskFromGoogle(it))
	}
	return out, nil
}

func (b *googleTasksBackend) CreateTask(ctx context.Context, t Task) (Task, error) {
	if !b.Writable() {
		return Task{}, ErrReadOnly
	}
	if strings.TrimSpace(t.Title) == "" {
		return Task{}, fmt.Errorf("task title is required")
	}
	ctx, cancel := context.WithTimeout(ctx, googleTimeout)
	defer cancel()
	in := googleTaskWrite{Title: strings.TrimSpace(t.Title), Notes: t.Notes}
	if !t.Due.IsZero() {
		in.Due = t.Due.UTC().Format(time.RFC3339)
	}
	var out googleTaskItem
	if err := b.g.doJSON(ctx, http.MethodPost, "/lists/"+url.PathEscape(googleDefaultTaskList)+"/tasks", nil, in, &out); err != nil {
		return Task{}, err
	}
	return taskFromGoogle(out), nil
}

func (b *googleTasksBackend) DeleteTask(ctx context.Context, id string) error {
	if !b.Writable() {
		return ErrReadOnly
	}
	id = strings.TrimSpace(id)
	if id == "" {
		return fmt.Errorf("task id is required")
	}
	ctx, cancel := context.WithTimeout(ctx, googleTimeout)
	defer cancel()
	path := "/lists/" + url.PathEscape(googleDefaultTaskList) + "/tasks/" + url.PathEscape(id)
	return b.g.doJSON(ctx, http.MethodDelete, path, nil, nil, nil)
}

// googleTaskList is tasks.list.
type googleTaskList struct {
	Items []googleTaskItem `json:"items"`
}

// googleTaskItem is one Task resource (only the fields we map).
type googleTaskItem struct {
	ID     string `json:"id"`
	Title  string `json:"title"`
	Notes  string `json:"notes"`
	Due    string `json:"due"`
	Status string `json:"status"`
}

// googleTaskWrite is the writable subset of a Task.
type googleTaskWrite struct {
	Title string `json:"title"`
	Notes string `json:"notes,omitempty"`
	Due   string `json:"due,omitempty"`
}

func taskFromGoogle(it googleTaskItem) Task {
	t := Task{ID: it.ID, Title: it.Title, Notes: it.Notes, Completed: it.Status == "completed"}
	if it.Due != "" {
		for _, layout := range []string{time.RFC3339, "2006-01-02"} {
			if d, err := time.Parse(layout, it.Due); err == nil {
				t.Due = d
				break
			}
		}
	}
	return t
}
