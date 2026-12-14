import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import './App.css';

type Status = 'open' | 'in-progress' | 'resolved';
type Severity = 'low' | 'medium' | 'high';
type Priority = 'P1' | 'P2' | 'P3' | 'P4';

interface Incident {
  id: string;
  title: string;
  description: string;
  severity: Severity;
  priority: Priority;
  category: string;
  status: Status;
  createdAt: string;
  updatedAt: string;
}

interface IncidentInput {
  title: string;
  description: string;
  severity: Severity;
  priority: Priority;
  category: string;
  status: Status;
}

const blankIncident: IncidentInput = {
  title: '',
  description: '',
  severity: 'medium',
  priority: 'P3',
  category: '',
  status: 'open',
};

const statusLabels: Record<Status, string> = {
  open: 'Open',
  'in-progress': 'In progress',
  resolved: 'Resolved',
};

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...init?.headers },
  });
  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as {
      detail?: string;
      title?: string;
    } | null;
    throw new Error(body?.detail ?? body?.title ?? 'Request failed');
  }
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

function statusLabel(status: Status): string {
  return statusLabels[status];
}

export function App() {
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [severityFilter, setSeverityFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Incident | null>(null);
  const [viewing, setViewing] = useState<Incident | null>(null);
  const [form, setForm] = useState<IncidentInput>(blankIncident);
  const [saving, setSaving] = useState(false);

  const loadIncidents = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setIncidents(await request<Incident[]>('/api/incidents'));
    } catch {
      setError('Unable to load incidents. Check the API connection and try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadIncidents();
  }, [loadIncidents]);

  const visibleIncidents = useMemo(() => {
    const term = search.trim().toLowerCase();
    return incidents.filter((incident) => {
      const text = `${incident.title} ${incident.description} ${incident.category}`.toLowerCase();
      return (
        (!term || text.includes(term)) &&
        (statusFilter === 'all' || incident.status === statusFilter) &&
        (severityFilter === 'all' || incident.severity === severityFilter) &&
        (priorityFilter === 'all' || incident.priority === priorityFilter)
      );
    });
  }, [incidents, priorityFilter, search, severityFilter, statusFilter]);

  function openCreateForm() {
    setEditing(null);
    setForm(blankIncident);
    setFormOpen(true);
  }

  function openEditForm(incident: Incident) {
    setEditing(incident);
    setForm({
      title: incident.title,
      description: incident.description,
      severity: incident.severity,
      priority: incident.priority,
      category: incident.category,
      status: incident.status,
    });
    setFormOpen(true);
  }

  async function viewIncident(incident: Incident) {
    setError('');
    try {
      setViewing(await request<Incident>(`/api/incidents/${incident.id}`));
    } catch {
      setError('Unable to load incident details. Please try again.');
    }
  }

  async function saveIncident(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      const saved = editing
        ? await request<Incident>(`/api/incidents/${editing.id}`, {
            method: 'PATCH',
            body: JSON.stringify(form),
          })
        : await request<Incident>('/api/incidents', {
            method: 'POST',
            body: JSON.stringify(form),
          });
      setIncidents((current) =>
        editing
          ? current.map((item) => (item.id === saved.id ? saved : item))
          : [saved, ...current],
      );
      setFormOpen(false);
    } catch {
      setError('Unable to save this incident. Please review the fields and try again.');
    } finally {
      setSaving(false);
    }
  }

  async function deleteIncident(incident: Incident) {
    if (!window.confirm(`Delete "${incident.title}"? This cannot be undone.`)) return;
    setError('');
    try {
      await request<undefined>(`/api/incidents/${incident.id}`, { method: 'DELETE' });
      setIncidents((current) => current.filter((item) => item.id !== incident.id));
      if (viewing?.id === incident.id) setViewing(null);
    } catch {
      setError('Unable to delete this incident. Please try again.');
    }
  }

  const counts = {
    total: incidents.length,
    open: incidents.filter((incident) => incident.status === 'open').length,
    inProgress: incidents.filter((incident) => incident.status === 'in-progress').length,
    resolved: incidents.filter((incident) => incident.status === 'resolved').length,
  };

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="Incident tracker home">
          <span className="brand-mark">I</span>
          <span>
            incident<span className="brand-light">desk</span>
          </span>
        </a>
        <div className="topbar-right">
          <span className="system-status">
            <span /> Operations workspace
          </span>
        </div>
      </header>

      <div className="page-content">
        <section className="page-heading">
          <div>
            <p className="eyebrow">OPERATIONS / INCIDENTS</p>
            <h1>Incident tracker</h1>
            <p className="subheading">Monitor, triage, and resolve service disruptions.</p>
          </div>
          <button
            className="button button-secondary refresh-button"
            onClick={() => void loadIncidents()}
          >
            ↻ <span>Refresh</span>
          </button>
        </section>

        {error && (
          <div className="alert" role="alert">
            {error}
          </div>
        )}

        <section className="metrics" aria-label="Incident summary">
          <Metric label="Total incidents" value={counts.total} tone="neutral" />
          <Metric label="Open incidents" value={counts.open} tone="red" />
          <Metric label="In-progress incidents" value={counts.inProgress} tone="amber" />
          <Metric label="Resolved incidents" value={counts.resolved} tone="green" />
        </section>

        <section className="incident-panel" aria-label="Incidents">
          <div className="panel-heading">
            <div>
              <h2>All incidents</h2>
              <p>Review and manage reported service issues.</p>
            </div>
            <button className="button button-primary" onClick={openCreateForm}>
              ＋ New incident
            </button>
          </div>
          <div className="filters">
            <label className="search-control">
              <span className="search-icon" aria-hidden="true">
                ⌕
              </span>
              <input
                type="search"
                aria-label="Search incidents"
                placeholder="Search incidents..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </label>
            <Filter
              label="Status"
              value={statusFilter}
              onChange={setStatusFilter}
              options={[
                ['all', 'All statuses'],
                ['open', 'Open status'],
                ['in-progress', 'In progress'],
                ['resolved', 'Resolved'],
              ]}
            />
            <Filter
              label="Severity"
              value={severityFilter}
              onChange={setSeverityFilter}
              options={[
                ['all', 'All severities'],
                ['high', 'High'],
                ['medium', 'Medium'],
                ['low', 'Low'],
              ]}
            />
            <Filter
              label="Priority"
              value={priorityFilter}
              onChange={setPriorityFilter}
              options={[
                ['all', 'All priorities'],
                ['P1', 'P1'],
                ['P2', 'P2'],
                ['P3', 'P3'],
                ['P4', 'P4'],
              ]}
            />
          </div>
          <IncidentList
            loading={loading}
            incidentCount={incidents.length}
            incidents={visibleIncidents}
            onView={viewIncident}
            onEdit={openEditForm}
            onDelete={deleteIncident}
          />
        </section>
      </div>

      <IncidentFormDialog
        open={formOpen}
        editing={editing}
        form={form}
        saving={saving}
        onChange={setForm}
        onClose={() => setFormOpen(false)}
        onSubmit={saveIncident}
      />
      <IncidentDetailDialog
        incident={viewing}
        onClose={() => setViewing(null)}
        onEdit={(incident) => {
          setViewing(null);
          openEditForm(incident);
        }}
      />
    </main>
  );
}

function IncidentList({
  loading,
  incidentCount,
  incidents,
  onView,
  onEdit,
  onDelete,
}: {
  loading: boolean;
  incidentCount: number;
  incidents: Incident[];
  onView: (incident: Incident) => void;
  onEdit: (incident: Incident) => void;
  onDelete: (incident: Incident) => void;
}) {
  return (
    <>
      {loading ? (
        <div className="state-message">Loading incidents...</div>
      ) : incidents.length === 0 ? (
        <div className="state-message empty-state">
          <span className="empty-icon">✓</span>
          <strong>{incidentCount === 0 ? 'No incidents yet' : 'No matching incidents'}</strong>
          <span>
            {incidentCount === 0
              ? 'Create an incident to start tracking service issues.'
              : 'Try adjusting your search or filters.'}
          </span>
        </div>
      ) : (
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Incident</th>
                <th>Priority</th>
                <th>Severity</th>
                <th>Status</th>
                <th>Updated</th>
                <th>
                  <span className="visually-hidden">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {incidents.map((incident) => (
                <tr key={incident.id} aria-label={incident.title}>
                  <td>
                    <button className="incident-title" onClick={() => void onView(incident)}>
                      {incident.title}
                    </button>
                    <span className="incident-description">
                      {incident.category || incident.description || 'No description'}
                    </span>
                  </td>
                  <td>
                    <Badge kind={`priority-${incident.priority.toLowerCase()}`}>
                      {incident.priority}
                    </Badge>
                  </td>
                  <td>
                    <Badge kind={`severity-${incident.severity}`}>{incident.severity}</Badge>
                  </td>
                  <td>
                    <Badge kind={`status-${incident.status}`}>{statusLabel(incident.status)}</Badge>
                  </td>
                  <td className="date-cell">{new Date(incident.updatedAt).toLocaleDateString()}</td>
                  <td>
                    <div className="row-actions">
                      <button
                        aria-label={`View ${incident.title}`}
                        onClick={() => void onView(incident)}
                      >
                        View
                      </button>
                      <button
                        aria-label={`Edit ${incident.title}`}
                        onClick={() => onEdit(incident)}
                      >
                        Edit
                      </button>
                      <button
                        aria-label={`Delete ${incident.title}`}
                        className="delete-action"
                        onClick={() => void onDelete(incident)}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {!loading && incidentCount > 0 && (
        <footer className="table-footer">
          Showing {incidents.length} of {incidentCount} incidents
        </footer>
      )}
    </>
  );
}

function IncidentFormDialog({
  open,
  editing,
  form,
  saving,
  onChange,
  onClose,
  onSubmit,
}: {
  open: boolean;
  editing: Incident | null;
  form: IncidentInput;
  saving: boolean;
  onChange: (form: IncidentInput) => void;
  onClose: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}) {
  if (!open) return null;
  return (
    <div className="modal-backdrop" role="presentation">
      <section className="dialog" role="dialog" aria-modal="true" aria-labelledby="form-title">
        <div className="dialog-heading">
          <div>
            <p className="eyebrow">{editing ? 'UPDATE RECORD' : 'NEW RECORD'}</p>
            <h2 id="form-title">{editing ? 'Edit incident' : 'Create incident'}</h2>
          </div>
          <button className="icon-button" aria-label="Close form" onClick={onClose}>
            ×
          </button>
        </div>
        <form onSubmit={(event) => void onSubmit(event)}>
          <label>
            Title
            <input
              required
              maxLength={200}
              value={form.title}
              onChange={(event) => onChange({ ...form, title: event.target.value })}
            />
          </label>
          <label>
            Description
            <textarea
              maxLength={5000}
              rows={4}
              value={form.description}
              onChange={(event) => onChange({ ...form, description: event.target.value })}
            />
          </label>
          <div className="form-grid">
            <label>
              Incident severity
              <select
                value={form.severity}
                onChange={(event) =>
                  onChange({ ...form, severity: event.target.value as Severity })
                }
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </label>
            <label>
              Incident priority
              <select
                value={form.priority}
                onChange={(event) =>
                  onChange({ ...form, priority: event.target.value as Priority })
                }
              >
                <option>P1</option>
                <option>P2</option>
                <option>P3</option>
                <option>P4</option>
              </select>
            </label>
            <label>
              Category
              <input
                maxLength={100}
                value={form.category}
                onChange={(event) => onChange({ ...form, category: event.target.value })}
              />
            </label>
            <label>
              Status
              <select
                value={form.status}
                onChange={(event) => onChange({ ...form, status: event.target.value as Status })}
              >
                <option value="open">Open</option>
                <option value="in-progress">In progress</option>
                <option value="resolved">Resolved</option>
              </select>
            </label>
          </div>
          <div className="dialog-actions">
            <button type="button" className="button button-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="button button-primary" disabled={saving}>
              {saving ? 'Saving...' : editing ? 'Save changes' : 'Create incident'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

function IncidentDetailDialog({
  incident,
  onClose,
  onEdit,
}: {
  incident: Incident | null;
  onClose: () => void;
  onEdit: (incident: Incident) => void;
}) {
  if (!incident) return null;
  return (
    <div className="modal-backdrop" role="presentation">
      <section
        className="dialog detail-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="view-title"
      >
        <div className="dialog-heading">
          <div>
            <p className="eyebrow">INCIDENT DETAIL</p>
            <h2 id="view-title">{incident.title}</h2>
          </div>
          <button className="icon-button" aria-label="Close details" onClick={onClose}>
            ×
          </button>
        </div>
        <div className="detail-badges">
          <Badge kind={`priority-${incident.priority.toLowerCase()}`}>{incident.priority}</Badge>
          <Badge kind={`severity-${incident.severity}`}>{incident.severity}</Badge>
          <Badge kind={`status-${incident.status}`}>{statusLabel(incident.status)}</Badge>
        </div>
        <p className="detail-description">{incident.description || 'No description provided.'}</p>
        <p className="detail-category">Category: {incident.category || 'Uncategorized'}</p>
        <div className="dialog-actions">
          <button className="button button-secondary" onClick={onClose}>
            Close
          </button>
          <button className="button button-primary" onClick={() => onEdit(incident)}>
            Edit incident
          </button>
        </div>
      </section>
    </div>
  );
}

function Metric({ label, value, tone }: { label: string; value: number; tone: string }) {
  return (
    <article className="metric-card">
      <span className={`metric-icon ${tone}`}>◈</span>
      <div>
        <span className="metric-label">{label}</span>
        <strong>{value}</strong>
      </div>
    </article>
  );
}

function Badge({ kind, children }: { kind: string; children: string }) {
  return <span className={`badge ${kind}`}>{children}</span>;
}

function Filter({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: [string, string][];
}) {
  return (
    <label className="filter-control">
      <span className="visually-hidden">{label}</span>
      <select aria-label={label} value={value} onChange={(event) => onChange(event.target.value)}>
        {options.map(([option, text]) => (
          <option key={option} value={option}>
            {text}
          </option>
        ))}
      </select>
    </label>
  );
}
