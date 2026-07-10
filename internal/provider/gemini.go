package provider

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"strings"
	"time"

	"github.com/deerweek/demo-box/internal/model"
)

type GeminiRouter struct {
	apiKey string
	model  string
	client *http.Client
}

func NewGeminiRouter(apiKey, modelName string, timeout time.Duration) *GeminiRouter {
	return &GeminiRouter{
		apiKey: apiKey,
		model:  modelName,
		client: &http.Client{Timeout: timeout},
	}
}

func (g *GeminiRouter) RouteIntent(ctx context.Context, input model.RouteInput) (model.RouteDecision, *model.AppError) {
	installedJSON, _ := json.Marshal(input.Installed)
	catalogJSON, _ := json.Marshal(input.Catalog)

	prompt := fmt.Sprintf(`You are the routing brain for Box, an intent-driven tool launcher.
Return JSON only in this exact shape:
{"kind":"executed|recommendation|error","skillId":"skill-id-or-empty","reason":"short reason","params":{"key":"value"}}

Rules:
- Choose only from installed skills when kind is "executed".
- Choose only from catalog skills when kind is "recommendation".
- Do not invent skill ids.
- Extract concrete params such as url, repo, city, topic, or date when they exist.
- If nothing truly matches, return kind="error".

Locale: %s
Installed skills: %s
Catalog skills: %s
Prompt: %s`, input.Locale, installedJSON, catalogJSON, input.Prompt)

	var decision model.RouteDecision
	if err := g.generateJSON(ctx, prompt, &decision); err != nil {
		return model.RouteDecision{}, err
	}
	return decision, nil
}

func (g *GeminiRouter) SelectTool(ctx context.Context, input model.ToolInput) (model.ToolSelection, *model.AppError) {
	toolsJSON, _ := json.Marshal(input.Tools)
	paramsJSON, _ := json.Marshal(input.Params)

	prompt := fmt.Sprintf(`You are selecting an MCP tool for Box.
Return JSON only in this exact shape:
{"name":"tool.name","arguments":{"key":"value"},"reason":"short reason"}

Pick exactly one tool from this list, and only use argument names that fit the selected tool.
Skill: %s
Prompt: %s
Extracted params: %s
Available tools: %s`, input.Skill.Name, input.Prompt, paramsJSON, toolsJSON)

	var selection model.ToolSelection
	if err := g.generateJSON(ctx, prompt, &selection); err != nil {
		return model.ToolSelection{}, err
	}
	return selection, nil
}

func (g *GeminiRouter) generateJSON(ctx context.Context, prompt string, out any) *model.AppError {
	if g.apiKey == "" {
		return model.NewAppError(model.ErrorCodeModelError, "BOX_GEMINI_API_KEY is not configured.", false, nil)
	}

	reqBody := map[string]any{
		"contents": []map[string]any{
			{
				"parts": []map[string]string{
					{"text": prompt},
				},
			},
		},
		"generationConfig": map[string]any{
			"temperature":      0.1,
			"responseMimeType": "application/json",
		},
	}

	payload, err := json.Marshal(reqBody)
	if err != nil {
		return model.NewAppError(model.ErrorCodeModelError, "Failed to encode the Gemini request.", false, err)
	}

	endpoint := fmt.Sprintf("https://generativelanguage.googleapis.com/v1beta/models/%s:generateContent?key=%s", g.model, g.apiKey)
	request, err := http.NewRequestWithContext(ctx, http.MethodPost, endpoint, bytes.NewReader(payload))
	if err != nil {
		return model.NewAppError(model.ErrorCodeModelError, "Failed to build the Gemini request.", false, err)
	}
	request.Header.Set("Content-Type", "application/json")

	response, err := g.client.Do(request)
	if err != nil {
		return model.NewAppError(model.ErrorCodeModelError, "Gemini request failed.", true, err)
	}
	defer response.Body.Close()

	body, err := io.ReadAll(response.Body)
	if err != nil {
		return model.NewAppError(model.ErrorCodeModelError, "Failed to read the Gemini response.", true, err)
	}
	if response.StatusCode >= http.StatusBadRequest {
		return model.NewAppError(model.ErrorCodeModelError, "Gemini returned an error response.", true, fmt.Errorf("%s", strings.TrimSpace(string(body))))
	}

	var decoded struct {
		Candidates []struct {
			Content struct {
				Parts []struct {
					Text string `json:"text"`
				} `json:"parts"`
			} `json:"content"`
		} `json:"candidates"`
	}
	if err := json.Unmarshal(body, &decoded); err != nil {
		return model.NewAppError(model.ErrorCodeModelError, "Failed to parse the Gemini response payload.", true, err)
	}

	if len(decoded.Candidates) == 0 || len(decoded.Candidates[0].Content.Parts) == 0 {
		return model.NewAppError(model.ErrorCodeModelError, "Gemini returned no candidate output.", true, nil)
	}

	text := decoded.Candidates[0].Content.Parts[0].Text
	if err := json.Unmarshal([]byte(text), out); err != nil {
		return model.NewAppError(model.ErrorCodeModelError, "Gemini returned invalid JSON.", true, err)
	}
	return nil
}
