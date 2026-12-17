import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { getJwtSecret, jwtOptions } from "../config/auth.js";
import { pool } from "../config/database.js";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function publicUser(row) {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    createdAt: row.created_at,
  };
}

function createToken(userId) {
  return jwt.sign({}, getJwtSecret(), {
    ...jwtOptions,
    subject: userId,
    expiresIn: "1h",
  });
}

function validateCredentials(name, email, password, requireName) {
  if (
    requireName &&
    (typeof name !== "string" || name.trim().length === 0 || name.trim().length > 120)
  ) {
    return "Name must be between 1 and 120 characters.";
  }

  if (
    typeof email !== "string" ||
    email.length > 255 ||
    !emailPattern.test(email.trim())
  ) {
    return "Enter a valid email address.";
  }

  if (
    typeof password !== "string" ||
    password.length < 8 ||
    Buffer.byteLength(password, "utf8") > 72
  ) {
    return "Password must be at least 8 characters and no more than 72 bytes.";
  }

  return null;
}

export async function register(request, response, next) {
  const { name, email, password } = request.body ?? {};
  const validationError = validateCredentials(name, email, password, true);

  if (validationError) {
    return response.status(400).json({ error: validationError });
  }

  try {
    const normalizedEmail = email.trim().toLowerCase();
    const passwordHash = await bcrypt.hash(password, 12);
    const result = await pool.query(
      `INSERT INTO users (name, email, password_hash)
       VALUES ($1, $2, $3)
       RETURNING id, name, email, created_at`,
      [name.trim(), normalizedEmail, passwordHash],
    );
    const user = publicUser(result.rows[0]);

    return response.status(201).json({
      user,
      token: createToken(user.id),
      tokenType: "Bearer",
    });
  } catch (error) {
    if (error.code === "23505") {
      return response.status(409).json({ error: "An account with this email already exists." });
    }
    return next(error);
  }
}

export async function login(request, response, next) {
  const { email, password } = request.body ?? {};
  const validationError = validateCredentials(undefined, email, password, false);

  if (validationError) {
    return response.status(400).json({ error: validationError });
  }

  try {
    const normalizedEmail = email.trim().toLowerCase();
    const result = await pool.query(
      `SELECT id, name, email, password_hash, created_at
       FROM users
       WHERE LOWER(email) = $1`,
      [normalizedEmail],
    );
    const userRow = result.rows[0];

    if (!userRow || !(await bcrypt.compare(password, userRow.password_hash))) {
      return response.status(401).json({ error: "Invalid email or password." });
    }

    const user = publicUser(userRow);
    return response.json({
      user,
      token: createToken(user.id),
      tokenType: "Bearer",
    });
  } catch (error) {
    return next(error);
  }
}

export async function getCurrentUser(request, response, next) {
  try {
    const result = await pool.query(
      "SELECT id, name, email, created_at FROM users WHERE id = $1",
      [request.user.id],
    );

    if (result.rowCount === 0) {
      return response.status(404).json({ error: "User account was not found." });
    }

    return response.json({ user: publicUser(result.rows[0]) });
  } catch (error) {
    return next(error);
  }
}
