import { useEffect, useMemo, useState } from 'react';
import {
  Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import { api } from '../api/client';
import LevelBadge from '../components/LevelBadge';
import MetricCard from '../components/MetricCard';
import { formatDurationOrNA, formatFrequency, formatPercent } from '../utils/format';

const RANGES = [
  { days: 7, label: 'Last 7 days' },
  { days: 30, label: 'Last 30 days' },
  { days: 90, label: 'Last 90 days' },
];
const ENVIRONMENTS = ['production', 'staging', 'development'];
const DAY_MS = 24 * 60 * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;

function ChartCard({ title, children }) {
  return (
    <div className="card">
      <h2>{title}</h2>
      <div className="chart-box">
        <ResponsiveContainer width="100%" height="100%">{children}</ResponsiveContainer>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const [services, setServices] = useState([]);
  const [filters, setFilters] = useState({ service: '', environment: 'production', days: 30 });
  const [summary, setSummary] = useState(null);
  const [trends, setTrends] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/services').then((data) => setServices(data.services)).catch((err) => setError(err.message));
  }, []);

  // Reload both metric endpoints whenever a filter changes; ignore results of outdated requests.
  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams({
      environment: filters.environment,
      from: new Date(Date.now() - filters.days * DAY_MS).toISOString(),
    });
    if (filters.service) params.set('service', filters.service);
    const granularity = filters.days <= 14 ? 'day' : 'week';

    Promise.all([
      api.get(`/metrics/summary?${params}`),
      api.get(`/metrics/trends?${params}&granularity=${granularity}`),
    ])
      .then(([s, t]) => {
        if (cancelled) return;
        setSummary(s);
        setTrends(t);
        setError('');
      })
      .catch((err) => !cancelled && setError(err.message))
      .finally(() => !cancelled && setLoading(false));

    return () => {
      cancelled = true;
    };
  }, [filters]);

  const chartData = useMemo(
    () =>
      (trends?.points || []).map((p) => ({
        label: new Date(p.periodStart).toLocaleDateString(undefined, { day: 'numeric', month: 'short' }),
        successful: p.counts.successful,
        failed: p.counts.failed,
        failureRate: p.metrics.changeFailureRate == null ? null : Number(p.metrics.changeFailureRate.toFixed(1)),
        leadTimeHours: p.metrics.leadTimeMs == null ? null : Number((p.metrics.leadTimeMs / HOUR_MS).toFixed(1)),
      })),
    [trends]
  );

  const change = (e) => setFilters({ ...filters, [e.target.name]: e.target.name === 'days' ? Number(e.target.value) : e.target.value });

  const m = summary?.metrics;
  const c = summary?.counts;
  const levels = summary?.levels;

  return (
    <div>
      <div className="page-header">
        <h1>Dashboard</h1>
        <p className="muted">How well your team delivers software, measured with the four DORA metrics.</p>
      </div>

      <div className="filters">
        <select name="service" value={filters.service} onChange={change} aria-label="Service">
          <option value="">All services</option>
          {services.map((s) => (
            <option key={s._id} value={s._id}>{s.name}</option>
          ))}
        </select>
        <select name="environment" value={filters.environment} onChange={change} aria-label="Environment">
          {ENVIRONMENTS.map((env) => (
            <option key={env} value={env}>{env}</option>
          ))}
        </select>
        <select name="days" value={filters.days} onChange={change} aria-label="Time range">
          {RANGES.map((r) => (
            <option key={r.days} value={r.days}>{r.label}</option>
          ))}
        </select>
      </div>

      {error && <div className="alert">{error}</div>}
      {loading && !error && <p className="muted">Loading metrics…</p>}

      {summary && c.total === 0 && (
        <div className="card empty">
          No {filters.environment} deployments in this period. Log some on the Deployments page or widen the date range.
        </div>
      )}

      {summary && c.total > 0 && (
        <>
          <div className="card overall">
            <div>
              <div className="metric-title">Overall performance</div>
              <p className="muted">Based on the weakest of the four metrics, so one weak area is never hidden.</p>
            </div>
            <LevelBadge level={levels.overall} />
          </div>

          <div className="metric-grid">
            <MetricCard
              title="Deployment frequency"
              value={formatFrequency(m.deploymentFrequencyPerDay)}
              level={levels.deploymentFrequency}
              hint={`${c.successful} successful deployments`}
            />
            <MetricCard
              title="Lead time for changes"
              value={formatDurationOrNA(m.leadTimeMs)}
              level={levels.leadTime}
              hint="Average time from commit to deployment"
            />
            <MetricCard
              title="Change failure rate"
              value={formatPercent(m.changeFailureRate)}
              level={levels.changeFailureRate}
              hint={`${c.failed} of ${c.total} deployments failed or rolled back`}
            />
            <MetricCard
              title="Time to restore service"
              value={formatDurationOrNA(m.timeToRestoreMs)}
              level={levels.timeToRestore}
              hint={`${c.restored} of ${c.failed} failures restored`}
            />
          </div>

          <div className="chart-grid">
            <ChartCard title="Deployments over time">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="label" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Legend />
                <Bar dataKey="successful" name="Successful" stackId="d" fill="#12b76a" />
                <Bar dataKey="failed" name="Failed / rolled back" stackId="d" fill="#f04438" />
              </BarChart>
            </ChartCard>

            <ChartCard title="Change failure rate (%)">
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="label" />
                <YAxis unit="%" />
                <Tooltip />
                <Line type="monotone" dataKey="failureRate" name="Failure rate" stroke="#f04438" strokeWidth={2} dot />
              </LineChart>
            </ChartCard>

            <ChartCard title="Average lead time (hours)">
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="label" />
                <YAxis />
                <Tooltip />
                <Line type="monotone" dataKey="leadTimeHours" name="Lead time (h)" stroke="#4f46e5" strokeWidth={2} dot />
              </LineChart>
            </ChartCard>
          </div>

          <p className="muted footnote">
            Performance levels follow the 2023 Accelerate State of DevOps benchmarks. DORA updates its
            benchmarks each year, so check <a href="https://dora.dev" target="_blank" rel="noreferrer">dora.dev</a> for
            the latest.
          </p>
        </>
      )}
    </div>
  );
}