const pool = require("../config/db");
const createAuditLog = require("../utils/auditLogger");

const getTicketReport = async (req, res, next) => {
  try {
    const managerId = req.user.id;

    const totalTickets = await pool.query(
      "SELECT COUNT(*) FROM tickets"
    );

    const pendingTickets = await pool.query(
      "SELECT COUNT(*) FROM tickets WHERE status = $1",
      ["pending"]
    );

    const solvedTickets = await pool.query(
      "SELECT COUNT(*) FROM tickets WHERE status = $1",
      ["solved"]
    );

    const unsolvedTickets = await pool.query(
      "SELECT COUNT(*) FROM tickets WHERE status = $1",
      ["unsolved"]
    );

    const ticketsByAgent = await pool.query(
      `SELECT 
          users.username AS agent_name,
          COUNT(tickets.id) AS handled_tickets
       FROM tickets
       JOIN users ON tickets.handled_by = users.id
       GROUP BY users.username
       ORDER BY handled_tickets DESC`
    );

    await createAuditLog({
      userId: managerId,
      action: "VIEW_REPORT",
      tableName: "tickets",
      recordId: null,
      description: "Manager viewed ticket report",
    });

    res.status(200).json({
      report: {
        totalTickets: Number(totalTickets.rows[0].count),
        pendingTickets: Number(pendingTickets.rows[0].count),
        solvedTickets: Number(solvedTickets.rows[0].count),
        unsolvedTickets: Number(unsolvedTickets.rows[0].count),
        ticketsByAgent: ticketsByAgent.rows,
      },
    });
  } catch (error) {
    next(error);
  }
};

const getAuditLogs = async (req, res, next) => {
  try {
    const logs = await pool.query(
      `SELECT 
          audit_logs.id,
          audit_logs.action,
          audit_logs.table_name,
          audit_logs.record_id,
          audit_logs.description,
          audit_logs.created_at,
          users.username,
          users.role
       FROM audit_logs
       LEFT JOIN users ON audit_logs.user_id = users.id
       ORDER BY audit_logs.created_at DESC`
    );

    res.status(200).json({
      count: logs.rows.length,
      auditLogs: logs.rows,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getTicketReport,
  getAuditLogs,
};