const express = require("express");

const {
  createTicket,
  getMyTickets,
  getAllTickets,
  updateTicketStatus,
} = require("../controllers/ticketController");

const protect = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

const router = express.Router();

router.post("/", protect, authorizeRoles("client"), createTicket);

router.get(
  "/my-tickets",
  protect,
  authorizeRoles("client"),
  getMyTickets
);

router.get(
  "/",
  protect,
  authorizeRoles("agent", "manager"),
  getAllTickets
);

router.patch(
  "/:id/status",
  protect,
  authorizeRoles("agent"),
  updateTicketStatus
);

module.exports = router;