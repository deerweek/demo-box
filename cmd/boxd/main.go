package main

import (
	"fmt"
	"log"
	"net/http"

	"github.com/deerweek/demo-box/internal/api"
	"github.com/deerweek/demo-box/internal/config"
	"github.com/deerweek/demo-box/internal/demo"
	"github.com/deerweek/demo-box/internal/intent"
	"github.com/deerweek/demo-box/internal/mcp"
	"github.com/deerweek/demo-box/internal/provider"
	"github.com/deerweek/demo-box/internal/registry"
)

func main() {
	cfg, err := config.Load()
	if err != nil {
		log.Fatalf("load config: %v", err)
	}

	registryStore, err := registry.Load(cfg.RegistryPath)
	if err != nil {
		log.Fatalf("load registry: %v", err)
	}

	var router provider.Router
	switch cfg.LLMProvider {
	case "gemini":
		router = provider.NewGeminiRouter(cfg.GeminiAPIKey, cfg.GeminiModel, cfg.LLMTimeout)
	default:
		router = provider.NewStubRouter()
	}

	mcpClient := mcp.NewClient(cfg.PublicBaseURL, cfg.MCPTimeout)
	intentService := intent.NewService(registryStore, router, mcpClient)
	demoServer := demo.NewMCPServer()
	server := api.NewServer(cfg, registryStore, intentService, demoServer)

	addr := fmt.Sprintf(":%d", cfg.Port)
	log.Printf("Box v%s listening on %s", cfg.Version, addr)
	log.Printf("LLM provider: %s", cfg.LLMProvider)
	if err := http.ListenAndServe(addr, server.Handler()); err != nil {
		log.Fatalf("listen and serve: %v", err)
	}
}
