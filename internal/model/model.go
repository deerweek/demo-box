package model

import "fmt"

const (
	RunStatusExecuted       = "executed"
	RunStatusRecommendation = "recommendation"
	RunStatusError          = "error"

	RuntimeModeLocalDemo = "local-demo"

	ErrorCodeInvalidRequest      = "INVALID_REQUEST"
	ErrorCodeNoMatch             = "NO_MATCH"
	ErrorCodeModelError          = "MODEL_ERROR"
	ErrorCodeMCPUnavailable      = "MCP_UNAVAILABLE"
	ErrorCodeToolSelectionFailed = "TOOL_SELECTION_FAILED"
	ErrorCodeToolExecutionFailed = "TOOL_EXECUTION_FAILED"
	ErrorCodeTimeout             = "TIMEOUT"

	StreamTypeStatus = "status"
	StreamTypeResult = "result"
	StreamTypeError  = "error"

	PhaseReceived       = "received"
	PhaseRouting        = "routing"
	PhaseSkillMatched   = "skill_matched"
	PhaseToolSelected   = "tool_selected"
	PhaseExecuting      = "executing"
	PhaseCompleted      = "completed"
	PhaseRecommendation = "recommendation"
	PhaseFailed         = "failed"
)

type Skill struct {
	ID          string   `json:"id"`
	Name        string   `json:"name"`
	Description string   `json:"description"`
	Category    string   `json:"category"`
	Icon        string   `json:"icon"`
	MCPURL      string   `json:"mcpUrl"`
	Transport   string   `json:"transport"`
	Tags        []string `json:"tags"`
	Enabled     bool     `json:"enabled"`
}

type IntentRunRequest struct {
	Prompt            string   `json:"prompt"`
	InstalledSkillIDs []string `json:"installedSkillIds"`
	Locale            string   `json:"locale"`
}

type RunResponse struct {
	Status         string                 `json:"status"`
	RequestID      string                 `json:"requestId"`
	Executed       *ExecutedPayload       `json:"executed,omitempty"`
	Recommendation *RecommendationPayload `json:"recommendation,omitempty"`
	Error          *RunError              `json:"error,omitempty"`
}

type ExecutedPayload struct {
	Skill      Skill         `json:"skill"`
	ToolCall   ToolSelection `json:"toolCall"`
	Result     any           `json:"result"`
	DurationMS int64         `json:"durationMs"`
}

type RecommendationPayload struct {
	Skill  Skill  `json:"skill"`
	Reason string `json:"reason"`
	Params KV     `json:"params,omitempty"`
}

type RunError struct {
	Code      string `json:"code"`
	Message   string `json:"message"`
	Retryable bool   `json:"retryable"`
}

type HealthResponse struct {
	Status            string `json:"status"`
	Version           string `json:"version"`
	Provider          string `json:"provider"`
	EnabledSkillCount int    `json:"enabledSkillCount"`
	BaseURL           string `json:"baseUrl"`
	RuntimeMode       string `json:"runtimeMode"`
}

type ToolDefinition struct {
	Name        string         `json:"name"`
	Description string         `json:"description"`
	InputSchema map[string]any `json:"inputSchema"`
}

type ToolSelection struct {
	Name      string `json:"name"`
	Arguments KV     `json:"arguments"`
	Reason    string `json:"reason,omitempty"`
}

type RouteDecision struct {
	Kind    string `json:"kind"`
	SkillID string `json:"skillId"`
	Reason  string `json:"reason"`
	Params  KV     `json:"params,omitempty"`
}

type RouteInput struct {
	Prompt    string
	Locale    string
	Installed []Skill
	Catalog   []Skill
}

type ToolInput struct {
	Prompt string
	Locale string
	Skill  Skill
	Tools  []ToolDefinition
	Params KV
}

type StreamEvent struct {
	Type      string         `json:"type"`
	Phase     string         `json:"phase"`
	Message   string         `json:"message"`
	RequestID string         `json:"requestId"`
	Skill     *Skill         `json:"skill,omitempty"`
	Tool      *ToolSelection `json:"tool,omitempty"`
	Summary   string         `json:"summary,omitempty"`
	Payload   any            `json:"payload,omitempty"`
	Error     *RunError      `json:"error,omitempty"`
}

type StreamEmitter func(StreamEvent)

type AppError struct {
	Code      string
	Message   string
	Retryable bool
	Cause     error
}

func (e *AppError) Error() string {
	if e == nil {
		return ""
	}
	if e.Cause == nil {
		return fmt.Sprintf("%s: %s", e.Code, e.Message)
	}
	return fmt.Sprintf("%s: %s: %v", e.Code, e.Message, e.Cause)
}

func (e *AppError) Unwrap() error {
	if e == nil {
		return nil
	}
	return e.Cause
}

func NewAppError(code, message string, retryable bool, cause error) *AppError {
	return &AppError{
		Code:      code,
		Message:   message,
		Retryable: retryable,
		Cause:     cause,
	}
}

type KV map[string]any
