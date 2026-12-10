/**
 * server.js
 * Starts GuitarShelf. Sets up Express and the login cookie, serves the
 * front end from /public, connects the API routes, and starts listening
 * once the database tables are ready.
 */

"use strict";

require("dotenv").config({ quiet: true });
const path = require("path");
const express = require("express");
const cookieSession = require("cookie-session");
const setupDatabase = require("./db/setup");
const authRoutes = require("./routes/authRoutes");
const guitarRoutes = require("./routes/guitarRoutes");
const rateRoutes = require("./routes/rateRoutes");

const app = express();
const PORT = process.env.PORT || 3000;
const isProduction = process.env.NODE_ENV === "production";

if (!process.env.SESSION_SECRET) {
  console.warn("SESSION_SECRET is not set. Using a dev secret (don't do this in production).");
}

// Render sits in front of my app as a proxy, so trust it for secure cookies.
app.set("trust proxy", 1);

// Read JSON bodies.
app.use(express.json());

// Login session. The user's id is stored in a cookie that is signed with
// SESSION_SECRET, so nobody can edit it to pretend to be someone else.
app.use(
  cookieSession({
    name: "guitarshelf_session",
    keys: [process.env.SESSION_SECRET || "dev-secret-change-me"],
    maxAge: 24 * 60 * 60 * 1000, // 1 day
    httpOnly: true,
    sameSite: "lax",
    secure: isProduction
  })
);

// Front end.
app.use(express.static(path.join(__dirname, "public")));

// API routes.
app.use("/api/auth", authRoutes);
app.use("/api/guitars", guitarRoutes);
app.use("/api/rates", rateRoutes);

// Unknown routes -> 404.
app.use((req, res) => {
  res.status(404).json({ error: `Route ${req.method} ${req.originalUrl} not found.` });
});

// Error handler: bad JSON gets a 400, anything else a 500.
app.use((err, req, res, next) => {
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ error: "Request body is not valid JSON." });
  }
  console.error(err);
  res.status(500).json({ error: "Something went wrong on the server." });
});

setupDatabase()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`GuitarShelf running at http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error("Could not set up the database:", err.message);
    process.exit(1);
  });
