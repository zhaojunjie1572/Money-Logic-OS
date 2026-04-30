// ==========================================
// UI Rendering
// ==========================================

import { state } from "./state.js";
import { $, setText, escapeHtml, listMarkup } from "./utils.js";
import { getPreset } from "./api.js";

export function buildOverview() {
  const vars = state.variables;
  const varsText = [
    `市场阶段: ${vars.marketPhase === 'early' ? '早期' : vars.marketPhase === 'growth' ? '成长期' : vars.marketPhase === 'crowded' ? '成熟' : vars.marketPhase === 'local' ? '区域' : vars.marketPhase === 'niche' ? '细分' : '早期'}`,
    `竞争强度: ${vars.competitionLevel === 'low' ? '低' : vars.competitionLevel === 'mid' ? '中' : '高'}`,
    `现金流: ${vars.cashUrgency === 'low' ? '宽松' : vars.cashUrgency === 'mid' ? '适中' : '紧张'}`,
    `月度目标: ¥${vars.monthlyGoal.toLocaleString()}`
  ].join(" | ");

  setText("overviewVars", varsText);
  updateNextAction();
}

function updateNextAction() {
  const nextActionEl = $("nextAction");
  const approachEl = $("overviewApproach");
  if (!nextActionEl) return;

  let nextAction = "输入案例";
  let approach = "待分析";

  if (state.logic) {
    approach = state.matches[0]?.node || "已分析";
    if (state.variables.resourceAdvantage || state.variables.currentConstraint) {
      nextAction = "设定目标";
      if (state.targeting?.targetAudience) {
        nextAction = "配置AI";
        if (state.api.key) {
          nextAction = "生成计划";
          if (state.plan) {
            nextAction = "执行任务";
          }
        }
      }
    } else {
      nextAction = "补充环境约束";
    }
  }

  if (nextActionEl) nextActionEl.textContent = nextAction;
  if (approachEl) approachEl.textContent = approach;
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

function updateProgress() {
  const steps = [
    state.research?.subjectName,           // 1. 研究入口
    state.logic,                           // 2. 案例分析
    state.logic,                           // 3. 分析结果
    state.variables.resourceAdvantage || state.variables.currentConstraint, // 4. 环境约束
    state.targeting?.targetAudience,       // 5. 目标牵引
    state.order?.orderGuide,               // 6. 行动规则
    state.plan,                            // 7. 推进计划
    state.tasks.length > 0,                // 8. 任务看板
    state.api.key                          // 9. AI配置
  ];
  const completed = steps.filter(Boolean).length;
  const fill = $("progressFill");
  const text = $("progressText");
  if (fill) fill.style.width = `${(completed / steps.length) * 100}%`;
  if (text) text.textContent = `${completed}/${steps.length}`;
}

export function renderAll() {
  buildOverview();
  updateApiUi();
  renderMatches();
  renderPlan();
  updateProgress();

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