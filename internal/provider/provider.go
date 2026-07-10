package provider

import (
	"context"

	"github.com/deerweek/demo-box/internal/model"
)

type Router interface {
	RouteIntent(context.Context, model.RouteInput) (model.RouteDecision, *model.AppError)
	SelectTool(context.Context, model.ToolInput) (model.ToolSelection, *model.AppError)
}
