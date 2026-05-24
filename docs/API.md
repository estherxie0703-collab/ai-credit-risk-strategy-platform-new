# API 文档

## GET /api/health

返回服务状态。

## GET /api/dashboard

返回 Dashboard KPI、风险分布、申请趋势、风险等级分布和地区风险数据。

## POST /api/evaluate

提交单个信贷申请，返回特征、PD、风险分、评级、审批结果、授信额度、规则命中和 AI 风险解释。

```json
{
  "age": 32,
  "gender": "男",
  "education": "本科",
  "marital_status": "未婚",
  "monthly_income": 18000,
  "work_years": 3.5,
  "occupation": "互联网/科技",
  "current_debt": 6500,
  "credit_utilization": 0.42,
  "delinquencies": 0,
  "loan_count_30d": 2,
  "device_risk": "低",
  "phone_risk": "低",
  "ip_risk": "低"
}
```

## POST /api/strategy/simulate

提交策略参数，返回通过率、预测坏账率、组合风险、预期收益、cutoff 曲线和组合分布。

```json
{
  "score_cutoff": 700,
  "max_credit_limit": 80000,
  "dti_threshold": 0.4,
  "loan_count_threshold": 4
}
```
