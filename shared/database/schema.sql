-- OAuth Tokens Table
CREATE TABLE IF NOT EXISTS oauth_tokens (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    company_id TEXT NOT NULL UNIQUE,
    access_token TEXT NOT NULL,
    refresh_token TEXT NOT NULL,
    expires_at INTEGER NOT NULL,
    created_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now')),
    updated_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now'))
);

-- Report Types Reference Table
-- Defines the 6 required report types supported by the system
-- Based on QBO API: https://developer.intuit.com/app/developer/qbo/docs/api/accounting/report-entities/accountlistdetail
CREATE TABLE IF NOT EXISTS report_types (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    report_type TEXT NOT NULL UNIQUE,
    display_name TEXT NOT NULL,
    description TEXT,
    qbo_api_name TEXT NOT NULL,
    created_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now'))
);

-- Insert the 6 required report types
INSERT OR IGNORE INTO report_types (report_type, display_name, description, qbo_api_name) VALUES
    ('ProfitAndLoss', 'Profit and Loss (P&L)', 'Summarizes income and expenses over a specific period, reflecting the company''s profitability. Includes Income, COGS, Expenses, Other Income, and Other Expense account types.', 'ProfitAndLoss'),
    ('BalanceSheet', 'Balance Sheet', 'Provides a snapshot of the company''s financial position at a specific point in time, detailing Assets (Bank, A/R, Other Current Assets, Fixed Assets, Other Assets), Liabilities (A/P, Credit Card, Other Current Liabilities, Long Term Liabilities), and Equity.', 'BalanceSheet'),
    ('CashFlow', 'Cash Flow', 'Provides insights into cash inflows and outflows over a period, categorized into Operating Activities, Investing Activities, and Financing Activities. Uses Bank, Accounts Receivable, Accounts Payable, and Income/Expense accounts.', 'CashFlow'),
    ('TrialBalance', 'Trial Balance', 'Lists all accounts and their balances at a specific point in time. Shows debit and credit balances for each account, ensuring the accounting equation is balanced.', 'TrialBalance'),
    ('CustomerSales', 'Customer Sales', 'Details sales transactions by customer, showing revenue generated from each customer over a specific period. Includes customer names, sales amounts, and transaction details.', 'CustomerSales'),
    ('VendorExpenses', 'Vendor Expenses', 'Outlines expenses by vendor, showing amounts paid to each supplier over a specific period. Includes vendor names, expense amounts, and transaction details.', 'VendorExpenses');

-- Profit and Loss Report Table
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

-- Balance Sheet Report Table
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

-- Cash Flow Report Table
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

-- Accounts Receivable Report Table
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

-- Accounts Payable Report Table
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

-- Expenses Report Table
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

-- Report Runs Table
CREATE TABLE IF NOT EXISTS report_runs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    company_id TEXT NOT NULL,
    status TEXT NOT NULL,
    started_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now')),
    completed_at INTEGER,
    error_message TEXT
);

-- Reports Table
-- Stores raw JSON report data from QBO API
CREATE TABLE IF NOT EXISTS reports (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    company_id TEXT NOT NULL,
    report_type TEXT NOT NULL,
    report_date TEXT NOT NULL,
    data_json TEXT NOT NULL,
    created_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now')),
    UNIQUE(company_id, report_type, report_date)
);

-- Indexes for better query performance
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

