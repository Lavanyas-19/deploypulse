import { useEffect, useState } from 'react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function DashboardPage() {
  const { user } = useAuth();
  const [summary, setSummary] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/metrics/summary').then(setSummary).catch((err) => setError(err.message));
  }, []);

  return (
    <div>
      <h1>Welcome, {user.name}</h1>
      {error && <div className="alert">{error}</div>}
      {!summary && !error && <p className="muted">Loading metrics…</p>}
      {summary && (
        <div className="card">
          <p>
            <strong>{summary.counts.total}</strong> production deployments in the last {Math.round(summary.range.days)} days.
          </p>
          <p className="muted">The full dashboard comes next.</p>
        </div>
      )}
    </div>
  );
}