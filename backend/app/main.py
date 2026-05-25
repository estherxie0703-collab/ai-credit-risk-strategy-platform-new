from __future__ import annotations

import os

from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from openai import OpenAI
from pydantic import BaseModel, Field

from .data import dashboard_metrics, funnel_metrics, load_records
from .risk_engine import StrategyConfig, evaluate_application, local_risk_explanation, simulate_strategy

load_dotenv()

app = FastAPI(title="Risk Strategy Platform API", version="0.1.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class ApplicationRequest(BaseModel):
    age: int = Field(32, ge=18, le=70)
    gender: str = "男"
    education: str = "本科"
    marital_status: str = "未婚"
    monthly_income: int = Field(18000, ge=0)
    work_years: float = Field(3.5, ge=0)
    occupation: str = "互联网/科技"
    current_debt: int = Field(6500, ge=0)
    credit_utilization: float = Field(0.42, ge=0, le=1)
    delinquencies: int = Field(0, ge=0)
    loan_count_30d: int = Field(2, ge=0)
    device_risk: str = "低"
    phone_risk: str = "低"
    ip_risk: str = "低"


class StrategyRequest(BaseModel):
    score_cutoff: int = Field(700, ge=520, le=820)
    max_credit_limit: int = Field(80000, ge=5000, le=300000)
    dti_threshold: float = Field(0.4, ge=0.1, le=1.0)
    loan_count_threshold: int = Field(4, ge=0, le=12)


async def ai_explanation(payload: dict, result: dict) -> str:
    if not os.getenv("OPENAI_API_KEY"):
        return local_risk_explanation(payload, result)

    client = OpenAI()
    prompt = f"""
你是国内消费金融公司的资深风控策略专家。请基于以下申请信息与模型输出，用中文生成80-120字风险解释，包含风险原因、审批理由和建议。
申请信息：{payload}
模型输出：{result}
"""
    response = client.chat.completions.create(
        model=os.getenv("OPENAI_MODEL", "gpt-4.1-mini"),
        messages=[{"role": "user", "content": prompt}],
        temperature=0.2,
    )
    return response.choices[0].message.content or local_risk_explanation(payload, result)


@app.get("/api/health")
def health() -> dict:
    return {"status": "ok"}


@app.get("/api/dashboard")
def dashboard() -> dict:
    return dashboard_metrics()


@app.post("/api/evaluate")
async def evaluate(request: ApplicationRequest) -> dict:
    payload = request.model_dump()
    result = evaluate_application(payload)
    result["ai_explanation"] = await ai_explanation(payload, result)
    return result


@app.post("/api/strategy/simulate")
def strategy_simulation(request: StrategyRequest) -> dict:
    strategy = StrategyConfig(**request.model_dump())
    rows = load_records()[:3000]
    return simulate_strategy(rows, strategy)


@app.get("/api/samples")
def samples(limit: int = 20) -> dict:
    rows = load_records()[:limit]
    return {"records": rows}


@app.get("/api/funnel")
def funnel() -> dict:
    return funnel_metrics()
