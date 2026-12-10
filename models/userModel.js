/**
 * userModel.js
 * All the SQL for the users table.
 */

"use strict";

const pool = require("../db/connection");

/**
 * Finds a user by username. Includes the password hash so the
 * controller can check the password at login.
 */
async function findByUsername(username) {
  const { rows } = await pool.query(
    "SELECT id, username, password_hash FROM users WHERE username = $1",
    [username]
  );
  return rows[0];
}

/**
 * Makes a new user and returns { id, username }.
 */
async function createUser(username, passwordHash) {
  const { rows } = await pool.query(
    "INSERT INTO users (username, password_hash) VALUES ($1, $2) RETURNING id, username",
    [username, passwordHash]
  );
  return rows[0];
}

module.exports = { findByUsername, createUser };
