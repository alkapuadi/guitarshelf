/**
 * guitarModel.js
 * All the SQL for the guitars table (Create, Read, Update, Delete).
 * Every query uses $1, $2... placeholders so nobody can do SQL injection.
 */

"use strict";

const pool = require("../db/connection");

const COLUMNS = "id, user_id, brand, model, type, status, year, price, notes, image_url, created_at";

/**
 * Postgres sends NUMERIC back as a string (ex. "799.00"),
 * so I turn price into a real number before sending it out.
 */
function clean(row) {
  if (!row) return row;
  return { ...row, price: row.price === null ? null : Number(row.price) };
}

/**
 * READ: gets all of one user's guitars. Can filter by status and/or type.
 */
async function getAllForUser(userId, { status, type } = {}) {
  const params = [userId];
  let sql = `SELECT ${COLUMNS} FROM guitars WHERE user_id = $1`;

  if (status) {
    params.push(status);
    sql += ` AND status = $${params.length}`;
  }
  if (type) {
    params.push(type);
    sql += ` AND type = $${params.length}`;
  }
  sql += " ORDER BY created_at DESC, id DESC";

  const { rows } = await pool.query(sql, params);
  return rows.map(clean);
}

/**
 * READ: gets one guitar by id.
 */
async function getById(id) {
  const { rows } = await pool.query(`SELECT ${COLUMNS} FROM guitars WHERE id = $1`, [id]);
  return clean(rows[0]);
}

/**
 * CREATE: adds a guitar and returns it.
 */
async function create(userId, g) {
  const { rows } = await pool.query(
    `INSERT INTO guitars (user_id, brand, model, type, status, year, price, notes, image_url)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     RETURNING ${COLUMNS}`,
    [userId, g.brand, g.model, g.type, g.status, g.year, g.price, g.notes, g.image_url]
  );
  return clean(rows[0]);
}

/**
 * UPDATE: changes a guitar and returns the new version.
 */
async function update(id, g) {
  const { rows } = await pool.query(
    `UPDATE guitars
     SET brand = $1, model = $2, type = $3, status = $4, year = $5, price = $6, notes = $7, image_url = $8
     WHERE id = $9
     RETURNING ${COLUMNS}`,
    [g.brand, g.model, g.type, g.status, g.year, g.price, g.notes, g.image_url, id]
  );
  return clean(rows[0]);
}

/**
 * DELETE: removes a guitar. Returns true if a row was deleted.
 */
async function remove(id) {
  const result = await pool.query("DELETE FROM guitars WHERE id = $1", [id]);
  return result.rowCount > 0;
}

module.exports = { getAllForUser, getById, create, update, remove };
