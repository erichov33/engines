const express = require('express');
const { auditLogger, AUDIT_ACTIONS, LOG_LEVELS } = require('../middleware/auditLogger');
const { authenticateToken, requireRole } = require('../middleware/auth');
const router = express.Router();

// Middleware removed for demo - audit logs are now public

/**
 * GET /api/audit-logs
 * Get audit logs with filtering and pagination
 */
router.get('/', async (req, res) => {
  try {
    const {
      page = 1,
      limit = 50,
      search = '',
      action = '',
      level = '',
      startDate = '',
      endDate = '',
      user_id = ''
    } = req.query;

    // Validate pagination parameters
    const pageNum = Math.max(1, parseInt(page));
    const limitNum = Math.min(100, Math.max(1, parseInt(limit))); // Max 100 per page

    const options = {
      page: pageNum,
      limit: limitNum,
      search: search.trim(),
      action: action.trim(),
      level: level.trim(),
      startDate: startDate.trim(),
      endDate: endDate.trim(),
      userId: user_id.trim() ? parseInt(user_id.trim()) : null
    };

    const result = await auditLogger.getLogs(options);

    // Log the audit log access
    await auditLogger.log({
      action: AUDIT_ACTIONS.VIEW_AUDIT_LOGS,
      level: LOG_LEVELS.INFO,
      description: `Viewed audit logs - Page ${pageNum}, Filters: ${JSON.stringify(options)}`,
      req
    });

    res.json({
      success: true,
      logs: result.logs || result,
      total: result.total || 0,
      pagination: {
        page: result.page || pageNum,
        limit: parseInt(limit),
        total: result.total || 0,
        totalPages: result.totalPages || Math.ceil((result.total || 0) / limit)
      }
    });
  } catch (error) {
    console.error('Error fetching audit logs:', error);
    
    await auditLogger.log({
      action: AUDIT_ACTIONS.SYSTEM_ERROR,
      level: LOG_LEVELS.ERROR,
      description: `Failed to fetch audit logs: ${error.message}`,
      req,
      details: { error: error.message }
    });

    res.status(500).json({
      success: false,
      message: 'Failed to fetch audit logs'
    });
  }
});

/**
 * GET /api/audit-logs/export
 * Export audit logs to CSV
 */
router.get('/export', async (req, res) => {
  try {
    const {
      search = '',
      action = '',
      level = '',
      startDate = '',
      endDate = '',
      userId = ''
    } = req.query;

    const options = {
      search: search.trim(),
      action: action.trim(),
      level: level.trim(),
      startDate: startDate.trim(),
      endDate: endDate.trim(),
      userId: userId.trim(),
      limit: 10000 // Export limit
    };

    const { logs } = await auditLogger.getLogs(options);
    const csvData = await auditLogger.exportToCsv({ logs });

    // Log the export action
    await auditLogger.log({
      action: AUDIT_ACTIONS.EXPORT_DATA,
      level: LOG_LEVELS.INFO,
      description: `Exported audit logs to CSV with filters: ${JSON.stringify(options)}`,
      req
    });

    const filename = `audit-logs-${new Date().toISOString().split('T')[0]}.csv`;
    
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(csvData);
  } catch (error) {
    console.error('Error exporting audit logs:', error);
    console.error('Error stack:', error.stack);
    
    try {
      await auditLogger.log({
        action: AUDIT_ACTIONS.SYSTEM_ERROR,
        level: LOG_LEVELS.ERROR,
        description: `Failed to export audit logs: ${error.message}`,
        req,
        details: { error: error.message, stack: error.stack }
      });
    } catch (logError) {
      console.error('Failed to log export error:', logError);
    }

    res.status(500).json({
      success: false,
      message: 'Failed to export audit logs',
      error: error.message
    });
  }
});

/**
 * GET /api/audit-logs/actions
 * Get available audit actions for filtering
 */
router.get('/actions', async (req, res) => {
  try {
    const actions = Object.keys(AUDIT_ACTIONS).sort();
    
    res.json({
      success: true,
      actions: actions
    });
  } catch (error) {
    console.error('Error fetching audit actions:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch audit actions'
    });
  }
});

/**
 * GET /api/audit-logs/levels
 * Get available log levels for filtering
 */
router.get('/levels', async (req, res) => {
  try {
    const levels = Object.keys(LOG_LEVELS);
    
    await auditLogger.log({
      action: AUDIT_ACTIONS.VIEW_AUDIT_LOGS,
      level: LOG_LEVELS.INFO,
      description: 'Retrieved available log levels',
      req
    });

    res.json({
      success: true,
      levels: levels
    });
  } catch (error) {
    console.error('Error fetching log levels:', error);
    
    await auditLogger.log({
      action: AUDIT_ACTIONS.SYSTEM_ERROR,
      level: LOG_LEVELS.ERROR,
      description: `Failed to fetch log levels: ${error.message}`,
      req,
      details: { error: error.message }
    });

    res.status(500).json({
      success: false,
      message: 'Failed to fetch log levels'
    });
  }
});

/**
 * GET /api/audit-logs/stats
 * Get audit log statistics
 */
router.get('/stats', async (req, res) => {
  try {
    const { getSupabase } = require('../config/supabase');
    const supabase = getSupabase();
    
    // Get stats for the last 30 days
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    
    // Get total logs
    const { count: totalLogs, error: totalError } = await supabase
      .from('audit_logs')
      .select('*', { count: 'exact', head: true });

    if (totalError) {
      throw new Error(`Failed to get total logs: ${totalError.message}`);
    }

    // Get recent logs (last 30 days)
    const { count: recentLogs, error: recentError } = await supabase
      .from('audit_logs')
      .select('*', { count: 'exact', head: true })
      .gte('created_at', thirtyDaysAgo.toISOString());

    if (recentError) {
      throw new Error(`Failed to get recent logs: ${recentError.message}`);
    }

    // Get logs by action (since level column doesn't exist)
    const { data: allRecentLogs, error: actionStatsError } = await supabase
      .from('audit_logs')
      .select('action')
      .gte('created_at', thirtyDaysAgo.toISOString());

    if (actionStatsError) {
      throw new Error(`Failed to get logs by action: ${actionStatsError.message}`);
    }

    const logsByLevel = allRecentLogs.reduce((acc, log) => {
      const action = log.action;
      const existing = acc.find(item => item.level === action);
      if (existing) {
        existing.count++;
      } else {
        acc.push({ level: action, count: 1 });
      }
      return acc;
    }, []);

    // Get top actions
    const { data: actionLogs, error: actionError } = await supabase
      .from('audit_logs')
      .select('action')
      .gte('created_at', thirtyDaysAgo.toISOString());

    if (actionError) {
      throw new Error(`Failed to get top actions: ${actionError.message}`);
    }

    const topActions = actionLogs.reduce((acc, log) => {
      const action = log.action;
      const existing = acc.find(item => item.action === action);
      if (existing) {
        existing.count++;
      } else {
        acc.push({ action, count: 1 });
      }
      return acc;
    }, []).sort((a, b) => b.count - a.count).slice(0, 10);

    // Get top users (only user_id exists in actual table)
    const { data: userLogs, error: userError } = await supabase
      .from('audit_logs')
      .select('user_id')
      .gte('created_at', thirtyDaysAgo.toISOString())
      .not('user_id', 'is', null);

    if (userError) {
      throw new Error(`Failed to get top users: ${userError.message}`);
    }

    const topUsers = userLogs.reduce((acc, log) => {
      const userId = log.user_id;
      const existing = acc.find(item => item.user_id === userId);
      if (existing) {
        existing.count++;
      } else {
        acc.push({ 
          user_id: userId, 
          count: 1 
        });
      }
      return acc;
    }, []).sort((a, b) => b.count - a.count).slice(0, 10);

    const stats = {
      total: totalLogs,
      recent: recentLogs,
      by_level: logsByLevel,
      by_action: topActions,
      top_users: topUsers,
      period: '30 days'
    };

    res.json({
      success: true,
      stats: stats
    });
  } catch (error) {
    console.error('Error fetching audit log stats:', error);
    console.error('Error stack:', error.stack);
    console.error('Error message:', error.message);
    
    await auditLogger.log({
      action: AUDIT_ACTIONS.SYSTEM_ERROR,
      level: LOG_LEVELS.ERROR,
      description: `Failed to fetch audit log stats: ${error.message}`,
      req,
      details: { error: error.message }
    });

    res.status(500).json({
      success: false,
      message: 'Failed to fetch audit log statistics'
    });
  }
});

/**
 * DELETE /api/audit-logs/cleanup
 * Clean up old audit logs (admin only)
 */
router.delete('/cleanup', requireRole(['admin']), async (req, res) => {
  try {
    const { days: daysToKeep = 365 } = req.query;
    
    // Validate daysToKeep
    const parsedDays = parseInt(daysToKeep);
    if (isNaN(parsedDays)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid days parameter. Must be a number.'
      });
    }
    
    const days = Math.max(30, parsedDays); // Minimum 30 days
    
    const deletedCount = await auditLogger.cleanup(days);

    await auditLogger.log({
      action: AUDIT_ACTIONS.EXPORT_DATA, // Using closest available action
      level: LOG_LEVELS.WARNING,
      description: `Cleaned up ${deletedCount} audit log entries older than ${days} days`,
      req,
      details: { deletedCount, daysToKeep: days }
    });

    res.json({
      success: true,
      message: `Successfully cleaned up ${deletedCount} old audit log entries`,
      deleted_count: deletedCount,
      data: { deletedCount, daysToKeep: days }
    });
  } catch (error) {
    console.error('Error cleaning up audit logs:', error);
    
    await auditLogger.log({
      action: AUDIT_ACTIONS.SYSTEM_ERROR,
      level: LOG_LEVELS.ERROR,
      description: `Failed to cleanup audit logs: ${error.message}`,
      req,
      details: { error: error.message }
    });

    res.status(500).json({
      success: false,
      message: 'Failed to cleanup audit logs'
    });
  }
});

module.exports = router;