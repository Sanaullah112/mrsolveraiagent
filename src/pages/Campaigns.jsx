import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Swal from 'sweetalert2';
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
  const lastErrorRef = useRef('');

  useEffect(() => {
    if (!error) {
      lastErrorRef.current = '';
      return;
    }
    const msg = typeof error === 'string' ? error : (error.message || 'Unable to load campaigns.');
    if (lastErrorRef.current === msg) return;
    lastErrorRef.current = msg;
    Swal.fire({
      icon: 'error',
      title: 'Campaigns Load Failed',
      text: msg,
      confirmButtonText: 'Retry',
      showCancelButton: true,
      cancelButtonText: 'Close',
      confirmButtonColor: '#2563eb',
    }).then((res) => {
      if (res.isConfirmed) reload();
    });
  }, [error, reload]);

  const handleRefresh = async () => {
    await reload();
    Swal.fire({
      toast: true,
      position: 'top-end',
      icon: 'success',
      title: 'Campaigns refreshed',
      showConfirmButton: false,
      timer: 1500,
    });
  };

  const items = data?.items || [];

  return (
    <div className="w-full max-w-full overflow-x-hidden">
      <PageHeader title="Campaigns" sub="WhatsApp, email and SMS campaigns, including scheduled ones">
        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
          <button type="button" className="btn-ghost flex-1 sm:flex-initial" onClick={handleRefresh}><RefreshCw size={16} />Refresh</button>
          <button type="button" className="btn-primary flex-1 sm:flex-initial" onClick={() => nav('/compose')}><Plus size={16} />New announcement</button>
        </div>
      </PageHeader>
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
        <div className="flex flex-wrap gap-2">
          {TABS.map(([k, l]) => (
            <button
              key={k}
              type="button"
              onClick={() => { setChannel(k); setPage(1); }}
              className={`rounded-lg px-3.5 py-1.5 text-sm font-semibold sm:px-4 ${channel === k ? 'bg-navy-800 text-white' : 'border border-navy-200 bg-white text-navy-800'}`}
            >
              {l}
            </button>
          ))}
        </div>
        <select className="input w-full sm:ml-auto sm:w-auto" value={status} onChange={e => { setStatus(e.target.value); setPage(1); }}>
          {STATUSES.map(s => <option key={s} value={s}>{s || 'All statuses'}</option>)}
        </select>
      </div>
      <div className="card min-w-0 overflow-hidden">
        {loading ? <Spinner /> : error ? <div className="p-4"><ErrorBox msg={error} onRetry={reload} /></div> : items.length === 0 ? <Empty>No campaigns yet.</Empty> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[740px]">
              <thead className="bg-navy-50">
                <tr>
                  <th className="th">Title</th>
                  <th className="th">Channel</th>
                  <th className="th">Status</th>
                  <th className="th">Recipients</th>
                  <th className="th">Scheduled for</th>
                  <th className="th">Created</th>
                </tr>
              </thead>
              <tbody>
                {items.map(c => (
                  <tr key={c._id} className="border-t border-navy-100 hover:bg-navy-50/50">
                    <td className="td"><Link to={`/campaigns/${c._id}`} className="font-semibold text-navy-800 hover:text-brand-600">{c.title}</Link></td>
                    <td className="td whitespace-nowrap"><Badge k={c.channel} /></td>
                    <td className="td whitespace-nowrap"><Badge k={c.status} /></td>
                    <td className="td"><CountBadges counts={c.counts} /></td>
                    <td className="td whitespace-nowrap text-slate-500">{c.scheduledAt ? fmtDate(c.scheduledAt) : '-'}</td>
                    <td className="td whitespace-nowrap text-slate-500">{fmtDate(c.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pager page={data?.page} pages={data?.pages} onPage={setPage} />
      </div>
    </div>
  );
}