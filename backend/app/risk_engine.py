from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Any


RISK_LEVEL_WEIGHT = {"低": 0.0, "中": 0.06, "高": 0.15}
EDUCATION_WEIGHT = {"高中及以下": 0.05, "大专": 0.03, "本科": 0.0, "硕士及以上": -0.03}
JOB_WEIGHT = {"公务员/事业单位": -0.06, "国企/央企": -0.04, "互联网/科技": -0.02, "制造/服务业": 0.03, "自由职业": 0.08, "其他": 0.05}


@dataclass
class StrategyConfig:
    score_cutoff: int = 700
    max_credit_limit: int = 80000
    dti_threshold: float = 0.4
    loan_count_threshold: int = 4


def clamp(value: float, low: float, high: float) -> float:
    return max(low, min(high, value))


def sigmoid(value: float) -> float:
    return 1 / (1 + math.exp(-value))


def calculate_features(application: dict[str, Any]) -> dict[str, Any]:
    income = max(float(application.get("monthly_income", 0)), 1)
    debt = max(float(application.get("current_debt", 0)), 0)
    years = max(float(application.get("work_years", 0)), 0)
    utilization = clamp(float(application.get("credit_utilization", 0)), 0, 1)
    loan_count = int(application.get("loan_count_30d", 0))
    delinquencies = int(application.get("delinquencies", 0))

    return {
        "dti": round(debt / income, 3),
        "credit_utilization": round(utilization, 3),
        "loan_count_30d": loan_count,
        "delinquencies": delinquencies,
        "income_stability": round(clamp(income / 30000, 0.1, 1), 2),
        "work_stability": round(clamp(years / 8, 0, 1), 2),
        "device_risk": application.get("device_risk", "低"),
        "phone_risk": application.get("phone_risk", "低"),
        "ip_risk": application.get("ip_risk", "低"),
    }


def predict_pd(application: dict[str, Any], features: dict[str, Any]) -> float:
    age = int(application.get("age", 30))
    income = max(float(application.get("monthly_income", 0)), 1)
    education = application.get("education", "本科")
    occupation = application.get("occupation", "其他")

    log_income = math.log(income)
    linear = -4.25
    linear += 2.1 * features["dti"]
    linear += 1.65 * features["credit_utilization"]
    linear += 0.25 * features["loan_count_30d"]
    linear += 0.48 * features["delinquencies"]
    linear += RISK_LEVEL_WEIGHT.get(features["device_risk"], 0.05) * 5.0
    linear += RISK_LEVEL_WEIGHT.get(features["phone_risk"], 0.05) * 3.4
    linear += RISK_LEVEL_WEIGHT.get(features["ip_risk"], 0.05) * 2.8
    linear += EDUCATION_WEIGHT.get(education, 0.02)
    linear += JOB_WEIGHT.get(occupation, 0.04)
    linear -= 0.22 * (log_income - 9.1)
    linear -= 0.55 * features["work_stability"]
    linear += 0.18 if age < 23 or age > 58 else 0.0

    return round(clamp(sigmoid(linear), 0.01, 0.65), 4)


def score_from_pd(pd: float, features: dict[str, Any]) -> int:
    score = 900 - pd * 620
    score -= min(features["dti"], 1.6) * 42
    score -= features["loan_count_30d"] * 8
    score -= features["delinquencies"] * 20
    return int(clamp(round(score), 300, 900))


def risk_grade(score: int) -> str:
    if score >= 760:
        return "A"
    if score >= 680:
        return "B"
    if score >= 600:
        return "C"
    return "D"


def triggered_rules(features: dict[str, Any], strategy: StrategyConfig) -> list[str]:
    rules = []
    if features["dti"] > strategy.dti_threshold:
        rules.append(f"DTI > {int(strategy.dti_threshold * 100)}%")
    if features["loan_count_30d"] > strategy.loan_count_threshold:
        rules.append(f"近30天多头借贷 > {strategy.loan_count_threshold}")
    if features["credit_utilization"] > 0.85:
        rules.append("信用利用率 > 85%")
    if features["delinquencies"] >= 2:
        rules.append("历史逾期次数 >= 2")
    if features["device_risk"] == "高":
        rules.append("设备风险等级为高")
    if features["phone_risk"] == "高":
        rules.append("手机号风险等级为高")
    if features["ip_risk"] == "高":
        rules.append("IP风险等级为高")
    return rules


def decide(score: int, features: dict[str, Any], strategy: StrategyConfig) -> str:
    serious_overdue = features["delinquencies"] >= 3
    severe_multi_loan = features["loan_count_30d"] >= strategy.loan_count_threshold + 3
    high_device = features["device_risk"] == "高"

    if score < 580 or severe_multi_loan or (high_device and score < 650):
        return "Reject"
    if score >= strategy.score_cutoff and features["dti"] < strategy.dti_threshold and not serious_overdue:
        return "Approve"
    return "Manual Review"


def credit_limit(application: dict[str, Any], score: int, pd: float, strategy: StrategyConfig) -> int:
    income = float(application.get("monthly_income", 0))
    multiplier = clamp((score - 520) / 160, 0.2, 2.4)
    limit = income * multiplier * (1 - pd)
    return int(min(strategy.max_credit_limit, max(3000, round(limit / 1000) * 1000)))


def evaluate_application(application: dict[str, Any], strategy: StrategyConfig | None = None) -> dict[str, Any]:
    strategy = strategy or StrategyConfig()
    features = calculate_features(application)
    pd = predict_pd(application, features)
    score = score_from_pd(pd, features)
    decision = decide(score, features, strategy)
    rules = triggered_rules(features, strategy)

    return {
        "features": features,
        "pd": pd,
        "risk_score": score,
        "risk_grade": risk_grade(score),
        "decision": decision,
        "decision_label": {"Approve": "通过", "Reject": "拒绝", "Manual Review": "人工审核"}[decision],
        "credit_limit": credit_limit(application, score, pd, strategy),
        "triggered_rules": rules,
    }


def local_risk_explanation(application: dict[str, Any], result: dict[str, Any]) -> str:
    features = result["features"]
    parts = []
    if features["loan_count_30d"] >= 4:
        parts.append("近30天存在频繁多平台借贷行为")
    if features["dti"] >= 0.4:
        parts.append("负债收入比较高")
    if features["credit_utilization"] >= 0.85:
        parts.append("信用额度使用率偏高")
    if features["delinquencies"] > 0:
        parts.append("历史存在逾期记录")
    if features["work_stability"] < 0.35:
        parts.append("工作稳定性较弱")
    if features["device_risk"] == "高" or features["phone_risk"] == "高":
        parts.append("欺诈相关风险信号偏强")
    if not parts:
        parts.append("收入、负债、信用行为与欺诈信号整体表现稳定")

    advice = {
        "Approve": "建议通过审批，并按风险等级配置授信额度。",
        "Reject": "建议拒绝本次申请，并进入高风险样本池持续监控。",
        "Manual Review": "建议进入人工审核，重点核验收入真实性、近期借贷动机与设备一致性。",
    }[result["decision"]]
    return f"用户风险评分为{result['risk_score']}分，评级{result['risk_grade']}，主要原因包括：{'、'.join(parts)}。{advice}"


def simulate_strategy(records: list[dict[str, Any]], strategy: StrategyConfig) -> dict[str, Any]:
    evaluated = []
    for row in records:
        result = evaluate_application(row, strategy)
        exposure = min(strategy.max_credit_limit, result["credit_limit"])
        profit = exposure * (0.12 * (1 - result["pd"]) - 0.65 * result["pd"])
        evaluated.append({**row, **result, "expected_profit": round(profit, 2)})

    total = len(evaluated) or 1
    approved = [r for r in evaluated if r["decision"] == "Approve"]
    approval_rate = len(approved) / total
    predicted_bad_rate = sum(r["pd"] for r in approved) / max(len(approved), 1)
    expected_profit = sum(r["expected_profit"] for r in approved)
    portfolio_risk = sum(r["pd"] * r["credit_limit"] for r in approved) / max(sum(r["credit_limit"] for r in approved), 1)

    grade_counts = {grade: 0 for grade in ["A", "B", "C", "D"]}
    for row in evaluated:
        grade_counts[row["risk_grade"]] += 1

    cutoffs = []
    for cutoff in range(560, 801, 20):
        cfg = StrategyConfig(cutoff, strategy.max_credit_limit, strategy.dti_threshold, strategy.loan_count_threshold)
        decisions = [evaluate_application(row, cfg) for row in records[:1200]]
        approved_at_cutoff = [r for r in decisions if r["decision"] == "Approve"]
        cutoffs.append({
            "cutoff": cutoff,
            "approval_rate": round(len(approved_at_cutoff) / max(len(decisions), 1) * 100, 1),
            "bad_rate": round(sum(r["pd"] for r in approved_at_cutoff) / max(len(approved_at_cutoff), 1) * 100, 2),
        })

    return {
        "approval_rate": round(approval_rate * 100, 1),
        "predicted_bad_rate": round(predicted_bad_rate * 100, 2),
        "portfolio_risk": round(portfolio_risk * 100, 2),
        "expected_profit": round(expected_profit, 2),
        "portfolio_distribution": [{"grade": k, "count": v} for k, v in grade_counts.items()],
        "cutoff_curve": cutoffs,
    }
