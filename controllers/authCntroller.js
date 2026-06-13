const pool = require("../config/db");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const { v4: uuidv4 } = require("uuid");
const createAuditLog = require("../utils/auditLogger");

const register = async (req, res, next) => {
  try {
    const { username, password, role } = req.body;

    if (!username  !password  !role) {
      return res.status(400).json({
        message: "Username, password and role are required",
      });
    }

    const allowedRoles = ["client", "agent", "manager"];

    if (!allowedRoles.includes(role)) {
      return res.status(400).json({
        message: "Role must be client, agent or manager",
      });
    }

    const existingUser = await pool.query(
      "SELECT * FROM users WHERE username = $1",
      [username]
    );

    if (existingUser.rows.length > 0) {
      return res.status(409).json({
        message: "Username already exists",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const userId = uuidv4();

    const newUser = await pool.query(
      `INSERT INTO users (id, username, password, role)
       VALUES ($1, $2, $3, $4)
       RETURNING id, username, role, created_at`,
      [userId, username, hashedPassword, role]
    );

    await createAuditLog({
      userId,
      action: "REGISTER_USER",
      tableName: "users",
      recordId: userId,
      description: ${username} registered as ${role},
    });

    res.status(201).json({
      message: "User registered successfully",
      user: newUser.rows[0],
    });
  } catch (error) {
    next(error);
  }
};

const login = async (req, res, next) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({
        message: "Username and password are required",
      });
    }

    const userResult = await pool.query(
      "SELECT * FROM users WHERE username = $1",
      [username]
    );

    if (userResult.rows.length === 0) {
      return res.status(401).json({
        message: "Invalid username or password",
      });
    }

    const user = userResult.rows[0];

    const isPasswordCorrect = await bcrypt.compare(password, user.password);

    if (!isPasswordCorrect) {
      return res.status(401).json({
        message: "Invalid username or password",
      });
    }

    const token = jwt.sign(
      {
        id: user.id,
        username: user.username,
        role: user.role,
      },
      process.env.JWT_SECRET,
      {
        expiresIn: process.env.JWT_EXPIRES_IN,
      }
    );

    await createAuditLog({
      userId: user.id,
      action: "LOGIN_USER",
      tableName: "users",
      recordId: user.id,
      description: ${user.username} logged in,
    });

    res.status(200).json({
      message: "Login successful",
      token,
      user: {
        id: user.id,
        username: user.username,
        role: user.role,
      },
    });
  } catch (error) {
    next(error);
  }
};

const getProfile = async (req, res, next) => {
  try {
    const userId = req.user.id;

    const userResult = await pool.query(
      "SELECT id, username, role, created_at FROM users WHERE id = $1",
      [userId]
    );

    res.status(200).json({
      user: userResult.rows[0],
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  register,
  login,
  getProfile,
};