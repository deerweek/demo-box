package demo

import (
	"encoding/json"
	"net/http"
	"strings"
	"time"

	"github.com/deerweek/demo-box/internal/model"
)

type MCPServer struct{}

func NewMCPServer() *MCPServer {
	return &MCPServer{}
}

func (s *MCPServer) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	skillID := strings.Trim(strings.TrimPrefix(r.URL.Path, "/mcp/"), "/")
	if skillID == "" || strings.Contains(skillID, "/") {
		http.NotFound(w, r)
		return
	}

	var request struct {
		ID     string `json:"id"`
		Method string `json:"method"`
		Params struct {
			Name      string         `json:"name"`
			Arguments map[string]any `json:"arguments"`
		} `json:"params"`
	}
	if err := json.NewDecoder(r.Body).Decode(&request); err != nil {
		writeRPCError(w, request.ID, "invalid JSON-RPC payload")
		return
	}

	switch request.Method {
	case "tools/list":
		writeRPCResult(w, request.ID, map[string]any{
			"tools": toolsFor(skillID),
		})
	case "tools/call":
		writeRPCResult(w, request.ID, callTool(skillID, request.Params.Name, request.Params.Arguments))
	default:
		writeRPCError(w, request.ID, "unsupported method")
	}
}

func toolsFor(skillID string) []model.ToolDefinition {
	switch skillID {
	case "web-fetch":
		return []model.ToolDefinition{
			{Name: "web.search", Description: "Search a topic and return a crisp brief.", InputSchema: schema("query")},
			{Name: "web.summarize", Description: "Summarize a URL into key points.", InputSchema: schema("url")},
		}
	case "github-research":
		return []model.ToolDefinition{
			{Name: "github.repo_snapshot", Description: "Summarize a repository at a glance.", InputSchema: schema("repo")},
			{Name: "github.issue_digest", Description: "Digest issue themes for a repository.", InputSchema: schema("repo")},
		}
	case "city-briefing":
		return []model.ToolDefinition{
			{Name: "city.weather", Description: "Get a city weather card.", InputSchema: schema("city")},
			{Name: "city.briefing", Description: "Get a city plan with food and route suggestions.", InputSchema: schema("city")},
		}
	case "calendar-planner":
		return []model.ToolDefinition{
			{Name: "planner.day_plan", Description: "Create a lightweight day plan.", InputSchema: schema("task")},
			{Name: "planner.meeting_agenda", Description: "Create a meeting agenda with time boxes.", InputSchema: schema("topic")},
		}
	default:
		return nil
	}
}

func callTool(skillID, toolName string, args map[string]any) map[string]any {
	now := time.Now().Format("2006-01-02 15:04")
	switch skillID {
	case "web-fetch":
		if toolName == "web.summarize" {
			url := stringArg(args, "url", "https://example.com")
			return map[string]any{
				"source":  url,
				"title":   "网页重点摘要",
				"summary": "这页内容已经被压缩成适合继续行动的摘要，你不需要再先打开原网页才能知道重点。",
				"keyPoints": []string{
					"先给出最值得看的主结论",
					"保留后续决策需要的上下文",
					"避免把细节揉成空泛总结",
				},
				"capturedAt": now,
			}
		}
		query := stringArg(args, "query", "Explore the topic")
		return map[string]any{
			"query": query,
			"brief": "我先把主题拆成三个可继续追踪的方向，方便你马上决定下一步打开什么。",
			"sources": []map[string]string{
				{"title": "背景综述", "reason": "适合快速建立共同上下文"},
				{"title": "一手来源", "reason": "离原始信号最近，适合核实"},
				{"title": "深入阅读", "reason": "如果你要继续做判断，这一条最有延展性"},
			},
			"capturedAt": now,
		}
	case "github-research":
		repo := stringArg(args, "repo", "owner/repo")
		if toolName == "github.issue_digest" {
			return map[string]any{
				"repo": repo,
				"openThemes": []string{
					"稳定性与边界处理",
					"开发体验与文档整理",
					"对外集成和扩展能力",
				},
				"recommendedFollowUp": "下一步最值得做的是把最近 10 个 issue 按严重程度和模块分组。",
				"capturedAt":          now,
			}
		}
		return map[string]any{
			"repo": repo,
			"snapshot": map[string]any{
				"focus":      "这个仓库目前的主信号更偏向把产品主线先收紧，再补足可靠性。",
				"readme":     "入口说明相对清晰，首次进入的人可以比较快抓到项目定位。",
				"recentWork": "最近的改动重点看起来集中在运行链路、交付边界和工程稳定性。",
			},
			"capturedAt": now,
		}
	case "city-briefing":
		city := stringArg(args, "city", "Shanghai")
		if toolName == "city.weather" {
			return map[string]any{
				"city":       city,
				"forecast":   "24°C，轻云，降雨概率低。",
				"wear":       "白天适合轻薄外套，晚上加一层会更舒服。",
				"capturedAt": now,
			}
		}
		return map[string]any{
			"city": city,
			"plan": []map[string]string{
				{"slot": "第一天上午", "idea": "先用一个街区散步和咖啡把节奏放慢，适合熟悉周边动线。"},
				{"slot": "第一天下午", "idea": "安排一个核心目的地，再把午餐放在步行可达范围内。"},
				{"slot": "第二天傍晚", "idea": "用一个轻松的晚餐片区收尾，保证回程交通简单。"},
			},
			"capturedAt": now,
		}
	case "calendar-planner":
		if toolName == "planner.meeting_agenda" {
			topic := stringArg(args, "topic", "Project sync")
			return map[string]any{
				"topic": topic,
				"agenda": []map[string]string{
					{"time": "05m", "item": "先对齐背景和这次会议必须产出的结果"},
					{"time": "15m", "item": "集中讨论关键决策与真正的阻塞点"},
					{"time": "10m", "item": "把 owner、截止时间和后续动作说清楚"},
				},
				"capturedAt": now,
			}
		}
		task := stringArg(args, "task", "Plan the day")
		return map[string]any{
			"task": task,
			"blocks": []map[string]string{
				{"time": "09:30", "focus": "先把今天最重要的目标说成一句话"},
				{"time": "11:00", "focus": "把最高杠杆的工作块先做掉"},
				{"time": "15:00", "focus": "整理输出、补齐细节、发出更新"},
			},
			"capturedAt": now,
		}
	default:
		return map[string]any{"message": "Unknown skill"}
	}
}

func schema(field string) map[string]any {
	return map[string]any{
		"type": "object",
		"properties": map[string]any{
			field: map[string]string{
				"type": "string",
			},
		},
		"required": []string{field},
	}
}

func writeRPCResult(w http.ResponseWriter, id string, result any) {
	writeJSON(w, http.StatusOK, map[string]any{
		"jsonrpc": "2.0",
		"id":      id,
		"result":  result,
	})
}

func writeRPCError(w http.ResponseWriter, id, message string) {
	writeJSON(w, http.StatusBadRequest, map[string]any{
		"jsonrpc": "2.0",
		"id":      id,
		"error": map[string]any{
			"message": message,
		},
	})
}

func writeJSON(w http.ResponseWriter, status int, payload any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(payload)
}

func stringArg(args map[string]any, key, fallback string) string {
	if value, ok := args[key].(string); ok && strings.TrimSpace(value) != "" {
		return value
	}
	return fallback
}
