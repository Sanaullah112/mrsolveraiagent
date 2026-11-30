import { useState } from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';
import { api, useLoad, fmtDate } from '../api.js';
import { useAuth } from '../auth.jsx';
import { ErrorBox, Field, PageHeader, Spinner, useToast } from '../components/ui.jsx';

const NAMES = { whatsapp: 'WhatsApp Business Cloud API', email: 'Email (SMTP)', sms: 'SMS gateway', ai: 'AI provider' };

function Institute({ initial, admin }) {
  const toast = useToast(); const [v, setV] = useState(initial);
  const save = async e => { e.preventDefault(); try { await api('/settings', { method: 'PUT', body: v }); toast('Settings saved'); } catch (x) { toast(x.message, 'err'); } };
  return (
    <form onSubmit={save} className="card space-y-3 p-5"><h3 className="font-bold">Institute details</h3>
      <Field label="Institute name"><input className="input" disabled={!admin} value={v.name} onChange={e => setV({ ...v, name: e.target.value })} /></Field>
      <Field label="Contact details"><input className="input" disabled={!admin} value={v.contact} onChange={e => setV({ ...v, contact: e.target.value })} placeholder="Phone, email, address" /></Field>
      {admin && <button className="btn-primary">Save</button>}</form>
  );
}

function Password() {
  const toast = useToast(); const [p, setP] = useState({ current: '', next: '' });
  const save = async e => { e.preventDefault(); try { await api('/auth/password', { method: 'POST', body: p }); toast('Password changed'); setP({ current: '', next: '' }); } catch (x) { toast(x.message, 'err'); } };
  return (
    <form onSubmit={save} className="card space-y-3 p-5"><h3 className="font-bold">Change my password</h3>
      <Field label="Current password"><input type="password" className="input" value={p.current} onChange={e => setP({ ...p, current: e.target.value })} required /></Field>
      <Field label="New password (10+ characters)"><input type="password" className="input" value={p.next} onChange={e => setP({ ...p, next: e.target.value })} required minLength={10} /></Field>
      <button className="btn-navy">Update password</button></form>
  );
}

function Email() {
  const toast = useToast(); const { user, updateSession } = useAuth();
  const [v, setV] = useState({ current: '', email: user.email });
  const save = async e => {
    e.preventDefault();
    try {
      const result = await api('/auth/email', { method: 'POST', body: v });
      updateSession(result.token, result.user);
      setV({ current: '', email: result.user.email });
      toast('Email changed');
    } catch (x) { toast(x.message, 'err'); }
  };
  return (
    <form onSubmit={save} className="card space-y-3 p-5"><h3 className="font-bold">Change my email</h3>
      <Field label="New email"><input type="email" className="input" value={v.email} onChange={e => setV({ ...v, email: e.target.value })} required /></Field>
      <Field label="Current password"><input type="password" className="input" value={v.current} onChange={e => setV({ ...v, current: e.target.value })} required /></Field>
      <button className="btn-navy">Update email</button></form>
  );
}

function Users() {
  const toast = useToast(); const { user } = useAuth();
  const { data, loading, reload } = useLoad(() => api('/auth/users'), []);
  const [n, setN] = useState({ name: '', email: '', password: '', role: 'staff' });
  const add = async e => { e.preventDefault(); try { await api('/auth/users', { method: 'POST', body: n }); toast('User created'); setN({ name: '', email: '', password: '', role: 'staff' }); reload(); } catch (x) { toast(x.message, 'err'); } };
  const toggle = async u => { try { await api(`/auth/users/${u.id}`, { method: 'PATCH', body: { active: !u.active } }); reload(); } catch (x) { toast(x.message, 'err'); } };
  return (
    <div className="card p-5"><h3 className="mb-3 font-bold">Users and roles</h3>
      {loading ? <Spinner /> : <table className="mb-4 w-full"><tbody>{(data || []).map(u => (
        <tr key={u.id} className="border-t border-navy-100"><td className="td font-semibold">{u.name}</td><td className="td text-slate-500">{u.email}</td><td className="td">{u.role}</td>
          <td className="td text-right">{u.id !== user.id && <button className="btn-ghost btn-sm" onClick={() => toggle(u)}>{u.active ? 'Disable' : 'Enable'}</button>}</td></tr>))}</tbody></table>}
      <form onSubmit={add} className="grid gap-3 sm:grid-cols-2">
        <input className="input" placeholder="Name" value={n.name} onChange={e => setN({ ...n, name: e.target.value })} required />
        <input className="input" type="email" placeholder="Email" value={n.email} onChange={e => setN({ ...n, email: e.target.value })} required />
        <input className="input" type="password" placeholder="Password (10+ characters)" minLength={10} value={n.password} onChange={e => setN({ ...n, password: e.target.value })} required />
        <select className="input" value={n.role} onChange={e => setN({ ...n, role: e.target.value })}><option value="staff">Staff</option><option value="admin">Admin</option></select>
        <button className="btn-primary sm:col-span-2">Add user</button></form></div>
  );
}

function Audit() {
  const { data, loading } = useLoad(() => api('/audit?limit=30'), []);
  return (
    <div className="card overflow-hidden"><h3 className="p-5 pb-3 font-bold">Audit log (latest 30)</h3>
      {loading ? <Spinner /> : <div className="overflow-x-auto"><table className="w-full"><tbody>{(data?.items || []).map(a => (
        <tr key={a._id} className="border-t border-navy-100"><td className="td text-slate-500">{fmtDate(a.createdAt)}</td><td className="td font-semibold">{a.action}</td><td className="td text-slate-500">{a.actorEmail || '-'}</td></tr>))}</tbody></table></div>}</div>
  );
}

export default function SettingsPage() {
  const { user } = useAuth(); const admin = user.role === 'admin';
  const { data, loading, error, reload } = useLoad(() => api('/settings'), []);
  if (loading) return <Spinner />;
  if (error) return <ErrorBox msg={error} onRetry={reload} />;
  return (
    <>
      <PageHeader title="Settings" sub="Institute details, integration status and users" />
      <div className="grid gap-6 lg:grid-cols-2">
        <Institute initial={data.institute} admin={admin} />
        <div className="card p-5"><h3 className="mb-3 font-bold">Integration status</h3>
          <ul className="space-y-2">{Object.entries(data.integrations).map(([k, ok]) => (
            <li key={k} className="flex items-center justify-between rounded-lg bg-navy-50 px-3 py-2 text-sm"><span>{NAMES[k] || k}</span>
              <span className={`flex items-center gap-1 font-semibold ${ok ? 'text-emerald-700' : 'text-red-600'}`}>{ok ? <CheckCircle2 size={16} /> : <XCircle size={16} />}{ok ? 'Configured' : 'Not configured'}</span></li>))}</ul>
          <p className="mt-3 text-xs text-slate-500">API keys and passwords live only in the backend <code>.env</code> file. They are never shown here or stored in the browser.</p></div>
        <Password />
        <Email />
        {admin && <Users />}
        {admin && <div className="lg:col-span-2"><Audit /></div>}
      </div>
    </>
  );
}
