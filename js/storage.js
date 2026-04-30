// ==========================================
// Storage Manager - Data Persistence Layer
// ==========================================

const LS_KEY = "money_logic_os_v4";
const BACKUP_KEY = "money_logic_os_backup";
const BACKUP_COUNT = 5; // Keep last 5 backups

// ==========================================
// Basic Operations
// ==========================================

export function saveToStorage(key, data) {
  try {
    localStorage.setItem(key, JSON.stringify(data));
    return true;
  } catch (e) {
    console.error("Save to storage failed:", e);
    return false;
  }
}

export function loadFromStorage(key, fallback = null) {
  try {
    const data = localStorage.getItem(key);
    return data ? JSON.parse(data) : fallback;
  } catch (e) {
    console.error("Load from storage failed:", e);
    return fallback;
  }
}

// ==========================================
// Versioned Backup System
// ==========================================

export function createBackup(state) {
  try {
    const backups = loadBackups();
    const backup = {
      timestamp: Date.now(),
      date: new Date().toLocaleString("zh-CN"),
      version: "1.0",
      state: state
    };

    backups.unshift(backup); // Add to front
    if (backups.length > BACKUP_COUNT) {
      backups.pop(); // Remove oldest
    }

    localStorage.setItem(BACKUP_KEY, JSON.stringify(backups));
    return true;
  } catch (e) {
    console.error("Create backup failed:", e);
    return false;
  }
}

export function loadBackups() {
  try {
    const data = localStorage.getItem(BACKUP_KEY);
    return data ? JSON.parse(data) : [];
  } catch (e) {
    return [];
  }
}

export function restoreBackup(backupIndex) {
  const backups = loadBackups();
  if (backupIndex >= 0 && backupIndex < backups.length) {
    return backups[backupIndex].state;
  }
  return null;
}

export function clearBackups() {
  localStorage.removeItem(BACKUP_KEY);
}

// ==========================================
// Auto-save Timer
// ==========================================

let autoSaveInterval = null;

export function startAutoSave(saveFn, intervalMs = 30000) { // 30 seconds default
  stopAutoSave();
  autoSaveInterval = setInterval(() => {
    saveFn();
  }, intervalMs);
  console.log(`Auto-save started (every ${intervalMs / 1000}s)`);
}

export function stopAutoSave() {
  if (autoSaveInterval) {
    clearInterval(autoSaveInterval);
    autoSaveInterval = null;
  }
}

// ==========================================
// Storage Info
// ==========================================

export function getStorageInfo() {
  try {
    const keys = Object.keys(localStorage).filter(k => k.startsWith("money_logic_os"));
    let totalSize = 0;
    const details = [];

    keys.forEach(key => {
      const data = localStorage.getItem(key);
      const size = new Blob([data]).size;
      totalSize += size;
      details.push({ key, size });
    });

    return {
      totalSize,
      totalSizeFormatted: formatBytes(totalSize),
      keys: details,
      quota: 5 * 1024 * 1024, // 5MB browser limit estimate
      usagePercent: Math.round((totalSize / (5 * 1024 * 1024)) * 100)
    };
  } catch (e) {
    return { error: e.message };
  }
}

function formatBytes(bytes) {
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
  return (bytes / (1024 * 1024)).toFixed(1) + " MB";
}

// ==========================================
// Export Formats
// ==========================================

export function exportAsJSON(state) {
  const data = JSON.stringify(state, null, 2);
  const blob = new Blob([data], { type: "application/json" });
  downloadBlob(blob, `money-logic-os-${Date.now()}.json`);
}

export function exportAsBackup(state) {
  const backup = {
    timestamp: Date.now(),
    date: new Date().toLocaleString("zh-CN"),
    version: "1.0",
    state
  };
  const data = JSON.stringify(backup, null, 2);
  const blob = new Blob([data], { type: "application/json" });
  downloadBlob(blob, `money-logic-backup-${Date.now()}.json`);
}

export function importFromFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = JSON.parse(e.target.result);
        // Handle both direct state and backup format
        const state = data.state || data;
        resolve(state);
      } catch (err) {
        reject(new Error("Invalid file format"));
      }
    };
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.readAsText(file);
  });
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export { LS_KEY };