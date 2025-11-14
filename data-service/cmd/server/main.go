package main

import (
	"encoding/json"
	"fmt"
	"log"
	"net/http"
	"os"
	"time"

	"qbo-integration/data-service/internal/database"
	"qbo-integration/data-service/internal/models"
	"qbo-integration/data-service/internal/qbo"
)

const (
	defaultPort        = "8080"
	defaultDBPath      = "./qbo_integration.db"
	defaultEnvironment = "sandbox"
)

type Server struct {
	repo     *database.Repository
	sandbox  bool
	dbPath   string
}

func main() {
	port := os.Getenv("PORT")
	if port == "" {
		port = defaultPort
	}

	dbPath := os.Getenv("DATABASE_PATH")
	if dbPath == "" {
		dbPath = defaultDBPath
	}

	env := os.Getenv("QBO_ENVIRONMENT")
	if env == "" {
		env = defaultEnvironment
	}
	sandbox := env != "production"

	repo, err := database.NewRepository(dbPath)
	if err != nil {
		log.Fatalf("Failed to initialize database: %v", err)
	}
	defer repo.Close()

	server := &Server{
		repo:    repo,
		sandbox: sandbox,
		dbPath:  dbPath,
	}

	http.HandleFunc("/health", server.healthHandler)
	http.HandleFunc("/process/reports", server.processReportsHandler)

	log.Printf("Data service starting on port %s", port)
	log.Printf("Environment: %s (sandbox: %v)", env, sandbox)
	log.Printf("Database path: %s", dbPath)
	
	if err := http.ListenAndServe(":"+port, nil); err != nil {
		log.Fatalf("Server failed: %v", err)
	}
}

func (s *Server) healthHandler(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]string{
		"status":  "ok",
		"service": "qbo-data-service",
	})
}

func (s *Server) processReportsHandler(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}

	var req models.ProcessReportsRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, fmt.Sprintf("Invalid request: %v", err), http.StatusBadRequest)
		return
	}

	if req.CompanyID == "" || req.AccessToken == "" {
		http.Error(w, "Missing company_id or access_token", http.StatusBadRequest)
		return
	}

	// Create report run
	runID, err := s.repo.CreateReportRun(req.CompanyID, "processing")
	if err != nil {
		log.Printf("Failed to create report run: %v", err)
		http.Error(w, "Internal server error", http.StatusInternalServerError)
		return
	}

	// Process reports asynchronously
	go s.processReportsAsync(runID, &req)

	// Return immediate response
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(models.ProcessReportsResponse{
		Success: true,
		Message: "Report processing started",
		RunID:    runID,
	})
}

func (s *Server) processReportsAsync(runID int64, req *models.ProcessReportsRequest) {
	processed := 0
	failed := 0

	// Create QBO client
	client := qbo.NewClient(req.AccessToken, req.CompanyID, s.sandbox)

	// Default report types if none specified
	reportTypes := req.ReportTypes
	if len(reportTypes) == 0 {
		reportTypes = []string{
			"ProfitAndLoss",
			"BalanceSheet",
			"CashFlow",
			"TrialBalance",
			"CustomerSales",
			"VendorExpenses",
		}
	}

	reportDate := time.Now().Format("2006-01-02")

	for _, reportTypeStr := range reportTypes {
		reportType := qbo.ReportType(reportTypeStr)
		
		// Fetch report from QBO
		reportData, err := qbo.FetchReport(client, reportType)
		if err != nil {
			log.Printf("Error fetching %s report: %v", reportType, err)
			failed++
			continue
		}

		// Serialize report data
		dataJSON, err := qbo.SerializeReport(reportData)
		if err != nil {
			log.Printf("Error serializing %s report: %v", reportType, err)
			failed++
			continue
		}

		// Save to database
		if err := s.repo.SaveReport(req.CompanyID, string(reportType), reportDate, dataJSON); err != nil {
			log.Printf("Error saving %s report: %v", reportType, err)
			failed++
			continue
		}

		processed++
		log.Printf("Successfully processed %s report", reportType)
	}

	// Update report run status
	status := "completed"
	var errorMsg *string
	if failed > 0 && processed == 0 {
		status = "failed"
		msg := fmt.Sprintf("All reports failed to process")
		errorMsg = &msg
	} else if failed > 0 {
		msg := fmt.Sprintf("%d reports failed", failed)
		errorMsg = &msg
	}

	if err := s.repo.UpdateReportRun(runID, status, errorMsg); err != nil {
		log.Printf("Error updating report run: %v", err)
	}

	log.Printf("Report processing completed: %d processed, %d failed", processed, failed)
}

