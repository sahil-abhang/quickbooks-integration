import { Response } from 'express';
import axios from 'axios';
import { AuthRequest } from '../middleware/auth.middleware';
import { config } from '../config/config';
import { getDatabase, dbGet, dbAll } from '../config/database';
import { logger } from '../utils/logger';
import { isValidReportType, isValidDate, sanitizeString } from '../utils/validation';

export const syncReports = async (req: AuthRequest, res: Response) => {
  try {
    const { companyId, accessToken } = req;
    if (!companyId || !accessToken) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const reportTypes = [
      'ProfitAndLoss',
      'BalanceSheet',
      'CashFlow',
      'TrialBalance',
      'CustomerSales',
      'VendorExpenses',
    ];

    // Call Golang data service to process reports
    try {
      const response = await axios.post(
        `${config.dataService.url}/process/reports`,
        {
          company_id: companyId,
          access_token: accessToken,
          report_types: reportTypes,
        },
        {
          headers: {
            'Content-Type': 'application/json',
          },
          timeout: 30000, // 30 second timeout
        }
      );

      logger.info('Report sync initiated', { companyId, runId: response.data.run_id });
      res.json({
        success: true,
        message: 'Report sync initiated',
        data: response.data,
      });
    } catch (error: any) {
      logger.error('Data service error', error, { companyId });
      res.status(500).json({
        error: 'Failed to sync reports',
        message: error.response?.data?.error || error.message,
      });
    }
  } catch (error: any) {
    logger.error('Sync reports error', error, { companyId: req.companyId });
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getReport = async (req: AuthRequest, res: Response) => {
  const { companyId } = req;
  const { type } = req.params;
  const { date } = req.query;

  try {
    if (!companyId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    // Validate report type
    const sanitizedType = sanitizeString(type);
    if (!isValidReportType(sanitizedType)) {
      return res.status(400).json({ 
        error: 'Invalid report type',
        message: `Report type must be one of: ${['ProfitAndLoss', 'BalanceSheet', 'CashFlow', 'TrialBalance', 'CustomerSales', 'VendorExpenses'].join(', ')}`
      });
    }

    // Validate date format if provided
    if (date) {
      const sanitizedDate = sanitizeString(date as string);
      if (!isValidDate(sanitizedDate)) {
        return res.status(400).json({ 
          error: 'Invalid date format',
          message: 'Date must be in ISO 8601 format (YYYY-MM-DD)'
        });
      }
    }

    const db = getDatabase();
    let report;

    if (date) {
      const sanitizedDate = sanitizeString(date as string);
      report = await dbGet(
        db,
        'SELECT * FROM reports WHERE company_id = ? AND report_type = ? AND report_date = ? ORDER BY created_at DESC LIMIT 1',
        [companyId, sanitizedType, sanitizedDate]
      );
    } else {
      report = await dbGet(
        db,
        'SELECT * FROM reports WHERE company_id = ? AND report_type = ? ORDER BY created_at DESC LIMIT 1',
        [companyId, sanitizedType]
      );
    }

    if (!report) {
      logger.warn('Report not found', { companyId, reportType: sanitizedType, date });
      return res.status(404).json({ error: 'Report not found' });
    }

    logger.info('Report retrieved', { companyId, reportType: sanitizedType, reportId: report.id });
    res.json({
      success: true,
      data: {
        id: report.id,
        companyId: report.company_id,
        reportType: report.report_type,
        reportDate: report.report_date,
        data: JSON.parse(report.data_json),
        createdAt: report.created_at,
      },
    });
  } catch (error: any) {
    logger.error('Get report error', error, { companyId, reportType: type });
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const listReports = async (req: AuthRequest, res: Response) => {
  const { companyId } = req;
  const { type } = req.query;

  try {
    if (!companyId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const db = getDatabase();
    let reports;

    if (type) {
      // Validate report type if provided
      const sanitizedType = sanitizeString(type as string);
      if (!isValidReportType(sanitizedType)) {
        return res.status(400).json({ 
          error: 'Invalid report type',
          message: `Report type must be one of: ${['ProfitAndLoss', 'BalanceSheet', 'CashFlow', 'TrialBalance', 'CustomerSales', 'VendorExpenses'].join(', ')}`
        });
      }

      reports = await dbAll(
        db,
        'SELECT * FROM reports WHERE company_id = ? AND report_type = ? ORDER BY created_at DESC',
        [companyId, sanitizedType]
      );
    } else {
      reports = await dbAll(
        db,
        'SELECT * FROM reports WHERE company_id = ? ORDER BY created_at DESC',
        [companyId]
      );
    }

    res.json({
      success: true,
      data: reports.map((report) => ({
        id: report.id,
        companyId: report.company_id,
        reportType: report.report_type,
        reportDate: report.report_date,
        createdAt: report.created_at,
      })),
    });
  } catch (error: any) {
    logger.error('List reports error', error, { companyId });
    res.status(500).json({ error: 'Internal server error' });
  }
};

