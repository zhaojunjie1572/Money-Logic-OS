// ==========================================
// Money Logic OS - Main Application
// ==========================================

import { state, loadState, saveState } from "./state.js";
import { initErrorBoundary, initAccordion, initKeyboardShortcuts, initAIAssistant, initDevConsole, log, hydrateInputs, bindStaticEvents, bindAsyncEvents } from "./handlers.js";
import { renderAll } from "./ui.js";
import { startAutoSave, createBackup } from "./storage.js";

function applyBackground() {
  if (state.ui.backgroundColor) {
    document.body.style.backgroundColor = state.ui.backgroundColor;
  }
  if (state.ui.backgroundImage) {
    document.body.style.backgroundImage = `url(${state.ui.backgroundImage})`;
    document.body.style.backgroundRepeat = "no-repeat";
    document.body.style.backgroundSize = "cover";
    document.body.style.backgroundPosition = "center";
    document.body.style.backgroundAttachment = "fixed";
  }
}

// Initialize error boundary first
initErrorBoundary();

// Load saved state
loadState();

// Apply saved background
applyBackground();

// Create initial backup on first load
createBackup(state);

// Start auto-save (every 30 seconds)
startAutoSave(() => {
  saveState();
  createBackup(state);
}, 30000);

// Initialize dev console
initDevConsole();

// Hydrate inputs from state
hydrateInputs();

// Initialize UI components
initAccordion();
initKeyboardShortcuts();
initAIAssistant();

// Bind events
bindStaticEvents();
bindAsyncEvents();

// Initial render
renderAll();

log("应用已启动");
console.log("Money Logic OS initialized");