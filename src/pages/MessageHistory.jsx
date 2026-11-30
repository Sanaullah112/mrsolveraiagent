import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Swal from 'sweetalert2';
import { Search } from 'lucide-react';
import { api, qs, useLoad, fmtDate } from '../api.js';
import { Badge, Empty, ErrorBox, PageHeader, Pager, Spinner, useDebounced } from '../components/ui.jsx';

const ST = ['', 'Draft', 'Scheduled', 'Queued', 'Sent', 'Delivered', 'Read', 'Failed', 'Cancelled'];

export default function MessageHistory() {
  const [f, setF] = useState({ q: '', channel: '', status: '', course: '', date: '' });
  const [page, setPage] = useState(1);
  const q = useDebounced(f.q);
  const { date, ...filters } = f;
  const meta = useLoad(() => api('/students/meta'), []);
  const { data, loading, error, reload } = useLoad(() => api('/history?' + qs({
    ...filters,
    q,
    page,
    limit: 25,
    from: date,
    to: date ? date + 'T23:59:59' : '',
  })), [q, f.channel, f.status, f.course, date, page]);
  const lastErrorRef = useRef('');

  useEffect(() => {
    if (!error) {
      lastErrorRef.current = '';
      return;
    }
    const msg = typeof error === 'string' ? error : (error.message || 'Unable to load message history.');
    if (lastErrorRef.current === msg) return;
    lastErrorRef.current = msg;
    Swal.fire({
      icon: 'error',
      title: 'History Load Failed',
      text: msg,
      confirmButtonText: 'Retry',
      showCancelButton: true,
      cancelButtonText: 'Close',
      confirmButtonColor: '#2563eb',
    }).then((res) => {
      if (res.isConfirmed) reload();
    });
  }, [error, reload]);

  const set = (k, v) => { setF(s => ({ ...s, [k]: v })); setPage(1); };
  const items = data?.items || [];

  return (
    <div className="w-full max-w-full overflow-x-hidden">
      <PageHeader title="Message History" sub="Every message, with the real provider status" />
      <div className="card mb-4 grid grid-cols-1 gap-3 p-3 sm:grid-cols-2 sm:p-4 lg:grid-cols-6">
        <div className="relative sm:col-span-2 lg:col-span-2">
          <Search size={16} className="absolute left-3 top-2.5 text-slate-400" />
          <input className="input w-full pl-9" placeholder="Student name, number or provider ID" value={f.q} onChange={e => set('q', e.target.value)} />
        </div>
        <select className="input w-full" value={f.channel} onChange={e => set('channel', e.target.value)}>
          <option value="">All channels</option>
          <option value="whatsapp">WhatsApp</option>
          <option value="email">Email</option>
          <option value="sms">SMS</option>
        </select>
        <select className="input w-full" value={f.status} onChange={e => set('status', e.target.value)}>
          {ST.map(s => <option key={s} value={s}>{s || 'All statuses'}</option>)}
        </select>
        <select className="input w-full" value={f.course} onChange={e => set('course', e.target.value)}>
          <option value="">All courses</option>
          {(meta.data?.courses || []).map(c => <option key={c}>{c}</option>)}
        </select>
        <label className="sr-only" htmlFor="history-date">Filter by date</label>
        <input id="history-date" type="date" className="input w-full" value={f.date} onChange={e => set('date', e.target.value)} title="Date" />
      </div>
      <div className="card min-w-0 overflow-hidden">
        {loading ? <Spinner /> : error ? <div className="p-4"><ErrorBox msg={error} onRetry={reload} /></div> : items.length === 0 ? <Empty>No messages match these filters.</Empty> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px]">
              <thead className="bg-navy-50">
                <tr>
                  <th className="th">Date</th>
                  <th className="th">Campaign</th>
                  <th className="th">Student</th>
                  <th className="th">To</th>
                  <th className="th">Channel</th>
                  <th className="th">Status</th>
                  <th className="th">Provider ID</th>
                  <th className="th">Failure reason</th>
                </tr>
              </thead>
              <tbody>
                {items.map(x => (
                  <tr key={x._id} className="border-t border-navy-100">
                    <td className="td whitespace-nowrap text-slate-500">{fmtDate(x.sentAt || x.createdAt)}</td>
                    <td className="td">{x.campaign ? <Link className="font-semibold text-navy-800 hover:text-brand-600" to={`/campaigns/${x.campaign._id}`}>{x.campaign.title}</Link> : '-'}</td>
                    <td className="td">{x.student?.name || 'Removed student'}</td>
                    <td className="td whitespace-nowrap">{x.to}</td>
                    <td className="td whitespace-nowrap"><Badge k={x.channel} /></td>
                    <td className="td whitespace-nowrap"><Badge k={x.status} /></td>
                    <td className="td max-w-[160px] truncate text-xs text-slate-500" title={x.providerMessageId}>{x.providerMessageId || '-'}</td>
                    <td className="td max-w-[200px] truncate text-xs text-red-700 sm:max-w-[260px]" title={x.error}>{x.error || ''}</td>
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