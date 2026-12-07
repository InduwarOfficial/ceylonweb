'use client';
import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

const PLATFORMS = ['Exness', 'Neex', 'Mexc', 'Weex', 'Binance'];

const TABS = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'members', label: 'Members' },
  { id: 'ids', label: 'Saved IDs' },
  { id: 'approve', label: 'Approve' },
  { id: 'email', label: 'Email' },
  { id: 'feedbacks', label: 'Feedback' },
  { id: 'messages', label: 'Messages' },
];

const EMPTY_SETTINGS = {
  admin_email: '',
  smtp_host: '',
  smtp_port: 587,
  smtp_user: '',
  smtp_from: '',
  smtp_secure: false,
  has_pass: false,
};

export default function AdminPage() {
  const router = useRouter();
  const [tab, setTab] = useState('dashboard');
  const [members, setMembers] = useState([]);
  const [ids, setIds] = useState([]);
  const [pending, setPending] = useState([]);
  const [feedbacks, setFeedbacks] = useState([]);
  const [messages, setMessages] = useState([]);
  const [settings, setSettings] = useState(EMPTY_SETTINGS);
  const [health, setHealth] = useState(null);
  const [smtpPass, setSmtpPass] = useState('');
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  // Saved ID form
  const [newId, setNewId] = useState({ platform: '', platform_id: '' });
  const [editPlatform, setEditPlatform] = useState({});

  // Approve edit state
  const [approveEdit, setApproveEdit] = useState({});

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [mRes, iRes, aRes, sRes, fRes, cRes, hRes] = await Promise.all([
        fetch('/api/admin/members'),
        fetch('/api/admin/ids'),
        fetch('/api/admin/approve'),
        fetch('/api/admin/settings'),
        fetch('/api/feedback'),
        fetch('/api/contact'),
        fetch('/api/admin/health'),
      ]);
      if (mRes.status === 401) {
        router.push('/admin/login');
        return;
      }
      const [m, i, a, s, f, c, h] = await Promise.all([
        mRes.json(),
        iRes.json(),
        aRes.json(),
        sRes.json(),
        fRes.json(),
        cRes.json(),
        hRes.json(),
      ]);
      setMembers(m.members || []);
      setIds(i.ids || []);
      setPending(a.pending || []);
      if (s.settings) setSettings(s.settings);
      setFeedbacks(f.feedbacks || []);
      setMessages(c.messages || []);
      setHealth(h);
    } catch {
      setError('Could not load data.');
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  function flash(successMsg, errorMsg) {
    if (successMsg) {
      setMsg(successMsg);
      setError('');
    }
    if (errorMsg) {
      setError(errorMsg);
      setMsg('');
    }
    setTimeout(() => {
      setMsg('');
      setError('');
    }, 4500);
  }

  async function logout() {
    await fetch('/api/admin/logout', { method: 'POST' });
    router.push('/admin/login');
  }

  /* ---------------- Members ---------------- */
  async function toggleMember(id, current) {
    const res = await fetch('/api/admin/members', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, is_enabled: !current }),
    });
    const data = await res.json();
    if (res.ok) {
      flash(`Member ${!current ? 'enabled' : 'disabled'}.`);
      loadAll();
    } else flash(null, data.error);
  }

  async function deleteMember(id) {
    if (!confirm('Delete this member permanently?')) return;
    const res = await fetch('/api/admin/members', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, action: 'delete' }),
    });
    if (res.ok) {
      flash('Member deleted.');
      loadAll();
    } else flash(null, 'Could not delete member.');
  }

  /* ---------------- Saved IDs ---------------- */
  async function addId(e) {
    e.preventDefault();
    const res = await fetch('/api/admin/ids', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newId),
    });
    const data = await res.json();
    if (res.ok) {
      flash(
        `ID saved.${
          data.autoApprovedCount > 0
            ? ` ${data.autoApprovedCount} pending member(s) approved automatically.`
            : ''
        }`
      );
      setNewId({ platform: '', platform_id: '' });
      loadAll();
    } else flash(null, data.error);
  }

  async function changeIdPlatform(id) {
    const platform = editPlatform[id];
    if (!platform) {
      flash(null, 'Choose a platform first.');
      return;
    }
    const res = await fetch('/api/admin/ids', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, platform }),
    });
    const data = await res.json();
    if (res.ok) {
      flash('Platform updated. The ID itself cannot be edited.');
      setEditPlatform({ ...editPlatform, [id]: '' });
      loadAll();
    } else flash(null, data.error);
  }

  async function deleteId(id) {
    if (!confirm('Delete this saved ID?')) return;
    const res = await fetch('/api/admin/ids', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
    });
    if (res.ok) {
      flash('Saved ID deleted.');
      loadAll();
    } else flash(null, 'Could not delete ID.');
  }

  /* ---------------- Approve ---------------- */
  async function approveAction(id, action) {
    let body = { id, action };
    if (action === 'save') {
      const edit = approveEdit[id] || {};
      body = { id, action, platform: edit.platform, platform_id: edit.platform_id };
    }
    const res = await fetch('/api/admin/approve', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    if (res.ok) {
      flash(
        action === 'approve'
          ? 'Member approved. They can now sign in.'
          : action === 'reject'
            ? 'Member rejected.'
            : 'Changes saved.'
      );
      loadAll();
    } else flash(null, data.error);
  }

  /* ---------------- Email settings ---------------- */
  async function saveSettings(e) {
    e.preventDefault();
    const res = await fetch('/api/admin/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...settings, smtp_pass: smtpPass }),
    });
    const data = await res.json();
    if (res.ok) {
      setSettings(data.settings);
      setSmtpPass('');
      flash('Email settings saved.');
    } else flash(null, data.error);
  }

  async function testEmail() {
    const res = await fetch('/api/admin/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'test', to: settings.admin_email }),
    });
    const data = await res.json();
    if (res.ok) flash(data.message);
    else flash(null, data.error);
  }

  const totalMembers = members.length;
  const newCount = members.filter((m) => m.member_type === 'new').length;
  const existingCount = members.filter((m) => m.member_type === 'existing').length;
  const pendingCount = pending.length;

  return (
    <div className="container">
      <header className="navbar">
        <Link href="/" className="logo">
          <span className="logo-mark">CT</span>
          <span>CeylonTraders</span>
        </Link>
        <div className="nav-actions">
          <Link href="/" className="btn btn-glass btn-sm">
            View site
          </Link>
          <span className="badge badge-outline">Admin</span>
          <button className="btn btn-glass btn-sm" onClick={logout}>
            Sign out
          </button>
        </div>
      </header>

      <div className="admin-layout">
        <aside className="admin-sidebar">
          {TABS.map((t) => (
            <button
              key={t.id}
              className={tab === t.id ? 'active' : ''}
              onClick={() => setTab(t.id)}
            >
              {t.label}
              {t.id === 'approve' && pendingCount > 0 && (
                <span className="badge" style={{ marginLeft: 'auto' }}>
                  {pendingCount}
                </span>
              )}
            </button>
          ))}
        </aside>

        <main className="admin-main">
          {msg && <div className="form-success">{msg}</div>}
          {error && <div className="form-error">{error}</div>}

          {loading ? (
            <div className="admin-panel" style={{ textAlign: 'center', padding: 70 }}>
              <div className="spinner" style={{ width: 30, height: 30, borderWidth: 3 }} />
              <p style={{ color: 'var(--ink-4)', marginTop: 14, fontSize: 13 }}>Loading</p>
            </div>
          ) : (
            <>
              {/* ================= DASHBOARD ================= */}
              {tab === 'dashboard' && (
                <div className="admin-panel">
                  <h2>Dashboard</h2>
                  <p className="panel-sub">
                    An overview of the CeylonTraders community and pending work.
                  </p>

                  <div className="admin-stats">
                    <div className="admin-stat">
                      <b>{totalMembers}</b>
                      <span>Total members</span>
                    </div>
                    <div className="admin-stat">
                      <b>{newCount}</b>
                      <span>New members</span>
                    </div>
                    <div className="admin-stat">
                      <b>{existingCount}</b>
                      <span>Existing members</span>
                    </div>
                    <div className="admin-stat">
                      <b>{pendingCount}</b>
                      <span>Awaiting approval</span>
                    </div>
                  </div>

                  <div className="admin-stats">
                    <div className="admin-stat">
                      <b>{ids.length}</b>
                      <span>Saved IDs</span>
                    </div>
                    <div className="admin-stat">
                      <b>{feedbacks.length}</b>
                      <span>Feedback entries</span>
                    </div>
                    <div className="admin-stat">
                      <b>{messages.length}</b>
                      <span>Contact messages</span>
                    </div>
                    <div className="admin-stat">
                      <b>{members.filter((m) => m.is_enabled).length}</b>
                      <span>Enabled members</span>
                    </div>
                  </div>

                  {health && (
                    <div
                      style={{
                        marginTop: 18,
                        padding: '20px 22px',
                        borderRadius: 'var(--r-lg)',
                        border: '1px solid var(--line-soft)',
                        background: 'var(--bg-soft)',
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: 12,
                          flexWrap: 'wrap',
                          marginBottom: 14,
                        }}
                      >
                        <b style={{ fontSize: 13.5 }}>System status</b>
                        <span className="badge badge-outline">{health.url || 'no URL'}</span>
                      </div>

                      <div
                        style={{
                          display: 'flex',
                          gap: 8,
                          flexWrap: 'wrap',
                          marginBottom: health.roleOk ? 12 : 14,
                        }}
                      >
                        <span
                          className={`badge ${health.roleOk ? 'badge-green' : 'badge-outline'}`}
                        >
                          Key role: {health.role}
                        </span>
                        {!health.roleOk && (
                          <span className="badge badge-outline">
                            SUPABASE_SERVICE_ROLE_KEY looks wrong
                          </span>
                        )}
                      </div>

                      <div style={{ display: 'grid', gap: 7 }}>
                        {(health.checks || []).map((c) => (
                          <div
                            key={c.table}
                            style={{
                              display: 'flex',
                              gap: 10,
                              alignItems: 'flex-start',
                              fontSize: 12.5,
                              lineHeight: 1.5,
                            }}
                          >
                            <span
                              style={{
                                width: 7,
                                height: 7,
                                borderRadius: '50%',
                                marginTop: 6,
                                flexShrink: 0,
                                background: c.ok ? 'var(--ink)' : 'transparent',
                                border: c.ok ? 'none' : '1.5px solid var(--ink)',
                              }}
                            />
                            <code style={{ flexShrink: 0 }}>{c.table}</code>
                            <span style={{ color: 'var(--ink-3)' }}>
                              {c.ok ? 'OK' : c.error}
                            </span>
                          </div>
                        ))}
                      </div>

                      {health.checks && health.checks.some((c) => !c.ok) && (
                        <p style={{ marginTop: 14, fontSize: 12.5, lineHeight: 1.6 }}>
                          Permission errors are fixed by running{' '}
                          <code>supabase/fix-permissions.sql</code> in the Supabase SQL Editor.
                        </p>
                      )}
                    </div>
                  )}

                  <p
                    style={{
                      marginTop: 18,
                      padding: '16px 18px',
                      borderRadius: 'var(--r-md)',
                      background: 'var(--bg-soft)',
                      border: '1px solid var(--line-soft)',
                      fontSize: 13,
                      lineHeight: 1.6,
                      color: 'var(--ink-3)',
                    }}
                  >
                    Tip — when an existing member registers with an ID that is not verified, the
                    registration succeeds but sign-in is blocked. Adding that ID in{' '}
                    <b style={{ color: 'var(--ink)' }}>Saved IDs</b> approves the member
                    automatically.
                  </p>
                </div>
              )}

              {/* ================= MEMBERS ================= */}
              {tab === 'members' && (
                <div className="admin-panel">
                  <h2>Members</h2>
                  <p className="panel-sub">
                    Every new and existing member. Enable or disable access at any time.
                  </p>

                  {members.length === 0 ? (
                    <div className="empty-state">
                      <div className="big">◎</div>
                      No members yet.
                    </div>
                  ) : (
                    <div className="table-wrap">
                      <table>
                        <thead>
                          <tr>
                            <th>Name</th>
                            <th>Email</th>
                            <th>Phone</th>
                            <th>Type</th>
                            <th>Platform / ID</th>
                            <th>Status</th>
                            <th>Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {members.map((m) => (
                            <tr key={m.id}>
                              <td>
                                <b>{m.name}</b>
                                <br />
                                <small style={{ color: 'var(--ink-4)' }}>{m.city}</small>
                              </td>
                              <td>{m.email}</td>
                              <td style={{ whiteSpace: 'nowrap' }}>{m.phone}</td>
                              <td>
                                <span className="badge badge-outline">
                                  {m.member_type === 'new' ? 'New' : 'Existing'}
                                </span>
                              </td>
                              <td>
                                {m.platform ? (
                                  <>
                                    <b>{m.platform}</b>
                                    <br />
                                    <small style={{ color: 'var(--ink-4)' }}>{m.platform_id}</small>
                                  </>
                                ) : (
                                  <span style={{ color: 'var(--ink-4)' }}>—</span>
                                )}
                              </td>
                              <td>
                                <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                                  <span
                                    className={`badge ${m.is_enabled ? 'badge-green' : 'badge-outline'}`}
                                  >
                                    {m.is_enabled ? 'Enabled' : 'Disabled'}
                                  </span>
                                  <span
                                    className={`badge ${m.approval_status === 'approved' ? 'badge-green' : 'badge-outline'}`}
                                  >
                                    {m.approval_status}
                                  </span>
                                </div>
                              </td>
                              <td>
                                <div className="row-actions">
                                  <button
                                    className={`btn btn-sm ${m.is_enabled ? 'btn-glass' : 'btn-emerald'}`}
                                    onClick={() => toggleMember(m.id, m.is_enabled)}
                                  >
                                    {m.is_enabled ? 'Disable' : 'Enable'}
                                  </button>
                                  <button
                                    className="btn btn-danger btn-sm"
                                    onClick={() => deleteMember(m.id)}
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
                </div>
              )}

              {/* ================= SAVED IDs ================= */}
              {tab === 'ids' && (
                <div className="admin-panel">
                  <h2>Saved IDs</h2>
                  <p className="panel-sub">
                    Add verified platform IDs manually. An existing member whose ID matches an entry
                    here is approved automatically. Only the platform can be changed after saving —
                    the ID itself is locked.
                  </p>

                  <form
                    onSubmit={addId}
                    style={{
                      padding: 22,
                      border: '1px solid var(--line-soft)',
                      borderRadius: 'var(--r-lg)',
                      background: 'var(--bg-soft)',
                      marginBottom: 26,
                    }}
                  >
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'minmax(0,1fr) minmax(0,1.4fr) auto',
                        gap: 12,
                        alignItems: 'end',
                      }}
                      className="id-add-row"
                    >
                      <div className="form-group" style={{ margin: 0 }}>
                        <label>Platform</label>
                        <select
                          value={newId.platform}
                          onChange={(e) => setNewId({ ...newId, platform: e.target.value })}
                          required
                        >
                          <option value="">Select</option>
                          {PLATFORMS.map((p) => (
                            <option key={p} value={p}>
                              {p}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="form-group" style={{ margin: 0 }}>
                        <label>ID / UID</label>
                        <input
                          value={newId.platform_id}
                          onChange={(e) => setNewId({ ...newId, platform_id: e.target.value })}
                          placeholder="Enter the platform ID or UID"
                          required
                        />
                      </div>
                      <button className="btn btn-primary" type="submit">
                        Save ID
                      </button>
                    </div>
                  </form>

                  {ids.length === 0 ? (
                    <div className="empty-state">
                      <div className="big">◇</div>
                      No saved IDs yet. Add your first one above.
                    </div>
                  ) : (
                    <div className="table-wrap">
                      <table>
                        <thead>
                          <tr>
                            <th>ID / UID</th>
                            <th>Platform</th>
                            <th>Change platform</th>
                            <th>Added</th>
                            <th>Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {ids.map((row) => (
                            <tr key={row.id}>
                              <td>
                                <b style={{ fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace' }}>
                                  {row.platform_id}
                                </b>
                              </td>
                              <td>
                                <span className="badge badge-outline">{row.platform}</span>
                              </td>
                              <td>
                                <select
                                  value={editPlatform[row.id] || ''}
                                  onChange={(e) =>
                                    setEditPlatform({ ...editPlatform, [row.id]: e.target.value })
                                  }
                                  className="inline-select"
                                >
                                  <option value="">Select new platform</option>
                                  {PLATFORMS.filter((p) => p !== row.platform).map((p) => (
                                    <option key={p} value={p}>
                                      {p}
                                    </option>
                                  ))}
                                </select>
                              </td>
                              <td style={{ whiteSpace: 'nowrap', color: 'var(--ink-4)' }}>
                                {new Date(row.created_at).toLocaleDateString()}
                              </td>
                              <td>
                                <div className="row-actions">
                                  <button
                                    className="btn btn-glass btn-sm"
                                    onClick={() => changeIdPlatform(row.id)}
                                  >
                                    Update
                                  </button>
                                  <button
                                    className="btn btn-danger btn-sm"
                                    onClick={() => deleteId(row.id)}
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
                </div>
              )}

              {/* ================= APPROVE ================= */}
              {tab === 'approve' && (
                <div className="admin-panel">
                  <h2>Approve</h2>
                  <p className="panel-sub">
                    Registrations waiting for ID verification. Edit the platform or ID, save your
                    changes, then approve or reject.
                  </p>

                  {pending.length === 0 ? (
                    <div className="empty-state">
                      <div className="big">✓</div>
                      Nothing waiting. Every registration has been reviewed.
                    </div>
                  ) : (
                    <div className="table-wrap">
                      <table>
                        <thead>
                          <tr>
                            <th>Registration</th>
                            <th>Platform</th>
                            <th>ID / UID</th>
                            <th>Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {pending.map((m) => {
                            const edit = approveEdit[m.id] || {
                              platform: m.platform || '',
                              platform_id: m.platform_id || '',
                            };
                            return (
                              <tr key={m.id}>
                                <td>
                                  <b>{m.name}</b>
                                  <br />
                                  <small style={{ color: 'var(--ink-4)', lineHeight: 1.7 }}>
                                    {m.email}
                                    <br />
                                    {m.phone} · {m.city} · {m.birthday}
                                  </small>
                                </td>
                                <td>
                                  <select
                                    value={edit.platform}
                                    onChange={(e) =>
                                      setApproveEdit({
                                        ...approveEdit,
                                        [m.id]: { ...edit, platform: e.target.value },
                                      })
                                    }
                                    className="inline-select"
                                  >
                                    <option value="">Select</option>
                                    {PLATFORMS.map((p) => (
                                      <option key={p} value={p}>
                                        {p}
                                      </option>
                                    ))}
                                  </select>
                                </td>
                                <td>
                                  <input
                                    value={edit.platform_id}
                                    onChange={(e) =>
                                      setApproveEdit({
                                        ...approveEdit,
                                        [m.id]: { ...edit, platform_id: e.target.value },
                                      })
                                    }
                                    className="inline-input"
                                    placeholder="ID / UID"
                                  />
                                </td>
                                <td>
                                  <div className="row-actions">
                                    <button
                                      className="btn btn-glass btn-sm"
                                      onClick={() => approveAction(m.id, 'save')}
                                    >
                                      Save
                                    </button>
                                    <button
                                      className="btn btn-emerald btn-sm"
                                      onClick={() => approveAction(m.id, 'approve')}
                                    >
                                      Approve
                                    </button>
                                    <button
                                      className="btn btn-danger btn-sm"
                                      onClick={() => approveAction(m.id, 'reject')}
                                    >
                                      Reject
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {/* ================= EMAIL ================= */}
              {tab === 'email' && (
                <div className="admin-panel">
                  <h2>Email</h2>
                  <p className="panel-sub">
                    Notification emails are sent here through SMTP whenever a member is waiting for
                    ID approval.
                  </p>

                  <form onSubmit={saveSettings} style={{ maxWidth: 620 }}>
                    <div className="form-group">
                      <label>Notification email</label>
                      <input
                        type="email"
                        value={settings.admin_email}
                        onChange={(e) =>
                          setSettings({ ...settings, admin_email: e.target.value })
                        }
                        placeholder="ceylontraders379@gmail.com"
                      />
                      <p className="field-hint">
                        Approval requests are delivered to this address.
                      </p>
                    </div>

                    <div className="form-row">
                      <div className="form-group">
                        <label>SMTP host</label>
                        <input
                          value={settings.smtp_host}
                          onChange={(e) => setSettings({ ...settings, smtp_host: e.target.value })}
                          placeholder="smtp.gmail.com"
                        />
                      </div>
                      <div className="form-group">
                        <label>SMTP port</label>
                        <input
                          type="number"
                          value={settings.smtp_port}
                          onChange={(e) => setSettings({ ...settings, smtp_port: e.target.value })}
                          placeholder="587"
                        />
                      </div>
                    </div>

                    <div className="form-row">
                      <div className="form-group">
                        <label>SMTP user</label>
                        <input
                          value={settings.smtp_user}
                          onChange={(e) => setSettings({ ...settings, smtp_user: e.target.value })}
                          placeholder="you@gmail.com"
                        />
                      </div>
                      <div className="form-group">
                        <label>
                          SMTP password{' '}
                          {settings.has_pass && <span className="badge badge-green">Saved</span>}
                        </label>
                        <input
                          type="password"
                          value={smtpPass}
                          onChange={(e) => setSmtpPass(e.target.value)}
                          placeholder={settings.has_pass ? 'Leave blank to keep current' : 'App password'}
                        />
                      </div>
                    </div>

                    <div className="form-group">
                      <label>From address</label>
                      <input
                        value={settings.smtp_from}
                        onChange={(e) => setSettings({ ...settings, smtp_from: e.target.value })}
                        placeholder="CeylonTraders <you@gmail.com>"
                      />
                    </div>

                    <div className="form-group">
                      <label
                        style={{ display: 'flex', alignItems: 'center', gap: 9, cursor: 'pointer' }}
                      >
                        <input
                          type="checkbox"
                          checked={settings.smtp_secure}
                          onChange={(e) =>
                            setSettings({ ...settings, smtp_secure: e.target.checked })
                          }
                        />
                        Use a secure connection (SSL — port 465)
                      </label>
                    </div>

                    <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 10 }}>
                      <button className="btn btn-primary" type="submit">
                        Save settings
                      </button>
                      <button className="btn btn-glass" type="button" onClick={testEmail}>
                        Send test email
                      </button>
                    </div>
                  </form>

                  <div
                    style={{
                      marginTop: 26,
                      padding: '18px 20px',
                      borderRadius: 'var(--r-md)',
                      background: 'var(--bg-soft)',
                      border: '1px solid var(--line-soft)',
                      fontSize: 13,
                      lineHeight: 1.65,
                      color: 'var(--ink-3)',
                      maxWidth: 620,
                    }}
                  >
                    <b style={{ color: 'var(--ink)' }}>Gmail setup</b>
                    <br />
                    Host <code>smtp.gmail.com</code> · Port <code>587</code> · User: your Gmail
                    address · Password: a Gmail{' '}
                    <b style={{ color: 'var(--ink)' }}>App Password</b> (Google Account → Security →
                    2-Step Verification → App passwords).
                  </div>
                </div>
              )}

              {/* ================= FEEDBACK ================= */}
              {tab === 'feedbacks' && (
                <div className="admin-panel">
                  <h2>Feedback</h2>
                  <p className="panel-sub">Feedback submitted by members from the homepage.</p>

                  {feedbacks.length === 0 ? (
                    <div className="empty-state">
                      <div className="big">★</div>
                      No feedback yet.
                    </div>
                  ) : (
                    <div className="table-wrap">
                      <table>
                        <thead>
                          <tr>
                            <th>Name</th>
                            <th>Rating</th>
                            <th>Message</th>
                            <th>Date</th>
                          </tr>
                        </thead>
                        <tbody>
                          {feedbacks.map((f) => (
                            <tr key={f.id}>
                              <td>
                                <b>{f.name}</b>
                              </td>
                              <td style={{ whiteSpace: 'nowrap' }}>{'★'.repeat(f.rating)}</td>
                              <td style={{ minWidth: 260 }}>{f.message}</td>
                              <td style={{ whiteSpace: 'nowrap', color: 'var(--ink-4)' }}>
                                {new Date(f.created_at).toLocaleDateString()}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {/* ================= MESSAGES ================= */}
              {tab === 'messages' && (
                <div className="admin-panel">
                  <h2>Messages</h2>
                  <p className="panel-sub">Messages sent through the contact page.</p>

                  {messages.length === 0 ? (
                    <div className="empty-state">
                      <div className="big">✉</div>
                      No messages yet.
                    </div>
                  ) : (
                    <div className="table-wrap">
                      <table>
                        <thead>
                          <tr>
                            <th>Name</th>
                            <th>Email</th>
                            <th>Subject</th>
                            <th>Message</th>
                            <th>Date</th>
                          </tr>
                        </thead>
                        <tbody>
                          {messages.map((m) => (
                            <tr key={m.id}>
                              <td>
                                <b>{m.name}</b>
                              </td>
                              <td>{m.email}</td>
                              <td>{m.subject || '—'}</td>
                              <td style={{ minWidth: 260 }}>{m.message}</td>
                              <td style={{ whiteSpace: 'nowrap', color: 'var(--ink-4)' }}>
                                {new Date(m.created_at).toLocaleDateString()}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
