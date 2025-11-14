import sqlite3 from 'sqlite3';
import { config } from './config';
import { logger } from '../utils/logger';

let db: sqlite3.Database | null = null;

export const getDatabase = (): sqlite3.Database => {
  if (!db) {
    // Note: Both API service and data service use the same database file by default.
    // SQLite supports concurrent access with WAL mode enabled.
    db = new sqlite3.Database(config.database.path, (err) => {
      if (err) {
        logger.error('Error opening database', err);
        throw err;
      }
      // Enable WAL mode for better concurrent access
      db!.exec('PRAGMA journal_mode = WAL;', (err) => {
        if (err) {
          logger.warn('Failed to enable WAL mode', err);
        }
      });
      // Enable foreign key constraints
      db!.exec('PRAGMA foreign_keys = ON;', (err) => {
        if (err) {
          logger.warn('Failed to enable foreign keys', err);
        }
      });
      logger.info('Connected to SQLite database', { path: config.database.path });
      initializeDatabase();
    });
  }
  return db;
};

const initializeDatabase = () => {
  if (!db) return;
  
  // Embedded schema to avoid path issues
  const schema = `
    CREATE TABLE IF NOT EXISTS oauth_tokens (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      company_id TEXT NOT NULL UNIQUE,
      access_token TEXT NOT NULL,
      refresh_token TEXT NOT NULL,
      expires_at INTEGER NOT NULL,
      created_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now')),
      updated_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now'))
    );

    CREATE TABLE IF NOT EXISTS report_types (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      report_type TEXT NOT NULL UNIQUE,
      display_name TEXT NOT NULL,
      description TEXT,
      qbo_api_name TEXT NOT NULL,
      created_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now'))
    );

    INSERT OR IGNORE INTO report_types (report_type, display_name, description, qbo_api_name) VALUES
      ('ProfitAndLoss', 'Profit and Loss (P&L)', 'Summarizes income and expenses over a specific period, reflecting the company''s profitability. Includes Income, COGS, Expenses, Other Income, and Other Expense account types.', 'ProfitAndLoss'),
      ('BalanceSheet', 'Balance Sheet', 'Provides a snapshot of the company''s financial position at a specific point in time, detailing Assets (Bank, A/R, Other Current Assets, Fixed Assets, Other Assets), Liabilities (A/P, Credit Card, Other Current Liabilities, Long Term Liabilities), and Equity.', 'BalanceSheet'),
      ('CashFlow', 'Cash Flow', 'Provides insights into cash inflows and outflows over a period, categorized into Operating Activities, Investing Activities, and Financing Activities. Uses Bank, Accounts Receivable, Accounts Payable, and Income/Expense accounts.', 'CashFlow'),
      ('TrialBalance', 'Trial Balance', 'Lists all accounts and their balances at a specific point in time. Shows debit and credit balances for each account, ensuring the accounting equation is balanced.', 'TrialBalance'),
      ('CustomerSales', 'Customer Sales', 'Details sales transactions by customer, showing revenue generated from each customer over a specific period. Includes customer names, sales amounts, and transaction details.', 'CustomerSales'),
      ('VendorExpenses', 'Vendor Expenses', 'Outlines expenses by vendor, showing amounts paid to each supplier over a specific period. Includes vendor names, expense amounts, and transaction details.', 'VendorExpenses');

    CREATE TABLE IF NOT EXISTS profit_and_loss (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      company_id TEXT NOT NULL,
      report_date TEXT NOT NULL,
      start_date TEXT NOT NULL,
      end_date TEXT NOT NULL,
      total_income REAL,
      total_cost_of_goods_sold REAL,
      gross_profit REAL,
      total_expenses REAL,
      net_income REAL,
      total_other_income REAL,
      total_other_expenses REAL,
      created_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now')),
      updated_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now')),
      UNIQUE(company_id, report_date, start_date, end_date)
    );

    CREATE TABLE IF NOT EXISTS balance_sheet (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      company_id TEXT NOT NULL,
      report_date TEXT NOT NULL,
      as_of_date TEXT NOT NULL,
      total_assets REAL,
      total_current_assets REAL,
      total_fixed_assets REAL,
      total_other_assets REAL,
      total_liabilities REAL,
      total_current_liabilities REAL,
      total_long_term_liabilities REAL,
      total_equity REAL,
      retained_earnings REAL,
      net_income REAL,
      created_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now')),
      updated_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now')),
      UNIQUE(company_id, report_date, as_of_date)
    );

    CREATE TABLE IF NOT EXISTS cash_flow (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      company_id TEXT NOT NULL,
      report_date TEXT NOT NULL,
      start_date TEXT NOT NULL,
      end_date TEXT NOT NULL,
      net_cash_flow REAL,
      operating_activities_net REAL,
      investing_activities_net REAL,
      financing_activities_net REAL,
      beginning_cash REAL,
      ending_cash REAL,
      created_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now')),
      updated_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now')),
      UNIQUE(company_id, report_date, start_date, end_date)
    );

    CREATE TABLE IF NOT EXISTS accounts_receivable (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      company_id TEXT NOT NULL,
      report_date TEXT NOT NULL,
      start_date TEXT,
      end_date TEXT,
      customer_name TEXT,
      customer_id TEXT,
      invoice_number TEXT,
      invoice_date TEXT,
      due_date TEXT,
      original_amount REAL,
      open_balance REAL,
      age_0_30 REAL,
      age_31_60 REAL,
      age_61_90 REAL,
      age_91_plus REAL,
      total_ar_balance REAL,
      created_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now')),
      updated_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now'))
    );

    CREATE TABLE IF NOT EXISTS accounts_payable (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      company_id TEXT NOT NULL,
      report_date TEXT NOT NULL,
      start_date TEXT,
      end_date TEXT,
      vendor_name TEXT,
      vendor_id TEXT,
      bill_number TEXT,
      bill_date TEXT,
      due_date TEXT,
      original_amount REAL,
      open_balance REAL,
      age_0_30 REAL,
      age_31_60 REAL,
      age_61_90 REAL,
      age_91_plus REAL,
      total_ap_balance REAL,
      created_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now')),
      updated_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now'))
    );

    CREATE TABLE IF NOT EXISTS expenses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      company_id TEXT NOT NULL,
      report_date TEXT NOT NULL,
      start_date TEXT NOT NULL,
      end_date TEXT NOT NULL,
      account_name TEXT,
      account_id TEXT,
      account_type TEXT,
      amount REAL,
      percent_of_total REAL,
      created_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now')),
      updated_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now'))
    );

    CREATE TABLE IF NOT EXISTS report_runs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      company_id TEXT NOT NULL,
      status TEXT NOT NULL,
      started_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now')),
      completed_at INTEGER,
      error_message TEXT
    );

    CREATE TABLE IF NOT EXISTS reports (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      company_id TEXT NOT NULL,
      report_type TEXT NOT NULL,
      report_date TEXT NOT NULL,
      data_json TEXT NOT NULL,
      created_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now')),
      UNIQUE(company_id, report_type, report_date)
    );

    CREATE INDEX IF NOT EXISTS idx_profit_and_loss_company ON profit_and_loss(company_id);
    CREATE INDEX IF NOT EXISTS idx_profit_and_loss_dates ON profit_and_loss(start_date, end_date);
    CREATE INDEX IF NOT EXISTS idx_balance_sheet_company ON balance_sheet(company_id);
    CREATE INDEX IF NOT EXISTS idx_balance_sheet_date ON balance_sheet(as_of_date);
    CREATE INDEX IF NOT EXISTS idx_cash_flow_company ON cash_flow(company_id);
    CREATE INDEX IF NOT EXISTS idx_cash_flow_dates ON cash_flow(start_date, end_date);
    CREATE INDEX IF NOT EXISTS idx_accounts_receivable_company ON accounts_receivable(company_id);
    CREATE INDEX IF NOT EXISTS idx_accounts_receivable_customer ON accounts_receivable(customer_id);
    CREATE INDEX IF NOT EXISTS idx_accounts_payable_company ON accounts_payable(company_id);
    CREATE INDEX IF NOT EXISTS idx_accounts_payable_vendor ON accounts_payable(vendor_id);
    CREATE INDEX IF NOT EXISTS idx_expenses_company ON expenses(company_id);
    CREATE INDEX IF NOT EXISTS idx_expenses_account ON expenses(account_id);
    CREATE INDEX IF NOT EXISTS idx_report_runs_company ON report_runs(company_id);
    CREATE INDEX IF NOT EXISTS idx_report_runs_status ON report_runs(status);
    CREATE INDEX IF NOT EXISTS idx_report_types_type ON report_types(report_type);
    CREATE INDEX IF NOT EXISTS idx_reports_company ON reports(company_id);
    CREATE INDEX IF NOT EXISTS idx_reports_type ON reports(report_type);
    CREATE INDEX IF NOT EXISTS idx_reports_date ON reports(report_date);
  `;
  
  db.exec(schema, (err) => {
    if (err) {
      logger.error('Error initializing database', err);
    } else {
      logger.info('Database schema initialized');
    }
  });
};

export const closeDatabase = () => {
  if (db) {
    db.close((err) => {
      if (err) {
        logger.error('Error closing database', err);
      } else {
        logger.info('Database connection closed');
        db = null;
      }
    });
  }
};

// Promisified database methods
export const dbRun = (db: sqlite3.Database, sql: string, params: any[] = []): Promise<sqlite3.RunResult> => {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function(err) {
      if (err) reject(err);
      else resolve(this);
    });
  });
};

export const dbGet = (db: sqlite3.Database, sql: string, params: any[] = []): Promise<any> => {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) reject(err);
      else resolve(row);
    });
  });
};

export const dbAll = (db: sqlite3.Database, sql: string, params: any[] = []): Promise<any[]> => {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) reject(err);
      else resolve(rows || []);
    });
  });
};

