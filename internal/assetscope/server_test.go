package assetscope

import (
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

func TestDashboardServesAssetScopeHome(t *testing.T) {
	handler, err := NewHandler()
	if err != nil {
		t.Fatal(err)
	}

	response := httptest.NewRecorder()
	handler.ServeHTTP(response, httptest.NewRequest(http.MethodGet, "/", nil))

	if response.Code != http.StatusOK {
		t.Fatalf("status = %d, want %d", response.Code, http.StatusOK)
	}
	if !strings.Contains(response.Body.String(), "AssetScope") {
		t.Fatal("dashboard response does not contain AssetScope")
	}
	if !strings.Contains(response.Body.String(), "/api/assetscope/compare") {
		t.Fatal("dashboard does not post to the AssetScope API route")
	}
}

func TestDashboardReturnsNotFoundForUnknownAssets(t *testing.T) {
	handler, err := NewHandler()
	if err != nil {
		t.Fatal(err)
	}

	response := httptest.NewRecorder()
	handler.ServeHTTP(response, httptest.NewRequest(http.MethodGet, "/missing.js", nil))

	if response.Code != http.StatusNotFound {
		t.Fatalf("status = %d, want %d", response.Code, http.StatusNotFound)
	}
}

func TestIssuancePageAndItsFilesAreServed(t *testing.T) {
	handler, err := NewHandler()
	if err != nil {
		t.Fatal(err)
	}
	for path, want := range map[string]struct{ contentType, body string }{
		"/issuance.html": {"text/html", `src="/issuance.js"`},
		"/issuance.js":   {"text/javascript", "/api/assetscope/issuance"},
		"/style.css":     {"text/css", ".totals"},
	} {
		response := httptest.NewRecorder()
		handler.ServeHTTP(response, httptest.NewRequest(http.MethodGet, path, nil))
		if response.Code != http.StatusOK {
			t.Errorf("%s: status = %d", path, response.Code)
		}
		if got := response.Header().Get("Content-Type"); !strings.HasPrefix(got, want.contentType) {
			t.Errorf("%s: content type = %q, want %q", path, got, want.contentType)
		}
		if !strings.Contains(response.Body.String(), want.body) {
			t.Errorf("%s: body does not contain %q", path, want.body)
		}
	}
}

// Text from the network must never be parsed as HTML.
func TestIssuanceScriptWritesNoMarkup(t *testing.T) {
	script, err := dashboardFiles.ReadFile("web/issuance.js")
	if err != nil {
		t.Fatal(err)
	}
	for _, unsafe := range []string{"innerHTML", "outerHTML", "insertAdjacentHTML", "document.write"} {
		if strings.Contains(string(script), unsafe) {
			t.Errorf("issuance.js uses %s", unsafe)
		}
	}
}
