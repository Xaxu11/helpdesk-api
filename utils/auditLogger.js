const pool = require("../config/db");
const { v4: uuidv4 } = require("uuid");

const createAuditLog = async ({
  userId,
  action,
  tableName,
  recordId,
  description,
}) => {
  await pool.query(
    `INSERT INTO audit_logs (id, user_id, action, table_name, record_id, description)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [uuidv4(), userId, action, tableName, recordId, description]
  );
};

module.exports = createAuditLog;