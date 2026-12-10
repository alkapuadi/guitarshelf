/**
 * rateController.js
 * My external API. Gets live exchange rates from the Frankfurter API
 * (https://frankfurter.dev). It's free and doesn't need an API key.
 *
 * My prices are saved in US dollars. The front end asks my server for a
 * rate (ex. USD -> EUR), my server asks Frankfurter, and sends back just
 * what the page needs.
 */

"use strict";

const FRANKFURTER_URL = "https://api.frankfurter.dev/v1/latest";

// The currencies my dropdown offers.
const CURRENCIES = ["EUR", "GBP", "CAD", "MXN", "JPY", "AUD"];

/**
 * GET /api/rates?to=EUR
 * Sends back { from: "USD", to: "EUR", rate: 0.92, date: "2026-12-09" }
 */
async function getRate(req, res, next) {
  try {
    const to = String(req.query.to || "").toUpperCase();
    if (!CURRENCIES.includes(to)) {
      return res.status(400).json({ error: `Currency must be one of: ${CURRENCIES.join(", ")}.` });
    }

    // Give up after 8 seconds so the page doesn't hang forever.
    const response = await fetch(`${FRANKFURTER_URL}?base=USD&symbols=${to}`, {
      signal: AbortSignal.timeout(8000)
    });
    if (!response.ok) {
      return res.status(502).json({ error: "The exchange rate service isn't responding. Try again." });
    }

    const data = await response.json();
    const rate = data.rates && data.rates[to];
    if (typeof rate !== "number") {
      return res.status(502).json({ error: "The exchange rate service didn't send a rate." });
    }

    res.json({ from: "USD", to, rate, date: data.date });
  } catch (err) {
    if (err.name === "TimeoutError") {
      return res.status(504).json({ error: "The exchange rate service took too long. Try again." });
    }
    next(err);
  }
}

module.exports = { getRate };
