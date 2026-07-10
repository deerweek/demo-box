package mcp

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"strings"
	"time"

	"github.com/deerweek/demo-box/internal/model"
)

type Client struct {
	httpClient *http.Client
	baseURL    string
}

func NewClient(baseURL string, timeout time.Duration) *Client {
	return &Client{
		httpClient: &http.Client{Timeout: timeout},
		baseURL:    strings.TrimRight(baseURL, "/"),
	}
}

func (c *Client) ListTools(ctx context.Context, rawURL string) ([]model.ToolDefinition, *model.AppError) {
	var result struct {
		Tools []model.ToolDefinition `json:"tools"`
	}

	if err := c.call(ctx, rawURL, map[string]any{
		"jsonrpc": "2.0",
		"id":      "tools-list",
		"method":  "tools/list",
	}, &result); err != nil {
		return nil, err
	}

	return result.Tools, nil
}

func (c *Client) CallTool(ctx context.Context, rawURL string, selection model.ToolSelection) (any, *model.AppError) {
	var result any

	if err := c.call(ctx, rawURL, map[string]any{
		"jsonrpc": "2.0",
		"id":      "tools-call",
		"method":  "tools/call",
		"params": map[string]any{
			"name":      selection.Name,
			"arguments": selection.Arguments,
		},
	}, &result); err != nil {
		return nil, err
	}

	return result, nil
}

func (c *Client) call(ctx context.Context, rawURL string, payload any, out any) *model.AppError {
	endpoint, err := c.resolve(rawURL)
	if err != nil {
		return model.NewAppError(model.ErrorCodeMCPUnavailable, "The MCP endpoint URL is invalid.", false, err)
	}

	body, err := json.Marshal(payload)
	if err != nil {
		return model.NewAppError(model.ErrorCodeToolExecutionFailed, "Failed to encode the MCP request.", false, err)
	}

	request, err := http.NewRequestWithContext(ctx, http.MethodPost, endpoint, bytes.NewReader(body))
	if err != nil {
		return model.NewAppError(model.ErrorCodeMCPUnavailable, "Failed to build the MCP request.", false, err)
	}
	request.Header.Set("Content-Type", "application/json")

	response, err := c.httpClient.Do(request)
	if err != nil {
		if errorsIsTimeout(ctx, err) {
			return model.NewAppError(model.ErrorCodeTimeout, "The MCP request timed out.", true, err)
		}
		return model.NewAppError(model.ErrorCodeMCPUnavailable, "The MCP endpoint could not be reached.", true, err)
	}
	defer response.Body.Close()

	raw, err := io.ReadAll(response.Body)
	if err != nil {
		return model.NewAppError(model.ErrorCodeToolExecutionFailed, "Failed to read the MCP response.", true, err)
	}
	if response.StatusCode >= http.StatusBadRequest {
		return model.NewAppError(model.ErrorCodeMCPUnavailable, "The MCP endpoint returned an error response.", true, fmt.Errorf("%s", strings.TrimSpace(string(raw))))
	}

	var decoded struct {
		Error *struct {
			Message string `json:"message"`
		} `json:"error"`
		Result json.RawMessage `json:"result"`
	}
	if err := json.Unmarshal(raw, &decoded); err != nil {
		return model.NewAppError(model.ErrorCodeToolExecutionFailed, "Failed to parse the MCP response.", true, err)
	}
	if decoded.Error != nil {
		return model.NewAppError(model.ErrorCodeToolExecutionFailed, decoded.Error.Message, true, nil)
	}
	if len(decoded.Result) == 0 {
		return model.NewAppError(model.ErrorCodeToolExecutionFailed, "The MCP response did not include a result.", true, nil)
	}
	if err := json.Unmarshal(decoded.Result, out); err != nil {
		return model.NewAppError(model.ErrorCodeToolExecutionFailed, "Failed to decode the MCP result.", true, err)
	}
	return nil
}

func (c *Client) resolve(rawURL string) (string, error) {
	parsed, err := url.Parse(rawURL)
	if err != nil {
		return "", err
	}
	if parsed.IsAbs() {
		return parsed.String(), nil
	}

	base, err := url.Parse(c.baseURL)
	if err != nil {
		return "", err
	}
	return base.ResolveReference(parsed).String(), nil
}

func errorsIsTimeout(ctx context.Context, err error) bool {
	if ctx.Err() != nil {
		return true
	}
	type timeout interface {
		Timeout() bool
	}
	var timed timeout
	return errors.As(err, &timed) && timed.Timeout()
}
