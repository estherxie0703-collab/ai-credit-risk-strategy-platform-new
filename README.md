# 智能信贷风控策略平台

一个模拟国内互联网消费金融公司的信贷审批、风控决策、策略实验与 AI 风险解释平台。

## 功能

- 风险驾驶舱：申请量、通过率、坏账预测率、平均风险分、人工审核率、风险分布与地区风险。
- 信贷审批中心：录入用户资料，计算 DTI、信用利用率、多头借贷、稳定性与欺诈风险，输出风险评分、PD、审批决策和 AI 中文解释。
- 风控策略实验室：调整 score cutoff、最大授信额度、DTI 阈值、多头借贷阈值，实时模拟通过率、坏账率、组合风险与预期收益。
- Mock 数据：自动生成 10,000 条信贷申请样本，包含长尾收入、风险分层和约 5%-15% 坏账分布。

## 技术栈

- Frontend: React, TailwindCSS, Recharts, lucide-react
- Backend: FastAPI
- Database: PostgreSQL
- AI: OpenAI API，可无 Key 运行本地中文解释兜底
- ML: rule-based + logistic regression 风格评分逻辑，包含 pandas/scikit-learn 依赖
- Deployment: Docker Compose

## 本地启动

后端：

```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
npm run dev
```

前端：

```bash
cd frontend
npm install
npm run dev
```

访问：

- 前端：http://localhost:5173
- 后端：http://localhost:8000
- API Docs：http://localhost:8000/docs

## OpenAI 配置

设置环境变量后，审批解释会调用 OpenAI API；未设置时使用本地规则解释。

```bash
export OPENAI_API_KEY="your_api_key"
export OPENAI_MODEL="gpt-4.1-mini"
```

## Docker 启动

```bash
docker compose up --build
```

## 数据库

数据库 schema 位于 `database/schema.sql`，包含：

- `users`
- `applications`
- `risk_rules`
- `strategy_configs`
- `model_outputs`

## Mock 数据

生成或刷新模拟数据：

```bash
python mock_data/generate_mock_data.py
```

输出文件：`mock_data/credit_applications.csv`
