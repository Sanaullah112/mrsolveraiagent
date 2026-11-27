import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, RefreshCw, Ban, RotateCcw, Trash2 } from 'lucide-react';
import { api, qs, useLoad, fmtDate } from '../api.js';
import { useAuth } from '../auth.jsx';
import { Badge, Empty, ErrorBox, PageHeader, Pager, Spinner, useToast } from '../components/ui.jsx';
import { CountBadges } from './Campaigns.jsx';

const FILTERS = ['', 'Queued', 'Scheduled', 'Sent', 'Delivered', 'Read', 'Failed', 'Cancelled', 'Draft'];

export default function CampaignDetail() {
  const { id } = useParams(); const toast = useToast(); const nav = useNavigate(); const { user } = useAuth();
  const [status, setStatus] = useState(''); const [page, setPage] = useState(1);
  const c = useLoad(() => api(`/campaigns/${id}`), [id]);
  const r = useLoad(() => api(`/campaigns/${id}/recipients?` + qs({ status, page, limit: 25 })), [id, status, page]);
  const live = c.data && ['Queued', 'Scheduled'].includes(c.data.status);
  useEffect(() => { if (!live) return; const t = setInterval(() => { c.reload(); r.reload(); }, 15000); return () => clearInterval(t); });

  if (c.loading) return <Spinner />;
  if (c.error) return <ErrorBox msg={c.error} onRetry={c.reload} />;
  const camp = c.data; const counts = camp.counts || {};
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  const act = async (path, msg, method = 'POST') => {
    try { const x = await api(`/campaigns/${id}${path}`, { method }); toast(msg(x)); c.reload(); r.reload(); } catch (e) { toast(e.message, 'err'); }
  };
  const items = r.data?.items || [];

  return (
    <>
      <Link to="/campaigns" className="mb-3 inline-flex items-center gap-1 text-sm font-semibold text-navy-700 hover:text-brand-600"><ArrowLeft size={16} />Back to campaigns</Link>
      <PageHeader title={camp.title} sub={`Created ${fmtDate(camp.createdAt)}${camp.scheduledAt ? ` · Scheduled for ${fmtDate(camp.scheduledAt)}` : ''}`}>
        <button className="btn-ghost" onClick={() => { c.reload(); r.reload(); }}><RefreshCw size={16} />Refresh</button>
        {counts.Failed > 0 && camp.status !== 'Cancelled' && <button className="btn-navy" onClick={() => act('/retry-failed', x => `${x.requeued} messages re-queued`)}><RotateCcw size={16} />Retry failed</button>}
        {['Scheduled', 'Queued', 'Draft'].includes(camp.status) && <button className="btn-danger" onClick={() => confirm('Cancel this campaign? Unsent messages will not be sent.') && act('/cancel', x => `${x.cancelled} messages cancelled`)}><Ban size={16} />Cancel campaign</button>}
        {user.role === 'admin' && ['Draft', 'Cancelled'].includes(camp.status) && <button className="btn-ghost text-red-600" onClick={async () => { if (!confirm('Delete this campaign?')) return; try { await api(`/campaigns/${id}`, { method: 'DELETE' }); nav('/campaigns'); } catch (e) { toast(e.message, 'err'); } }}><Trash2 size={16} /></button>}
      </PageHeader>

      <div className="mb-6 grid gap-4 lg:grid-cols-3">
        <div className="card space-y-2 p-5 text-sm">
          <div className="flex items-center gap-2"><Badge k={camp.channel} /><Badge k={camp.status} /></div>
          {camp.subject && <div><b>Subject:</b> {camp.subject}</div>}
          {camp.attachment && <div><b>Attachment:</b> {camp.attachment.originalName}</div>}
          {camp.waTemplate?.name && <div><b>WhatsApp template:</b> {camp.waTemplate.name} ({camp.waTemplate.language})</div>}
          <div className="whitespace-pre-wrap rounded-lg bg-navy-50 p-3">{camp.message}</div>
        </div>
        <div className="card p-5 lg:col-span-2">
          <h3 className="mb-3 font-bold">Delivery progress <span className="text-sm font-normal text-slate-500">({total} recipients)</span></h3>
          <CountBadges counts={counts} />
          <p className="mt-3 text-xs text-slate-500">Sent means the provider accepted the message. Delivered and Read are shown only when the provider confirms them.</p>
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 p-4"><h3 className="font-bold">Recipients</h3>
          <select className="input w-auto" value={status} onChange={e => { setStatus(e.target.value); setPage(1); }}>{FILTERS.map(s => <option key={s} value={s}>{s || 'All statuses'}</option>)}</select></div>
        {r.loading ? <Spinner /> : items.length === 0 ? <Empty>No recipients for this filter.</Empty> : (
          <div className="overflow-x-auto"><table className="w-full"><thead className="bg-navy-50"><tr><th className="th">Student</th><th className="th">Sent to</th><th className="th">Status</th><th className="th">Provider message ID</th><th className="th">Attempts</th><th className="th">Failure reason</th></tr></thead>
            <tbody>{items.map(x => (
              <tr key={x._id} className="border-t border-navy-100"><td className="td font-semibold">{x.student?.name || 'Removed student'}</td><td className="td">{x.to}</td><td className="td"><Badge k={x.status} /></td>
                <td className="td max-w-[200px] truncate text-xs text-slate-500" title={x.providerMessageId}>{x.providerMessageId || '-'}</td><td className="td">{x.attempts}</td><td className="td max-w-[320px] truncate text-xs text-red-700" title={x.error}>{x.error || ''}</td></tr>))}</tbody></table></div>)}
        <Pager page={r.data?.page} pages={r.data?.pages} onPage={setPage} />
      </div>
    </>
  );
}
