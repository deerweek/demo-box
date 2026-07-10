package registry

import (
	"testing"

	"github.com/deerweek/demo-box/internal/model"
)

func TestStoreByIDsFiltersDisabledAndDuplicates(t *testing.T) {
	store := NewFromSkills([]model.Skill{
		{ID: "one", Enabled: true},
		{ID: "two", Enabled: false},
	})

	selected := store.ByIDs([]string{"one", "two", "one", "missing"})
	if len(selected) != 1 {
		t.Fatalf("expected 1 selected skill, got %d", len(selected))
	}
	if selected[0].ID != "one" {
		t.Fatalf("expected selected skill one, got %s", selected[0].ID)
	}
}
