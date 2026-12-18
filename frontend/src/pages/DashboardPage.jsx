import { useEffect, useMemo, useState } from "react";
import api from "../api/client.js";
import { useAuth } from "../context/AuthContext.jsx";

const STATUSES = ["Applied", "Assessment", "Interview", "Selected", "Rejected"];
const TYPES = ["Internship", "Full-time", "Part-time"];
const WORK_MODES = ["Remote", "Hybrid", "On-site"];

const EMPTY_FORM = {
  companyName: "",
  jobTitle: "",
  applicationType: "Internship",
  location: "",
  workMode: "",
  applicationDate: new Date().toISOString().slice(0, 10),
  deadline: "",
  status: "Applied",
  compensation: "",
  jobDescription: "",
  applicationUrl: "",
  personalNotes: "",
};

function formatDate(value) {
  if (!value) return "Not set";
  return new Intl.DateTimeFormat(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(new Date(`${value.slice(0, 10)}T00:00:00`));
}

function applicationToForm(application) {
  return {
    ...EMPTY_FORM,
    ...Object.fromEntries(
      Object.keys(EMPTY_FORM).map((key) => [
        key,
        application?.[key] == null ? "" : application[key].slice?.(0, 10) || application[key],
      ]),
    ),
  };
}

export default function DashboardPage() {
  const { user } = useAuth();
  const [applications, setApplications] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, totalItems: 0 });
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  async function loadApplications() {
    setLoading(true);
    setError("");
    try {
      const params = { page, limit: 12 };
      if (search.trim()) params.search = search.trim();
      if (statusFilter) params.status = statusFilter;
      if (typeFilter) params.type = typeFilter;
      const { data } = await api.get("/applications", { params });
      setApplications(data.applications);
      setPagination(data.pagination);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Couldn't load applications.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadApplications();
  }, [page, statusFilter, typeFilter]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setPage(1);
      loadApplications();
    }, 300);
    return () => window.clearTimeout(timer);
  }, [search]);

  const stats = useMemo(() => ({
    total: pagination.totalItems,
    active: applications.filter((item) => ["Applied", "Assessment", "Interview"].includes(item.status)).length,
    interviews: applications.filter((item) => item.status === "Interview").length,
    selected: applications.filter((item) => item.status === "Selected").length,
  }), [applications, pagination.totalItems]);

  function openCreate() {
    setEditing(null);
    setForm({ ...EMPTY_FORM });
    setFormOpen(true);
  }

  function openEdit(application) {
    setEditing(application);
    setForm(applicationToForm(application));
    setFormOpen(true);
  }

  function updateField(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  async function saveApplication(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    const payload = { ...form };
    for (const key of ["location", "workMode", "deadline", "compensation", "jobDescription", "applicationUrl", "personalNotes"]) {
      if (payload[key] === "") payload[key] = null;
    }

    try {
      if (editing) {
        await api.patch(`/applications/${editing.id}`, payload);
      } else {
        await api.post("/applications", payload);
      }
      setFormOpen(false);
      setPage(1);
      await loadApplications();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Couldn't save the application.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteApplication(application) {
    if (!window.confirm(`Delete ${application.companyName} - ${application.jobTitle}?`)) return;
    try {
      await api.delete(`/applications/${application.id}`);
      await loadApplications();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Couldn't delete the application.");
    }
  }

  async function updateStatus(application, status) {
    try {
      await api.patch(`/applications/${application.id}`, { status });
      await loadApplications();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Couldn't update status.");
    }
  }

  return (
    <main className="dashboard">
      <div className="dashboard-header">
        <div>
          <p className="eyebrow">YOUR WORKSPACE</p>
          <h1 className="dashboard-heading">Welcome, {user.name}.</h1>
        </div>
        <button className="button button-primary" type="button" onClick={openCreate}>
          + Add application
        </button>
      </div>

      <section className="stats-grid" aria-label="Application summary">
        <article><span>Total applications</span><strong>{stats.total}</strong></article>
        <article><span>Active</span><strong>{stats.active}</strong></article>
        <article><span>Interviews</span><strong>{stats.interviews}</strong></article>
        <article><span>Selected</span><strong>{stats.selected}</strong></article>
      </section>

      <section className="tracker-card">
        <div className="tracker-toolbar">
          <label className="search-field">
            <span className="sr-only">Search applications</span>
            <input
              type="search"
              placeholder="Search company or role"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </label>
          <select aria-label="Filter by status" value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); setPage(1); }}>
            <option value="">All statuses</option>
            {STATUSES.map((status) => <option key={status}>{status}</option>)}
          </select>
          <select aria-label="Filter by type" value={typeFilter} onChange={(event) => { setTypeFilter(event.target.value); setPage(1); }}>
            <option value="">All types</option>
            {TYPES.map((type) => <option key={type}>{type}</option>)}
          </select>
        </div>

        {error && <p className="form-error" role="alert">{error}</p>}
        {loading ? (
          <div className="tracker-loading"><span className="spinner" />Loading applications…</div>
        ) : applications.length === 0 ? (
          <div className="dashboard-empty">
            <div className="empty-icon" aria-hidden="true">+</div>
            <h2>No applications found</h2>
            <p>Add your first opportunity or adjust the filters above.</p>
          </div>
        ) : (
          <div className="application-table-wrap">
            <table className="application-table">
              <thead>
                <tr>
                  <th>Company / role</th>
                  <th>Type</th>
                  <th>Deadline</th>
                  <th>Status</th>
                  <th><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {applications.map((application) => (
                  <tr key={application.id}>
                    <td>
                      <strong>{application.companyName}</strong>
                      <span>{application.jobTitle}</span>
                    </td>
                    <td>{application.applicationType}</td>
                    <td>{formatDate(application.deadline)}</td>
                    <td>
                      <select
                        className={`status-select status-${application.status.toLowerCase()}`}
                        aria-label={`Status for ${application.companyName}`}
                        value={application.status}
                        onChange={(event) => updateStatus(application, event.target.value)}
                      >
                        {STATUSES.map((status) => <option key={status}>{status}</option>)}
                      </select>
                    </td>
                    <td>
                      <div className="row-actions">
                        {application.applicationUrl && (
                          <a className="button button-secondary button-small" href={application.applicationUrl} target="_blank" rel="noreferrer">View</a>
                        )}
                        <button className="button button-secondary button-small" type="button" onClick={() => openEdit(application)}>Edit</button>
                        <button className="button button-quiet button-small" type="button" onClick={() => deleteApplication(application)}>Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {pagination.totalPages > 1 && (
          <div className="pagination">
            <button className="button button-secondary button-small" type="button" disabled={page <= 1} onClick={() => setPage((current) => current - 1)}>Previous</button>
            <span>Page {pagination.page} of {pagination.totalPages}</span>
            <button className="button button-secondary button-small" type="button" disabled={page >= pagination.totalPages} onClick={() => setPage((current) => current + 1)}>Next</button>
          </div>
        )}
      </section>

      {formOpen && (
        <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setFormOpen(false); }}>
          <section className="application-modal" role="dialog" aria-modal="true" aria-labelledby="application-form-title">
            <div className="modal-header">
              <div>
                <p className="eyebrow">{editing ? "UPDATE RECORD" : "NEW OPPORTUNITY"}</p>
                <h2 id="application-form-title">{editing ? "Edit application" : "Add application"}</h2>
              </div>
              <button className="icon-button" type="button" aria-label="Close" onClick={() => setFormOpen(false)}>×</button>
            </div>
            <form className="application-form" onSubmit={saveApplication}>
              <div className="form-grid">
                <label className="form-field">Company name<input name="companyName" value={form.companyName} onChange={updateField} required /></label>
                <label className="form-field">Job title<input name="jobTitle" value={form.jobTitle} onChange={updateField} required /></label>
                <label className="form-field">Type<select name="applicationType" value={form.applicationType} onChange={updateField}>{TYPES.map((type) => <option key={type}>{type}</option>)}</select></label>
                <label className="form-field">Status<select name="status" value={form.status} onChange={updateField}>{STATUSES.map((status) => <option key={status}>{status}</option>)}</select></label>
                <label className="form-field">Location<input name="location" value={form.location} onChange={updateField} /></label>
                <label className="form-field">Work mode<select name="workMode" value={form.workMode} onChange={updateField}><option value="">Not set</option>{WORK_MODES.map((mode) => <option key={mode}>{mode}</option>)}</select></label>
                <label className="form-field">Applied on<input type="date" name="applicationDate" value={form.applicationDate} onChange={updateField} required /></label>
                <label className="form-field">Deadline<input type="date" name="deadline" value={form.deadline} onChange={updateField} /></label>
                <label className="form-field">Stipend or salary<input name="compensation" value={form.compensation} onChange={updateField} /></label>
                <label className="form-field">Application link<input type="url" name="applicationUrl" value={form.applicationUrl} onChange={updateField} /></label>
                <label className="form-field form-field-wide">Job description<textarea name="jobDescription" value={form.jobDescription} onChange={updateField} rows="3" /></label>
                <label className="form-field form-field-wide">Personal notes<textarea name="personalNotes" value={form.personalNotes} onChange={updateField} rows="3" /></label>
              </div>
              {error && <p className="form-error" role="alert">{error}</p>}
              <div className="modal-actions">
                <button className="button button-secondary" type="button" onClick={() => setFormOpen(false)}>Cancel</button>
                <button className="button button-primary" type="submit" disabled={saving}>{saving ? "Saving…" : editing ? "Save changes" : "Add application"}</button>
              </div>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}
