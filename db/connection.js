/**
 * connection.js
 * One shared Postgres connection pool for the whole app.
 * DATABASE_URL comes from .env locally and from the Render dashboard
 * when it's deployed.
 */

"use strict";

require("dotenv").config({ quiet: true });
const { Pool } = require("pg");

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is not set. Add it to your .env file.");
}

// Neon needs SSL. The "?sslmode=require" at the end of the Neon
// connection string turns it on, so I don't need extra options here.
const pool = new Pool({
  connectionString: process.env.DATABASE_URL
});

module.exports = pool;
