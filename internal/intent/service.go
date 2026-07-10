package intent

import (
	"context"
	"fmt"
	"time"

	"github.com/deerweek/demo-box/internal/mcp"
	"github.com/deerweek/demo-box/internal/model"
	"github.com/deerweek/demo-box/internal/provider"
	"github.com/deerweek/demo-box/internal/registry"
)

const defaultStreamStepDelay = 140 * time.Millisecond

type Service struct {
	registry        *registry.Store
	router          provider.Router
	mcp             gateway
	streamStepDelay time.Duration
}

type gateway interface {
	ListTools(context.Context, string) ([]model.ToolDefinition, *model.AppError)
	CallTool(context.Context, string, model.ToolSelection) (any, *model.AppError)
}

func NewService(registryStore *registry.Store, router provider.Router, mcpClient *mcp.Client) *Service {
	return &Service{
		registry:        registryStore,
		router:          router,
		mcp:             mcpClient,
		streamStepDelay: defaultStreamStepDelay,
	}
}

func (s *Service) Run(ctx context.Context, requestID string, req model.IntentRunRequest) model.RunResponse {
	return s.run(ctx, requestID, req, nil)
}

func (s *Service) RunStream(ctx context.Context, requestID string, req model.IntentRunRequest, emit model.StreamEmitter) model.RunResponse {
	return s.run(ctx, requestID, req, emit)
}

func (s *Service) run(ctx context.Context, requestID string, req model.IntentRunRequest, emit model.StreamEmitter) model.RunResponse {
	startedAt := time.Now()
	trimmedPrompt := req.Prompt

	if emit != nil {
		s.emit(ctx, emit, model.StreamEvent{
			Type:      model.StreamTypeStatus,
			Phase:     model.PhaseReceived,
			Message:   "已收到请求，准备在本地运行时中安排这次执行。",
			RequestID: requestID,
			Payload: model.KV{
				"prompt": trimmedPrompt,
			},
		})
	}

	if trimmedPrompt == "" {
		err := model.NewAppError(model.ErrorCodeInvalidRequest, "Prompt cannot be empty.", false, nil)
		return s.fail(ctx, requestID, emit, err)
	}

	installedSkills := s.registry.ByIDs(req.InstalledSkillIDs)
	catalog := s.registry.AllEnabled()

	s.emit(ctx, emit, model.StreamEvent{
		Type:      model.StreamTypeStatus,
		Phase:     model.PhaseRouting,
		Message:   "正在匹配最合适的本地 demo 能力。",
		RequestID: requestID,
		Summary:   fmt.Sprintf("当前已挂载 %d 个能力。", len(installedSkills)),
	})

	decision, appErr := s.router.RouteIntent(ctx, model.RouteInput{
		Prompt:    trimmedPrompt,
		Locale:    req.Locale,
		Installed: installedSkills,
		Catalog:   catalog,
	})
	if appErr != nil {
		return s.fail(ctx, requestID, emit, appErr)
	}

	switch decision.Kind {
	case model.RunStatusRecommendation:
		skill, ok := s.registry.Find(decision.SkillID)
		if !ok || !skill.Enabled {
			return s.fail(ctx, requestID, emit, model.NewAppError(model.ErrorCodeNoMatch, "Recommended skill is not available in the registry.", false, nil))
		}

		response := model.RunResponse{
			Status:    model.RunStatusRecommendation,
			RequestID: requestID,
			Recommendation: &model.RecommendationPayload{
				Skill:  skill,
				Reason: decision.Reason,
				Params: decision.Params,
			},
		}

		s.emit(ctx, emit, model.StreamEvent{
			Type:      model.StreamTypeResult,
			Phase:     model.PhaseRecommendation,
			Message:   fmt.Sprintf("当前未挂载合适能力，建议先安装 %s。", skill.Name),
			RequestID: requestID,
			Skill:     &skill,
			Summary:   "你可以一键挂载后立刻重跑这次请求。",
			Payload:   response,
		})

		return response

	case model.RunStatusExecuted:
		skill, ok := findInstalledSkill(installedSkills, decision.SkillID)
		if !ok {
			return s.fail(ctx, requestID, emit, model.NewAppError(model.ErrorCodeNoMatch, "The routed skill is not currently installed.", false, nil))
		}

		s.emit(ctx, emit, model.StreamEvent{
			Type:      model.StreamTypeStatus,
			Phase:     model.PhaseSkillMatched,
			Message:   fmt.Sprintf("已匹配到 %s。", skill.Name),
			RequestID: requestID,
			Skill:     &skill,
			Summary:   decision.Reason,
			Payload:   decision.Params,
		})

		tools, toolErr := s.mcp.ListTools(ctx, skill.MCPURL)
		if toolErr != nil {
			return s.fail(ctx, requestID, emit, toolErr)
		}
		if len(tools) == 0 {
			return s.fail(ctx, requestID, emit, model.NewAppError(model.ErrorCodeToolSelectionFailed, "The MCP server exposed no tools.", false, nil))
		}

		selection, selectionErr := s.router.SelectTool(ctx, model.ToolInput{
			Prompt: trimmedPrompt,
			Locale: req.Locale,
			Skill:  skill,
			Tools:  tools,
			Params: decision.Params,
		})
		if selectionErr != nil {
			return s.fail(ctx, requestID, emit, selectionErr)
		}

		s.emit(ctx, emit, model.StreamEvent{
			Type:      model.StreamTypeStatus,
			Phase:     model.PhaseToolSelected,
			Message:   fmt.Sprintf("已选择 %s 作为本次调用工具。", selection.Name),
			RequestID: requestID,
			Skill:     &skill,
			Tool:      &selection,
			Summary:   selection.Reason,
			Payload:   selection.Arguments,
		})

		s.emit(ctx, emit, model.StreamEvent{
			Type:      model.StreamTypeStatus,
			Phase:     model.PhaseExecuting,
			Message:   "正在执行本地 demo 能力。",
			RequestID: requestID,
			Skill:     &skill,
			Tool:      &selection,
		})

		result, callErr := s.mcp.CallTool(ctx, skill.MCPURL, selection)
		if callErr != nil {
			return s.fail(ctx, requestID, emit, callErr)
		}

		response := model.RunResponse{
			Status:    model.RunStatusExecuted,
			RequestID: requestID,
			Executed: &model.ExecutedPayload{
				Skill:      skill,
				ToolCall:   selection,
				Result:     result,
				DurationMS: time.Since(startedAt).Milliseconds(),
			},
		}

		s.emit(ctx, emit, model.StreamEvent{
			Type:      model.StreamTypeResult,
			Phase:     model.PhaseCompleted,
			Message:   "结果已经准备好了。",
			RequestID: requestID,
			Skill:     &skill,
			Tool:      &selection,
			Summary:   summaryForSkill(skill.ID, result),
			Payload:   response,
		})

		return response
	default:
		return s.fail(ctx, requestID, emit, model.NewAppError(model.ErrorCodeNoMatch, fmt.Sprintf("Unsupported routing decision %q.", decision.Kind), false, nil))
	}
}

func (s *Service) fail(ctx context.Context, requestID string, emit model.StreamEmitter, appErr *model.AppError) model.RunResponse {
	response := errorResponse(requestID, appErr)

	s.emit(ctx, emit, model.StreamEvent{
		Type:      model.StreamTypeError,
		Phase:     model.PhaseFailed,
		Message:   response.Error.Message,
		RequestID: requestID,
		Error:     response.Error,
		Payload:   response,
	})

	return response
}

func (s *Service) emit(ctx context.Context, emit model.StreamEmitter, event model.StreamEvent) {
	if emit == nil {
		return
	}

	emit(event)

	if s.streamStepDelay <= 0 {
		return
	}
	if event.Phase == model.PhaseCompleted || event.Phase == model.PhaseRecommendation || event.Phase == model.PhaseFailed {
		return
	}

	timer := time.NewTimer(s.streamStepDelay)
	defer timer.Stop()

	select {
	case <-ctx.Done():
		return
	case <-timer.C:
	}
}

func errorResponse(requestID string, appErr *model.AppError) model.RunResponse {
	if appErr == nil {
		appErr = model.NewAppError(model.ErrorCodeToolExecutionFailed, "Unknown error", true, nil)
	}
	return model.RunResponse{
		Status:    model.RunStatusError,
		RequestID: requestID,
		Error: &model.RunError{
			Code:      appErr.Code,
			Message:   appErr.Message,
			Retryable: appErr.Retryable,
		},
	}
}

func findInstalledSkill(skills []model.Skill, id string) (model.Skill, bool) {
	for _, skill := range skills {
		if skill.ID == id {
			return skill, true
		}
	}
	return model.Skill{}, false
}

func summaryForSkill(skillID string, result any) string {
	payload, ok := result.(map[string]any)
	if !ok {
		return "本地结果已生成。"
	}

	switch skillID {
	case "web-fetch":
		if summary, ok := payload["summary"].(string); ok && summary != "" {
			return summary
		}
		if brief, ok := payload["brief"].(string); ok && brief != "" {
			return brief
		}
	case "github-research":
		if snapshot, ok := payload["snapshot"].(map[string]any); ok {
			if focus, ok := snapshot["focus"].(string); ok && focus != "" {
				return focus
			}
		}
	case "city-briefing":
		if forecast, ok := payload["forecast"].(string); ok && forecast != "" {
			return forecast
		}
		if plan, ok := payload["plan"].([]any); ok && len(plan) > 0 {
			return "已为这座城市准备一份可以直接参考的行程草图。"
		}
	case "calendar-planner":
		if _, ok := payload["agenda"].([]any); ok {
			return "会议议程已经排好，可以直接拿去对齐团队。"
		}
		if _, ok := payload["blocks"].([]any); ok {
			return "今日安排已经拆成几个清晰的行动时段。"
		}
	}

	return "本地结果已生成。"
}
