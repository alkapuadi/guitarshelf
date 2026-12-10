/**
 * authRoutes.js
 * Login / logout URLs. Mounted at /api/auth in server.js.
 */

"use strict";

const express = require("express");
const authController = require("../controllers/authController");

const router = express.Router();

router.post("/register", authController.register);
router.post("/login", authController.login);
router.post("/logout", authController.logout);
router.get("/me", authController.me);

module.exports = router;
