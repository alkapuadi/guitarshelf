/**
 * app.js
 * Front end for GuitarShelf. Uses fetch to call my API and puts the
 * results on the page. No framework, just plain JavaScript.
 */

"use strict";

// Who is logged in right now (null if nobody).
let currentUser = null;
// All of my guitars (used for the totals at the top).
let allGuitars = [];
// The guitars showing in the list (can be filtered).
let shownGuitars = [];
// The currency prices are shown in. Prices are saved in USD, so rate starts at 1.
let currency = { code: "USD", rate: 1, date: null };

/* ---------- helpers ---------- */

/** Shortcut for document.getElementById. */
function $(id) {
  return document.getElementById(id);
}

/**
 * Sends a request to my API and returns { ok, status, data }.
 * Also adds a line to the "API activity" box so I can show the
 * routes working during my demo.
 */
async function api(method, url, body) {
  const options = { method, headers: {} };
  if (body !== undefined) {
    options.headers["Content-Type"] = "application/json";
    options.body = JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(url, options);
  } catch (err) {
    logCall(method, url, "network error", false);
    return { ok: false, status: 0, data: { error: "Can't reach the server." } };
  }

  let data = {};
  try {
    data = await response.json();
  } catch (err) {
    // Some responses might not have a body. That's fine.
  }
  logCall(method, url, response.status, response.ok);
  return { ok: response.ok, status: response.status, data };
}

/** Adds a line like "PUT /api/guitars/3 → 200" to the activity box. */
function logCall(method, url, status, ok) {
  const li = document.createElement("li");
  li.className = ok ? "ok" : "bad";
  const time = new Date().toLocaleTimeString();
  li.textContent = `${time}  ${method} ${url} → ${status}`;
  $("api-log").prepend(li);
}

/** Shows a message in a <p>. type is "success" or "error". */
function showMessage(id, text, type) {
  const el = $(id);
  el.textContent = text;
  el.className = `message ${type || ""}`;
}

/** Turns a USD amount into the picked currency, ex. 799 -> "€734.38". */
function money(usd) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currency.code
  }).format(usd * currency.rate);
}

/* ---------- login / logout ---------- */

/** Shows or hides parts of the page depending on if someone is logged in. */
function updateAuthUI() {
  const loggedIn = Boolean(currentUser);
  ["auth-section", "welcome-section"].forEach((id) => $(id).classList.toggle("hidden", loggedIn));
  ["summary-section", "form-section", "list-section"].forEach((id) =>
    $(id).classList.toggle("hidden", !loggedIn)
  );
  $("logout-btn").classList.toggle("hidden", !loggedIn);
  $("user-status").textContent = loggedIn ? `Logged in as ${currentUser.username}` : "Not logged in";
}

/** Asks the server who is logged in (the cookie remembers after a refresh). */
async function loadCurrentUser() {
  const { data } = await api("GET", "/api/auth/me");
  currentUser = data.user || null;
  updateAuthUI();
  if (currentUser) {
    loadGuitars();
  }
}

/** Handles both the Log in and Sign up buttons. */
async function handleAuth(event) {
  event.preventDefault();
  const action = event.submitter?.dataset.action === "register" ? "register" : "login";
  const username = $("auth-username").value;
  const password = $("auth-password").value;

  const { ok, data } = await api("POST", `/api/auth/${action}`, { username, password });
  if (!ok) {
    showMessage("auth-message", data.error, "error");
    return;
  }

  currentUser = data;
  $("auth-form").reset();
  showMessage("auth-message", "", "");
  updateAuthUI();
  loadGuitars();
}

async function handleLogout() {
  await api("POST", "/api/auth/logout");
  currentUser = null;
  allGuitars = [];
  shownGuitars = [];
  resetForm();
  showMessage("form-message", "", "");
  $("guitar-list").innerHTML = "";
  updateAuthUI();
}

/* ---------- READ: load my guitars ---------- */

async function loadGuitars() {
  // Get everything for the totals.
  const all = await api("GET", "/api/guitars");
  if (!all.ok) {
    showMessage("list-message", all.data.error, "error");
    return;
  }
  allGuitars = all.data;

  // If a filter is picked, ask the server for just those.
  const params = new URLSearchParams();
  if ($("filter-status").value) params.set("status", $("filter-status").value);
  if ($("filter-type").value) params.set("type", $("filter-type").value);

  if (params.toString()) {
    const filtered = await api("GET", `/api/guitars?${params}`);
    if (!filtered.ok) {
      showMessage("list-message", filtered.data.error, "error");
      return;
    }
    shownGuitars = filtered.data;
  } else {
    shownGuitars = allGuitars;
  }

  renderSummary();
  renderGuitars();
}

/** Fills in the numbers at the top. */
function renderSummary() {
  const owned = allGuitars.filter((g) => g.status === "owned");
  const wishlist = allGuitars.filter((g) => g.status === "wishlist");
  const total = (list) => list.reduce((sum, g) => sum + (g.price || 0), 0);

  $("owned-count").textContent = owned.length;
  $("owned-total").textContent = money(total(owned));
  $("wish-count").textContent = wishlist.length;
  $("wish-total").textContent = money(total(wishlist));
}

/** Draws each guitar as a card with Edit / Delete buttons. */
function renderGuitars() {
  const list = $("guitar-list");
  list.innerHTML = "";
  showMessage("list-message", `${shownGuitars.length} guitar${shownGuitars.length === 1 ? "" : "s"}`, "");

  if (shownGuitars.length === 0) {
    const li = document.createElement("li");
    li.textContent = "No guitars here yet. Add one with the form!";
    list.appendChild(li);
    return;
  }

  shownGuitars.forEach((g) => {
    const li = document.createElement("li");
    li.className = g.status;

    // Left side: the photo (or a placeholder if there isn't one)
    li.appendChild(makePhoto(g));

    // Right side: everything else
    const info = document.createElement("div");
    info.className = "guitar-info";

    const title = document.createElement("h3");
    title.textContent = `${g.brand} ${g.model}`;

    const tags = document.createElement("p");
    const tagTexts = [
      [g.status === "owned" ? "Owned" : "Wishlist", g.status],
      [g.type, ""],
      g.year ? [String(g.year), ""] : null
    ].filter(Boolean);
    tagTexts.forEach(([text, extraClass]) => {
      const span = document.createElement("span");
      span.className = `tag ${extraClass}`;
      span.textContent = text;
      tags.appendChild(span);
    });

    const price = document.createElement("p");
    if (g.price === null) {
      price.textContent = "No price added";
      price.className = "meta";
    } else {
      price.className = "price";
      price.textContent = money(g.price);
      // Show the original USD price too when using another currency.
      if (currency.code !== "USD") {
        const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(g.price);
        price.textContent += ` (${usd})`;
      }
    }

    info.append(title, tags, price);

    if (g.notes) {
      const notes = document.createElement("p");
      notes.className = "meta";
      notes.textContent = g.notes;
      info.appendChild(notes);
    }

    const actions = document.createElement("div");
    actions.className = "button-row actions";
    const name = `${g.brand} ${g.model}`;

    if (g.status === "wishlist") {
      const gotIt = document.createElement("button");
      gotIt.type = "button";
      gotIt.textContent = "I got it!";
      gotIt.setAttribute("aria-label", `Mark ${name} as owned`);
      gotIt.addEventListener("click", () => markOwned(g));
      actions.appendChild(gotIt);
    }

    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.className = "btn-secondary";
    editBtn.textContent = "Edit";
    editBtn.setAttribute("aria-label", `Edit ${name}`);
    editBtn.addEventListener("click", () => startEdit(g));

    const deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.className = "btn-danger";
    deleteBtn.textContent = "Delete";
    deleteBtn.setAttribute("aria-label", `Delete ${name}`);
    deleteBtn.addEventListener("click", () => deleteGuitar(g));

    actions.append(editBtn, deleteBtn);
    info.appendChild(actions);
    li.appendChild(info);
    list.appendChild(li);
  });
}

/** Makes the guitar's photo. If there's no photo, or the link is broken, shows a placeholder. */
function makePhoto(g) {
  const box = document.createElement("div");
  box.className = "guitar-photo";

  const showPlaceholder = () => {
    box.innerHTML = "";
    box.classList.add("no-photo");
    box.textContent = g.type;
  };

  if (!g.image_url) {
    showPlaceholder();
    return box;
  }

  const img = document.createElement("img");
  img.src = g.image_url;
  img.alt = `${g.brand} ${g.model}`;
  img.loading = "lazy";
  img.addEventListener("error", showPlaceholder);
  box.appendChild(img);
  return box;
}

/* ---------- CREATE / UPDATE ---------- */

/** Reads the form into an object to send to the server. */
function readForm() {
  return {
    brand: $("g-brand").value,
    model: $("g-model").value,
    type: $("g-type").value,
    status: $("g-status").value,
    year: $("g-year").value,
    price: $("g-price").value,
    notes: $("g-notes").value,
    image_url: $("g-image").value
  };
}

/** Fills the form with a guitar so I can edit it. */
function startEdit(g) {
  $("guitar-id").value = g.id;
  $("g-brand").value = g.brand;
  $("g-model").value = g.model;
  $("g-type").value = g.type;
  $("g-status").value = g.status;
  $("g-year").value = g.year ?? "";
  $("g-price").value = g.price ?? "";
  $("g-notes").value = g.notes ?? "";
  $("g-image").value = g.image_url ?? "";

  $("form-heading").textContent = `Edit: ${g.brand} ${g.model}`;
  $("form-submit").textContent = "Save changes";
  $("form-cancel").classList.remove("hidden");
  showMessage("form-message", "", "");
  $("form-section").scrollIntoView({ behavior: "smooth" });
  $("g-brand").focus();
}

/** Puts the form back to "Add a guitar" mode. */
function resetForm() {
  $("guitar-form").reset();
  $("guitar-id").value = "";
  $("form-heading").textContent = "Add a guitar";
  $("form-submit").textContent = "Add guitar";
  $("form-cancel").classList.add("hidden");
}

/** Add (POST) or save changes (PUT), depending on if I'm editing. */
async function submitGuitar(event) {
  event.preventDefault();
  const id = $("guitar-id").value;
  const body = readForm();

  const result = id
    ? await api("PUT", `/api/guitars/${id}`, body)
    : await api("POST", "/api/guitars", body);

  if (!result.ok) {
    showMessage("form-message", result.data.error, "error");
    return;
  }

  const name = `${result.data.brand} ${result.data.model}`;
  showMessage("form-message", id ? `Saved changes to the ${name}.` : `Added the ${name}!`, "success");
  resetForm();
  loadGuitars();
}

/** Wishlist -> owned. Sends a PUT with the same guitar but status "owned". */
async function markOwned(g) {
  const body = { ...g, status: "owned" };
  const { ok, data } = await api("PUT", `/api/guitars/${g.id}`, body);
  if (!ok) {
    showMessage("list-message", data.error, "error");
    return;
  }
  showMessage("form-message", `Nice! The ${g.brand} ${g.model} is on your shelf now.`, "success");
  loadGuitars();
}

/* ---------- DELETE ---------- */

async function deleteGuitar(g) {
  if (!confirm(`Delete the ${g.brand} ${g.model}?`)) return;

  const { ok, data } = await api("DELETE", `/api/guitars/${g.id}`);
  if (!ok) {
    showMessage("list-message", data.error, "error");
    return;
  }
  // If I was editing this one, stop editing.
  if ($("guitar-id").value === String(g.id)) {
    resetForm();
  }
  showMessage("form-message", data.message, "success");
  loadGuitars();
}

/* ---------- external API: exchange rates ---------- */

async function changeCurrency() {
  const code = $("currency").value;

  if (code === "USD") {
    currency = { code: "USD", rate: 1, date: null };
    $("rate-info").textContent = "Live rates from the Frankfurter API";
  } else {
    $("rate-info").textContent = "Getting the latest rate...";
    const { ok, data } = await api("GET", `/api/rates?to=${code}`);
    if (!ok) {
      $("rate-info").textContent = data.error;
      $("currency").value = currency.code; // go back to what it was
      return;
    }
    currency = { code: data.to, rate: data.rate, date: data.date };
    $("rate-info").textContent = `1 USD = ${data.rate} ${data.to} (Frankfurter, ${data.date})`;
  }

  renderSummary();
  renderGuitars();
}

/* ---------- start up ---------- */

$("auth-form").addEventListener("submit", handleAuth);
$("logout-btn").addEventListener("click", handleLogout);
$("guitar-form").addEventListener("submit", submitGuitar);
$("form-cancel").addEventListener("click", () => {
  resetForm();
  showMessage("form-message", "", "");
});
$("filter-status").addEventListener("change", loadGuitars);
$("filter-type").addEventListener("change", loadGuitars);
$("currency").addEventListener("change", changeCurrency);

loadCurrentUser();
