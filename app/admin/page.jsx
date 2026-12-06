'use client';
import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

const PLATFORMS = ['Exness', 'Neex', 'Mexc', 'Weex'];

const TABS = [
  { id: 'dashboard', label: '📊 Dashboard' },
  { id: 'members', label: '👥 Members' },
  { id: 'ids', label: '🪪 ID' },
  { id: 'approve', label: '✅ Approve' },
  { id: 'email', label: '📧 Email' },
  { id: 'feedbacks', label: '⭐ Feedbacks' },
  { id: 'messages', label: '💬 Messages' },
];

export default function AdminPage() {
  const router = useRouter();
  const [tab, setTab] = useState('dashboard');
  const [members, setMembers] = useState([]);
  const [ids, setIds] = useState([]);
  const [pending, setPending] = useState([]);
  const [feedbacks, setFeedbacks] = useState([]);
  const [messages, setMessages] = useState([]);
  const [settings, setSettings] = useState({ admin_email: '', smtp_host: '', smtp_port: 587, smtp_user: '', smtp_from: '', smtp_secure: false, has_pass: false });
  const [smtpPass, setSmtpPass] = useState('');
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  // ID Form
  const [newId, setNewId] = useState({ platform: '', platform_id: '' });
  const [editPlatform, setEditPlatform] = useState({}); // id -> platform

  // Approve edit
  const [approveEdit, setApproveEdit] = useState({}); // id -> {platform, platform_id}

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [mRes, iRes, aRes, sRes, fRes, cRes] = await Promise.all([
        fetch('/api/admin/members'),
        fetch('/api/admin/ids'),
        fetch('/api/admin/approve'),
        fetch('/api/admin/settings'),
        fetch('/api/feedback'),
        fetch('/api/contact'),
      ]);
      if (mRes.status === 401) {
        router.push('/admin/login');
        return;
      }
      const m = await mRes.json();
      const i = await iRes.json();
      const a = await aRes.json();
      const s = await sRes.json();
      const f = await fRes.json();
      const c = await cRes.json();
      setMembers(m.members || []);
      setIds(i.ids || []);
      setPending(a.pending || []);
      if (s.settings) setSettings(s.settings);
      setFeedbacks(f.feedbacks || []);
      setMessages(c.messages || []);
    } catch {
      setError('Data load වෙන්න බැරි වුණා.');
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => { loadAll(); }, [loadAll]);

  function flash(successMsg, errorMsg) {
    if (successMsg) { setMsg(successMsg); setError(''); }
    if (errorMsg) { setError(errorMsg); setMsg(''); }
    setTimeout(() => { setMsg(''); setError(''); }, 4000);
  }

  async function logout() {
    await fetch('/api/admin/logout', { method: 'POST' });
    router.push('/admin/login');
  }

  // ---------- Members ----------
  async function toggleMember(id, current) {
    const res = await fetch('/api/admin/members', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, is_enabled: !current }),
    });
    const data = await res.json();
    if (res.ok) {
      flash(`Member එක ${!current ? 'Enabled' : 'Disabled'} කරපුණා.`);
      loadAll();
    } else flash(null, data.error);
  }

  async function deleteMember(id) {
    if (!confirm('මේ Member එක Delete කරන්න ඕනද?')) return;
    const res = await fetch('/api/admin/members', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, action: 'delete' }),
    });
    if (res.ok) { flash('Member එක Delete කරපුණා.'); loadAll(); }
  }

  // ---------- IDs ----------
  async function addId(e) {
    e.preventDefault();
    const res = await fetch('/api/admin/ids', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newId),
    });
    const data = await res.json();
    if (res.ok) {
      flash(`ID එක Save කරපුණා! ${data.autoApprovedCount > 0 ? `🎉 ${data.autoApprovedCount} Pending Member(ලා) Auto Approve වුණා.` : ''}`);
      setNewId({ platform: '', platform_id: '' });
      loadAll();
    } else flash(null, data.error);
  }

  async function changeIdPlatform(id) {
    const platform = editPlatform[id];
    if (!platform) { flash(null, 'Platform එකක් තෝරන්න.'); return; }
    const res = await fetch('/api/admin/ids', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, platform }),
    });
    const data = await res.json();
    if (res.ok) { flash('Platform එක Change කරපුණා.'); loadAll(); }
    else flash(null, data.error);
  }

  async function deleteId(id) {
    if (!confirm('මේ Saved ID එක Delete කරන්න ඕනද?')) return;
    const res = await fetch('/api/admin/ids', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
    });
    if (res.ok) { flash('ID එක Delete කරපුණා.'); loadAll(); }
  }

  // ---------- Approve ----------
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
      flash(action === 'approve' ? '✅ Member එක Approve කරපුණා. දැන් එයාට Sign In කරන්න පුළුවන්!' : action === 'reject' ? '❌ Member එක Reject කරපුණා.' : '💾 Edit කරලා Save කරපුණා.');
      loadAll();
    } else flash(null, data.error);
  }

  // ---------- Email Settings ----------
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
      flash('📧 Email / SMTP Settings Save කරපුණා!');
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
          <span>Ceylon<span className="gold-text">Traders</span></span>
        </Link>
        <div className="nav-actions">
          <span className="badge badge-gold">🔐 Admin Panel</span>
          <button className="btn btn-glass btn-sm" onClick={logout}>Logout</button>
        </div>
      </header>

      <div className="admin-layout">
        <aside className="admin-sidebar">
          {TABS.map((t) => (
            <button key={t.id} className={tab === t.id ? 'active' : ''} onClick={() => setTab(t.id)}>
              {t.label}
              {t.id === 'approve' && pendingCount > 0 && (
                <span className="badge badge-gold" style={{ marginLeft: 'auto' }}>{pendingCount}</span>
              )}
            </button>
          ))}
        </aside>

        <main className="admin-main">
          {msg && <div className="form-success">{msg}</div>}
          {error && <div className="form-error">{error}</div>}

          {loading ? (
            <div className="admin-panel" style={{ textAlign: 'center', padding: 60 }}>
              <div className="spinner" style={{ width: 36, height: 36, borderWidth: 4, color: 'var(--gold)' }} />
              <p style={{ color: 'var(--muted)', marginTop: 14 }}>Loading...</p>
            </div>
          ) : (
            <>
              {/* ===== DASHBOARD ===== */}
              {tab === 'dashboard' && (
                <div className="admin-panel">
                  <h2>📊 Dashboard</h2>
                  <p className="panel-sub">CeylonTraders Admin Panel එකට පිළිගනිමු.</p>
                  <div className="admin-stats">
                    <div className="admin-stat"><b>{totalMembers}</b><span>මුළු Members ලා</span></div>
                    <div className="admin-stat"><b>{newCount}</b><span>New Members</span></div>
                    <div className="admin-stat"><b>{existingCount}</b><span>Existing Members</span></div>
                    <div className="admin-stat"><b>{pendingCount}</b><span>Approve වෙන්න තියෙනවා</span></div>
                  </div>
                  <div className="admin-stats">
                    <div className="admin-stat"><b>{ids.length}</b><span>Saved IDs</span></div>
                    <div className="admin-stat"><b>{feedbacks.length}</b><span>Feedbacks</span></div>
                    <div className="admin-stat"><b>{messages.length}</b><span>Contact Messages</span></div>
                    <div className="admin-stat"><b>{members.filter((m) => m.is_enabled).length}</b><span>Enabled Members</span></div>
                  </div>
                  <p style={{ color: 'var(--muted)', fontSize: '0.92rem' }}>
                    💡 <b>Tip:</b> Existing Member කෙනෙක් Register වෙලා ID එක Approve වෙන්න තියෙනවනම්, ඒ ID එක <b>ID</b> Section එකෙන් Manual Add කරාම එයා Auto Approve වෙනවා.
                  </p>
                </div>
              )}

              {/* ===== MEMBERS ===== */}
              {tab === 'members' && (
                <div className="admin-panel">
                  <h2>👥 Members</h2>
                  <p className="panel-sub">New සහ Existing Members ලා ඔක්කොම මෙතන පෙන්නනවා. හැමෝටම Enable / Disable කරන්න පුළුවන්.</p>
                  {members.length === 0 ? (
                    <div className="empty-state"><div className="big">👥</div>තවම Members ලා නැහැ.</div>
                  ) : (
                    <div className="table-wrap">
                      <table>
                        <thead>
                          <tr><th>Name</th><th>Email</th><th>Phone</th><th>Type</th><th>Platform / ID</th><th>Status</th><th>Approval</th><th>Actions</th></tr>
                        </thead>
                        <tbody>
                          {members.map((m) => (
                            <tr key={m.id}>
                              <td><b>{m.name}</b><br /><small style={{ color: 'var(--muted)' }}>{m.city} • {m.birthday}</small></td>
                              <td>{m.email}</td>
                              <td>{m.phone}</td>
                              <td><span className={`badge ${m.member_type === 'new' ? 'badge-green' : 'badge-gold'}`}>{m.member_type === 'new' ? 'New' : 'Existing'}</span></td>
                              <td>{m.platform ? <>{m.platform}<br /><small style={{ color: 'var(--muted)' }}>{m.platform_id}</small></> : '—'}</td>
                              <td><span className={`badge ${m.is_enabled ? 'badge-green' : 'badge-red'}`}>{m.is_enabled ? 'Enabled' : 'Disabled'}</span></td>
                              <td><span className={`badge ${m.approval_status === 'approved' ? 'badge-green' : m.approval_status === 'pending' ? 'badge-gold' : 'badge-red'}`}>{m.approval_status}</span></td>
                              <td>
                                <div className="row-actions">
                                  <button className={`btn btn-sm ${m.is_enabled ? 'btn-danger' : 'btn-emerald'}`} onClick={() => toggleMember(m.id, m.is_enabled)}>
                                    {m.is_enabled ? 'Disable' : 'Enable'}
                                  </button>
                                  <button className="btn btn-glass btn-sm" onClick={() => deleteMember(m.id)}>Delete</button>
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

              {/* ===== IDs ===== */}
              {tab === 'ids' && (
                <div className="admin-panel">
                  <h2>🪪 ID Section</h2>
                  <p className="panel-sub">Manual ID Add කරන්න. මේ IDs වලට ගැලපෙන Members ලා Auto Approve වෙනවා. ⚠️ ID එක Edit කරන්න බැහැ — Platform එක විතරක් Change කරන්න පුළුවන්.</p>

                  <form className="inline-form" onSubmit={addId}>
                    <div className="form-group">
                      <label>Platform</label>
                      <select value={newId.platform} onChange={(e) => setNewId({ ...newId, platform: e.target.value })} required>
                        <option value="">-- තෝරන්න --</option>
                        {PLATFORMS.map((p) => <option key={p} value={p}>{p}</option>)}
                      </select>
                    </div>
                    <div className="form-group">
                      <label>ID / UID</label>
                      <input value={newId.platform_id} onChange={(e) => setNewId({ ...newId, platform_id: e.target.value })} required placeholder="ID එක මෙතන ටයිප් කරන්න" />
                    </div>
                    <button className="btn btn-gold" type="submit">+ New ID Add කරන්න</button>
                  </form>

                  {ids.length === 0 ? (
                    <div className="empty-state"><div className="big">🪪</div>තවම Saved IDs නැහැ. උඩින් අලුත් ID එකක් Add කරන්න.</div>
                  ) : (
                    <div className="table-wrap">
                      <table>
                        <thead><tr><th>Platform</th><th>ID / UID</th><th>Added Date</th><th>Platform Change කරන්න</th><th>Actions</th></tr></thead>
                        <tbody>
                          {ids.map((s) => (
                            <tr key={s.id}>
                              <td><span className="badge badge-gold">{s.platform}</span></td>
                              <td><b>{s.platform_id}</b></td>
                              <td>{new Date(s.created_at).toLocaleDateString()}</td>
                              <td>
                                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                                  <select
                                    value={editPlatform[s.id] || s.platform}
                                    onChange={(e) => setEditPlatform({ ...editPlatform, [s.id]: e.target.value })}
                                    style={{ padding: '8px 10px', borderRadius: 10, background: 'rgba(255,255,255,.05)', border: '1px solid var(--border)', color: 'var(--text)' }}
                                  >
                                    {PLATFORMS.map((p) => <option key={p} value={p}>{p}</option>)}
                                  </select>
                                  <button className="btn btn-glass btn-sm" onClick={() => changeIdPlatform(s.id)}>Save</button>
                                </div>
                              </td>
                              <td><button className="btn btn-danger btn-sm" onClick={() => deleteId(s.id)}>Delete</button></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {/* ===== APPROVE ===== */}
              {tab === 'approve' && (
                <div className="admin-panel">
                  <h2>✅ Approve Section</h2>
                  <p className="panel-sub">ID Approve වෙන්න තියෙන Members ලා. Platform සහ ID Edit කරලා Save කරන්න, නැත්නම් Approve / Reject කරන්න.</p>
                  {pending.length === 0 ? (
                    <div className="empty-state"><div className="big">🎉</div>Approve වෙන්න තියෙන Members ලා නැහැ. හැමෝම Done!</div>
                  ) : (
                    <div className="table-wrap">
                      <table>
                        <thead><tr><th>Member Details</th><th>Platform (Edit)</th><th>ID (Edit)</th><th>Actions</th></tr></thead>
                        <tbody>
                          {pending.map((m) => {
                            const edit = approveEdit[m.id] || { platform: m.platform || '', platform_id: m.platform_id || '' };
                            return (
                              <tr key={m.id}>
                                <td>
                                  <b>{m.name}</b><br />
                                  <small style={{ color: 'var(--muted)' }}>{m.email} • {m.phone} • {m.city} • {m.birthday}</small>
                                </td>
                                <td>
                                  <select
                                    value={edit.platform}
                                    onChange={(e) => setApproveEdit({ ...approveEdit, [m.id]: { ...edit, platform: e.target.value } })}
                                    style={{ padding: '9px 11px', borderRadius: 10, background: 'rgba(255,255,255,.05)', border: '1px solid var(--border)', color: 'var(--text)', minWidth: 130 }}
                                  >
                                    <option value="">-- තෝරන්න --</option>
                                    {PLATFORMS.map((p) => <option key={p} value={p}>{p}</option>)}
                                  </select>
                                </td>
                                <td>
                                  <input
                                    value={edit.platform_id}
                                    onChange={(e) => setApproveEdit({ ...approveEdit, [m.id]: { ...edit, platform_id: e.target.value } })}
                                    style={{ padding: '9px 11px', borderRadius: 10, background: 'rgba(255,255,255,.05)', border: '1px solid var(--border)', color: 'var(--text)', minWidth: 150 }}
                                    placeholder="ID එක"
                                  />
                                </td>
                                <td>
                                  <div className="row-actions">
                                    <button className="btn btn-glass btn-sm" onClick={() => approveAction(m.id, 'save')}>💾 Save</button>
                                    <button className="btn btn-emerald btn-sm" onClick={() => approveAction(m.id, 'approve')}>✅ Approve</button>
                                    <button className="btn btn-danger btn-sm" onClick={() => approveAction(m.id, 'reject')}>❌ Reject</button>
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

              {/* ===== EMAIL / SMTP ===== */}
              {tab === 'email' && (
                <div className="admin-panel">
                  <h2>📧 Email Section</h2>
                  <p className="panel-sub">Existing Member කෙනෙක් Register වෙලා ID Approve වෙන්න තියෙනවනම්, මේ Email එකට Notification එක යනවා. SMTP Settings මෙතනින් දාන්න.</p>
                  <form onSubmit={saveSettings} style={{ maxWidth: 640 }}>
                    <div className="form-group">
                      <label>Admin Notification Email (මේකට තමා Message එක එන්නේ)</label>
                      <input type="email" value={settings.admin_email} onChange={(e) => setSettings({ ...settings, admin_email: e.target.value })} placeholder="ceylontraders379@gmail.com" />
                    </div>
                    <div className="form-row">
                      <div className="form-group">
                        <label>SMTP Host</label>
                        <input value={settings.smtp_host} onChange={(e) => setSettings({ ...settings, smtp_host: e.target.value })} placeholder="smtp.gmail.com" />
                      </div>
                      <div className="form-group">
                        <label>SMTP Port</label>
                        <input type="number" value={settings.smtp_port} onChange={(e) => setSettings({ ...settings, smtp_port: e.target.value })} placeholder="587" />
                      </div>
                    </div>
                    <div className="form-row">
                      <div className="form-group">
                        <label>SMTP User</label>
                        <input value={settings.smtp_user} onChange={(e) => setSettings({ ...settings, smtp_user: e.target.value })} placeholder="you@gmail.com" />
                      </div>
                      <div className="form-group">
                        <label>SMTP Password {settings.has_pass && <span className="badge badge-green">Saved ✓</span>}</label>
                        <input type="password" value={smtpPass} onChange={(e) => setSmtpPass(e.target.value)} placeholder={settings.has_pass ? 'වෙනස් කරන්න ඕන නම් අලුත් එක දාන්න' : 'SMTP Password / App Password'} />
                      </div>
                    </div>
                    <div className="form-group">
                      <label>SMTP From (From Email)</label>
                      <input value={settings.smtp_from} onChange={(e) => setSettings({ ...settings, smtp_from: e.target.value })} placeholder="CeylonTraders <you@gmail.com>" />
                    </div>
                    <div className="form-group">
                      <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}>
                        <input type="checkbox" checked={settings.smtp_secure} onChange={(e) => setSettings({ ...settings, smtp_secure: e.target.checked })} style={{ width: 'auto' }} />
                        Secure Connection (SSL - Port 465 වලට)
                      </label>
                    </div>
                    <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 8 }}>
                      <button className="btn btn-gold" type="submit">💾 Save Settings</button>
                      <button className="btn btn-glass" type="button" onClick={testEmail}>✉️ Test Email යවන්න</button>
                    </div>
                  </form>
                  <div style={{ marginTop: 26, padding: 18, borderRadius: 14, background: 'rgba(245,197,24,.07)', border: '1px solid var(--border-gold)', fontSize: '0.9rem', color: 'var(--muted)' }}>
                    <b style={{ color: 'var(--gold-2)' }}>💡 Gmail SMTP Guide:</b> Host: <code>smtp.gmail.com</code> • Port: <code>587</code> • User: ඔබේ Gmail එක • Password: Gmail එකේ <b>App Password</b> එකක් හදලා දාන්න (Google Account → Security → 2-Step Verification → App Passwords).
                  </div>
                </div>
              )}

              {/* ===== FEEDBACKS ===== */}
              {tab === 'feedbacks' && (
                <div className="admin-panel">
                  <h2>⭐ Feedbacks</h2>
                  <p className="panel-sub">Members ලා දෙන Feedbacks.</p>
                  {feedbacks.length === 0 ? (
                    <div className="empty-state"><div className="big">⭐</div>තවම Feedbacks නැහැ.</div>
                  ) : (
                    <div className="table-wrap">
                      <table>
                        <thead><tr><th>Name</th><th>Rating</th><th>Message</th><th>Date</th></tr></thead>
                        <tbody>
                          {feedbacks.map((f) => (
                            <tr key={f.id}>
                              <td><b>{f.name}</b></td>
                              <td><span className="stars" style={{ margin: 0 }}>{'★'.repeat(f.rating)}</span></td>
                              <td>{f.message}</td>
                              <td>{new Date(f.created_at).toLocaleDateString()}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {/* ===== MESSAGES ===== */}
              {tab === 'messages' && (
                <div className="admin-panel">
                  <h2>💬 Contact Messages</h2>
                  <p className="panel-sub">Contact Page එකෙන් එන Messages.</p>
                  {messages.length === 0 ? (
                    <div className="empty-state"><div className="big">💬</div>තවම Messages නැහැ.</div>
                  ) : (
                    <div className="table-wrap">
                      <table>
                        <thead><tr><th>Name</th><th>Email</th><th>Subject</th><th>Message</th><th>Date</th></tr></thead>
                        <tbody>
                          {messages.map((m) => (
                            <tr key={m.id}>
                              <td><b>{m.name}</b></td>
                              <td>{m.email}</td>
                              <td>{m.subject || '—'}</td>
                              <td>{m.message}</td>
                              <td>{new Date(m.created_at).toLocaleDateString()}</td>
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
