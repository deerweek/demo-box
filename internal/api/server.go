package api

import (
	"context"
	"crypto/rand"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"net/http"
	"os"
	"path/filepath"
	"strings"
	"time"

	"github.com/deerweek/demo-box/internal/config"
	"github.com/deerweek/demo-box/internal/demo"
	"github.com/deerweek/demo-box/internal/intent"
	"github.com/deerweek/demo-box/internal/model"
	"github.com/deerweek/demo-box/internal/registry"
)

type Server struct {
	cfg      config.Config
	registry *registry.Store
	intent   *intent.Service
	demoMCP  *demo.MCPServer
}

func NewServer(cfg config.Config, registryStore *registry.Store, intentService *intent.Service, demoMCP *demo.MCPServer) *Server {
	return &Server{
		cfg:      cfg,
		registry: registryStore,
		intent:   intentService,
		demoMCP:  demoMCP,
	}
}

func (s *Server) Handler() http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("/api/health", s.handleHealth)
	mux.HandleFunc("/api/skills", s.handleSkills)
	mux.HandleFunc("/api/intent/run", s.handleRunIntent)
	mux.HandleFunc("/api/intent/run-stream", s.handleRunIntentStream)
	mux.Handle("/mcp/", s.demoMCP)
	mux.HandleFunc("/", s.handleApp)
	return loggingMiddleware(mux)
}

func (s *Server) handleHealth(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		http.Error(w, "method not allowed", http.StatusMethodNotAllowed)
		return
	}
	writeJSON(w, http.StatusOK, model.HealthResponse{
		Status:            "ok",
		Version:           s.cfg.Version,
		Provider:          s.cfg.LLMProvider,
		EnabledSkillCount: len(s.registry.AllEnabled()),
		BaseURL:           s.cfg.PublicBaseURL,
		RuntimeMode:       model.RuntimeModeLocalDemo,
	})
}

func (s *Server) handleSkills(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		http.Error(w, "method not allowed", http.StatusMethodNotAllowed)
		return
	}
	writeJSON(w, http.StatusOK, s.registry.AllEnabled())
}

func (s *Server) handleRunIntent(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		http.Error(w, "method not allowed", http.StatusMethodNotAllowed)
		return
	}

	req, requestID, ok := decodeRunIntentRequest(w, r)
	if !ok {
		return
	}

	ctx, cancel := context.WithTimeout(r.Context(), s.cfg.LLMTimeout+s.cfg.MCPTimeout)
	defer cancel()

	response := s.intent.Run(ctx, requestID, req)
	status := http.StatusOK
	if response.Error != nil && response.Error.Code == model.ErrorCodeInvalidRequest {
		status = http.StatusBadRequest
	}
	writeJSON(w, status, response)
}

func (s *Server) handleRunIntentStream(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		http.Error(w, "method not allowed", http.StatusMethodNotAllowed)
		return
	}

	req, requestID, ok := decodeRunIntentRequest(w, r)
	if !ok {
		return
	}

	flusher, flushOK := w.(http.Flusher)
	if !flushOK {
		http.Error(w, "streaming not supported", http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "text/event-stream")
	w.Header().Set("Cache-Control", "no-cache")
	w.Header().Set("Connection", "keep-alive")

	ctx, cancel := context.WithTimeout(r.Context(), s.cfg.LLMTimeout+s.cfg.MCPTimeout+(2*time.Second))
	defer cancel()

	s.intent.RunStream(ctx, requestID, req, func(event model.StreamEvent) {
		writeSSE(w, event)
		flusher.Flush()
	})
}

func (s *Server) handleApp(w http.ResponseWriter, r *http.Request) {
	indexPath := filepath.Join(s.cfg.WebDistDir, "index.html")
	if _, err := os.Stat(indexPath); errors.Is(err, os.ErrNotExist) {
		writeJSON(w, http.StatusOK, map[string]string{
			"name":    "Box v1 API",
			"message": "Frontend build not found yet. Run npm --workspace web run build for production assets.",
		})
		return
	}

	if r.URL.Path == "/" {
		http.ServeFile(w, r, indexPath)
		return
	}

	target := filepath.Join(s.cfg.WebDistDir, filepath.Clean(strings.TrimPrefix(r.URL.Path, "/")))
	if info, err := os.Stat(target); err == nil && !info.IsDir() {
		http.ServeFile(w, r, target)
		return
	}

	http.ServeFile(w, r, indexPath)
}

func writeJSON(w http.ResponseWriter, status int, payload any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(payload)
}

func writeSSE(w http.ResponseWriter, event model.StreamEvent) {
	payload, err := json.Marshal(event)
	if err != nil {
		return
	}
	_, _ = fmt.Fprintf(w, "data: %s\n\n", payload)
}

func newRequestID() string {
	var token [4]byte
	if _, err := rand.Read(token[:]); err != nil {
		return fmt.Sprintf("run_%d", time.Now().UnixNano())
	}
	return fmt.Sprintf("run_%d_%s", time.Now().Unix(), hex.EncodeToString(token[:]))
}

func decodeRunIntentRequest(w http.ResponseWriter, r *http.Request) (model.IntentRunRequest, string, bool) {
	requestID := newRequestID()

	var req model.IntentRunRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeJSON(w, http.StatusBadRequest, model.RunResponse{
			Status:    model.RunStatusError,
			RequestID: requestID,
			Error: &model.RunError{
				Code:      model.ErrorCodeInvalidRequest,
				Message:   "Request body must be valid JSON.",
				Retryable: false,
			},
		})
		return model.IntentRunRequest{}, requestID, false
	}

	return req, requestID, true
}

func loggingMiddleware(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if strings.HasPrefix(r.URL.Path, "/assets/") {
			next.ServeHTTP(w, r)
			return
		}
		next.ServeHTTP(w, r)
	})
}
