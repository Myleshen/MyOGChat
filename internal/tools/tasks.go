package tools

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"strings"

	"myogchat/internal/calendar"
)

// TaskListTool lists the open tasks in the user's default Google Tasks list.
type TaskListTool struct{ b calendar.TaskBackend }

// NewTaskListTool wraps b as task_list.
func NewTaskListTool(b calendar.TaskBackend) *TaskListTool { return &TaskListTool{b: b} }

func (t *TaskListTool) Name() string { return "task_list" }

func (t *TaskListTool) Description() string {
	return "List open tasks in the default Google Tasks list. Use this before " +
		"deleting a task so you have its id."
}

func (t *TaskListTool) Parameters() json.RawMessage {
	return schemaObj(map[string]any{"type": "object", "properties": map[string]any{}})
}

func (t *TaskListTool) Run(ctx context.Context, _ json.RawMessage) (string, error) {
	tasks, err := t.b.ListTasks(ctx)
	if err != nil {
		return "", err
	}
	if len(tasks) == 0 {
		return "No open tasks.", nil
	}
	lines := []string{fmt.Sprintf("%d task(s):", len(tasks))}
	for _, task := range tasks {
		line := "- " + strings.TrimSpace(task.Title)
		if !task.Due.IsZero() {
			line += " (due " + task.Due.Format("2006-01-02") + ")"
		}
		if task.Notes != "" {
			line += " — " + task.Notes
		}
		lines = append(lines, line+" (id: "+task.ID+")")
	}
	return strings.Join(lines, "\n"), nil
}

// TaskCreateTool adds a task to the default Google Tasks list.
type TaskCreateTool struct{ b calendar.TaskBackend }

// NewTaskCreateTool wraps b as task_create.
func NewTaskCreateTool(b calendar.TaskBackend) *TaskCreateTool { return &TaskCreateTool{b: b} }

func (t *TaskCreateTool) Name() string { return "task_create" }

func (t *TaskCreateTool) Description() string {
	return "Add a task to the user's default Google Tasks list."
}

func (t *TaskCreateTool) Parameters() json.RawMessage {
	return schemaObj(map[string]any{
		"type": "object",
		"properties": map[string]any{
			"title": map[string]any{"type": "string", "description": "Task title."},
			"notes": map[string]any{"type": "string", "description": "Optional details."},
			"due":   map[string]any{"type": "string", "description": "Optional due date, YYYY-MM-DD or RFC3339."},
		},
		"required": []string{"title"},
	})
}

func (t *TaskCreateTool) Run(ctx context.Context, args json.RawMessage) (string, error) {
	if !t.b.Writable() {
		return "", calendar.ErrReadOnly
	}
	var in struct {
		Title string `json:"title"`
		Notes string `json:"notes"`
		Due   string `json:"due"`
	}
	if err := DecodeArgs(args, &in); err != nil {
		return "", err
	}
	if strings.TrimSpace(in.Title) == "" {
		return "", errors.New("title is required")
	}
	task := calendar.Task{Title: strings.TrimSpace(in.Title), Notes: in.Notes}
	if strings.TrimSpace(in.Due) != "" {
		due, _, err := parseWhen(in.Due)
		if err != nil {
			return "", fmt.Errorf("due: %w", err)
		}
		task.Due = due
	}
	created, err := t.b.CreateTask(ctx, task)
	if err != nil {
		return "", err
	}
	msg := "Created task " + fmt.Sprintf("%q (id %s)", created.Title, created.ID)
	if !created.Due.IsZero() {
		msg += " due " + created.Due.Format("2006-01-02")
	}
	return msg, nil
}

// TaskDeleteTool deletes a task by id.
type TaskDeleteTool struct{ b calendar.TaskBackend }

// NewTaskDeleteTool wraps b as task_delete.
func NewTaskDeleteTool(b calendar.TaskBackend) *TaskDeleteTool { return &TaskDeleteTool{b: b} }

func (t *TaskDeleteTool) Name() string { return "task_delete" }

func (t *TaskDeleteTool) Description() string {
	return "Delete a task from the default Google Tasks list by id (use task_list to find it)."
}

func (t *TaskDeleteTool) Parameters() json.RawMessage {
	return schemaObj(map[string]any{
		"type": "object",
		"properties": map[string]any{
			"id": map[string]any{"type": "string", "description": "The task id from task_list."},
		},
		"required": []string{"id"},
	})
}

func (t *TaskDeleteTool) Run(ctx context.Context, args json.RawMessage) (string, error) {
	if !t.b.Writable() {
		return "", calendar.ErrReadOnly
	}
	var in struct {
		ID string `json:"id"`
	}
	if err := DecodeArgs(args, &in); err != nil {
		return "", err
	}
	id := strings.TrimSpace(in.ID)
	if id == "" {
		return "", errors.New("id is required")
	}
	if err := t.b.DeleteTask(ctx, id); err != nil {
		return "", err
	}
	return "Deleted task " + id + ".", nil
}
