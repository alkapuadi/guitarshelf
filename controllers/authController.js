/**
 * authController.js
 * Register, login, logout, and "who am I".
 * Passwords are hashed with bcrypt. I never store the real password.
 * When someone logs in, I put their id and username in a signed session cookie.
 */

"use strict";

const bcrypt = require("bcryptjs");
const userModel = require("../models/userModel");

/**
 * Checks the username and password from the request body.
 * Returns an error message, or null if they look ok.
 */
function checkCredentials(username, password) {
  if (typeof username !== "string" || typeof password !== "string") {
    return "Username and password are required.";
  }
  if (!/^[a-zA-Z0-9_]{3,30}$/.test(username.trim())) {
    return "Username must be 3-30 letters, numbers, or underscores.";
  }
  if (password.length < 6) {
    return "Password must be at least 6 characters.";
  }
  return null;
}

/**
 * POST /api/auth/register
 * Body: { username, password }
 */
async function register(req, res, next) {
  try {
    const { username, password } = req.body || {};
    const problem = checkCredentials(username, password);
    if (problem) {
      return res.status(400).json({ error: problem });
    }

    const cleanName = username.trim().toLowerCase();
    if (await userModel.findByUsername(cleanName)) {
      return res.status(409).json({ error: "That username is already taken." });
    }

    const hash = await bcrypt.hash(password, 10);
    const user = await userModel.createUser(cleanName, hash);

    // Log them in right away.
    req.session.userId = user.id;
    req.session.username = user.username;
    res.status(201).json(user);
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/auth/login
 * Body: { username, password }
 */
async function login(req, res, next) {
  try {
    const { username, password } = req.body || {};
    if (typeof username !== "string" || typeof password !== "string") {
      return res.status(400).json({ error: "Username and password are required." });
    }

    const user = await userModel.findByUsername(username.trim().toLowerCase());
    const passwordOk = user && (await bcrypt.compare(password, user.password_hash));
    if (!passwordOk) {
      // Same message either way so people can't guess which usernames exist.
      return res.status(401).json({ error: "Wrong username or password." });
    }

    req.session.userId = user.id;
    req.session.username = user.username;
    res.json({ id: user.id, username: user.username });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/auth/logout
 * Clears the session cookie.
 */
function logout(req, res) {
  req.session = null;
  res.json({ message: "Logged out." });
}

/**
 * GET /api/auth/me
 * Tells the front end who is logged in (or null).
 */
function me(req, res) {
  if (!req.session || !req.session.userId) {
    return res.json({ user: null });
  }
  res.json({ user: { id: req.session.userId, username: req.session.username } });
}

module.exports = { register, login, logout, me };
