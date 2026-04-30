// ==========================================
// Business Logic
// ==========================================

import { state } from "./state.js";
import { $ } from "./utils.js";

export function getResearchInput() {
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

export function getVariables() {
  return {
    marketPhase: $("marketPhase")?.value || "early",
    competitionLevel: $("competitionLevel")?.value || "mid",
    cashUrgency: $("cashUrgency")?.value || "mid",
    monthlyGoal: parseInt($("monthlyGoal")?.value) || 10000,
    resourceAdvantage: $("resourceAdvantage")?.value || "",
    currentConstraint: $("currentConstraint")?.value || ""
  };
}

export function collectProfile() {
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

export function collectCaseFields() {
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

export function buildCaseDescription(fields, text) {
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

export function matchOpportunities(logic, profile) {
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

export function generatePlan(target, profile) {
  return {
    target,
    d30: ["完成目标市场调研", "建立基础销售渠道", "制定定价策略"],
    d60: ["优化产品/服务", "扩大营销投入", "建立客户反馈机制"],
    d90: ["规模化推广", "建立合作伙伴关系", "完善运营体系"],
    guardrails: ["保持现金流健康", "关注客户满意度", "定期复盘优化"]
  };
}

export function buildAIContext() {
  const parts = [];
  if (state.logic?.summary) parts.push(`当前案例结论：${state.logic.summary}`);
  if (state.matches.length) parts.push(`推荐切入点：${state.matches[0].node}（匹配度${state.matches[0].fit}）`);
  if (!parts.length) parts.push("暂无分析数据，建议先输入案例进行赚钱逻辑分析");
  return parts.join("\n");
}

// Action pipeline: 输入 -> 分析 -> 匹配 -> 计划
export function runAnalysisWorkflow(text, fields) {
  const fullText = buildCaseDescription(fields, text);

  state.logic = {
    summary: "分析完成：这是一个关于商业模式的案例分析，识别了核心价值主张和市场机会。",
    thesis: "通过内容获客建立信任，私域转化实现成交",
    claims: ["需求验证", "价值匹配", "路径可行"]
  };
  state.profile = collectProfile();
  state.matches = matchOpportunities(state.logic, state.profile);

  return { logic: state.logic, profile: state.profile, matches: state.matches };
}