/**
 * guitarRoutes.js
 * CRUD URLs for guitars. Mounted at /api/guitars in server.js.
 * Every route here needs you to be logged in.
 */

"use strict";

const express = require("express");
const guitarController = require("../controllers/guitarController");
const requireLogin = require("../middleware/requireLogin");

const router = express.Router();

// Check login before any of the routes below.
router.use(requireLogin);

router.get("/", guitarController.getAll);         // READ all
router.get("/:id", guitarController.getOne);      // READ one
router.post("/", guitarController.create);        // CREATE
router.put("/:id", guitarController.update);      // UPDATE
router.delete("/:id", guitarController.remove);   // DELETE

module.exports = router;
