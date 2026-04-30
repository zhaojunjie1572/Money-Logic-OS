// ==========================================
// Utilities
// ==========================================

export const $ = (id) => document.getElementById(id);

export function debounce(fn, delay = 300) {
  let timer = null;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}

export function safeJsonParse(str, fallback = {}) {
  try {
    return JSON.parse(str);
  } catch (_) {
    return fallback;
  }
}

export function escapeHtml(text) {
  return String(text || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function listMarkup(items) {
  if (!items?.length) return "<p class='empty'>暂无</p>";
  return `<ul>${items.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>`;
}

export function scoreLabel(score) {
  if (score >= 82) return "强匹配";
  if (score >= 68) return "可优先验证";
  if (score >= 55) return "可尝试";
  return "先补条件";
}

export function setText(id, value) {
  const el = $(id);
  if (el) el.textContent = value || "";
}

// ==========================================
// Toast Notification
// ==========================================

let toastTimer = null;

export function showToast(message, type = "default") {
  const toast = $("toast");
  if (!toast) return;
  toast.textContent = message;
  toast.className = `toast ${type}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 3000);
  toast.classList.add("show");
}