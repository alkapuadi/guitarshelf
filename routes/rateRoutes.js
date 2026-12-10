/**
 * rateRoutes.js
 * External API URL. Mounted at /api/rates in server.js.
 */

"use strict";

const express = require("express");
const rateController = require("../controllers/rateController");

const router = express.Router();

router.get("/", rateController.getRate);

module.exports = router;
