// ==========================================
// API Layer
// ==========================================

import { state } from "./state.js";
import { safeJsonParse } from "./utils.js";

export const API_PRESETS = {
  openai: { base: "https://api.openai.com/v1", model: "gpt-4o-mini", hint: "OpenAI 标准接口" },
  deepseek: { base: "https://api.deepseek.com", model: "deepseek-v4-flash", hint: "DeepSeek 官方推荐 deepseek-v4-flash" },
  minimax: { base: "https://api.minimaxi.com/anthropic", model: "MiniMax-M2.7", hint: "MiniMax Anthropic 兼容接口，支持联网搜索" },
  custom: { base: "", model: "", hint: "Custom 可接入任意兼容接口" }
};

export function getPreset(provider) {
  return API_PRESETS[provider] || API_PRESETS.custom;
}

export function hasApiConfig() {
  return Boolean(state.api.base && state.api.key && state.api.model);
}

export async function callLLM(systemPrompt, userPrompt, options = {}) {
  const { temperature = 0.3, jsonMode = false } = options;
  const base = state.api.base.replace(/\/$/, "");

  if (!base || !state.api.key || !state.api.model) {
    throw new Error("API未配置");
  }

  const headers = {
    "Content-Type": "application/json",
    "Authorization": `Bearer ${state.api.key}`
  };

  let endpoint = "/chat/completions";
  let body = {
    model: state.api.model,
    temperature,
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt }
    ]
  };

  // MiniMax Anthropic API compatibility
  if (state.api.provider === "minimax") {
    endpoint = "/v1/messages";
    body = {
      model: state.api.model || "MiniMax-M2.7",
      max_tokens: 4096,
      temperature: temperature || 1.0,
      system: systemPrompt,
      messages: [{
        role: "user",
        content: [{
          type: "text",
          text: userPrompt
        }]
      }]
    };
  }

  // Enable web search skill for other providers
  if (state.api.skills?.includes("websearch") && state.api.provider !== "minimax") {
    body.messages = [
      { role: "system", content: systemPrompt + "\n\n[注意：已启用联网搜索功能，可实时获取最新信息回答用户问题]" },
      { role: "user", content: userPrompt }
    ];
  }

  if (jsonMode && state.api.provider !== "minimax") {
    body.response_format = { type: "json_object" };
  }

  const response = await fetch(`${base}${endpoint}`, {
    method: "POST",
    headers,
    body: JSON.stringify(body)
  });

  const data = await response.json();

  if (!response.ok) {
    const errorMsg = data.error?.message || data.type || "API调用失败";
    throw new Error(errorMsg);
  }

  // Handle MiniMax response format
  let content;
  if (state.api.provider === "minimax") {
    // MiniMax returns content as an array
    content = data.content?.[0]?.text || data.content?.[0]?.thinking || "";
  } else {
    content = data.choices?.[0]?.message?.content;
  }

  if (jsonMode && state.api.provider !== "minimax") {
    return safeJsonParse(content, {});
  }
  return content;
}

export async function sendAIMessage(message, context) {
  if (!hasApiConfig()) {
    return "请先在设置中配置API密钥以使用AI功能。";
  }

  const systemPrompt = `你是一个商业策略分析助手，擅长分析赚钱逻辑和商业模式。请用简洁专业的中文回答。

当前上下文：
${context}

请根据上下文回答用户问题，如果没有相关数据，可以提供通用建议。`;

  return await callLLM(systemPrompt, message, { jsonMode: false });
}

export async function fetchModelList(provider) {
  const base = state.api.base?.replace(/\/$/, "");
  if (!base || !state.api.key) return [];

  const models = {
    openai: ["gpt-4o", "gpt-4o-mini", "gpt-4.1-mini", "gpt-4.1", "gpt-4-turbo"],
    deepseek: ["deepseek-v4-flash", "deepseek-v4-pro", "deepseek-chat"],
    minimax: ["MiniMax-M2.7", "MiniMax-M2.7-highspeed", "MiniMax-M2.5", "MiniMax-M2.5-highspeed", "MiniMax-M2.1"],
    custom: []
  };

  if (provider !== "custom" && models[provider]) {
    return models[provider];
  }

  // For custom, try to fetch from /models endpoint
  try {
    const resp = await fetch(`${base}/models`, {
      headers: { "Authorization": `Bearer ${state.api.key}` }
    });
    if (resp.ok) {
      const data = await resp.json();
      return (data.data || []).map(m => m.id);
    }
  } catch (e) {
    console.error("Fetch models failed:", e);
  }
  return [];
}