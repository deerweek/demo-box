package registry

import (
	"encoding/json"
	"fmt"
	"os"

	"github.com/deerweek/demo-box/internal/model"
)

type Store struct {
	skills []model.Skill
	byID   map[string]model.Skill
}

func Load(path string) (*Store, error) {
	raw, err := os.ReadFile(path)
	if err != nil {
		return nil, fmt.Errorf("read registry: %w", err)
	}

	var skills []model.Skill
	if err := json.Unmarshal(raw, &skills); err != nil {
		return nil, fmt.Errorf("parse registry: %w", err)
	}

	return NewFromSkills(skills), nil
}

func NewFromSkills(skills []model.Skill) *Store {
	cloned := make([]model.Skill, 0, len(skills))
	byID := make(map[string]model.Skill, len(skills))

	for _, skill := range skills {
		copied := skill
		copied.Tags = append([]string(nil), skill.Tags...)
		cloned = append(cloned, copied)
		byID[copied.ID] = copied
	}

	return &Store{
		skills: cloned,
		byID:   byID,
	}
}

func (s *Store) AllEnabled() []model.Skill {
	return s.FilterEnabled(s.skills)
}

func (s *Store) FilterEnabled(skills []model.Skill) []model.Skill {
	filtered := make([]model.Skill, 0, len(skills))
	for _, skill := range skills {
		if skill.Enabled {
			filtered = append(filtered, cloneSkill(skill))
		}
	}
	return filtered
}

func (s *Store) Find(id string) (model.Skill, bool) {
	skill, ok := s.byID[id]
	if !ok {
		return model.Skill{}, false
	}
	return cloneSkill(skill), true
}

func (s *Store) ByIDs(ids []string) []model.Skill {
	selected := make([]model.Skill, 0, len(ids))
	seen := make(map[string]struct{}, len(ids))

	for _, id := range ids {
		if _, exists := seen[id]; exists {
			continue
		}
		seen[id] = struct{}{}

		skill, ok := s.Find(id)
		if !ok || !skill.Enabled {
			continue
		}
		selected = append(selected, skill)
	}

	return selected
}

func cloneSkill(skill model.Skill) model.Skill {
	copied := skill
	copied.Tags = append([]string(nil), skill.Tags...)
	return copied
}
