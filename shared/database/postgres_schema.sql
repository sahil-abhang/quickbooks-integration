-- PostgreSQL Schema (for production)

-- OAuth Tokens Table
CREATE TABLE IF NOT EXISTS oauth_tokens (
    id SERIAL PRIMARY KEY,
    company_id VARCHAR(255) NOT NULL UNIQUE,
    access_token TEXT NOT NULL,
    refresh_token TEXT NOT NULL,
    expires_at BIGINT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Report Types Reference Table
-- Defines the 6 required report types supported by the system
-- Based on QBO API: https://developer.intuit.com/app/developer/qbo/docs/api/accounting/report-entities/accountlistdetail
CREATE TABLE IF NOT EXISTS report_types (
    id SERIAL PRIMARY KEY,
    report_type VARCHAR(100) NOT NULL UNIQUE,
    display_name VARCHAR(255) NOT NULL,
    description TEXT,
    qbo_api_name VARCHAR(100) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Insert the 6 required report types
INSERT INTO report_types (report_type, display_name, description, qbo_api_name) VALUES
    ('ProfitAndLoss', 'Profit and Loss (P&L)', 'Summarizes income and expenses over a specific period, reflecting the company''s profitability. Includes Income, COGS, Expenses, Other Income, and Other Expense account types.', 'ProfitAndLoss'),
    ('BalanceSheet', 'Balance Sheet', 'Provides a snapshot of the company''s financial position at a specific point in time, detailing Assets (Bank, A/R, Other Current Assets, Fixed Assets, Other Assets), Liabilities (A/P, Credit Card, Other Current Liabilities, Long Term Liabilities), and Equity.', 'BalanceSheet'),
    ('CashFlow', 'Cash Flow', 'Provides insights into cash inflows and outflows over a period, categorized into Operating Activities, Investing Activities, and Financing Activities. Uses Bank, Accounts Receivable, Accounts Payable, and Income/Expense accounts.', 'CashFlow'),
    ('TrialBalance', 'Trial Balance', 'Lists all accounts and their balances at a specific point in time. Shows debit and credit balances for each account, ensuring the accounting equation is balanced.', 'TrialBalance'),
    ('CustomerSales', 'Customer Sales', 'Details sales transactions by customer, showing revenue generated from each customer over a specific period. Includes customer names, sales amounts, and transaction details.', 'CustomerSales'),
    ('VendorExpenses', 'Vendor Expenses', 'Outlines expenses by vendor, showing amounts paid to each supplier over a specific period. Includes vendor names, expense amounts, and transaction details.', 'VendorExpenses')
ON CONFLICT (report_type) DO NOTHING;

-- Profit and Loss Report Table
CREATE TABLE IF NOT EXISTS profit_and_loss (
    id SERIAL PRIMARY KEY,
    company_id VARCHAR(255) NOT NULL,
    report_date VARCHAR(50) NOT NULL,
    start_date VARCHAR(50) NOT NULL,
    end_date VARCHAR(50) NOT NULL,
    total_income DECIMAL(15, 2),
    total_cost_of_goods_sold DECIMAL(15, 2),
    gross_profit DECIMAL(15, 2),
    total_expenses DECIMAL(15, 2),
    net_income DECIMAL(15, 2),
    total_other_income DECIMAL(15, 2),
    total_other_expenses DECIMAL(15, 2),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(company_id, report_date, start_date, end_date)
);

-- Balance Sheet Report Table
CREATE TABLE IF NOT EXISTS balance_sheet (
    id SERIAL PRIMARY KEY,
    company_id VARCHAR(255) NOT NULL,
    report_date VARCHAR(50) NOT NULL,
    as_of_date VARCHAR(50) NOT NULL,
    total_assets DECIMAL(15, 2),
    total_current_assets DECIMAL(15, 2),
    total_fixed_assets DECIMAL(15, 2),
    total_other_assets DECIMAL(15, 2),
    total_liabilities DECIMAL(15, 2),
    total_current_liabilities DECIMAL(15, 2),
    total_long_term_liabilities DECIMAL(15, 2),
    total_equity DECIMAL(15, 2),
    retained_earnings DECIMAL(15, 2),
    net_income DECIMAL(15, 2),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(company_id, report_date, as_of_date)
);

-- Cash Flow Report Table
CREATE TABLE IF NOT EXISTS cash_flow (
    id SERIAL PRIMARY KEY,
    company_id VARCHAR(255) NOT NULL,
    report_date VARCHAR(50) NOT NULL,
    start_date VARCHAR(50) NOT NULL,
    end_date VARCHAR(50) NOT NULL,
    net_cash_flow DECIMAL(15, 2),
    operating_activities_net DECIMAL(15, 2),
    investing_activities_net DECIMAL(15, 2),
    financing_activities_net DECIMAL(15, 2),
    beginning_cash DECIMAL(15, 2),
    ending_cash DECIMAL(15, 2),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(company_id, report_date, start_date, end_date)
);

-- Accounts Receivable Report Table
CREATE TABLE IF NOT EXISTS accounts_receivable (
    id SERIAL PRIMARY KEY,
    company_id VARCHAR(255) NOT NULL,
    report_date VARCHAR(50) NOT NULL,
    start_date VARCHAR(50),
    end_date VARCHAR(50),
    customer_name VARCHAR(255),
    customer_id VARCHAR(255),
    invoice_number VARCHAR(100),
    invoice_date VARCHAR(50),
    due_date VARCHAR(50),
    original_amount DECIMAL(15, 2),
    open_balance DECIMAL(15, 2),
    age_0_30 DECIMAL(15, 2),
    age_31_60 DECIMAL(15, 2),
    age_61_90 DECIMAL(15, 2),
    age_91_plus DECIMAL(15, 2),
    total_ar_balance DECIMAL(15, 2),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Accounts Payable Report Table
CREATE TABLE IF NOT EXISTS accounts_payable (
    id SERIAL PRIMARY KEY,
    company_id VARCHAR(255) NOT NULL,
    report_date VARCHAR(50) NOT NULL,
    start_date VARCHAR(50),
    end_date VARCHAR(50),
    vendor_name VARCHAR(255),
    vendor_id VARCHAR(255),
    bill_number VARCHAR(100),
    bill_date VARCHAR(50),
    due_date VARCHAR(50),
    original_amount DECIMAL(15, 2),
    open_balance DECIMAL(15, 2),
    age_0_30 DECIMAL(15, 2),
    age_31_60 DECIMAL(15, 2),
    age_61_90 DECIMAL(15, 2),
    age_91_plus DECIMAL(15, 2),
    total_ap_balance DECIMAL(15, 2),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Expenses Report Table
CREATE TABLE IF NOT EXISTS expenses (
    id SERIAL PRIMARY KEY,
    company_id VARCHAR(255) NOT NULL,
    report_date VARCHAR(50) NOT NULL,
    start_date VARCHAR(50) NOT NULL,
    end_date VARCHAR(50) NOT NULL,
    account_name VARCHAR(255),
    account_id VARCHAR(255),
    account_type VARCHAR(100),
    amount DECIMAL(15, 2),
    percent_of_total DECIMAL(5, 2),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Report Runs Table
CREATE TABLE IF NOT EXISTS report_runs (
    id SERIAL PRIMARY KEY,
    company_id VARCHAR(255) NOT NULL,
    status VARCHAR(50) NOT NULL,
    started_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMP,
    error_message TEXT
);

-- Reports Table
-- Stores raw JSON report data from QBO API
CREATE TABLE IF NOT EXISTS reports (
    id SERIAL PRIMARY KEY,
    company_id VARCHAR(255) NOT NULL,
    report_type VARCHAR(100) NOT NULL,
    report_date VARCHAR(50) NOT NULL,
    data_json TEXT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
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

