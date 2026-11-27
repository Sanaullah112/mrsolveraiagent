import { Link } from 'react-router-dom';
import { Users, UserCheck, UserX, ShieldCheck, Send, CheckCheck, AlertOctagon, Clock, CalendarClock, AlertTriangle } from 'lucide-react';
import { api, useLoad, fmtDate } from '../api.js';
import { Badge, Empty, ErrorBox, PageHeader, Spinner, Stat } from '../components/ui.jsx';

const ORDER = ['Queued', 'Scheduled', 'Sent', 'Delivered', 'Read', 'Failed', 'Cancelled'];
const BAR = { Queued: 'bg-amber-400', Scheduled: 'bg-blue-400', Sent: 'bg-sky-400', Delivered: 'bg-emerald-500', Read: 'bg-teal-500', Failed: 'bg-red-500', Cancelled: 'bg-slate-400' };

export default function Dashboard() {
  const { data, loading, error, reload } = useLoad(async () => {
    const [summary, settings] = await Promise.all([api('/summary'), api('/settings')]);
    return { summary, settings };
  });
  if (loading) return <Spinner />;
  if (error) return <ErrorBox msg={error} onRetry={reload} />;
  const { summary: s, settings } = data;
  const m = s.messages || {};
  const total = ORDER.reduce((a, k) => a + (m[k] || 0), 0);
  const ch = {};
  (s.byChannel || []).forEach(x => { (ch[x._id.c] ??= {})[x._id.s] = x.n; });
  const missing = Object.entries(settings.integrations).filter(([k, v]) => !v && k !== 'ai').map(([k]) => k);

  return (
    <>
      <PageHeader title="Dashboard" sub="Overview of students and communication activity" />
      {missing.length > 0 && (
        <div className="mb-5 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <AlertTriangle className="mt-0.5 shrink-0" size={18} />
          <div>Not configured yet: <b>{missing.join(', ')}</b>. Add the credentials to the backend <code>.env</code> file. Campaigns on these channels cannot be approved until then. <Link to="/settings" className="font-semibold underline">See status</Link></div>
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Registered students" value={s.students.total} icon={Users} />
        <Stat label="Active students" value={s.students.active} icon={UserCheck} tone="green" />
        <Stat label="Inactive students" value={s.students.inactive} icon={UserX} />
        <Stat label="With messaging consent" value={s.students.consented} icon={ShieldCheck} tone="orange" />
        <Stat label="Messages sent to provider" value={(m.Sent || 0) + (m.Delivered || 0) + (m.Read || 0)} icon={Send} />
        <Stat label="Confirmed delivered" value={(m.Delivered || 0) + (m.Read || 0)} icon={CheckCheck} tone="green" />
        <Stat label="Failed" value={m.Failed || 0} icon={AlertOctagon} tone="red" />
        <Stat label="Pending (queued)" value={(m.Queued || 0)} icon={Clock} tone="orange" />
      </div>
      <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Scheduled campaigns" value={s.campaigns.Scheduled || 0} icon={CalendarClock} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className="card p-5">
          <h3 className="mb-4 font-bold">Message status</h3>
          {total === 0 ? <Empty>No messages yet.</Empty> : (
            <>
              <div className="flex h-4 overflow-hidden rounded-full bg-navy-50">
                {ORDER.filter(k => m[k]).map(k => <div key={k} className={BAR[k]} style={{ width: `${(m[k] / total) * 100}%` }} title={`${k}: ${m[k]}`} />)}
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2 text-sm">
                {ORDER.filter(k => m[k]).map(k => <div key={k} className="flex items-center gap-2"><span className={`h-3 w-3 rounded-full ${BAR[k]}`} />{k}: <b>{m[k]}</b></div>)}
              </div>
            </>
          )}
        </div>
        <div className="card p-5">
          <h3 className="mb-4 font-bold">By channel</h3>
          {Object.keys(ch).length === 0 ? <Empty>No sent messages yet.</Empty> : (
            <table className="w-full"><thead><tr><th className="th">Channel</th><th className="th">Sent</th><th className="th">Delivered</th><th className="th">Read</th><th className="th">Failed</th></tr></thead>
              <tbody>{Object.entries(ch).map(([c, v]) => (
                <tr key={c} className="border-t border-navy-100"><td className="td"><Badge k={c} /></td><td className="td">{v.Sent || 0}</td><td className="td">{v.Delivered || 0}</td><td className="td">{v.Read || 0}</td><td className="td">{v.Failed || 0}</td></tr>
              ))}</tbody></table>
          )}
        </div>
        <div className="card overflow-hidden">
          <div className="flex items-center justify-between p-5 pb-3"><h3 className="font-bold">Recent announcements</h3><Link to="/campaigns" className="text-sm font-semibold text-brand-600">View all</Link></div>
          {s.recentCampaigns.length === 0 ? <Empty>No campaigns yet.</Empty> : (
            <div className="overflow-x-auto"><table className="w-full"><tbody>
              {s.recentCampaigns.map(c => (
                <tr key={c._id} className="border-t border-navy-100"><td className="td"><Link className="font-semibold text-navy-800 hover:text-brand-600" to={`/campaigns/${c._id}`}>{c.title}</Link></td><td className="td"><Badge k={c.channel} /></td><td className="td"><Badge k={c.status} /></td><td className="td text-slate-500">{fmtDate(c.createdAt)}</td></tr>
              ))}</tbody></table></div>
          )}
        </div>
        <div className="card overflow-hidden">
          <div className="p-5 pb-3"><h3 className="font-bold">Recent communication activity</h3></div>
          {s.recentActivity.length === 0 ? <Empty>No activity yet.</Empty> : (
            <div className="overflow-x-auto"><table className="w-full"><tbody>
              {s.recentActivity.map(r => (
                <tr key={r._id} className="border-t border-navy-100"><td className="td">{r.student?.name || 'Removed student'}</td><td className="td text-slate-500">{r.campaign?.title}</td><td className="td"><Badge k={r.status} /></td></tr>
              ))}</tbody></table></div>
          )}
        </div>
      </div>
    </>
  );
}
