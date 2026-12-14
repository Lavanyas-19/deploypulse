import { useCallback, useEffect, useState } from 'react';
import { api } from '../api/client';

const EMPTY_FORM = { name: '', description: '', repoUrl: '' };

export default function ServicesPage() {
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await api.get('/services');
      setServices(data.services);
      setLoadError('');
    } catch (err) {
      setLoadError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const reset = () => {
    setForm(EMPTY_FORM);
    setEditingId(null);
    setError('');
    setFieldErrors({});
  };

  const startEdit = (service) => {
    setEditingId(service._id);
    setForm({ name: service.name, description: service.description || '', repoUrl: service.repoUrl || '' });
    setError('');
    setFieldErrors({});
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setFieldErrors({});
    setSaving(true);
    try {
      if (editingId) await api.put(`/services/${editingId}`, form);
      else await api.post('/services', form);
      reset();
      await load();
    } catch (err) {
      setError(err.message);
      setFieldErrors(Object.fromEntries((err.errors || []).map((x) => [x.field, x.message])));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (service) => {
    if (!window.confirm(`Delete "${service.name}" and all of its deployments? This cannot be undone.`)) return;
    try {
      await api.delete(`/services/${service._id}`);
      if (editingId === service._id) reset();
      await load();
    } catch (err) {
      setLoadError(err.message);
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1>Services</h1>
        <p className="muted">The applications your team deploys. Deployments are logged against a service.</p>
      </div>

      <form className="card form-card" onSubmit={onSubmit} noValidate>
        <h2>{editingId ? 'Edit service' : 'Add a service'}</h2>
        {error && <div className="alert">{error}</div>}

        <div className="form-grid">
          <label>
            Name
            <input name="name" value={form.name} onChange={update} placeholder="payments-api" />
            {fieldErrors.name && <span role="alert" className="field-error">{fieldErrors.name}</span>}
          </label>
          <label>
            Repository URL (optional)
            <input name="repoUrl" value={form.repoUrl} onChange={update} placeholder="https://github.com/org/repo" />
            {fieldErrors.repoUrl && <span role="alert" className="field-error">{fieldErrors.repoUrl}</span>}
          </label>
          <label className="span-2">
            Description (optional)
            <input name="description" value={form.description} onChange={update} />
            {fieldErrors.description && <span role="alert" className="field-error">{fieldErrors.description}</span>}
          </label>
        </div>

        <div className="form-actions">
          <button className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving…' : editingId ? 'Save changes' : 'Add service'}
          </button>
          {editingId && (
            <button type="button" className="btn btn-ghost" onClick={reset}>
              Cancel
            </button>
          )}
        </div>
      </form>

      <section className="card">
        {loadError && <div className="alert">{loadError}</div>}
        {loading ? (
          <p className="muted">Loading services…</p>
        ) : services.length === 0 ? (
          <p className="empty">No services yet. Add your first service above, then log deployments for it.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th scope="col">Name</th>
                  <th scope="col">Description</th>
                  <th scope="col">Repository</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {services.map((s) => (
                  <tr key={s._id}>
                    <td><strong>{s.name}</strong></td>
                    <td>{s.description || <span className="muted">—</span>}</td>
                    <td>
                      {s.repoUrl ? (
                        <a href={s.repoUrl} target="_blank" rel="noreferrer">Open</a>
                      ) : (
                        <span className="muted">—</span>
                      )}
                    </td>
                    <td className="row-actions">
                      <button className="btn btn-ghost btn-sm" onClick={() => startEdit(s)}>Edit</button>
                      <button className="btn btn-danger btn-sm" onClick={() => remove(s)}>Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}