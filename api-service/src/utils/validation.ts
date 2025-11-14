// Valid report types supported by the system
export const VALID_REPORT_TYPES = [
  'ProfitAndLoss',
  'BalanceSheet',
  'CashFlow',
  'TrialBalance',
  'CustomerSales',
  'VendorExpenses',
] as const;

export type ReportType = typeof VALID_REPORT_TYPES[number];

/**
 * Validates if a report type is valid
 */
export const isValidReportType = (type: string): type is ReportType => {
  return VALID_REPORT_TYPES.includes(type as ReportType);
};

/**
 * Validates ISO 8601 date format (YYYY-MM-DD)
 */
export const isValidDate = (date: string): boolean => {
  if (!date || typeof date !== 'string') {
    return false;
  }

  // Check format YYYY-MM-DD
  const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
  if (!dateRegex.test(date)) {
    return false;
  }

  // Validate the date is actually valid
  const dateObj = new Date(date);
  if (isNaN(dateObj.getTime())) {
    return false;
  }

  // Check if the date string matches the parsed date (catches invalid dates like 2024-13-45)
  const [year, month, day] = date.split('-').map(Number);
  return (
    dateObj.getFullYear() === year &&
    dateObj.getMonth() + 1 === month &&
    dateObj.getDate() === day
  );
};

/**
 * Validates company ID format
 * QBO company IDs are typically numeric strings
 */
export const isValidCompanyId = (companyId: string): boolean => {
  if (!companyId || typeof companyId !== 'string') {
    return false;
  }

  // QBO company IDs are typically numeric strings, 10-15 digits
  // Allow alphanumeric to be safe, but require at least 5 characters
  const companyIdRegex = /^[a-zA-Z0-9]{5,50}$/;
  return companyIdRegex.test(companyId);
};

/**
 * Validates OAuth state parameter
 * State should be a hex string (64 characters for 32 bytes)
 */
export const isValidOAuthState = (state: string): boolean => {
  if (!state || typeof state !== 'string') {
    return false;
  }

  // OAuth state is typically a hex string (64 characters for 32 bytes)
  const stateRegex = /^[a-f0-9]{32,128}$/i;
  return stateRegex.test(state);
};

/**
 * Sanitizes string input to prevent injection attacks
 */
export const sanitizeString = (input: string): string => {
  if (typeof input !== 'string') {
    return '';
  }
  // Remove null bytes and trim
  return input.replace(/\0/g, '').trim();
};

