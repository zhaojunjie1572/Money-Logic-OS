// ==========================================
// UI Rendering
// ==========================================

import { state } from "./state.js";
import { $, setText, escapeHtml, listMarkup } from "./utils.js";
import { getPreset } from "./api.js";

export function buildOverview() {
  const vars = state.variables;
  const varsText = [
    `市场阶段: ${vars.marketPhase === 'early' ? '早期' : vars.marketPhase === 'growth' ? '成长期' : '成熟期'}`,
    `竞争强度: ${vars.competitionLevel === 'low' ? '低' : vars.competitionLevel === 'mid' ? '中' : '高'}`,
    `现金流: ${vars.cashUrgency === 'low' ? '宽松' : vars.cashUrgency === 'mid' ? '适中' : '紧张'}`,
    `月度目标: ¥${vars.monthlyGoal.toLocaleString()}`
  ].join(" | ");

  setText("overviewVars", varsText);
}

export function updateApiUi() {
  const preset = getPreset(state.api.provider);
  if ($("apiBase")) $("apiBase").value = state.api.base || preset.base;
  if ($("apiModel")) $("apiModel").value = state.api.model || preset.model;
  if ($("apiHint")) $("apiHint").textContent = preset.hint;

  // Update API connection status pill
  const pill = $("apiPill");
  const isConnected = Boolean(state.api.base && state.api.key && state.api.model);
  if (pill) {
    pill.textContent = isConnected ? "已连接" : "未连接";
    pill.className = isConnected ? "badge badge-success" : "badge badge-muted";
  }
}

export function renderMatches() {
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

export function renderPlan() {
  const container = $("planContainer");
  if (!container) return;

  if (!state.plan) {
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

export function renderAll() {
  buildOverview();
  updateApiUi();
  renderMatches();
  renderPlan();

  const varState = state.variables.resourceAdvantage || state.variables.currentConstraint;
  setText("variableState", varState ? "已加入" : "待补充");
  $("variableState")?.classList?.toggle("badge-success", Boolean(varState));

  // Update result state
  const resultHasData = Boolean(state.logic || state.profile || state.matches.length);
  setText("resultState", resultHasData ? "已分析" : "待分析");
  $("resultState")?.classList?.toggle("badge-success", resultHasData);

  // Update plan state
  const planHasData = Boolean(state.plan);
  setText("planState", planHasData ? "已生成" : "待生成");
  $("planState")?.classList?.toggle("badge-success", planHasData);
}