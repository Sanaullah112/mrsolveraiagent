import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, RefreshCw } from 'lucide-react';
import { api, qs, useLoad, fmtDate } from '../api.js';
import { Badge, Empty, ErrorBox, PageHeader, Pager, Spinner } from '../components/ui.jsx';

const TABS = [['', 'All'], ['whatsapp', 'WhatsApp'], ['email', 'Email'], ['sms', 'SMS']];
const STATUSES = ['', 'Draft', 'Scheduled', 'Queued', 'Completed', 'Cancelled'];

export function CountBadges({ counts = {} }) {
  const e = Object.entries(counts).filter(([, n]) => n);
  if (!e.length) return <span className="text-slate-400">-</span>;
  return <div className="flex flex-wrap gap-1">{e.map(([k, n]) => <span key={k} title={k}><Badge k={k}>{k} {n}</Badge></span>)}</div>;
}

export default function Campaigns() {
  const nav = useNavigate();
  const [channel, setChannel] = useState(''); const [status, setStatus] = useState(''); const [page, setPage] = useState(1);
  const { data, loading, error, reload } = useLoad(() => api('/campaigns?' + qs({ channel, status, page, limit: 20 })), [channel, status, page]);
  const items = data?.items || [];
  return (
    <>
      <PageHeader title="Campaigns" sub="WhatsApp, email and SMS campaigns, including scheduled ones">
        <button className="btn-ghost" onClick={reload}><RefreshCw size={16} />Refresh</button>
        <button className="btn-primary" onClick={() => nav('/compose')}><Plus size={16} />New announcement</button>
      </PageHeader>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {TABS.map(([k, l]) => <button key={k} onClick={() => { setChannel(k); setPage(1); }} className={`rounded-lg px-4 py-1.5 text-sm font-semibold ${channel === k ? 'bg-navy-800 text-white' : 'border border-navy-200 bg-white text-navy-800'}`}>{l}</button>)}
        <select className="input ml-auto w-auto" value={status} onChange={e => { setStatus(e.target.value); setPage(1); }}>{STATUSES.map(s => <option key={s} value={s}>{s || 'All statuses'}</option>)}</select>
      </div>
      <div className="card overflow-hidden">
        {loading ? <Spinner /> : error ? <div className="p-4"><ErrorBox msg={error} onRetry={reload} /></div> : items.length === 0 ? <Empty>No campaigns yet.</Empty> : (
          <div className="overflow-x-auto"><table className="w-full"><thead className="bg-navy-50"><tr><th className="th">Title</th><th className="th">Channel</th><th className="th">Status</th><th className="th">Recipients</th><th className="th">Scheduled for</th><th className="th">Created</th></tr></thead>
            <tbody>{items.map(c => (
              <tr key={c._id} className="border-t border-navy-100 hover:bg-navy-50/50">
                <td className="td"><Link to={`/campaigns/${c._id}`} className="font-semibold text-navy-800 hover:text-brand-600">{c.title}</Link></td>
                <td className="td"><Badge k={c.channel} /></td><td className="td"><Badge k={c.status} /></td>
                <td className="td"><CountBadges counts={c.counts} /></td>
                <td className="td text-slate-500">{c.scheduledAt ? fmtDate(c.scheduledAt) : '-'}</td><td className="td text-slate-500">{fmtDate(c.createdAt)}</td>
              </tr>))}</tbody></table></div>)}
        <Pager page={data?.page} pages={data?.pages} onPage={setPage} />
      </div>
    </>
  );
}
