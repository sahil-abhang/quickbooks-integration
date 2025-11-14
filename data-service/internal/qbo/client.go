package qbo

import (
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"time"
)

const (
	QBOBaseURLSandbox = "https://sandbox-quickbooks.api.intuit.com"
	QBOBaseURLProd    = "https://quickbooks.api.intuit.com"
)

// Client represents a QBO API client
type Client struct {
	BaseURL     string
	AccessToken string
	CompanyID   string
	HTTPClient  *http.Client
}

// NewClient creates a new QBO API client
func NewClient(accessToken, companyID string, sandbox bool) *Client {
	baseURL := QBOBaseURLProd
	if sandbox {
		baseURL = QBOBaseURLSandbox
	}

	return &Client{
		BaseURL:     baseURL,
		AccessToken: accessToken,
		CompanyID:   companyID,
		HTTPClient: &http.Client{
			Timeout: 30 * time.Second,
		},
	}
}

// GetReport fetches a report from QBO API
func (c *Client) GetReport(reportType string, params map[string]string) (map[string]interface{}, error) {
	url := fmt.Sprintf("%s/v3/company/%s/reports/%s", c.BaseURL, c.CompanyID, reportType)

	req, err := http.NewRequest("GET", url, nil)
	if err != nil {
		return nil, fmt.Errorf("failed to create request: %w", err)
	}

	req.Header.Set("Authorization", fmt.Sprintf("Bearer %s", c.AccessToken))
	req.Header.Set("Accept", "application/json")

	// Add query parameters
	if params != nil {
		q := req.URL.Query()
		for k, v := range params {
			q.Add(k, v)
		}
		req.URL.RawQuery = q.Encode()
	}

	resp, err := c.HTTPClient.Do(req)
	if err != nil {
		return nil, fmt.Errorf("failed to execute request: %w", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		body, _ := io.ReadAll(resp.Body)
		return nil, fmt.Errorf("API error: %d - %s", resp.StatusCode, string(body))
	}

	var result map[string]interface{}
	if err := json.NewDecoder(resp.Body).Decode(&result); err != nil {
		return nil, fmt.Errorf("failed to decode response: %w", err)
	}

	return result, nil
}

