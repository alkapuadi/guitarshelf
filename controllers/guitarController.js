/**
 * guitarController.js
 * Handles the /api/guitars routes. Each function checks the request,
 * calls the model, and sends back JSON with the right status code.
 * You have to be logged in for all of these (see guitarRoutes.js).
 *
 * Status codes I use:
 *   200 OK, 201 Created, 400 bad input, 401 not logged in,
 *   403 not your guitar, 404 not found, 500 server error
 */

"use strict";

const guitarModel = require("../models/guitarModel");

const TYPES = ["electric", "acoustic", "bass", "classical"];
const STATUSES = ["owned", "wishlist"];

/**
 * Turns :id from the URL into a number. Returns null if it isn't a valid id.
 */
function parseId(value) {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
}

/** True if the value is missing or an empty string. */
function isBlank(value) {
  return value === undefined || value === null || String(value).trim() === "";
}

/**
 * Checks and cleans up the guitar fields from the request body.
 * Returns { error } or { data }.
 */
function readGuitarBody(body = {}) {
  const missing = ["brand", "model", "type", "status"].filter((f) => isBlank(body[f]));
  if (missing.length > 0) {
    return { error: `Missing: ${missing.join(", ")}.` };
  }

  const brand = String(body.brand).trim();
  const model = String(body.model).trim();
  if (brand.length > 50 || model.length > 50) {
    return { error: "Brand and model must be 50 characters or less." };
  }

  const type = String(body.type).trim().toLowerCase();
  if (!TYPES.includes(type)) {
    return { error: `Type must be one of: ${TYPES.join(", ")}.` };
  }

  const status = String(body.status).trim().toLowerCase();
  if (!STATUSES.includes(status)) {
    return { error: "Status must be owned or wishlist." };
  }

  // Year and price are optional.
  let year = null;
  if (!isBlank(body.year)) {
    year = Number(body.year);
    const nextYear = new Date().getFullYear() + 1;
    if (!Number.isInteger(year) || year < 1900 || year > nextYear) {
      return { error: `Year must be between 1900 and ${nextYear}.` };
    }
  }

  let price = null;
  if (!isBlank(body.price)) {
    price = Number(body.price);
    if (!Number.isFinite(price) || price < 0 || price > 1000000) {
      return { error: "Price must be a number between 0 and 1,000,000." };
    }
    price = Math.round(price * 100) / 100;
  }

  const notes = isBlank(body.notes) ? null : String(body.notes).trim();
  if (notes && notes.length > 500) {
    return { error: "Notes must be 500 characters or less." };
  }

  // Photo is optional. It has to be a web link (http/https) or one of
  // my own pictures in /images/ (that's what the demo guitars use).
  const image_url = isBlank(body.image_url) ? null : String(body.image_url).trim();
  if (image_url) {
    const isWebLink = /^https?:\/\/\S+$/i.test(image_url);
    const isMyImage = /^\/images\/[\w.-]+$/.test(image_url);
    if ((!isWebLink && !isMyImage) || image_url.length > 500) {
      return { error: "Photo link must start with http:// or https://" };
    }
  }

  return { data: { brand, model, type, status, year, price, notes, image_url } };
}

/**
 * GET /api/guitars?status=owned&type=electric
 * Only returns the logged-in user's guitars.
 */
async function getAll(req, res, next) {
  try {
    const filters = {};
    if (req.query.status) {
      filters.status = String(req.query.status).toLowerCase();
      if (!STATUSES.includes(filters.status)) {
        return res.status(400).json({ error: "Status must be owned or wishlist." });
      }
    }
    if (req.query.type) {
      filters.type = String(req.query.type).toLowerCase();
      if (!TYPES.includes(filters.type)) {
        return res.status(400).json({ error: `Type must be one of: ${TYPES.join(", ")}.` });
      }
    }
    const guitars = await guitarModel.getAllForUser(req.session.userId, filters);
    res.json(guitars);
  } catch (err) {
    next(err);
  }
}

/**
 * Finds the guitar from :id and makes sure the logged-in user owns it.
 * Sends the error response itself and returns null if something is wrong.
 */
async function findOwnGuitar(req, res) {
  const id = parseId(req.params.id);
  if (!id) {
    res.status(400).json({ error: "Id must be a positive whole number." });
    return null;
  }
  const guitar = await guitarModel.getById(id);
  if (!guitar) {
    res.status(404).json({ error: `Guitar ${id} was not found.` });
    return null;
  }
  if (guitar.user_id !== req.session.userId) {
    res.status(403).json({ error: "That guitar isn't yours." });
    return null;
  }
  return guitar;
}

/**
 * GET /api/guitars/:id
 */
async function getOne(req, res, next) {
  try {
    const guitar = await findOwnGuitar(req, res);
    if (!guitar) return;
    res.json(guitar);
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/guitars
 * Body: { brand, model, type, status, year?, price?, notes?, image_url? }
 */
async function create(req, res, next) {
  try {
    const { error, data } = readGuitarBody(req.body);
    if (error) {
      return res.status(400).json({ error });
    }
    const guitar = await guitarModel.create(req.session.userId, data);
    res.status(201).json(guitar);
  } catch (err) {
    next(err);
  }
}

/**
 * PUT /api/guitars/:id
 * Body: the full guitar (same fields as POST).
 */
async function update(req, res, next) {
  try {
    const existing = await findOwnGuitar(req, res);
    if (!existing) return;

    const { error, data } = readGuitarBody(req.body);
    if (error) {
      return res.status(400).json({ error });
    }
    const updated = await guitarModel.update(existing.id, data);
    res.json(updated);
  } catch (err) {
    next(err);
  }
}

/**
 * DELETE /api/guitars/:id
 */
async function remove(req, res, next) {
  try {
    const existing = await findOwnGuitar(req, res);
    if (!existing) return;

    await guitarModel.remove(existing.id);
    res.json({ message: `Deleted the ${existing.brand} ${existing.model}.`, id: existing.id });
  } catch (err) {
    next(err);
  }
}

module.exports = { getAll, getOne, create, update, remove };
