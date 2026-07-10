package intent

import (
	"context"
	"testing"

	"github.com/deerweek/demo-box/internal/model"
	"github.com/deerweek/demo-box/internal/provider"
	"github.com/deerweek/demo-box/internal/registry"
)

func TestRunExecutesInstalledSkill(t *testing.T) {
	service := newServiceForTest(fakeGateway{
		toolsByURL: map[string][]model.ToolDefinition{
			"http://demo.local/mcp/web-fetch": {
				{Name: "web.search"},
				{Name: "web.summarize"},
			},
		},
		resultsByTool: map[string]any{
			"web.summarize": map[string]any{
				"title":   "网页重点摘要",
				"summary": "这页内容已经被压缩成适合继续行动的摘要。",
			},
		},
	})

	response := service.Run(context.Background(), "req_1", model.IntentRunRequest{
		Prompt:            "请总结 https://example.com/box 这篇网页",
		InstalledSkillIDs: []string{"web-fetch"},
		Locale:            "zh-CN",
	})

	if response.Status != model.RunStatusExecuted {
		t.Fatalf("expected executed status, got %s", response.Status)
	}
	if response.Executed == nil {
		t.Fatal("expected executed payload")
	}
	if response.Executed.Skill.ID != "web-fetch" {
		t.Fatalf("expected web-fetch, got %s", response.Executed.Skill.ID)
	}
	if response.Executed.ToolCall.Name != "web.summarize" {
		t.Fatalf("expected web.summarize, got %s", response.Executed.ToolCall.Name)
	}
}

func TestRunReturnsRecommendationWhenSkillNotInstalled(t *testing.T) {
	service := newServiceForTest(fakeGateway{})
	response := service.Run(context.Background(), "req_2", model.IntentRunRequest{
		Prompt: "帮我看看 deerweek/demo-box 这个 repo 最近在做什么",
		Locale: "zh-CN",
	})

	if response.Status != model.RunStatusRecommendation {
		t.Fatalf("expected recommendation status, got %s", response.Status)
	}
	if response.Recommendation == nil {
		t.Fatal("expected recommendation payload")
	}
	if response.Recommendation.Skill.ID != "github-research" {
		t.Fatalf("expected github-research, got %s", response.Recommendation.Skill.ID)
	}
}

func TestRunReturnsNoMatchError(t *testing.T) {
	service := newServiceForTest(fakeGateway{})
	response := service.Run(context.Background(), "req_3", model.IntentRunRequest{
		Prompt: "随便聊聊天吧",
		Locale: "zh-CN",
	})

	if response.Status != model.RunStatusError {
		t.Fatalf("expected error status, got %s", response.Status)
	}
	if response.Error == nil {
		t.Fatal("expected error payload")
	}
	if response.Error.Code != model.ErrorCodeNoMatch {
		t.Fatalf("expected %s, got %s", model.ErrorCodeNoMatch, response.Error.Code)
	}
}

func TestRunSurfacesMCPUnavailable(t *testing.T) {
	service := newServiceForTest(fakeGateway{
		listToolsError: model.NewAppError(model.ErrorCodeMCPUnavailable, "demo unavailable", true, nil),
	})

	response := service.Run(context.Background(), "req_4", model.IntentRunRequest{
		Prompt:            "search the web for Box",
		InstalledSkillIDs: []string{"web-fetch"},
		Locale:            "en",
	})

	if response.Status != model.RunStatusError {
		t.Fatalf("expected error status, got %s", response.Status)
	}
	if response.Error == nil {
		t.Fatal("expected error payload")
	}
	if response.Error.Code != model.ErrorCodeMCPUnavailable {
		t.Fatalf("expected %s, got %s", model.ErrorCodeMCPUnavailable, response.Error.Code)
	}
}

func TestRunStreamEmitsOrderedEventsForSuccessfulExecution(t *testing.T) {
	service := newServiceForTest(fakeGateway{
		toolsByURL: map[string][]model.ToolDefinition{
			"http://demo.local/mcp/web-fetch": {
				{Name: "web.search"},
				{Name: "web.summarize"},
			},
		},
		resultsByTool: map[string]any{
			"web.summarize": map[string]any{"summary": "done"},
		},
	})
	service.streamStepDelay = 0

	var phases []string
	response := service.RunStream(context.Background(), "req_5", model.IntentRunRequest{
		Prompt:            "请总结 https://example.com/box 这篇网页",
		InstalledSkillIDs: []string{"web-fetch"},
		Locale:            "zh-CN",
	}, func(event model.StreamEvent) {
		phases = append(phases, event.Phase)
	})

	if response.Status != model.RunStatusExecuted {
		t.Fatalf("expected executed status, got %s", response.Status)
	}

	expected := []string{
		model.PhaseReceived,
		model.PhaseRouting,
		model.PhaseSkillMatched,
		model.PhaseToolSelected,
		model.PhaseExecuting,
		model.PhaseCompleted,
	}
	assertPhases(t, phases, expected)
}

func TestRunStreamEmitsRecommendationEvent(t *testing.T) {
	service := newServiceForTest(fakeGateway{})
	service.streamStepDelay = 0

	var phases []string
	response := service.RunStream(context.Background(), "req_6", model.IntentRunRequest{
		Prompt: "给我一份东京两天的城市简报",
		Locale: "zh-CN",
	}, func(event model.StreamEvent) {
		phases = append(phases, event.Phase)
	})

	if response.Status != model.RunStatusRecommendation {
		t.Fatalf("expected recommendation status, got %s", response.Status)
	}

	assertPhases(t, phases, []string{
		model.PhaseReceived,
		model.PhaseRouting,
		model.PhaseRecommendation,
	})
}

func newServiceForTest(gateway gateway) *Service {
	store := registry.NewFromSkills([]model.Skill{
		skill("web-fetch", "Web Fetch", "http://demo.local/mcp/web-fetch", []string{"search", "summary"}),
		skill("github-research", "GitHub Research", "http://demo.local/mcp/github-research", []string{"github", "repo"}),
		skill("city-briefing", "City Briefing", "http://demo.local/mcp/city-briefing", []string{"travel", "weather"}),
		skill("calendar-planner", "Calendar Planner", "http://demo.local/mcp/calendar-planner", []string{"planning", "agenda"}),
	})

	service := &Service{
		registry:        store,
		router:          provider.NewStubRouter(),
		mcp:             gateway,
		streamStepDelay: defaultStreamStepDelay,
	}

	return service
}

func skill(id, name, url string, tags []string) model.Skill {
	return model.Skill{
		ID:        id,
		Name:      name,
		MCPURL:    url,
		Enabled:   true,
		Transport: "streamable-http",
		Tags:      tags,
	}
}

func assertPhases(t *testing.T, actual, expected []string) {
	t.Helper()

	if len(actual) != len(expected) {
		t.Fatalf("expected %d phases, got %d (%v)", len(expected), len(actual), actual)
	}
	for index, phase := range expected {
		if actual[index] != phase {
			t.Fatalf("expected phase %q at index %d, got %q", phase, index, actual[index])
		}
	}
}

type fakeGateway struct {
	listToolsError *model.AppError
	callToolError  *model.AppError
	toolsByURL     map[string][]model.ToolDefinition
	resultsByTool  map[string]any
}

func (f fakeGateway) ListTools(_ context.Context, rawURL string) ([]model.ToolDefinition, *model.AppError) {
	if f.listToolsError != nil {
		return nil, f.listToolsError
	}
	return f.toolsByURL[rawURL], nil
}

func (f fakeGateway) CallTool(_ context.Context, _ string, selection model.ToolSelection) (any, *model.AppError) {
	if f.callToolError != nil {
		return nil, f.callToolError
	}
	return f.resultsByTool[selection.Name], nil
}
