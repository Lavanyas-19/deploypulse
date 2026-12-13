const LABELS = { elite: 'Elite', high: 'High', medium: 'Medium', low: 'Low' };

// Shows a DORA performance level, or "No data" when a metric could not be computed.
export default function LevelBadge({ level }) {
  if (!level) return <span className="level level-none">No data</span>;
  return <span className={`level level-${level}`}>{LABELS[level]}</span>;
}