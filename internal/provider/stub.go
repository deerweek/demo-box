package provider

import (
	"context"
	"regexp"
	"strings"

	"github.com/deerweek/demo-box/internal/model"
)

var (
	urlPattern  = regexp.MustCompile(`https?://[^\s]+`)
	repoPattern = regexp.MustCompile(`(?i)\b([a-z0-9_.-]+/[a-z0-9_.-]+)\b`)
)

type StubRouter struct{}

func NewStubRouter() *StubRouter {
	return &StubRouter{}
}

func (s *StubRouter) RouteIntent(_ context.Context, input model.RouteInput) (model.RouteDecision, *model.AppError) {
	prompt := normalize(input.Prompt)

	bestInstalled, installedScore := bestSkillMatch(prompt, input.Installed)
	if installedScore > 0 {
		return model.RouteDecision{
			Kind:    model.RunStatusExecuted,
			SkillID: bestInstalled.ID,
			Reason:  "这次请求已经能被当前已挂载的能力直接接住。",
			Params:  extractParams(prompt, input.Prompt),
		}, nil
	}

	bestCatalog, catalogScore := bestSkillMatch(prompt, input.Catalog)
	if catalogScore > 0 {
		return model.RouteDecision{
			Kind:    model.RunStatusRecommendation,
			SkillID: bestCatalog.ID,
			Reason:  "在当前官方精选能力里，它是最接近这次请求的候选。",
			Params:  extractParams(prompt, input.Prompt),
		}, nil
	}

	return model.RouteDecision{
		Kind:   model.RunStatusError,
		Reason: "这次请求暂时还匹配不到本地 demo 能力。",
	}, model.NewAppError(model.ErrorCodeNoMatch, "当前本地 demo 能力还接不住这个请求。", false, nil)
}

func (s *StubRouter) SelectTool(_ context.Context, input model.ToolInput) (model.ToolSelection, *model.AppError) {
	params := cloneParams(input.Params)
	existing := map[string]struct{}{}
	for _, tool := range input.Tools {
		existing[tool.Name] = struct{}{}
	}

	selection := model.ToolSelection{
		Arguments: params,
	}

	switch input.Skill.ID {
	case "web-fetch":
		if hasAny(normalize(input.Prompt), "总结", "summary", "summarize", "digest", "网页") && params["url"] != nil {
			selection.Name = "web.summarize"
			selection.Reason = "请求里带了网页地址，而且目标是做摘要。"
		} else {
			selection.Name = "web.search"
			selection.Reason = "这更像一次探索或资料搜集。"
			if _, ok := params["query"]; !ok {
				params["query"] = input.Prompt
			}
		}
	case "github-research":
		if hasAny(normalize(input.Prompt), "issue", "bug", "问题", "缺陷") {
			selection.Name = "github.issue_digest"
			selection.Reason = "请求关注的是仓库问题和待处理事项。"
		} else {
			selection.Name = "github.repo_snapshot"
			selection.Reason = "请求要的是仓库整体状态和当前方向。"
		}
	case "city-briefing":
		if hasAny(normalize(input.Prompt), "weather", "天气", "temperature", "下雨") {
			selection.Name = "city.weather"
			selection.Reason = "请求核心是天气情况。"
		} else {
			selection.Name = "city.briefing"
			selection.Reason = "请求更像一份完整城市简报。"
		}
	case "calendar-planner":
		if hasAny(normalize(input.Prompt), "meeting", "agenda", "议程", "会议") {
			selection.Name = "planner.meeting_agenda"
			selection.Reason = "请求更像会议或工作坊议程。"
		} else {
			selection.Name = "planner.day_plan"
			selection.Reason = "请求更像个人或项目安排。"
		}
	default:
		return model.ToolSelection{}, model.NewAppError(model.ErrorCodeToolSelectionFailed, "当前能力还没有对应的工具映射。", false, nil)
	}

	if _, ok := existing[selection.Name]; !ok {
		return model.ToolSelection{}, model.NewAppError(model.ErrorCodeToolSelectionFailed, "选中的工具没有被当前 MCP 服务暴露出来。", false, nil)
	}

	selection.Arguments = params
	return selection, nil
}

func bestSkillMatch(prompt string, skills []model.Skill) (model.Skill, int) {
	bestScore := 0
	var best model.Skill

	for _, skill := range skills {
		score := scoreSkill(prompt, skill)
		if score > bestScore {
			best = skill
			bestScore = score
		}
	}

	return best, bestScore
}

func scoreSkill(prompt string, skill model.Skill) int {
	keywords := map[string][]string{
		"web-fetch":        {"search", "research", "news", "web", "website", "url", "summary", "summarize", "article", "网页", "新闻", "总结", "抓取"},
		"github-research":  {"github", "repo", "repository", "issue", "pull request", "release", "code", "仓库", "代码", "版本", "issue"},
		"city-briefing":    {"weather", "travel", "city", "trip", "route", "food", "hotel", "天气", "旅行", "城市", "路线", "景点"},
		"calendar-planner": {"plan", "schedule", "checklist", "todo", "agenda", "meeting", "calendar", "计划", "日程", "待办", "议程"},
	}

	score := 0
	for _, keyword := range keywords[skill.ID] {
		if strings.Contains(prompt, keyword) {
			score += 2
		}
	}
	for _, tag := range skill.Tags {
		if strings.Contains(prompt, normalize(tag)) {
			score++
		}
	}
	return score
}

func extractParams(normalizedPrompt, rawPrompt string) model.KV {
	params := model.KV{
		"query": rawPrompt,
	}

	if url := urlPattern.FindString(rawPrompt); url != "" {
		params["url"] = url
	}
	if repoMatch := repoPattern.FindStringSubmatch(rawPrompt); len(repoMatch) > 1 {
		params["repo"] = repoMatch[1]
	}
	if city := extractCity(rawPrompt); city != "" {
		params["city"] = city
	}

	switch {
	case strings.Contains(normalizedPrompt, "tomorrow"), strings.Contains(normalizedPrompt, "明天"):
		params["date"] = "tomorrow"
	case strings.Contains(normalizedPrompt, "today"), strings.Contains(normalizedPrompt, "今天"):
		params["date"] = "today"
	case strings.Contains(normalizedPrompt, "this weekend"), strings.Contains(normalizedPrompt, "周末"):
		params["date"] = "this weekend"
	}

	return params
}

func extractCity(prompt string) string {
	cities := []string{
		"上海", "北京", "杭州", "深圳", "广州", "成都", "重庆", "东京", "大阪", "首尔", "Singapore",
		"Shanghai", "Beijing", "Hangzhou", "Shenzhen", "Guangzhou", "Chengdu", "Chongqing", "Tokyo", "Osaka", "Seoul",
	}
	for _, city := range cities {
		if strings.Contains(prompt, city) {
			return city
		}
	}
	return ""
}

func normalize(value string) string {
	return strings.ToLower(strings.TrimSpace(value))
}

func hasAny(value string, patterns ...string) bool {
	for _, pattern := range patterns {
		if strings.Contains(value, normalize(pattern)) {
			return true
		}
	}
	return false
}

func cloneParams(params model.KV) model.KV {
	if params == nil {
		return model.KV{}
	}
	cloned := make(model.KV, len(params))
	for key, value := range params {
		cloned[key] = value
	}
	return cloned
}
