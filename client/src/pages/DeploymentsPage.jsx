import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import { formatDateTime, formatDuration, toIso, toLocalInput } from '../utils/format';

const ENVIRONMENTS = ['production', 'staging', 'development'];
const STATUS_LABEL = { success: 'Success', failed: 'Failed', rolled_back: 'Rolled back' };
const LIMIT = 10;

const newForm = (service = '', environment = 'production') => ({
  service,
  environment,
  version: '',
  status: 'success',
  notes: '',
  commitTime: toLocalInput(new Date(Date.now() - 60 * 60 * 1000)),
  deployedAt: toLocalInput(new Date()),
});

export default function DeploymentsPage() {
  const [services, setServices] = useState([]);
  const [deployments, setDeployments] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [filters, setFilters] = useState({ service: '', environment: '', status: '' });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(newForm());
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [saving, setSaving] = useState(false);

  // Services are needed for the form dropdown and the filter.
  useEffect(() => {
    api
      .get('/services')
      .then((data) => {
        setServices(data.services);
        setForm((f) => ({ ...f, service: f.service || data.services[0]?._id || '' }));
      })
      .catch((err) => setLoadError(err.message));
  }, []);

  const loadDeployments = useCallback(async () => {
    const params = new URLSearchParams({ page, limit: LIMIT });
    Object.entries(filters).forEach(([key, value]) => value && params.set(key, value));
    try {
      const data = await api.get(`/deployments?${params}`);
      setDeployments(data.deployments);
      setPagination(data.pagination);
      setLoadError('');
    } catch (err) {
      setLoadError(err.message);
    } finally {
      setLoading(false);
    }
  }, [filters, page]);

  useEffect(() => {
    loadDeployments();
  }, [loadDeployments]);

  const changeFilter = (e) => {
    setPage(1);
    setFilters({ ...filters, [e.target.name]: e.target.value });
  };

  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setFieldErrors({});
    setSaving(true);
    try {
      await api.post('/deployments', {
        ...form,
        commitTime: toIso(form.commitTime),
        deployedAt: toIso(form.deployedAt),
      });
      setForm(newForm(form.service, form.environment));
      if (page !== 1) setPage(1);
      else await loadDeployments();
    } catch (err) {
      setError(err.message);
      setFieldErrors(Object.fromEntries((err.errors || []).map((x) => [x.field, x.message])));
    } finally {
      setSaving(false);
    }
  };

  const markRestored = async (deployment) => {
    try {
      await api.patch(`/deployments/${deployment._id}/restore`, { restoredAt: new Date().toISOString() });
      await loadDeployments();
    } catch (err) {
      setLoadError(err.message);
    }
  };

  const remove = async (deployment) => {
    if (!window.confirm(`Delete deployment ${deployment.version}? This cannot be undone.`)) return;
    try {
      await api.delete(`/deployments/${deployment._id}`);
      await loadDeployments();
    } catch (err) {
      setLoadError(err.message);
    }
  };

  const fieldError = (name) => fieldErrors[name] && <span className="field-error">{fieldErrors[name]}</span>;

  return (
    <div>
      <div className="page-header page-header-row">
        <div>
          <h1>Deployments</h1>
          <p className="muted">Every release you log feeds the DORA metrics on the dashboard.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowForm(!showForm)}>
          {showForm ? 'Close form' : 'Log a deployment'}
        </button>
      </div>

      {showForm &&
        (services.length === 0 ? (
          <div className="card form-card">
            <p>
              You need a service first. <Link to="/services">Add a service</Link>, then come back.
            </p>
          </div>
        ) : (
          <form className="card form-card" onSubmit={onSubmit} noValidate>
            {error && <div className="alert">{error}</div>}
            <div className="form-grid form-grid-3">
              <label>
                Service
                <select name="service" value={form.service} onChange={update}>
                  {services.map((s) => (
                    <option key={s._id} value={s._id}>{s.name}</option>
                  ))}
                </select>
                {fieldError('service')}
              </label>
              <label>
                Environment
                <select name="environment" value={form.environment} onChange={update}>
                  {ENVIRONMENTS.map((env) => (
                    <option key={env} value={env}>{env}</option>
                  ))}
                </select>
                {fieldError('environment')}
              </label>
              <label>
                Status
                <select name="status" value={form.status} onChange={update}>
                  {Object.entries(STATUS_LABEL).map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
                {fieldError('status')}
              </label>
              <label>
                Version
                <input name="version" value={form.version} onChange={update} placeholder="v1.4.2 or commit SHA" />
                {fieldError('version')}
              </label>
              <label>
                Commit time
                <input type="datetime-local" name="commitTime" value={form.commitTime} onChange={update} />
                {fieldError('commitTime')}
              </label>
              <label>
                Deployed at
                <input type="datetime-local" name="deployedAt" value={form.deployedAt} onChange={update} />
                {fieldError('deployedAt')}
              </label>
              <label className="span-3">
                Notes (optional)
                <input name="notes" value={form.notes} onChange={update} />
                {fieldError('notes')}
              </label>
            </div>
            <div className="form-actions">
              <button className="btn btn-primary" disabled={saving}>
                {saving ? 'Saving…' : 'Save deployment'}
              </button>
            </div>
          </form>
        ))}

      <section className="card">
        <div className="filters">
          <select name="service" value={filters.service} onChange={changeFilter} aria-label="Filter by service">
            <option value="">All services</option>
            {services.map((s) => (
              <option key={s._id} value={s._id}>{s.name}</option>
            ))}
          </select>
          <select name="environment" value={filters.environment} onChange={changeFilter} aria-label="Filter by environment">
            <option value="">All environments</option>
            {ENVIRONMENTS.map((env) => (
              <option key={env} value={env}>{env}</option>
            ))}
          </select>
          <select name="status" value={filters.status} onChange={changeFilter} aria-label="Filter by status">
            <option value="">All statuses</option>
            {Object.entries(STATUS_LABEL).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
          <span className="muted">{pagination.total} deployments</span>
        </div>

        {loadError && <div className="alert">{loadError}</div>}

        {loading ? (
          <p className="muted">Loading deployments…</p>
        ) : deployments.length === 0 ? (
          <p className="empty">No deployments match. Log your first deployment or change the filters.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Deployed</th>
                  <th>Service</th>
                  <th>Env</th>
                  <th>Version</th>
                  <th>Status</th>
                  <th>Lead time</th>
                  <th>Time to restore</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {deployments.map((d) => {
                  const failed = d.status !== 'success';
                  const leadMs = new Date(d.deployedAt) - new Date(d.commitTime);
                  const restoreMs = d.restoredAt ? new Date(d.restoredAt) - new Date(d.deployedAt) : null;
                  return (
                    <tr key={d._id}>
                      <td>{formatDateTime(d.deployedAt)}</td>
                      <td>{d.service?.name || <span className="muted">Deleted</span>}</td>
                      <td><span className="badge badge-env">{d.environment}</span></td>
                      <td>{d.version}</td>
                      <td><span className={`badge badge-${d.status}`}>{STATUS_LABEL[d.status]}</span></td>
                      <td>{formatDuration(leadMs)}</td>
                      <td>
                        {!failed ? <span className="muted">—</span> : d.restoredAt ? formatDuration(restoreMs) : <span className="muted">Not restored</span>}
                      </td>
                      <td className="row-actions">
                        {failed && !d.restoredAt && (
                          <button className="btn btn-ghost btn-sm" onClick={() => markRestored(d)}>Mark restored</button>
                        )}
                        <button className="btn btn-danger btn-sm" onClick={() => remove(d)}>Delete</button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {pagination.pages > 1 && (
          <div className="pagination">
            <button className="btn btn-ghost btn-sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
            <span className="muted">Page {pagination.page} of {pagination.pages}</span>
            <button className="btn btn-ghost btn-sm" disabled={page >= pagination.pages} onClick={() => setPage(page + 1)}>Next</button>
          </div>
        )}
      </section>
    </div>
  );
}