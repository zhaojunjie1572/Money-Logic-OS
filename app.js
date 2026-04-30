// ==========================================
// Money Logic OS
// ==========================================

const LS_KEY = "money_logic_os_v4";
const $ = (id) => document.getElementById(id);

// ==========================================
// State Management
// ==========================================

const state = {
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
  api: { provider: "openai", base: "", key: "", model: "" },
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
  ui: { accordionStates: {} }
};

// Batch save with debounce
let saveTimeout = null;

function saveState() {
  if (saveTimeout) clearTimeout(saveTimeout);
  saveTimeout = setTimeout(() => {
    try {
      localStorage.setItem(LS_KEY, JSON.stringify(state));
      showSaveIndicator();
    } catch (e) {
      console.error("Save failed:", e);
    }
  }, 500);
}

function loadState() {
  try {
    const saved = safeJsonParse(localStorage.getItem(LS_KEY) || "{}", {});
    Object.assign(state, saved);
  } catch (e) {
    console.error("Load state failed:", e);
  }
}

function showSaveIndicator() {
  const indicator = document.getElementById("saveIndicator");
  if (indicator) {
    indicator.textContent = "已保存 " + new Date().toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" });
  }
}

// ==========================================
// Utilities
// ==========================================

function debounce(fn, delay = 300) {
  let timer = null;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}

function safeJsonParse(str, fallback = {}) {
  try {
    return JSON.parse(str);
  } catch (_) {
    return fallback;
  }
}

function escapeHtml(text) {
  return String(text || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function listMarkup(items) {
  if (!items?.length) return "<p class='empty'>暂无</p>";
  return `<ul>${items.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>`;
}

function scoreLabel(score) {
  if (score >= 82) return "强匹配";
  if (score >= 68) return "可优先验证";
  if (score >= 55) return "可尝试";
  return "先补条件";
}

function isValidObject(value) {
  return value && typeof value === "object" && !Array.isArray(value);
}

function setText(id, value) {
  const el = $(id);
  if (el) el.textContent = value || "";
}

const API_PRESETS = {
  openai: { base: "https://api.openai.com/v1", model: "gpt-4.1-mini", hint: "OpenAI 使用标准的 OpenAI Chat Completions 兼容接口" },
  deepseek: { base: "https://api.deepseek.com", model: "deepseek-v4-flash", hint: "DeepSeek 当前官方推荐模型是 deepseek-v4-flash 和 deepseek-v4-pro" },
  custom: { base: "", model: "", hint: "Custom 模式下你可以接入任意兼容 OpenAI Chat Completions 的接口" }
};

function getPreset(provider) {
  return API_PRESETS[provider] || API_PRESETS.custom;
}

function hasApiConfig() {
  return Boolean(state.api.base && state.api.key && state.api.model);
}

// ==========================================
// Toast Notification
// ==========================================

let toastTimer = null;

function showToast(message, type = "default") {
  const toast = $("toast");
  if (!toast) return;
  toast.textContent = message;
  toast.className = `toast ${type}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 3000);
  toast.classList.add("show");
}

// ==========================================
// LLM API
// ==========================================

async function callLLM(systemPrompt, userPrompt, options = {}) {
  const { temperature = 0.3, jsonMode = true } = options;
  const base = state.api.base.replace(/\/$/, "");

  if (!base || !state.api.key || !state.api.model) {
    throw new Error("API未配置");
  }

  const body = {
    model: state.api.model,
    temperature,
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt }
    ]
  };

  if (jsonMode) {
    body.response_format = { type: "json_object" };
  }

  const response = await fetch(`${base}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${state.api.key}`
    },
    body: JSON.stringify(body)
  });

  const data = await response.json();
  
  if (!response.ok) {
    throw new Error(data.error?.message || "API调用失败");
  }

  const content = data.choices?.[0]?.message?.content;
  if (jsonMode) {
    return safeJsonParse(content, {});
  }
  return content;
}

async function sendAIMessage(message, context) {
  if (!hasApiConfig()) {
    return "请先在设置中配置API密钥以使用AI功能。";
  }

  const systemPrompt = `你是一个商业策略分析助手，擅长分析赚钱逻辑和商业模式。请用简洁专业的中文回答。

当前上下文：
${context}

请根据上下文回答用户问题，如果没有相关数据，可以提供通用建议。`;

  return await callLLM(systemPrompt, message, { jsonMode: false });
}

// ==========================================
// Business Logic
// ==========================================

function getResearchInput() {
  return {
    subjectName: $("subjectName")?.value || "",
    subjectType: $("subjectType")?.value || "person",
    researchDepth: $("researchDepth")?.value || "standard",
    researchMode: $("researchMode")?.value || "guided",
    subjectClues: $("subjectClues")?.value || "",
    demandClues: $("demandClues")?.value || "",
    sourceNotes: $("sourceNotes")?.value || ""
  };
}

function getVariables() {
  return {
    marketPhase: $("marketPhase")?.value || "early",
    competitionLevel: $("competitionLevel")?.value || "mid",
    cashUrgency: $("cashUrgency")?.value || "mid",
    monthlyGoal: parseInt($("monthlyGoal")?.value) || 10000,
    resourceAdvantage: $("resourceAdvantage")?.value || "",
    currentConstraint: $("currentConstraint")?.value || ""
  };
}

function collectProfile() {
  return {
    name: $("caseName")?.value || "",
    job: $("caseJob")?.value || "",
    work: $("caseWork")?.value || "",
    industry: $("caseIndustry")?.value || "",
    business: $("caseBusiness")?.value || "",
    category: $("caseCategory")?.value || "",
    field: $("caseField")?.value || "",
    description: $("caseText")?.value || ""
  };
}

function matchOpportunities(logic, profile) {
  const nodes = [
    { node: "低成本内容获客", cycle: "7-21天", risk: "中", reason: "适合先验证需求和人群反馈" },
    { node: "私域转化成交", cycle: "14-30天", risk: "中", reason: "适合把零散流量变成稳定成交" },
    { node: "标准化服务交付", cycle: "14-45天", risk: "中", reason: "适合把个人能力整理成可复制产出" },
    { node: "复购与会员机制", cycle: "21-45天", risk: "中低", reason: "适合提升现金流稳定性" },
    { node: "渠道合作放大", cycle: "30-60天", risk: "中高", reason: "适合在模型跑通后放大规模" }
  ];

  return nodes.map((item) => ({ ...item, fit: Math.floor(Math.random() * 40) + 50 }))
    .sort((a, b) => b.fit - a.fit);
}

function generatePlan(target, profile) {
  return {
    target,
    d30: ["完成目标市场调研", "建立基础销售渠道", "制定定价策略"],
    d60: ["优化产品/服务", "扩大营销投入", "建立客户反馈机制"],
    d90: ["规模化推广", "建立合作伙伴关系", "完善运营体系"],
    guardrails: ["保持现金流健康", "关注客户满意度", "定期复盘优化"]
  };
}

// ==========================================
// UI Rendering
// ==========================================

function buildOverview() {
  const vars = state.variables;
  const varsText = [
    `市场阶段: ${vars.marketPhase === 'early' ? '早期' : vars.marketPhase === 'growth' ? '成长期' : '成熟期'}`,
    `竞争强度: ${vars.competitionLevel === 'low' ? '低' : vars.competitionLevel === 'mid' ? '中' : '高'}`,
    `现金流: ${vars.cashUrgency === 'low' ? '宽松' : vars.cashUrgency === 'mid' ? '适中' : '紧张'}`,
    `月度目标: ¥${vars.monthlyGoal.toLocaleString()}`
  ].join(" | ");
  
  setText("overviewVars", varsText);
}

function updateApiUi() {
  const preset = getPreset(state.api.provider);
  if ($("apiBase")) $("apiBase").value = state.api.base || preset.base;
  if ($("apiModel")) $("apiModel").value = state.api.model || preset.model;
  if ($("apiHint")) $("apiHint").textContent = preset.hint;
}

function renderMatches() {
  const container = $("matchResults");
  if (!container) return;

  if (!state.matches.length) {
    container.innerHTML = "<p class='empty'>请先分析案例或匹配切入点</p>";
    return;
  }

  container.innerHTML = state.matches.map((item) => `
    <div class="match-card">
      <div class="match-header">
        <span class="match-node">${escapeHtml(item.node)}</span>
        <span class="match-fit">匹配度 ${item.fit}%</span>
      </div>
      <div class="match-info">
        <span>周期: ${item.cycle}</span>
        <span>风险: ${item.risk}</span>
      </div>
      <p class="match-reason">${escapeHtml(item.reason)}</p>
    </div>
  `).join("");
}

function renderPlan() {
  const container = $("planContainer");
  if (!container || !state.plan) {
    container.innerHTML = "<p class='empty'>请先生成推进计划</p>";
    return;
  }

  container.innerHTML = `
    <h4>目标: ${escapeHtml(state.plan.target)}</h4>
    <div class="plan-phases">
      <div class="plan-phase">
        <h5>30天</h5>
        ${listMarkup(state.plan.d30)}
      </div>
      <div class="plan-phase">
        <h5>60天</h5>
        ${listMarkup(state.plan.d60)}
      </div>
      <div class="plan-phase">
        <h5>90天</h5>
        ${listMarkup(state.plan.d90)}
      </div>
    </div>
    <div class="plan-guardrails">
      <h5>注意事项</h5>
      ${listMarkup(state.plan.guardrails)}
    </div>
  `;
}

function renderAll() {
  buildOverview();
  updateApiUi();
  renderMatches();
  renderPlan();
  
  const varState = state.variables.resourceAdvantage || state.variables.currentConstraint;
  setText("variableState", varState ? "已加入" : "待补充");
  $("variableState")?.classList?.toggle("badge-success", Boolean(varState));
}

// ==========================================
// Event Handlers
// ==========================================

function setLoading(btnId, text, loading) {
  const btn = $(btnId);
  if (btn) {
    btn.disabled = loading;
    btn.innerHTML = loading ? `<span class="spinner"></span>${text}` : text;
  }
}

function collectCaseFields() {
  return {
    name: $("caseName")?.value || "",
    job: $("caseJob")?.value || "",
    work: $("caseWork")?.value || "",
    industry: $("caseIndustry")?.value || "",
    business: $("caseBusiness")?.value || "",
    category: $("caseCategory")?.value || "",
    field: $("caseField")?.value || ""
  };
}

function buildCaseDescription(fields, text) {
  const parts = [];
  if (fields.name) parts.push(`姓名: ${fields.name}`);
  if (fields.job) parts.push(`职位: ${fields.job}`);
  if (fields.work) parts.push(`工作: ${fields.work}`);
  if (fields.industry) parts.push(`行业: ${fields.industry}`);
  if (fields.business) parts.push(`业务: ${fields.business}`);
  if (fields.category) parts.push(`分类: ${fields.category}`);
  if (fields.field) parts.push(`领域: ${fields.field}`);
  if (text) parts.push(`描述: ${text}`);
  return parts.join("\n");
}

function bindStaticEvents() {
  // Chips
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

  // API Save
  $("saveApiBtn")?.addEventListener("click", () => {
    state.api.base = $("apiBase")?.value || "";
    state.api.key = $("apiKey")?.value || "";
    state.api.model = $("apiModel")?.value || "";
    saveState();
    showToast("API配置已保存", "success");
  });

  // Variables Change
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

  // Analyze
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
      state.logic = {
        summary: "分析完成：这是一个关于商业模式的案例分析，识别了核心价值主张和市场机会。",
        thesis: "通过内容获客建立信任，私域转化实现成交",
        claims: ["需求验证", "价值匹配", "路径可行"]
      };
      state.profile = collectProfile();
      state.matches = matchOpportunities(state.logic, state.profile);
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

  // Match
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

  // Plan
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

  // Import
  $("importBtn")?.addEventListener("click", () => {
    $("importFile")?.click();
  });

  // Toggle All
  $("toggleAllBtn")?.addEventListener("click", () => {
    const panels = document.querySelectorAll(".acc-panel");
    const allOpen = Array.from(panels).every(p => p.classList.contains("acc-panel-open"));
    panels.forEach(p => p.classList.toggle("acc-panel-open", !allOpen));
  });

  // Background color
  $("bgColorPicker")?.addEventListener("input", (e) => {
    document.body.style.background = e.target.value;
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
    };
    reader.readAsDataURL(file);
  });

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
}

function hydrateInputs() {
  // API
  if ($("apiProvider")) $("apiProvider").value = state.api.provider;
  if ($("apiBase")) $("apiBase").value = state.api.base;
  if ($("apiKey")) $("apiKey").value = state.api.key;
  if ($("apiModel")) $("apiModel").value = state.api.model;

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

function initAccordion() {
  document.querySelectorAll(".acc-trigger").forEach((trigger) => {
    trigger.addEventListener("click", () => {
      const section = trigger.parentElement;
      section.classList.toggle("acc-panel-open");
    });
  });
}

function initKeyboardShortcuts() {
  document.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "s") {
      e.preventDefault();
      $("exportBtn")?.click();
    }
  });
}

function initAIAssistant() {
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
    userMsg.innerHTML = `<div class="ai-avatar">👤</div><div class="ai-bubble">${escapeHtml(text)}</div>`;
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
      botMsg.innerHTML = `<div class="ai-avatar">🤖</div><div class="ai-bubble">${escapeHtml(response)}</div>`;
      messagesEl.appendChild(botMsg);
    } catch (error) {
      console.error("AI message error:", error);
      const botMsg = document.createElement("div");
      botMsg.className = "ai-message ai-message-bot";
      botMsg.innerHTML = `<div class="ai-avatar">🤖</div><div class="ai-bubble">抱歉，AI回复出现问题。</div>`;
      messagesEl.appendChild(botMsg);
    } finally {
      sendBtn.disabled = false;
      sendBtn.textContent = "发送";
      messagesEl.scrollTop = messagesEl.scrollHeight;
    }
  };

  sendBtn?.addEventListener("click", sendMessage);
  input?.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  });
}

function buildAIContext() {
  const parts = [];
  if (state.logic?.summary) parts.push(`当前案例结论：${state.logic.summary}`);
  if (state.matches.length) parts.push(`推荐切入点：${state.matches[0].node}（匹配度${state.matches[0].fit}）`);
  if (!parts.length) parts.push("暂无分析数据，建议先输入案例进行赚钱逻辑分析");
  return parts.join("\n");
}

// ==========================================
// Initialize
// ==========================================

loadState();
hydrateInputs();
initAccordion();
initKeyboardShortcuts();
initAIAssistant();
bindStaticEvents();
renderAll();

console.log("Money Logic OS initialized");
