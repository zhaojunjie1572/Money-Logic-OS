// ==========================================
// State Management
// ==========================================

import { saveToStorage, loadFromStorage, createBackup, LS_KEY } from "./storage.js";

export const state = {
  logic: null,
  profile: null,
  matches: [],
  plan: null,
  tasks: [],
  strategyIdeas: [],
  selectedIdeaId: "",
  research: {
    subjectName: "",
    subjectType: "person",
    researchDepth: "standard",
    researchMode: "guided",
    subjectClues: "",
    demandClues: "",
    sourceNotes: "",
    questions: [],
    queries: [],
    sources: [],
    valueChain: [],
    summary: "",
    demandMap: [],
    evidence: [],
    confidence: "low"
  },
  api: { provider: "openai", base: "", key: "", model: "", skills: [] },
  variables: {
    marketPhase: "early",
    competitionLevel: "mid",
    cashUrgency: "mid",
    monthlyGoal: 10000,
    resourceAdvantage: "",
    currentConstraint: ""
  },
  order: {
    actionPrinciple: "truth",
    decisionOrder: "value",
    executionDiscipline: "focus",
    correctnessRule: "evidence",
    orderGuide: "",
    correctAction: "",
    wrongAction: ""
  },
  targeting: {
    targetAudience: "",
    northStarGoal: "",
    goalHorizon: "90",
    confidenceMode: "steady",
    audienceFocus: "",
    goalStatement: "",
    confidenceGuide: ""
  },
  ui: {
    accordionStates: {},
    backgroundImage: "",
    backgroundColor: "#f8fafc"
  }
};

// Batch save with debounce
let saveTimeout = null;

export function saveState() {
  if (saveTimeout) clearTimeout(saveTimeout);
  saveTimeout = setTimeout(() => {
    try {
      saveToStorage(LS_KEY, state);
      showSaveIndicator();
    } catch (e) {
      console.error("Save failed:", e);
    }
  }, 500);
}

export function loadState() {
  const saved = loadFromStorage(LS_KEY, {});
  if (saved && Object.keys(saved).length > 0) {
    Object.assign(state, saved);
  }
}

function showSaveIndicator() {
  const indicator = document.getElementById("saveIndicator");
  if (indicator) {
    const time = new Date().toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" });
    indicator.textContent = `已保存 ${time}`;
  }
}

// Auto backup on significant changes
export function backupState() {
  createBackup(state);
}

export { LS_KEY };