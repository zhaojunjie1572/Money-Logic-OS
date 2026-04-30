# Money Logic OS MVP

本项目是一个本地可运行的赚钱逻辑工作流应用原型。

## 使用方式
1. 直接双击 `index.html` 即可打开。
2. 或在目录执行：
   - `python -m http.server 8080`
   - 浏览器访问 `http://localhost:8080`

## 功能
- 案例输入并生成赚钱逻辑
- 个人画像录入并匹配可插入节点
- 自动生成 30/60/90 天执行计划
- 工作流看板管理
- 一键导出当前方案为 JSON
- 支持接入大模型 API（AI优先，失败自动回退规则）

## 说明
- 当前版本为规则驱动 MVP，适合验证流程。
- 可在页面顶部填写 `API Base URL / API Key / Model` 开启 AI 生成。
- 数据保存在浏览器 `localStorage`。
