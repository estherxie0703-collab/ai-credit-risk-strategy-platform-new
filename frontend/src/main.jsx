import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Brain,
  CheckCircle2,
  Gauge,
  LineChart,
  Loader2,
  RefreshCw,
  ShieldCheck,
  SlidersHorizontal,
  UserCheck,
  XCircle
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  LineChart as ReLineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";
import "./styles.css";

const API = import.meta.env.VITE_API_BASE || "";
const riskColors = ["#1dd8a7", "#38bdf8", "#f59e0b", "#ef4444"];
const cutoffTicks = [560, 580, 600, 620, 640, 660, 680, 700, 720, 740, 760, 780, 800];
const optionSets = {
  gender: ["男", "女"],
  education: ["高中及以下", "大专", "本科", "硕士及以上"],
  marital_status: ["未婚", "已婚", "离异"],
  occupation: ["公务员/事业单位", "国企/央企", "互联网/科技", "制造/服务业", "自由职业", "其他"],
  risk: ["低", "中", "高"]
};

const initialApplication = {
  age: 32,
  gender: "男",
  education: "本科",
  marital_status: "未婚",
  monthly_income: 18000,
  work_years: 3.5,
  occupation: "互联网/科技",
  current_debt: 6500,
  credit_utilization: 0.42,
  delinquencies: 0,
  loan_count_30d: 2,
  device_risk: "低",
  phone_risk: "低",
  ip_risk: "低"
};

function cnNumber(value) {
  return new Intl.NumberFormat("zh-CN").format(value);
}

async function api(path, options) {
  const response = await fetch(`${API}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options
  });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    const msg = Array.isArray(body.detail) ? body.detail[0]?.msg : body.detail;
    throw new Error(msg || `API ${path} failed`);
  }
  return response.json();
}

function Shell() {
  const [active, setActive] = useState("dashboard");
  const nav = [
    { id: "dashboard", label: "风险驾驶舱", icon: BarChart3 },
    { id: "approval", label: "信贷审批中心", icon: UserCheck },
    { id: "funnel", label: "审批漏斗", icon: Activity },
    { id: "lab", label: "风控策略实验室", icon: SlidersHorizontal }
  ];

  return (
    <div className="min-h-screen bg-bg text-slate-100">
      <aside className="fixed inset-y-0 left-0 hidden w-72 border-r border-line bg-[#081422]/95 px-5 py-6 lg:block">
        <div className="mb-8 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-md border border-primary/40 bg-primary/10">
            <ShieldCheck className="h-5 w-5 text-primary" />
          </div>
          <div>
            <div className="text-sm text-slate-400">Risk Strategy Platform</div>
            <h1 className="text-lg font-semibold">智能信贷风控策略平台</h1>
          </div>
        </div>
        <nav className="space-y-2">
          {nav.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => setActive(item.id)}
                className={`flex w-full items-center gap-3 rounded-md px-3 py-3 text-left text-sm transition ${
                  active === item.id ? "bg-primary/12 text-primary ring-1 ring-primary/30" : "text-slate-300 hover:bg-white/5"
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </button>
            );
          })}
        </nav>
        <div className="absolute bottom-6 left-5 right-5 rounded-md border border-line bg-panel2 p-4">
          <div className="text-xs text-slate-400">模型状态</div>
          <div className="mt-2 flex items-center justify-between">
            <span className="text-sm">Rule + Logistic</span>
            <span className="rounded-sm bg-primary/15 px-2 py-1 text-xs text-primary">在线</span>
          </div>
        </div>
      </aside>

      <main className="lg:pl-72">
        <header className="sticky top-0 z-20 border-b border-line bg-bg/85 px-4 py-4 backdrop-blur md:px-8">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-xs uppercase tracking-[0.18em] text-cyan">消费金融风险决策中台</p>
              <h2 className="mt-1 text-2xl font-semibold">
                {nav.find((item) => item.id === active)?.label}
              </h2>
            </div>
            <div className="flex overflow-x-auto rounded-md border border-line bg-panel p-1 lg:hidden">
              {nav.map((item) => (
                <button
                  key={item.id}
                  onClick={() => setActive(item.id)}
                  className={`whitespace-nowrap rounded px-3 py-2 text-sm ${active === item.id ? "bg-primary/15 text-primary" : "text-slate-300"}`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        </header>
        <div className="px-4 py-6 md:px-8">
          {active === "dashboard" && <Dashboard />}
          {active === "approval" && <ApprovalCenter />}
          {active === "funnel" && <ApprovalFunnel />}
          {active === "lab" && <StrategyLab />}
        </div>
      </main>
    </div>
  );
}

function Panel({ title, icon: Icon, children, className = "" }) {
  return (
    <section className={`rounded-md border border-line bg-panel p-5 shadow-glow ${className}`}>
      <div className="mb-4 flex items-center justify-between">
        <h3 className="flex items-center gap-2 text-base font-semibold">
          {Icon && <Icon className="h-4 w-4 text-primary" />}
          {title}
        </h3>
      </div>
      {children}
    </section>
  );
}

function Dashboard() {
  const [data, setData] = useState(null);
  useEffect(() => {
    api("/api/dashboard").then(setData).catch(() => setData(null));
  }, []);

  if (!data) return <Loading label="加载风险驾驶舱数据" />;

  const kpis = [
    ["今日申请量", cnNumber(data.kpis.today_applications), Activity],
    ["通过率", `${data.kpis.approval_rate}%`, CheckCircle2],
    ["坏账预测率", `${data.kpis.predicted_bad_rate}%`, AlertTriangle],
    ["平均风险分", data.kpis.avg_score, Gauge],
    ["人工审核率", `${data.kpis.manual_review_rate}%`, Brain]
  ];

  return (
    <div className="space-y-5">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        {kpis.map(([label, value, Icon]) => (
          <div key={label} className="rounded-md border border-line bg-panel p-5 shadow-glow">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-sm">{label}</span>
              <Icon className="h-4 w-4 text-cyan" />
            </div>
            <div className="mt-3 text-3xl font-semibold">{value}</div>
          </div>
        ))}
      </div>

      <div className="grid gap-5 xl:grid-cols-3">
        <Panel title="风险评分分布" icon={BarChart3} className="xl:col-span-2">
          <ChartBox>
            <BarChart data={data.score_distribution}>
              <CartesianGrid stroke="#1d3554" vertical={false} />
              <XAxis dataKey="range" stroke="#94a3b8" />
              <YAxis stroke="#94a3b8" />
              <Tooltip contentStyle={tooltipStyle} />
              <Bar dataKey="count" fill="#38bdf8" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ChartBox>
        </Panel>
        <Panel title="用户风险等级分布" icon={Gauge}>
          <ChartBox>
            <PieChart>
              <Pie data={data.risk_segments} dataKey="value" nameKey="name" innerRadius={58} outerRadius={88} paddingAngle={3}>
                {data.risk_segments.map((_, index) => <Cell key={index} fill={riskColors[index]} />)}
              </Pie>
              <Tooltip contentStyle={tooltipStyle} />
              <Legend
                wrapperStyle={{ color: "#cbd5e1", fontSize: 12, paddingTop: 8 }}
                iconType="circle"
                payload={data.risk_segments.map((item, idx) => ({
                  value: `等级 ${item.name}`,
                  type: "circle",
                  color: riskColors[idx],
                }))}
              />
            </PieChart>
          </ChartBox>
        </Panel>
      </div>

      <div className="grid gap-5 xl:grid-cols-3">
        <Panel title="申请趋势与坏账率趋势" icon={LineChart} className="xl:col-span-2">
          <ChartBox>
            <ComposedChart data={data.daily_trend} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
              <CartesianGrid stroke="#1d3554" vertical={false} />
              <XAxis dataKey="date" stroke="#94a3b8" />
              <YAxis yAxisId="applications" stroke="#94a3b8" />
              <YAxis yAxisId="badRate" orientation="right" stroke="#f59e0b" unit="%" domain={[0, 12]} />
              <Tooltip contentStyle={tooltipStyle} />
              <Legend wrapperStyle={{ color: "#cbd5e1", fontSize: 12 }} />
              <Bar yAxisId="applications" dataKey="applications" name="申请量" fill="#1dd8a7" fillOpacity={0.42} radius={[4, 4, 0, 0]} />
              <Line yAxisId="badRate" dataKey="bad_rate" name="坏账率" stroke="#f59e0b" strokeWidth={3} dot={{ r: 3 }} />
            </ComposedChart>
          </ChartBox>
        </Panel>
        <Panel title="高风险地区热力图" icon={AlertTriangle}>
          <div className="grid grid-cols-2 gap-3">
            {data.region_heatmap.map((item) => (
              <div key={item.region} className="rounded border border-line bg-panel2 p-3">
                <div className="flex items-center justify-between text-sm">
                  <span>{item.region}</span>
                  <span className={item.risk > 55 ? "text-danger" : item.risk > 45 ? "text-amber" : "text-primary"}>{item.risk}%</span>
                </div>
                <div className="mt-2 h-1.5 rounded bg-slate-800">
                  <div className="h-full rounded bg-cyan" style={{ width: `${item.risk}%` }} />
                </div>
              </div>
            ))}
          </div>
        </Panel>
      </div>
    </div>
  );
}

function ApprovalCenter() {
  const [form, setForm] = useState(initialApplication);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  async function evaluate() {
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      setResult(await api("/api/evaluate", { method: "POST", body: JSON.stringify(form) }));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid gap-5 xl:grid-cols-[1.05fr_0.95fr]">
      <Panel title="申请信息录入" icon={UserCheck}>
        <div className="space-y-5">
          <FieldGroup title="基础信息">
            <NumberField label="年龄" value={form.age} onChange={(v) => setForm({ ...form, age: v })} />
            <SelectField label="性别" value={form.gender} options={optionSets.gender} onChange={(v) => setForm({ ...form, gender: v })} />
            <SelectField label="学历" value={form.education} options={optionSets.education} onChange={(v) => setForm({ ...form, education: v })} />
            <SelectField label="婚姻状态" value={form.marital_status} options={optionSets.marital_status} onChange={(v) => setForm({ ...form, marital_status: v })} />
          </FieldGroup>
          <FieldGroup title="收入信息">
            <NumberField label="月收入" value={form.monthly_income} onChange={(v) => setForm({ ...form, monthly_income: v })} />
            <NumberField label="工作年限" value={form.work_years} step="0.5" onChange={(v) => setForm({ ...form, work_years: v })} />
            <SelectField label="职业类型" value={form.occupation} options={optionSets.occupation} onChange={(v) => setForm({ ...form, occupation: v })} />
          </FieldGroup>
          <FieldGroup title="风险与欺诈信息">
            <NumberField label="当前负债" value={form.current_debt} onChange={(v) => setForm({ ...form, current_debt: v })} />
            <NumberField label="信用卡使用率" value={form.credit_utilization} step="0.01" onChange={(v) => setForm({ ...form, credit_utilization: v })} />
            <NumberField label="历史逾期次数" value={form.delinquencies} onChange={(v) => setForm({ ...form, delinquencies: v })} />
            <NumberField label="多头借贷次数" value={form.loan_count_30d} onChange={(v) => setForm({ ...form, loan_count_30d: v })} />
            <SelectField label="设备风险等级" value={form.device_risk} options={optionSets.risk} onChange={(v) => setForm({ ...form, device_risk: v })} />
            <SelectField label="手机号风险等级" value={form.phone_risk} options={optionSets.risk} onChange={(v) => setForm({ ...form, phone_risk: v })} />
            <SelectField label="IP风险等级" value={form.ip_risk} options={optionSets.risk} onChange={(v) => setForm({ ...form, ip_risk: v })} />
          </FieldGroup>
          {error && (
            <div className="rounded-md border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-red-200">
              {error}
            </div>
          )}
          <button onClick={evaluate} className="flex w-full items-center justify-center gap-2 rounded-md bg-primary px-4 py-3 font-semibold text-slate-950 transition hover:bg-[#36e6ba]">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
            开始风控评估
          </button>
        </div>
      </Panel>

      <Panel title="审批输出" icon={ShieldCheck}>
        {!result ? (
          <div className="flex min-h-[560px] items-center justify-center rounded-md border border-dashed border-line text-slate-400">
            等待提交申请
          </div>
        ) : (
          <div className="space-y-5">
            <div className="grid gap-3 sm:grid-cols-3">
              <ResultCard label="风险评分" value={result.risk_score} />
              <ResultCard label="风险等级" value={result.risk_grade} />
              <DecisionBadge decision={result.decision} label={result.decision_label} />
            </div>
            <div className="rounded-md border border-line bg-panel2 p-5">
              <div className="mb-3 flex items-center gap-2 text-sm text-slate-300">
                <Brain className="h-4 w-4 text-primary" />
                AI风险解释
              </div>
              <p className="leading-7 text-slate-100">{result.ai_explanation}</p>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <MetricRows title="特征计算" rows={[
                ["DTI", `${Math.round(result.features.dti * 100)}%`],
                ["信用利用率", `${Math.round(result.features.credit_utilization * 100)}%`],
                ["收入稳定性", result.features.income_stability],
                ["工作稳定性", result.features.work_stability],
                ["PD", `${(result.pd * 100).toFixed(2)}%`],
                ["建议授信额度", `¥${cnNumber(result.credit_limit)}`]
              ]} />
              <div className="rounded-md border border-line bg-panel2 p-4">
                <h4 className="mb-3 text-sm font-semibold text-slate-300">风险规则命中</h4>
                <div className="space-y-2">
                  {result.triggered_rules.length ? result.triggered_rules.map((rule) => (
                    <div key={rule} className="flex items-center gap-2 rounded border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-red-100">
                      <AlertTriangle className="h-4 w-4 text-danger" />
                      {rule}
                    </div>
                  )) : (
                    <div className="flex items-center gap-2 rounded border border-primary/30 bg-primary/10 px-3 py-2 text-sm text-primary">
                      <CheckCircle2 className="h-4 w-4" />
                      未命中高风险硬规则
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </Panel>
    </div>
  );
}

function ApprovalFunnel() {
  const [data, setData] = useState(null);
  useEffect(() => {
    api("/api/funnel").then(setData).catch(() => setData(null));
  }, []);

  if (!data) return <Loading label="加载审批漏斗数据" />;

  const stages = data.stages;
  const total = stages[0].count;
  const colors = ["#38bdf8", "#1dd8a7", "#f59e0b", "#a78bfa"];

  return (
    <div className="space-y-6">
      <div className="flex flex-col items-center py-4">
        {stages.map((stage, i) => {
          const widthPct = (stage.count / total) * 100;
          return (
            <div key={i} className="w-full flex flex-col items-center">
              <div className="w-full max-w-2xl flex items-center gap-5">
                <div className="flex-1 flex justify-center">
                  <div
                    className="relative h-14 rounded-lg flex items-center justify-center text-sm font-semibold transition-all"
                    style={{
                      width: `${Math.max(widthPct, 16)}%`,
                      background: `linear-gradient(135deg, ${colors[i]}55, ${colors[i]}22)`,
                      border: `1px solid ${colors[i]}66`,
                    }}
                  >
                    <span className="text-slate-100 drop-shadow-sm">{stage.name}</span>
                  </div>
                </div>
                <div className="w-32 shrink-0 text-right">
                  <div className="text-xl font-bold text-slate-100">{cnNumber(stage.count)}</div>
                  <div className="text-xs text-slate-400">{((stage.count / total) * 100).toFixed(1)}%</div>
                </div>
              </div>

              {i < stages.length - 1 && (
                <div className="w-full max-w-2xl flex items-center gap-5 py-2">
                  <div className="flex-1 flex justify-center">
                    <div className="flex items-center gap-2 text-sm text-slate-500">
                      <span className="text-xs">▼</span>
                      <span>{data.dropoffs[i].label}</span>
                      <span className="font-mono text-slate-400">-{cnNumber(data.dropoffs[i].count)}</span>
                    </div>
                  </div>
                  <div className="w-32 shrink-0"></div>
                </div>
              )}

              {i === stages.length - 2 && (
                <div className="w-full max-w-2xl flex items-center gap-5 pb-2">
                  <div className="flex-1 flex justify-center">
                    <div className="flex items-center gap-2 text-sm text-primary">
                      <span className="text-xs">▲</span>
                      <span>自动放款 {cnNumber(data.summary.auto_approved)} 人合并回流程</span>
                    </div>
                  </div>
                  <div className="w-32 shrink-0"></div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="grid gap-4 md:grid-cols-5">
        <ResultCard label="自动放款" value={cnNumber(data.summary.auto_approved)} />
        <ResultCard label="自动通过率" value={`${data.summary.auto_approve_rate}%`} />
        <ResultCard label="人审通过率" value={`${data.summary.manual_pass_rate}%`} />
        <ResultCard label="综合通过率" value={`${data.summary.overall_approval_rate}%`} />
        <ResultCard label="机审拒绝率" value={`${data.summary.reject_rate}%`} />
      </div>
    </div>
  );
}

function StrategyLab() {
  const [config, setConfig] = useState({ score_cutoff: 700, max_credit_limit: 80000, dti_threshold: 0.4, loan_count_threshold: 4 });
  const [data, setData] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      api("/api/strategy/simulate", { method: "POST", body: JSON.stringify(config) }).then(setData);
    }, 180);
    return () => clearTimeout(timer);
  }, [config]);

  return (
    <div className="space-y-5">
      <Panel title="策略参数" icon={SlidersHorizontal}>
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
          <Slider label="评分准入线" min={560} max={820} step={10} value={config.score_cutoff} onChange={(v) => setConfig({ ...config, score_cutoff: v })} />
          <Slider label="最大授信额度" min={10000} max={200000} step={5000} value={config.max_credit_limit} onChange={(v) => setConfig({ ...config, max_credit_limit: v })} prefix="¥" />
          <Slider label="DTI阈值" min={0.2} max={0.8} step={0.01} value={config.dti_threshold} onChange={(v) => setConfig({ ...config, dti_threshold: v })} suffix="" />
          <Slider label="多头借贷阈值" min={1} max={10} step={1} value={config.loan_count_threshold} onChange={(v) => setConfig({ ...config, loan_count_threshold: v })} />
        </div>
      </Panel>

      {!data ? <Loading label="策略模拟计算中" /> : (
        <>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <ResultCard label="审批通过率" value={`${data.approval_rate}%`} />
            <ResultCard label="预测坏账率" value={`${data.predicted_bad_rate}%`} />
            <ResultCard label="组合风险" value={`${data.portfolio_risk}%`} />
            <ResultCard label="预期收益" value={`¥${cnNumber(Math.round(data.expected_profit))}`} />
          </div>
          <div className="grid gap-5 xl:grid-cols-3">
            <Panel title="评分阈值调优曲线" icon={LineChart} className="xl:col-span-2">
              <ChartBox>
                <ReLineChart data={data.cutoff_curve} margin={{ top: 8, right: 18, left: 0, bottom: 0 }}>
                  <CartesianGrid stroke="#1d3554" vertical={false} />
                  <XAxis dataKey="cutoff" stroke="#94a3b8" ticks={cutoffTicks} interval={0} minTickGap={0} />
                  <YAxis yAxisId="left" stroke="#94a3b8" domain={[0, 100]} />
                  <YAxis yAxisId="right" orientation="right" stroke="#ef4444" />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Legend wrapperStyle={{ color: "#cbd5e1", fontSize: 12 }} />
                  <Line yAxisId="left" dataKey="approval_rate" name="通过率" stroke="#1dd8a7" strokeWidth={2} dot={false} />
                  <Line yAxisId="right" dataKey="bad_rate" name="坏账率" stroke="#ef4444" strokeWidth={2} dot={false} />
                </ReLineChart>
              </ChartBox>
            </Panel>
            <Panel title="资产组合风险分布" icon={Gauge}>
              <ChartBox>
                <BarChart data={data.portfolio_distribution}>
                  <CartesianGrid stroke="#1d3554" vertical={false} />
                  <XAxis dataKey="grade" stroke="#94a3b8" />
                  <YAxis stroke="#94a3b8" />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                    {data.portfolio_distribution.map((_, index) => <Cell key={index} fill={riskColors[index]} />)}
                  </Bar>
                </BarChart>
              </ChartBox>
            </Panel>
          </div>
          <Panel title="AI策略建议" icon={Brain}>
            <p className="leading-7 text-slate-200">
              当前策略下通过率为 {data.approval_rate}%，预测坏账率为 {data.predicted_bad_rate}%。
              {data.predicted_bad_rate > 9
                ? " 建议提高多头借贷用户的审批阈值，并对DTI高于阈值的客群降低授信额度。"
                : " 组合风险处于可控区间，可在A/B客群内小幅放宽授信额度以提升利润。"}
            </p>
          </Panel>
        </>
      )}
    </div>
  );
}

function FieldGroup({ title, children }) {
  return (
    <div>
      <h4 className="mb-3 text-sm font-semibold text-slate-300">{title}</h4>
      <div className="grid gap-3 md:grid-cols-2">{children}</div>
    </div>
  );
}

function NumberField({ label, value, onChange, step = "1" }) {
  const [text, setText] = useState(() => String(value));
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!focused) setText(String(value));
  }, [value, focused]);

  return (
    <label className="block">
      <span className="mb-1 block text-xs text-slate-400">{label}</span>
      <input className="input" type="number" step={step} value={text}
        onFocus={() => { setFocused(true); setText(String(value)); }}
        onChange={(e) => setText(e.target.value)}
        onBlur={() => {
          setFocused(false);
          const raw = text.trim();
          onChange(raw === "" ? 0 : Number(raw));
        }}
      />
    </label>
  );
}

function SelectField({ label, value, options, onChange }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs text-slate-400">{label}</span>
      <select className="input" value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map((option) => <option key={option}>{option}</option>)}
      </select>
    </label>
  );
}

function Slider({ label, value, min, max, step, onChange, prefix = "", suffix = "" }) {
  const display = typeof value === "number" && value < 1 ? value.toFixed(2) : cnNumber(value);
  return (
    <div>
      <div className="mb-2 flex items-center justify-between text-sm">
        <span className="text-slate-300">{label}</span>
        <span className="text-primary">{prefix}{display}{suffix}</span>
      </div>
      <input className="w-full accent-primary" type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </div>
  );
}

function ResultCard({ label, value }) {
  return (
    <div className="rounded-md border border-line bg-panel2 p-4">
      <div className="text-xs text-slate-400">{label}</div>
      <div className="mt-2 text-2xl font-semibold text-slate-50">{value}</div>
    </div>
  );
}

function DecisionBadge({ decision, label }) {
  const styles = {
    Approve: "border-primary/40 bg-primary/12 text-primary",
    Reject: "border-danger/40 bg-danger/12 text-red-200",
    "Manual Review": "border-amber/40 bg-amber/12 text-amber"
  };
  const Icon = decision === "Approve" ? CheckCircle2 : decision === "Reject" ? XCircle : AlertTriangle;
  return (
    <div className={`rounded-md border p-4 ${styles[decision]}`}>
      <div className="text-xs opacity-80">决策结果</div>
      <div className="mt-2 flex items-center gap-2 text-2xl font-semibold">
        <Icon className="h-5 w-5" />
        {label}
      </div>
    </div>
  );
}

function MetricRows({ title, rows }) {
  return (
    <div className="rounded-md border border-line bg-panel2 p-4">
      <h4 className="mb-3 text-sm font-semibold text-slate-300">{title}</h4>
      <div className="space-y-2">
        {rows.map(([label, value]) => (
          <div key={label} className="flex items-center justify-between border-b border-line/60 py-2 text-sm last:border-0">
            <span className="text-slate-400">{label}</span>
            <span className="font-medium">{value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function ChartBox({ children }) {
  return <div className="h-72 w-full"><ResponsiveContainer width="100%" height="100%">{children}</ResponsiveContainer></div>;
}

function Loading({ label }) {
  return (
    <div className="flex min-h-[320px] items-center justify-center gap-3 rounded-md border border-line bg-panel text-slate-300">
      <Loader2 className="h-5 w-5 animate-spin text-primary" />
      {label}
    </div>
  );
}

const tooltipStyle = {
  background: "#101f33",
  border: "1px solid #1d3554",
  borderRadius: 6,
  color: "#f8fafc"
};

createRoot(document.getElementById("root")).render(<Shell />);
