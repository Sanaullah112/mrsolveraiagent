import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Swal from 'sweetalert2';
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
    try {
      const x = await api(`/campaigns/${id}${path}`, { method });
      const text = msg(x);
      toast(text);
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'success',
        title: text,
        showConfirmButton: false,
        timer: 2500,
        timerProgressBar: true,
      });
      c.reload();
      r.reload();
    } catch (e) {
      toast(e.message, 'err');
      Swal.fire({
        icon: 'error',
        title: 'Action Failed',
        text: e.message || 'Could not complete campaign action.',
        confirmButtonColor: '#2563eb',
      });
    }
  };

  const handleCancel = async () => {
    const res = await Swal.fire({
      icon: 'warning',
      title: 'Cancel this campaign?',
      text: 'Unsent messages will not be sent.',
      showCancelButton: true,
      confirmButtonText: 'Yes, cancel it',
      cancelButtonText: 'Keep campaign',
      confirmButtonColor: '#dc2626',
    });
    if (res.isConfirmed) {
      act('/cancel', x => `${x.cancelled} messages cancelled`);
    }
  };

  const handleDelete = async () => {
    const res = await Swal.fire({
      icon: 'warning',
      title: 'Delete this campaign?',
      text: 'This action cannot be undone.',
      showCancelButton: true,
      confirmButtonText: 'Delete',
      cancelButtonText: 'Cancel',
      confirmButtonColor: '#dc2626',
    });
    if (!res.isConfirmed) return;
    try {
      await api(`/campaigns/${id}`, { method: 'DELETE' });
      nav('/campaigns');
    } catch (e) {
      toast(e.message, 'err');
      Swal.fire({
        icon: 'error',
        title: 'Delete Failed',
        text: e.message || 'Could not delete campaign.',
        confirmButtonColor: '#2563eb',
      });
    }
  };

  const items = r.data?.items || [];

  return (
    <div className="w-full max-w-full overflow-x-hidden">
      <Link to="/campaigns" className="mb-3 inline-flex items-center gap-1 text-sm font-semibold text-navy-700 hover:text-brand-600">
        <ArrowLeft size={16} />Back to campaigns
      </Link>
      <PageHeader title={camp.title} sub={`Created ${fmtDate(camp.createdAt)}${camp.scheduledAt ? ` · Scheduled for ${fmtDate(camp.scheduledAt)}` : ''}`}>
        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
          <button type="button" className="btn-ghost flex-1 sm:flex-initial" onClick={() => { c.reload(); r.reload(); }}>
            <RefreshCw size={16} />Refresh
          </button>
          {counts.Failed > 0 && camp.status !== 'Cancelled' && (
            <button type="button" className="btn-navy flex-1 sm:flex-initial" onClick={() => act('/retry-failed', x => `${x.requeued} messages re-queued`)}>
              <RotateCcw size={16} />Retry failed
            </button>
          )}
          {['Scheduled', 'Queued', 'Draft'].includes(camp.status) && (
            <button type="button" className="btn-danger flex-1 sm:flex-initial" onClick={handleCancel}>
              <Ban size={16} />Cancel campaign
            </button>
          )}
          {user.role === 'admin' && ['Draft', 'Cancelled'].includes(camp.status) && (
            <button type="button" className="btn-ghost text-red-600" onClick={handleDelete}>
              <Trash2 size={16} />
            </button>
          )}
        </div>
      </PageHeader>

      <div className="mb-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="card min-w-0 space-y-2 p-4 text-sm sm:p-5">
          <div className="flex flex-wrap items-center gap-2"><Badge k={camp.channel} /><Badge k={camp.status} /></div>
          {camp.subject && <div className="break-words"><b>Subject:</b> {camp.subject}</div>}
          {camp.attachment && <div className="break-words"><b>Attachment:</b> {camp.attachment.originalName}</div>}
          {camp.waTemplate?.name && <div className="break-words"><b>WhatsApp template:</b> {camp.waTemplate.name} ({camp.waTemplate.language})</div>}
          <div className="whitespace-pre-wrap break-words rounded-lg bg-navy-50 p-3">{camp.message}</div>
        </div>
        <div className="card min-w-0 p-4 sm:p-5 lg:col-span-2">
          <h3 className="mb-3 font-bold">Delivery progress <span className="text-sm font-normal text-slate-500">({total} recipients)</span></h3>
          <CountBadges counts={counts} />
          <p className="mt-3 text-xs text-slate-500">Sent means the provider accepted the message. Delivered and Read are shown only when the provider confirms them.</p>
        </div>
      </div>

      <div className="card min-w-0 overflow-hidden">
        <div className="flex flex-col gap-2 p-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <h3 className="font-bold">Recipients</h3>
          <select className="input w-full sm:w-auto" value={status} onChange={e => { setStatus(e.target.value); setPage(1); }}>
            {FILTERS.map(s => <option key={s} value={s}>{s || 'All statuses'}</option>)}
          </select>
        </div>
        {r.loading ? <Spinner /> : items.length === 0 ? <Empty>No recipients for this filter.</Empty> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px]">
              <thead className="bg-navy-50">
                <tr>
                  <th className="th">Student</th>
                  <th className="th">Sent to</th>
                  <th className="th">Status</th>
                  <th className="th">Provider message ID</th>
                  <th className="th">Attempts</th>
                  <th className="th">Failure reason</th>
                </tr>
              </thead>
              <tbody>
                {items.map(x => (
                  <tr key={x._id} className="border-t border-navy-100">
                    <td className="td font-semibold">{x.student?.name || 'Removed student'}</td>
                    <td className="td whitespace-nowrap">{x.to}</td>
                    <td className="td whitespace-nowrap"><Badge k={x.status} /></td>
                    <td className="td max-w-[200px] truncate text-xs text-slate-500" title={x.providerMessageId}>{x.providerMessageId || '-'}</td>
                    <td className="td">{x.attempts}</td>
                    <td className="td max-w-[240px] truncate text-xs text-red-700 sm:max-w-[320px]" title={x.error}>{x.error || ''}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pager page={r.data?.page} pages={r.data?.pages} onPage={setPage} />
      </div>
    </div>
  );
}