from __future__ import annotations

import csv
import random
from functools import lru_cache
from pathlib import Path

from .risk_engine import evaluate_application

ROOT = Path(__file__).resolve().parents[2]
DATA_FILE = ROOT / "mock_data" / "credit_applications.csv"


def synthetic_application(index: int) -> dict:
    rng = random.Random(index * 17 + 2026)
    income = int(max(2500, rng.lognormvariate(9.25, 0.55)))
    age = int(min(62, max(20, rng.gauss(34, 8))))
    utilization = min(0.99, max(0.03, rng.betavariate(2.1, 3.5)))
    loan_count = min(12, rng.choices(range(13), weights=[18, 18, 16, 13, 10, 7, 5, 4, 3, 2, 2, 1, 1])[0])
    dti_pressure = rng.betavariate(2.2, 5.0) + loan_count * 0.035 + utilization * 0.18
    current_debt = int(income * min(1.5, dti_pressure))
    delinquencies = rng.choices([0, 1, 2, 3, 4], weights=[76, 14, 6, 3, 1])[0]
    device_risk = rng.choices(["低", "中", "高"], weights=[73, 21, 6])[0]
    phone_risk = rng.choices(["低", "中", "高"], weights=[78, 17, 5])[0]
    ip_risk = rng.choices(["低", "中", "高"], weights=[82, 14, 4])[0]
    work_years = round(max(0.1, min(20, rng.expovariate(1 / 4.2))), 1)

    return {
        "id": index,
        "age": age,
        "gender": rng.choice(["男", "女"]),
        "education": rng.choices(["高中及以下", "大专", "本科", "硕士及以上"], weights=[18, 31, 43, 8])[0],
        "marital_status": rng.choice(["未婚", "已婚", "离异"]),
        "monthly_income": income,
        "work_years": work_years,
        "occupation": rng.choices(["公务员/事业单位", "国企/央企", "互联网/科技", "制造/服务业", "自由职业", "其他"], weights=[8, 12, 24, 31, 13, 12])[0],
        "current_debt": current_debt,
        "credit_utilization": round(utilization, 3),
        "delinquencies": delinquencies,
        "loan_count_30d": loan_count,
        "device_risk": device_risk,
        "phone_risk": phone_risk,
        "ip_risk": ip_risk,
        "region": rng.choices(["广东", "浙江", "江苏", "上海", "北京", "四川", "河南", "山东", "湖北", "湖南"], weights=[15, 10, 11, 7, 7, 10, 9, 10, 10, 11])[0],
    }


def default_probability_for_flag(row: dict) -> float:
    result = evaluate_application(row)
    return min(0.32, max(0.008, result["pd"] * 0.62))


def generate_records(count: int = 10000) -> list[dict]:
    rows = []
    for idx in range(1, count + 1):
        row = synthetic_application(idx)
        rng = random.Random(idx * 31 + 9)
        row["default_flag"] = 1 if rng.random() < default_probability_for_flag(row) else 0
        rows.append(row)
    return rows


def ensure_mock_data() -> None:
    if DATA_FILE.exists():
        return
    DATA_FILE.parent.mkdir(parents=True, exist_ok=True)
    rows = generate_records()
    with DATA_FILE.open("w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=list(rows[0].keys()))
        writer.writeheader()
        writer.writerows(rows)


@lru_cache(maxsize=1)
def load_records() -> list[dict]:
    ensure_mock_data()
    with DATA_FILE.open(encoding="utf-8") as f:
        rows = list(csv.DictReader(f))
    numeric_fields = ["id", "age", "monthly_income", "work_years", "current_debt", "credit_utilization", "delinquencies", "loan_count_30d", "default_flag"]
    for row in rows:
        for field in numeric_fields:
            if field in {"work_years", "credit_utilization"}:
                row[field] = float(row[field])
            else:
                row[field] = int(float(row[field]))
    return rows


def dashboard_metrics() -> dict:
    rows = load_records()
    evaluated = [{**row, **evaluate_application(row)} for row in rows[:2500]]
    total = len(evaluated)
    approved = [r for r in evaluated if r["decision"] == "Approve"]
    review = [r for r in evaluated if r["decision"] == "Manual Review"]

    score_bins = [
        {"range": "300-579", "count": sum(300 <= r["risk_score"] <= 579 for r in evaluated)},
        {"range": "580-679", "count": sum(580 <= r["risk_score"] <= 679 for r in evaluated)},
        {"range": "680-759", "count": sum(680 <= r["risk_score"] <= 759 for r in evaluated)},
        {"range": "760-900", "count": sum(760 <= r["risk_score"] <= 900 for r in evaluated)},
    ]
    grades = [{"name": g, "value": sum(r["risk_grade"] == g for r in evaluated)} for g in ["A", "B", "C", "D"]]
    trend = [
        {"date": f"05-{day:02d}", "applications": 260 + ((day * 37) % 95), "bad_rate": round(7.2 + ((day * 11) % 35) / 10, 1)}
        for day in range(1, 15)
    ]
    regions = []
    for region in sorted({r["region"] for r in rows}):
        region_rows = [r for r in evaluated if r["region"] == region]
        high_risk = sum(r["risk_grade"] in {"C", "D"} for r in region_rows)
        regions.append({"region": region, "risk": round(high_risk / max(len(region_rows), 1) * 100, 1)})

    return {
        "kpis": {
            "today_applications": 1286,
            "approval_rate": round(len(approved) / total * 100, 1),
            "predicted_bad_rate": round(sum(r["pd"] for r in approved) / max(len(approved), 1) * 100, 2),
            "avg_score": round(sum(r["risk_score"] for r in evaluated) / total),
            "manual_review_rate": round(len(review) / total * 100, 1),
        },
        "score_distribution": score_bins,
        "daily_trend": trend,
        "risk_segments": grades,
        "region_heatmap": regions,
    }
