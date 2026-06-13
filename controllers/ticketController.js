const pool = require("../config/db");
const { v4: uuidv4 } = require("uuid");
const createAuditLog = require("../utils/auditLogger");

const createTicket = async (req, res, next) => {
  try {
    const { title, question } = req.body;
    const clientId = req.user.id;

    if (!title || !question) {
      return res.status(400).json({
        message: "Title and question are required",
      });
    }

    const ticketId = uuidv4();

    const newTicket = await pool.query(
      `INSERT INTO tickets (id, title, question, client_id)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [ticketId, title, question, clientId]
    );

    await createAuditLog({
      userId: clientId,
      action: "CREATE_TICKET",
      tableName: "tickets",
      recordId: ticketId,
      description: Client created ticket: ${title},
    });

    res.status(201).json({
      message: "Ticket created successfully",
      ticket: newTicket.rows[0],
    });
  } catch (error) {
    next(error);
  }
};

const getMyTickets = async (req, res, next) => {
  try {
    const clientId = req.user.id;

    const tickets = await pool.query(
      `SELECT * FROM tickets
       WHERE client_id = $1
       ORDER BY created_at DESC`,
      [clientId]
    );

    res.status(200).json({
      count: tickets.rows.length,
      tickets: tickets.rows,
    });
  } catch (error) {
    next(error);
  }
};

const getAllTickets = async (req, res, next) => {
  try {
    const tickets = await pool.query(
      `SELECT 
          tickets.id,
          tickets.title,
          tickets.question,
          tickets.status,
          tickets.created_at,
          tickets.updated_at,
          client.username AS client_name,
          agent.username AS handled_by
       FROM tickets
       JOIN users AS client ON tickets.client_id = client.id
       LEFT JOIN users AS agent ON tickets.handled_by = agent.id
       ORDER BY tickets.created_at DESC`
    );

    res.status(200).json({
      count: tickets.rows.length,
      tickets: tickets.rows,
    });
  } catch (error) {
    next(error);
  }
};

const updateTicketStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const agentId = req.user.id;

    const allowedStatuses = ["solved", "unsolved"];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        message: "Status must be solved or unsolved",
      });
    }

    const ticketResult = await pool.query(
      "SELECT * FROM tickets WHERE id = $1",
      [id]
    );

    if (ticketResult.rows.length === 0) {
      return res.status(404).json({
        message: "Ticket not found",
      });
    }

    const updatedTicket = await pool.query(
      `UPDATE tickets
       SET status = $1,
           handled_by = $2,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $3
       RETURNING *`,
      [status, agentId, id]
    );

    await createAuditLog({
      userId: agentId,
      action: "UPDATE_TICKET_STATUS",
      tableName: "tickets",
      recordId: id,
      description: Agent marked ticket as ${status},
    });

    res.status(200).json({
      message: Ticket marked as ${status},
      ticket: updatedTicket.rows[0],
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createTicket,
  getMyTickets,
  getAllTickets,
  updateTicketStatus,
};