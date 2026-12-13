import LevelBadge from './LevelBadge';

export default function MetricCard({ title, value, level, hint }) {
  return (
    <div className="card metric-card">
      <div className="metric-title">{title}</div>
      <div className="metric-value">{value}</div>
      <LevelBadge level={level} />
      <div className="metric-hint">{hint}</div>
    </div>
  );
}