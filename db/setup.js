/**
 * setup.js
 * Makes the tables if they don't exist yet. If there are no guitars at all,
 * it makes a "demo" user with a few starter guitars so there's something
 * to look at right away.
 * Runs automatically when the server starts, or by itself with `npm run setup`.
 */

"use strict";

const fs = require("fs");
const path = require("path");
const bcrypt = require("bcryptjs");
const pool = require("./connection");

const DEMO_USER = { username: "demo", password: "password123" };

// Photos are saved in public/images (from Wikimedia Commons, see README).
const starterGuitars = [
  { brand: "Fender", model: "Stratocaster", type: "electric", status: "owned", year: 2019, price: 799, notes: "My first electric.", image_url: "/images/stratocaster.jpg" },
  { brand: "Yamaha", model: "FG800", type: "acoustic", status: "owned", year: 2021, price: 219, notes: "Great for practicing.", image_url: "/images/yamaha-fg.jpg" },
  { brand: "Gibson", model: "Les Paul Standard", type: "electric", status: "wishlist", year: null, price: 2799, notes: "Dream guitar.", image_url: "/images/les-paul.jpg" },
  { brand: "Fender", model: "Precision Bass", type: "bass", status: "wishlist", year: null, price: 1099, notes: null, image_url: "/images/precision-bass.jpg" }
];

async function setupDatabase() {
  const schema = fs.readFileSync(path.join(__dirname, "schema.sql"), "utf8");
  await pool.query(schema);

  // The demo guitars were made before I added photos, so give them
  // their photo if they don't have one yet.
  for (const g of starterGuitars) {
    await pool.query(
      `UPDATE guitars SET image_url = $1
       WHERE image_url IS NULL AND brand = $2 AND model = $3
         AND user_id = (SELECT id FROM users WHERE username = $4)`,
      [g.image_url, g.brand, g.model, DEMO_USER.username]
    );
  }

  // Only add starter data if there are no guitars yet,
  // so restarting the server never makes duplicates.
  const { rows } = await pool.query("SELECT COUNT(*)::int AS count FROM guitars");
  if (rows[0].count > 0) {
    return;
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    // Make the demo user if it isn't there yet.
    const hash = await bcrypt.hash(DEMO_USER.password, 10);
    await client.query(
      "INSERT INTO users (username, password_hash) VALUES ($1, $2) ON CONFLICT (username) DO NOTHING",
      [DEMO_USER.username, hash]
    );
    const userResult = await client.query("SELECT id FROM users WHERE username = $1", [DEMO_USER.username]);
    const userId = userResult.rows[0].id;

    for (const g of starterGuitars) {
      await client.query(
        `INSERT INTO guitars (user_id, brand, model, type, status, year, price, notes, image_url)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
        [userId, g.brand, g.model, g.type, g.status, g.year, g.price, g.notes, g.image_url]
      );
    }
    await client.query("COMMIT");
    console.log("Added the demo user's starter guitars.");
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

// Lets me run this file by itself: `npm run setup`
if (require.main === module) {
  setupDatabase()
    .then(() => {
      console.log("Database setup complete.");
      return pool.end();
    })
    .catch((err) => {
      console.error("Database setup failed:", err.message);
      process.exit(1);
    });
}

module.exports = setupDatabase;
