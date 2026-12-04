package tools

import (
	"context"
	"errors"
	"strings"
	"testing"

	"myogchat/internal/calendar"
)

type fakeTaskBackend struct {
	writable bool
	tasks    []calendar.Task
	created  *calendar.Task
	deleted  string
}

func (f *fakeTaskBackend) Writable() bool { return f.writable }

func (f *fakeTaskBackend) ListTasks(context.Context) ([]calendar.Task, error) {
	return f.tasks, nil
}

func (f *fakeTaskBackend) CreateTask(_ context.Context, t calendar.Task) (calendar.Task, error) {
	if !f.writable {
		return calendar.Task{}, calendar.ErrReadOnly
	}
	t.ID = "task-1"
	f.created = &t
	return t, nil
}

func (f *fakeTaskBackend) DeleteTask(_ context.Context, id string) error {
	if !f.writable {
		return calendar.ErrReadOnly
	}
	f.deleted = id
	return nil
}

func TestTaskCreateTool(t *testing.T) {
	b := &fakeTaskBackend{writable: true}
	tool := NewTaskCreateTool(b)
	out, err := tool.Run(context.Background(), []byte(`{"title":"Buy milk","notes":"2 litres","due":"2026-03-05"}`))
	if err != nil {
		t.Fatalf("Run: %v", err)
	}
	if b.created == nil || b.created.Title != "Buy milk" || b.created.Notes != "2 litres" {
		t.Fatalf("created = %+v", b.created)
	}
	if got := b.created.Due.Format("2006-01-02"); got != "2026-03-05" {
		t.Errorf("due = %s", got)
	}
	if out == "" {
		t.Error("empty output")
	}
}

func TestTaskCreateToolReadOnly(t *testing.T) {
	tool := NewTaskCreateTool(&fakeTaskBackend{})
	if _, err := tool.Run(context.Background(), []byte(`{"title":"x"}`)); !errors.Is(err, calendar.ErrReadOnly) {
		t.Fatalf("Run = %v, want ErrReadOnly", err)
	}
}

func TestTaskListAndDeleteTools(t *testing.T) {
	b := &fakeTaskBackend{writable: true, tasks: []calendar.Task{{ID: "t1", Title: "Call mum"}}}
	out, err := NewTaskListTool(b).Run(context.Background(), nil)
	if err != nil {
		t.Fatalf("List: %v", err)
	}
	if out == "" || !strings.Contains(out, "t1") || !strings.Contains(out, "Call mum") {
		t.Fatalf("list output = %q", out)
	}
	if _, err := NewTaskDeleteTool(b).Run(context.Background(), []byte(`{"id":"t1"}`)); err != nil {
		t.Fatalf("Delete: %v", err)
	}
	if b.deleted != "t1" {
		t.Fatalf("deleted = %q", b.deleted)
	}
}
