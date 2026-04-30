// ==========================================
// Event Handlers
// ==========================================

import { state, saveState, backupState } from "./state.js";
import { $, debounce, escapeHtml, showToast } from "./utils.js";
import { getPreset, sendAIMessage, fetchModelList } from "./api.js";
import { getVariables, collectProfile, collectCaseFields, buildCaseDescription, matchOpportunities, generatePlan, buildAIContext } from "./logic.js";
import { renderAll, renderPlan, updateApiUi } from "./ui.js";
import { createBackup, loadBackups, restoreBackup, exportAsJSON, exportAsBackup, importFromFile, getStorageInfo } from "./storage.js";

// ==========================================
// Initialization
// ==========================================

export function initErrorBoundary() {
  window.addEventListener("error", (e) => {
    console.error("Global error:", e.error);
    showToast("发生错误: " + e.message, "error");
  });
}

export function initAccordion() {
  document.querySelectorAll(".acc-trigger").forEach((trigger) => {
    trigger.addEventListener("click", () => {
      const section = trigger.parentElement;
      section.classList.toggle("acc-panel-open");
    });
  });
}

export function initKeyboardShortcuts() {
  document.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "s") {
      e.preventDefault();
      $("exportBtn")?.click();
    }
  });
}

export function initAIAssistant() {
  const toggle = $("aiToggle");
  const closeBtn = $("aiClose");
  const input = $("aiInput");
  const sendBtn = $("aiSendBtn");

  if (!toggle || !closeBtn) return;

  toggle.addEventListener("click", () => {
    $("aiAssistant")?.classList.toggle("collapsed");
  });

  closeBtn.addEventListener("click", () => {
    $("aiAssistant")?.classList.add("collapsed");
  });

  const sendMessage = async () => {
    const text = input?.value.trim();
    if (!text) return;

    const messagesEl = $("aiMessages");
    if (!messagesEl) return;

    const userMsg = document.createElement("div");
    userMsg.className = "ai-message ai-message-user";
    userMsg.innerHTML = `<div class="ai-avatar">👤</div><div class="ai-bubble">${escapeHtml(text)}</div><button class="ai-delete" title="删除">×</button>`;
    messagesEl.appendChild(userMsg);

    input.value = "";
    sendBtn.disabled = true;
    sendBtn.textContent = "思考中...";
    messagesEl.scrollTop = messagesEl.scrollHeight;

    const context = buildAIContext();

    try {
      const response = await sendAIMessage(text, context);
      const botMsg = document.createElement("div");
      botMsg.className = "ai-message ai-message-bot";
      botMsg.innerHTML = `<div class="ai-avatar">🤖</div><div class="ai-bubble">${escapeHtml(response)}</div><button class="ai-delete" title="删除">×</button>`;
      messagesEl.appendChild(botMsg);
    } catch (error) {
      console.error("AI message error:", error);
      const botMsg = document.createElement("div");
      botMsg.className = "ai-message ai-message-bot";
      botMsg.innerHTML = `<div class="ai-avatar">🤖</div><div class="ai-bubble">抱歉，AI回复出现问题。</div><button class="ai-delete" title="删除">×</button>`;
      messagesEl.appendChild(botMsg);
    } finally {
      sendBtn.disabled = false;
      sendBtn.textContent = "发送";
      messagesEl.scrollTop = messagesEl.scrollHeight;
    }
  };

  // Delete message handler (event delegation)
  $("aiMessages")?.addEventListener("click", (e) => {
    if (e.target.classList.contains("ai-delete")) {
      e.target.closest(".ai-message")?.remove();
    }
  });

  sendBtn?.addEventListener("click", sendMessage);
  input?.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  });
}

// ==========================================
// Dev Console
// ==========================================

const devLogEntries = [];

export function initDevConsole() {
  const toggle = $("devToggle");
  const closeBtn = $("devClose");
  if (!toggle || !closeBtn) return;

  toggle.addEventListener("click", () => {
    $("devConsole")?.classList.toggle("collapsed");
    if (!$("devConsole")?.classList.contains("collapsed")) {
      updateModuleList();
      switchTab("modules");
    }
  });

  closeBtn.addEventListener("click", () => {
    $("devConsole")?.classList.add("collapsed");
  });

  // Tab switching
  document.querySelectorAll(".dev-tab").forEach(tab => {
    tab.addEventListener("click", () => {
      const tabName = tab.dataset.tab;
      switchTab(tabName);
    });
  });

  // Section selector
  $("devSectionSelect")?.addEventListener("change", (e) => {
    const section = e.target.value;
    loadSectionToEditor(section);
  });

  $("devApply")?.addEventListener("click", () => {
    try {
      const section = $("devSectionSelect")?.value;
      const edited = JSON.parse($("devEditor").value);
      if (section === "all") {
        Object.assign(state, edited);
      } else {
        state[section] = edited;
      }
      saveState();
      hydrateInputs();
      renderAll();
      log(`已应用更改: ${section}`);
      showToast("数据已更新", "success");
    } catch (e) {
      log("JSON 解析错误: " + e.message);
      showToast("格式错误: " + e.message, "error");
    }
  });

  $("devReset")?.addEventListener("click", () => {
    const section = $("devSectionSelect")?.value || "all";
    loadSectionToEditor(section);
    log("编辑器已重置");
  });

  // Action buttons
  $("devAnalyzeBtn")?.addEventListener("click", () => {
    $("analyzeBtn")?.click();
    log("触发分析");
  });
  $("devMatchBtn")?.addEventListener("click", () => {
    $("matchBtn")?.click();
    log("触发匹配");
  });
  $("devPlanBtn")?.addEventListener("click", () => {
    $("planBtn")?.click();
    log("触发计划");
  });
  $("devSaveBtn")?.addEventListener("click", () => {
    saveState();
    log("数据已保存");
    showToast("数据已保存", "success");
  });
  $("devClearBtn")?.addEventListener("click", () => {
    if (confirm("确定清空所有状态数据？")) {
      localStorage.clear();
      location.reload();
    }
  });
  $("devReloadBtn")?.addEventListener("click", () => {
    location.reload();
  });
}

function switchTab(tabName) {
  document.querySelectorAll(".dev-tab").forEach(t => t.classList.remove("active"));
  document.querySelectorAll(".dev-tab-content").forEach(c => c.style.display = "none");
  const tab = document.querySelector(`.dev-tab[data-tab="${tabName}"]`);
  const content = document.getElementById(`tab-${tabName}`);
  if (tab) tab.classList.add("active");
  if (content) content.style.display = "block";

  if (tabName === "modules") updateModuleList();
  if (tabName === "editor") loadSectionToEditor($("devSectionSelect")?.value || "all");
  if (tabName === "log") renderLog();
}

function loadSectionToEditor(section) {
  const editor = $("devEditor");
  if (!editor) return;

  if (section === "all") {
    editor.value = JSON.stringify(state, null, 2);
  } else {
    editor.value = JSON.stringify(state[section] || {}, null, 2);
  }
}

export function updateModuleList() {
  const container = $("moduleList");
  if (!container) return;

  const modules = [
    { name: "研究入口", key: "research", hasData: Boolean(state.research?.subjectName) },
    { name: "案例分析", key: "case", hasData: Boolean(state.profile?.name || state.logic) },
    { name: "分析结果", key: "logic", hasData: Boolean(state.logic) },
    { name: "环境约束", key: "variables", hasData: Boolean(state.variables.resourceAdvantage || state.variables.currentConstraint) },
    { name: "目标牵引", key: "targeting", hasData: Boolean(state.targeting?.targetAudience) },
    { name: "行动规则", key: "order", hasData: Boolean(state.order?.orderGuide) },
    { name: "推进计划", key: "plan", hasData: Boolean(state.plan) },
    { name: "任务看板", key: "tasks", hasData: state.tasks.length > 0 },
    { name: "AI配置", key: "api", hasData: Boolean(state.api.key) }
  ];

  container.innerHTML = modules.map(m => `
    <div class="module-item" data-key="${m.key}">
      <span>${m.name}</span>
      <span class="module-badge ${m.hasData ? 'active' : 'inactive'}">${m.hasData ? '已填充' : '空'}</span>
    </div>
  `).join("");

  // Click to edit
  container.querySelectorAll(".module-item").forEach(item => {
    item.addEventListener("click", () => {
      const key = item.dataset.key;
      $("devSectionSelect").value = key;
      loadSectionToEditor(key);
      switchTab("editor");
    });
  });
}

export function log(message) {
  const time = new Date().toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
  devLogEntries.unshift({ time, message });
  if (devLogEntries.length > 100) devLogEntries.pop();
  renderLog();
}

function renderLog() {
  const logEl = $("devLog");
  if (logEl) {
    logEl.innerHTML = devLogEntries.map(e => `<div class="log-entry"><span class="log-time">${e.time}</span>${escapeHtml(e.message)}</div>`).join("");
  }
}

// ==========================================
// Input Hydration
// ==========================================

export function hydrateInputs() {
  // API
  if ($("apiProvider")) $("apiProvider").value = state.api.provider;
  if ($("apiBase")) $("apiBase").value = state.api.base;
  if ($("apiKey")) $("apiKey").value = state.api.key;
  if ($("apiModel")) $("apiModel").value = state.api.model;
  // Skills
  if ($("skill-websearch")) $("skill-websearch").checked = state.api.skills?.includes("websearch");
  if ($("skill-analysis")) $("skill-analysis").checked = state.api.skills?.includes("analysis");
  if ($("skill-research")) $("skill-research").checked = state.api.skills?.includes("research");

  // Variables
  if ($("marketPhase")) $("marketPhase").value = state.variables.marketPhase;
  if ($("competitionLevel")) $("competitionLevel").value = state.variables.competitionLevel;
  if ($("cashUrgency")) $("cashUrgency").value = state.variables.cashUrgency;
  if ($("monthlyGoal")) $("monthlyGoal").value = state.variables.monthlyGoal;
  if ($("resourceAdvantage")) $("resourceAdvantage").value = state.variables.resourceAdvantage;
  if ($("currentConstraint")) $("currentConstraint").value = state.variables.currentConstraint;

  // Case
  if ($("caseName")) $("caseName").value = state.profile?.name || "";
  if ($("caseJob")) $("caseJob").value = state.profile?.job || "";
  if ($("caseWork")) $("caseWork").value = state.profile?.work || "";
  if ($("caseIndustry")) $("caseIndustry").value = state.profile?.industry || "";
  if ($("caseBusiness")) $("caseBusiness").value = state.profile?.business || "";
  if ($("caseCategory")) $("caseCategory").value = state.profile?.category || "";
  if ($("caseField")) $("caseField").value = state.profile?.field || "";
  if ($("caseText")) $("caseText").value = state.profile?.description || "";
}

// ==========================================
// Static Event Binding
// ==========================================

export function bindStaticEvents() {
  // Chips - template shortcuts
  document.querySelectorAll(".chip").forEach((button) => {
    button.addEventListener("click", () => {
      const caseText = $("caseText");
      if (caseText) caseText.value = button.dataset.template || "";
    });
  });

  // API Provider Change
  $("apiProvider")?.addEventListener("change", (e) => {
    const preset = getPreset(e.target.value);
    state.api.provider = e.target.value;
    if ($("apiBase")) $("apiBase").value = preset.base;
    if ($("apiModel")) $("apiModel").value = preset.model;
    if ($("apiHint")) $("apiHint").textContent = preset.hint;
    saveState();
  });

  // Variables Change - debounced auto-save
  ["marketPhase", "competitionLevel", "cashUrgency", "monthlyGoal", "resourceAdvantage", "currentConstraint"].forEach(id => {
    const el = $(id);
    if (el) {
      el.addEventListener("input", debounce(() => {
        state.variables = getVariables();
        saveState();
        renderAll();
      }));
    }
  });

  // Toggle All
  $("toggleAllBtn")?.addEventListener("click", () => {
    const panels = document.querySelectorAll(".acc-panel");
    const allOpen = Array.from(panels).every(p => p.classList.contains("acc-panel-open"));
    panels.forEach(p => p.classList.toggle("acc-panel-open", !allOpen));
  });

  // Background color
  $("bgColorPicker")?.addEventListener("input", (e) => {
    document.body.style.backgroundColor = e.target.value;
    state.ui.backgroundColor = e.target.value;
    saveState();
  });
  $("setBgColorBtn")?.addEventListener("click", () => {
    $("bgColorPicker")?.click();
  });

  // Background image
  $("setBgImageBtn")?.addEventListener("click", () => {
    $("bgImageInput")?.click();
  });
  $("bgImageInput")?.addEventListener("change", (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      document.body.style.backgroundImage = `url(${ev.target.result})`;
      document.body.style.backgroundRepeat = "no-repeat";
      document.body.style.backgroundSize = "cover";
      document.body.style.backgroundPosition = "center";
      document.body.style.backgroundAttachment = "fixed";
      state.ui.backgroundImage = ev.target.result;
      saveState();
    };
    reader.readAsDataURL(file);
  });

  // Import file trigger
  $("importBtn")?.addEventListener("click", () => {
    $("importFile")?.click();
  });

  // Model select change
  $("apiModelSelect")?.addEventListener("change", (e) => {
    if (e.target.value) {
      $("apiModel").value = e.target.value;
    }
  });

  // Data Manager Dropdown toggle
  $("dataManagerBtn")?.addEventListener("click", (e) => {
    e.stopPropagation();
    $("dataDropdown")?.classList.toggle("show");
  });
  document.addEventListener("click", () => {
    $("dataDropdown")?.classList.remove("show");
  });
}

// ==========================================
// Async Event Handlers
// ==========================================

function setLoading(btnId, text, loading) {
  const btn = $(btnId);
  if (btn) {
    btn.disabled = loading;
    btn.innerHTML = loading ? `<span class="spinner"></span>${text}` : text;
  }
}

export function bindAsyncEvents() {
  // Fetch Models
  $("fetchModelsBtn")?.addEventListener("click", async () => {
    const btn = $("fetchModelsBtn");
    const select = $("apiModelSelect");
    if (!btn || !select) return;

    btn.disabled = true;
    btn.textContent = "加载中...";

    try {
      const models = await fetchModelList(state.api.provider);
      select.innerHTML = '<option value="">选择模型</option>';
      models.forEach(m => {
        const opt = document.createElement("option");
        opt.value = m;
        opt.textContent = m;
        select.appendChild(opt);
      });
      if (models.length) showToast(`已加载 ${models.length} 个模型`, "success");
      else showToast("未找到模型", "error");
    } catch (e) {
      showToast("拉取失败: " + e.message, "error");
    } finally {
      btn.disabled = false;
      btn.textContent = "拉取模型";
    }
  });

  // API Save
  $("saveApiBtn")?.addEventListener("click", () => {
    state.api.base = $("apiBase")?.value || "";
    state.api.key = $("apiKey")?.value || "";
    state.api.model = $("apiModel")?.value || "";
    // Save skills
    state.api.skills = [];
    if ($("skill-websearch")?.checked) state.api.skills.push("websearch");
    if ($("skill-analysis")?.checked) state.api.skills.push("analysis");
    if ($("skill-research")?.checked) state.api.skills.push("research");
    saveState();
    updateApiUi();
    showToast("API配置已保存", "success");
  });

  // Clear API
  $("clearApiBtn")?.addEventListener("click", () => {
    state.api = { provider: "openai", base: "", key: "", model: "", skills: [] };
    saveState();
    hydrateInputs();
    updateApiUi();
    showToast("API配置已清空", "success");
  });

  // Analyze - triggers workflow
  $("analyzeBtn")?.addEventListener("click", async () => {
    const text = $("caseText")?.value.trim() || "";
    const fields = collectCaseFields();
    const fullText = buildCaseDescription(fields, text);

    if (!text && !fields.name && !fields.job && !fields.work && !fields.industry && !fields.business) {
      showToast("请输入案例内容或填写分析对象信息", "error");
      return;
    }

    setLoading("analyzeBtn", "分析中...", true);

    try {
      const { logic, profile, matches } = runAnalysisWorkflow(text, fields);
      state.logic = logic;
      state.profile = profile;
      state.matches = matches;
    } catch (error) {
      console.error("Analyze error:", error);
      showToast("分析失败: " + error.message, "error");
    } finally {
      setLoading("analyzeBtn", "分析赚钱逻辑", false);
    }

    saveState();
    renderAll();
    showToast("分析完成", "success");
  });

  // Match - recalculate opportunities
  $("matchBtn")?.addEventListener("click", () => {
    if (!state.logic) {
      showToast("请先分析案例", "error");
      return;
    }

    state.matches = matchOpportunities(state.logic, state.profile);
    saveState();
    renderAll();
    showToast("切入点匹配完成", "success");
  });

  // Plan - generate action plan
  $("planBtn")?.addEventListener("click", () => {
    const target = state.matches[0]?.node || "优先节点";
    state.plan = generatePlan(target, state.profile);
    saveState();
    renderPlan();
    showToast("推进计划已生成", "success");
  });

  // Export
  $("exportBtn")?.addEventListener("click", () => {
    const data = JSON.stringify(state, null, 2);
    const blob = new Blob([data], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `money-logic-os-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("数据已导出", "success");
  });

  // Import file change
  $("importFile")?.addEventListener("change", (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const data = JSON.parse(event.target.result);
        Object.assign(state, data);
        saveState();
        hydrateInputs();
        renderAll();
        showToast("数据已导入", "success");
      } catch (error) {
        showToast("导入失败: " + error.message, "error");
      }
    };
    reader.readAsText(file);
  });

  // Data Manager operations
  $("createBackupBtn")?.addEventListener("click", () => {
    createBackup(state);
    $("dataDropdown")?.classList.remove("show");
    showToast("备份已创建", "success");
  });

  $("restoreBackupBtn")?.addEventListener("click", () => {
    const backups = loadBackups();
    if (!backups.length) {
      showToast("暂无备份", "error");
      return;
    }
    const latest = backups[0];
    if (confirm(`确定恢复备份？\n时间: ${latest.date}\n此操作将覆盖当前数据。`)) {
      const restoredState = restoreBackup(0);
      if (restoredState) {
        Object.assign(state, restoredState);
        saveState();
        hydrateInputs();
        renderAll();
        showToast("已恢复最新备份", "success");
      }
    }
    $("dataDropdown")?.classList.remove("show");
  });

  $("viewBackupsBtn")?.addEventListener("click", () => {
    const backups = loadBackups();
    if (!backups.length) {
      showToast("暂无备份记录", "error");
      return;
    }
    const info = backups.map((b, i) => `${i + 1}. ${b.date}`).join("\n");
    alert(`备份历史:\n${info}\n\n如需恢复，请在恢复备份中选择。`);
    $("dataDropdown")?.classList.remove("show");
  });

  $("exportFullBtn")?.addEventListener("click", () => {
    exportAsJSON(state);
    $("dataDropdown")?.classList.remove("show");
    showToast("数据已导出", "success");
  });

  $("importFullBtn")?.addEventListener("click", () => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".json";
    input.onchange = async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const importedState = await importFromFile(file);
        Object.assign(state, importedState);
        saveState();
        hydrateInputs();
        renderAll();
        showToast("数据已导入", "success");
      } catch (err) {
        showToast("导入失败: " + err.message, "error");
      }
    };
    input.click();
    $("dataDropdown")?.classList.remove("show");
  });
}

// Re-export for convenience
export { runAnalysisWorkflow } from "./logic.js";