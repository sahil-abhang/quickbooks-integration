package models

import "time"

// Report represents a QBO report
type Report struct {
	ID         int64     `json:"id"`
	CompanyID  string    `json:"company_id"`
	ReportType string    `json:"report_type"`
	ReportDate string    `json:"report_date"`
	DataJSON   string    `json:"data_json"`
	CreatedAt  time.Time `json:"created_at"`
}

// ReportRun represents a report processing run
type ReportRun struct {
	ID           int64     `json:"id"`
	CompanyID    string    `json:"company_id"`
	Status       string    `json:"status"`
	StartedAt    time.Time `json:"started_at"`
	CompletedAt  *time.Time `json:"completed_at,omitempty"`
	ErrorMessage string    `json:"error_message,omitempty"`
}

// ProcessReportsRequest represents a request to process reports
type ProcessReportsRequest struct {
	CompanyID   string   `json:"company_id"`
	AccessToken string   `json:"access_token"`
	ReportTypes []string `json:"report_types"`
}

// ProcessReportsResponse represents a response from processing reports
type ProcessReportsResponse struct {
	Success   bool   `json:"success"`
	Message   string `json:"message"`
	RunID     int64  `json:"run_id,omitempty"`
	Processed int    `json:"processed,omitempty"`
	Failed    int    `json:"failed,omitempty"`
}

