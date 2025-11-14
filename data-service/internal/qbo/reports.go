package qbo

import (
	"encoding/json"
	"fmt"
	"time"
)

// ReportType represents the type of report
type ReportType string

const (
	ReportTypeProfitAndLoss  ReportType = "ProfitAndLoss"
	ReportTypeBalanceSheet   ReportType = "BalanceSheet"
	ReportTypeCashFlow       ReportType = "CashFlow"
	ReportTypeTrialBalance   ReportType = "TrialBalance"
	ReportTypeCustomerSales  ReportType = "CustomerSales"
	ReportTypeVendorExpenses ReportType = "VendorExpenses"
)

// FetchReport fetches a specific report from QBO
func FetchReport(client *Client, reportType ReportType) (map[string]interface{}, error) {
	params := make(map[string]string)
	
	// Set date range for reports that require it
	now := time.Now()
	startDate := now.AddDate(0, -1, 0).Format("2006-01-02") // Last month
	endDate := now.Format("2006-01-02")                      // Today

	switch reportType {
	case ReportTypeProfitAndLoss:
		params["start_date"] = startDate
		params["end_date"] = endDate
	case ReportTypeBalanceSheet:
		params["as_of_date"] = endDate
	case ReportTypeCashFlow:
		params["start_date"] = startDate
		params["end_date"] = endDate
	case ReportTypeTrialBalance:
		params["start_date"] = startDate
		params["end_date"] = endDate
	case ReportTypeCustomerSales:
		params["start_date"] = startDate
		params["end_date"] = endDate
	case ReportTypeVendorExpenses:
		params["start_date"] = startDate
		params["end_date"] = endDate
	}

	reportData, err := client.GetReport(string(reportType), params)
	if err != nil {
		return nil, fmt.Errorf("failed to fetch %s report: %w", reportType, err)
	}

	return reportData, nil
}

// FetchAllReports fetches all supported reports
func FetchAllReports(client *Client) (map[ReportType]map[string]interface{}, error) {
	reportTypes := []ReportType{
		ReportTypeProfitAndLoss,
		ReportTypeBalanceSheet,
		ReportTypeCashFlow,
		ReportTypeTrialBalance,
		ReportTypeCustomerSales,
		ReportTypeVendorExpenses,
	}

	results := make(map[ReportType]map[string]interface{})
	
	for _, reportType := range reportTypes {
		reportData, err := FetchReport(client, reportType)
		if err != nil {
			// Log error but continue with other reports
			fmt.Printf("Error fetching %s: %v\n", reportType, err)
			continue
		}
		results[reportType] = reportData
	}

	return results, nil
}

// SerializeReport converts report data to JSON string
func SerializeReport(data map[string]interface{}) (string, error) {
	jsonData, err := json.Marshal(data)
	if err != nil {
		return "", fmt.Errorf("failed to serialize report: %w", err)
	}
	return string(jsonData), nil
}

