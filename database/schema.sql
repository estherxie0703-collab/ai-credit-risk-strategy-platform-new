CREATE TABLE IF NOT EXISTS users (
  id BIGSERIAL PRIMARY KEY,
  age INT NOT NULL,
  gender VARCHAR(16),
  education VARCHAR(32),
  marital_status VARCHAR(32),
  occupation VARCHAR(64),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS applications (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT REFERENCES users(id),
  income NUMERIC(14, 2) NOT NULL,
  current_debt NUMERIC(14, 2) NOT NULL,
  dti NUMERIC(8, 4),
  score INT,
  decision VARCHAR(32),
  pd NUMERIC(8, 4),
  credit_limit NUMERIC(14, 2),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS risk_rules (
  id BIGSERIAL PRIMARY KEY,
  code VARCHAR(64) UNIQUE NOT NULL,
  name VARCHAR(128) NOT NULL,
  expression TEXT NOT NULL,
  severity VARCHAR(16) NOT NULL,
  enabled BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS strategy_configs (
  id BIGSERIAL PRIMARY KEY,
  name VARCHAR(128) NOT NULL,
  score_cutoff INT NOT NULL,
  max_credit_limit NUMERIC(14, 2) NOT NULL,
  dti_threshold NUMERIC(8, 4) NOT NULL,
  loan_count_threshold INT NOT NULL,
  is_active BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS model_outputs (
  id BIGSERIAL PRIMARY KEY,
  application_id BIGINT REFERENCES applications(id),
  risk_score INT NOT NULL,
  pd NUMERIC(8, 4) NOT NULL,
  risk_grade VARCHAR(8) NOT NULL,
  features JSONB NOT NULL,
  triggered_rules JSONB NOT NULL,
  ai_explanation TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

INSERT INTO risk_rules (code, name, expression, severity)
VALUES
  ('DTI_HIGH', '负债收入比过高', 'dti > strategy.dti_threshold', 'high'),
  ('MULTI_LOAN_HIGH', '多头借贷过高', 'loan_count_30d > strategy.loan_count_threshold', 'high'),
  ('UTILIZATION_HIGH', '信用利用率过高', 'credit_utilization > 0.85', 'medium'),
  ('DELINQUENCY_HIGH', '历史逾期较多', 'delinquencies >= 2', 'high'),
  ('DEVICE_HIGH', '设备风险高', 'device_risk = high', 'high')
ON CONFLICT (code) DO NOTHING;

INSERT INTO strategy_configs (name, score_cutoff, max_credit_limit, dti_threshold, loan_count_threshold, is_active)
VALUES ('标准消费金融审批策略', 700, 80000, 0.4, 4, TRUE)
ON CONFLICT DO NOTHING;
