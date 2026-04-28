// ============================================================
// auth.js — Login / Logout Logic
// ============================================================

const ADMIN_USER = "admin";
const ADMIN_PASS = "1234";
const SESSION_KEY = "slp_auth";

function attemptLogin(username, password) {
  if (username === ADMIN_USER && password === ADMIN_PASS) {
    sessionStorage.setItem(SESSION_KEY, "1");
    return true;
  }
  return false;
}

function isLoggedIn() {
  return sessionStorage.getItem(SESSION_KEY) === "1";
}

function logout() {
  sessionStorage.removeItem(SESSION_KEY);
  window.location.href = "index.html";
}

function requireAuth() {
  if (!isLoggedIn()) {
    window.location.href = "index.html";
  }
}
