/**
 * requireLogin.js
 * Put this in front of any route that needs a logged-in user.
 * If there's no user in the session cookie, it stops and sends a 401.
 */

"use strict";

function requireLogin(req, res, next) {
  if (!req.session || !req.session.userId) {
    return res.status(401).json({ error: "You need to log in first." });
  }
  next();
}

module.exports = requireLogin;
