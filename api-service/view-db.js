#!/usr/bin/env node

/**
 * Simple script to view data in qbo_integration.db
 * Usage: node view-db.js [database-path]
 */

const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

// Get database path from command line or use default
// Try data-service first, then api-service, then use provided path
let dbPath = process.argv[2];
if (!dbPath) {
  const dataServicePath = path.join(__dirname, '..', 'data-service', 'qbo_integration.db');
  const apiServicePath = path.join(__dirname, 'qbo_integration.db');
  if (fs.existsSync(dataServicePath)) {
    dbPath = dataServicePath;
  } else if (fs.existsSync(apiServicePath)) {
    dbPath = apiServicePath;
  } else {
    console.error('Could not find database file. Please specify the path.');
    process.exit(1);
  }
}

console.log(`Opening database: ${dbPath}\n`);

const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Error opening database:', err.message);
    process.exit(1);
  }
  console.log('Connected to SQLite database\n');
});

// Helper function to format timestamp
function formatTimestamp(timestamp) {
  if (!timestamp) return 'N/A';
  const date = new Date(timestamp * 1000);
  return date.toISOString();
}

// View all tables
function viewTables() {
  return new Promise((resolve, reject) => {
    db.all("SELECT name FROM sqlite_master WHERE type='table'", (err, rows) => {
      if (err) reject(err);
      else resolve(rows.map(r => r.name));
    });
  });
}

// View oauth_tokens
function viewOAuthTokens() {
  return new Promise((resolve, reject) => {
    db.all("SELECT * FROM oauth_tokens", (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  });
}

// View reports
function viewReports() {
  return new Promise((resolve, reject) => {
    db.all("SELECT id, company_id, report_type, report_date, created_at FROM reports", (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  });
}

// View report_runs
function viewReportRuns() {
  return new Promise((resolve, reject) => {
    db.all("SELECT * FROM report_runs", (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  });
}

// View full report data
function viewFullReport(reportId) {
  return new Promise((resolve, reject) => {
    db.get("SELECT * FROM reports WHERE id = ?", [reportId], (err, row) => {
      if (err) reject(err);
      else resolve(row);
    });
  });
}

// Main function
async function main() {
  try {
    const tables = await viewTables();
    console.log('Available tables:', tables.join(', '), '\n');

    // View OAuth Tokens
    console.log('='.repeat(80));
    console.log('OAUTH TOKENS');
    console.log('='.repeat(80));
    const tokens = await viewOAuthTokens();
    if (tokens.length === 0) {
      console.log('No OAuth tokens found.\n');
    } else {
      tokens.forEach(token => {
        console.log(`ID: ${token.id}`);
        console.log(`Company ID: ${token.company_id}`);
        console.log(`Access Token: ${token.access_token.substring(0, 20)}...`);
        console.log(`Refresh Token: ${token.refresh_token.substring(0, 20)}...`);
        console.log(`Expires At: ${formatTimestamp(token.expires_at)}`);
        console.log(`Created At: ${formatTimestamp(token.created_at)}`);
        console.log(`Updated At: ${formatTimestamp(token.updated_at)}`);
        console.log('-'.repeat(80));
      });
    }

    // View Reports Summary
    console.log('\n' + '='.repeat(80));
    console.log('REPORTS SUMMARY');
    console.log('='.repeat(80));
    const reports = await viewReports();
    if (reports.length === 0) {
      console.log('No reports found.\n');
    } else {
      console.log(`Total reports: ${reports.length}\n`);
      reports.forEach(report => {
        console.log(`ID: ${report.id} | Company: ${report.company_id} | Type: ${report.report_type} | Date: ${report.report_date} | Created: ${formatTimestamp(report.created_at)}`);
      });
    }

    // View Report Runs
    console.log('\n' + '='.repeat(80));
    console.log('REPORT RUNS');
    console.log('='.repeat(80));
    const runs = await viewReportRuns();
    if (runs.length === 0) {
      console.log('No report runs found.\n');
    } else {
      runs.forEach(run => {
        console.log(`ID: ${run.id}`);
        console.log(`Company ID: ${run.company_id}`);
        console.log(`Status: ${run.status}`);
        console.log(`Started At: ${formatTimestamp(run.started_at)}`);
        console.log(`Completed At: ${formatTimestamp(run.completed_at)}`);
        console.log(`Error: ${run.error_message || 'None'}`);
        console.log('-'.repeat(80));
      });
    }

    // Statistics
    console.log('\n' + '='.repeat(80));
    console.log('STATISTICS');
    console.log('='.repeat(80));
    const stats = await new Promise((resolve, reject) => {
      db.get(`
        SELECT 
          (SELECT COUNT(*) FROM oauth_tokens) as token_count,
          (SELECT COUNT(*) FROM reports) as report_count,
          (SELECT COUNT(*) FROM report_runs) as run_count,
          (SELECT COUNT(*) FROM report_runs WHERE status = 'completed') as completed_runs,
          (SELECT COUNT(*) FROM report_runs WHERE status = 'failed') as failed_runs
      `, (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });
    console.log(`OAuth Tokens: ${stats.token_count}`);
    console.log(`Reports: ${stats.report_count}`);
    console.log(`Report Runs: ${stats.run_count} (${stats.completed_runs} completed, ${stats.failed_runs} failed)`);

  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    db.close((err) => {
      if (err) {
        console.error('Error closing database:', err.message);
      } else {
        console.log('\nDatabase connection closed.');
      }
    });
  }
}

main();

