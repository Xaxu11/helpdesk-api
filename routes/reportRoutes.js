const express = require("express");

const {
  getTicketReport,
  getAuditLogs,
} = require("../controllers/reportController");

const protect = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

const router = express.Router();

router.get(
  "/tickets",
  protect,
  authorizeRoles("manager"),
  getTicketReport
);

router.get(
  "/audit-logs",
  protect,
  authorizeRoles("manager"),
  getAuditLogs
);

module.exports = router;