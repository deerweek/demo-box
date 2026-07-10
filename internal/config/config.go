package config

import (
	"os"
	"path/filepath"
	"strconv"
	"time"
)

type Config struct {
	Port          int
	PublicBaseURL string
	RegistryPath  string
	WebDistDir    string
	Version       string

	LLMProvider string
	LLMTimeout  time.Duration
	MCPTimeout  time.Duration

	GeminiAPIKey string
	GeminiModel  string
}

func Load() (Config, error) {
	wd, err := os.Getwd()
	if err != nil {
		return Config{}, err
	}

	cfg := Config{
		Port:          envInt("BOX_PORT", 8080),
		PublicBaseURL: envString("BOX_PUBLIC_BASE_URL", "http://localhost:8080"),
		RegistryPath:  envString("BOX_REGISTRY_PATH", filepath.Join(wd, "registry", "skills.json")),
		WebDistDir:    envString("BOX_WEB_DIST_DIR", filepath.Join(wd, "web", "dist")),
		Version:       envString("BOX_VERSION", "0.1.0"),
		LLMProvider:   envString("BOX_LLM_PROVIDER", "stub"),
		LLMTimeout:    envDuration("BOX_LLM_TIMEOUT", 12*time.Second),
		MCPTimeout:    envDuration("BOX_MCP_TIMEOUT", 8*time.Second),
		GeminiAPIKey:  envString("BOX_GEMINI_API_KEY", ""),
		GeminiModel:   envString("BOX_GEMINI_MODEL", "gemini-2.5-flash"),
	}

	return cfg, nil
}

func envString(key, fallback string) string {
	value := os.Getenv(key)
	if value == "" {
		return fallback
	}
	return value
}

func envInt(key string, fallback int) int {
	value := os.Getenv(key)
	if value == "" {
		return fallback
	}
	parsed, err := strconv.Atoi(value)
	if err != nil {
		return fallback
	}
	return parsed
}

func envDuration(key string, fallback time.Duration) time.Duration {
	value := os.Getenv(key)
	if value == "" {
		return fallback
	}
	parsed, err := time.ParseDuration(value)
	if err != nil {
		return fallback
	}
	return parsed
}
