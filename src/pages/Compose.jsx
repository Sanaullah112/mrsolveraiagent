import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import Swal from 'sweetalert2';
import { Paperclip, Send, Save, CalendarClock, Users as UsersIcon, X, Loader2 } from 'lucide-react';
import { api, qs, useLoad } from '../api.js';
import { Badge, Field, Modal, PageHeader, Spinner, useDebounced, useToast } from '../components/ui.jsx';

const CH = [['whatsapp', 'WhatsApp', 'Primary channel'], ['email', 'Email', 'Detailed messages'], ['sms', 'SMS', 'Short notices']];

function Picker({ picked, onClose, onSave }) {
  const [q, setQ] = useState(''); const dq = useDebounced(q);
  const [sel, setSel] = useState(new Set(picked));
  const { data, loading } = useLoad(() => api('/students?' + qs({ q: dq, consent: 'true', status: 'active', limit: 50 })), [dq]);
  const items = data?.items || [];
  const toggle = id => setSel(s => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  return (
    <Modal title="Choose students" onClose={onClose} wide>
      <input className="input mb-3 w-full" placeholder="Search name, ID or phone (shows active students with consent)" value={q} onChange={e => setQ(e.target.value)} />
      <div className="max-h-80 overflow-y-auto rounded-lg border border-navy-100">
        {loading ? <Spinner /> : items.map(s => (
          <label key={s._id} className="flex cursor-pointer items-center gap-3 border-b border-navy-50 px-3 py-2 text-sm hover:bg-navy-50">
            <input type="checkbox" className="shrink-0" checked={sel.has(s._id)} onChange={() => toggle(s._id)} />
            <span className="font-semibold">{s.name}</span><span className="truncate text-slate-500">{s.course} {s.batch}</span></label>))}
        {!loading && items.length === 0 && <div className="p-6 text-center text-sm text-slate-500">No matching students.</div>}
      </div>
      <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"><span className="text-sm text-slate-600">{sel.size} selected</span>
        <div className="flex justify-end gap-2"><button type="button" className="btn-ghost" onClick={onClose}>Cancel</button><button type="button" className="btn-primary" onClick={() => onSave([...sel])}>Use selection</button></div></div>
    </Modal>
  );
}

export default function Compose() {
  const toast = useToast(); const nav = useNavigate();
  const init = useLocation().state || {};
  const [f, setF] = useState({ title: init.title || '', channel: init.channel || 'whatsapp', subject: init.subject || '', message: init.message || '', course: '', batch: '', section: '', schedule: '', tplName: '', tplLang: 'en', tplParams: 'student_name,message' });
  const [mode, setMode] = useState(init.studentIds?.length ? 'selected' : 'filters');
  const [picked, setPicked] = useState(init.studentIds || []);
  const [picker, setPicker] = useState(false);
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [draft, setDraft] = useState(null);
  const [busy, setBusy] = useState(false);
  const meta = useLoad(() => api('/students/meta'), []);
  const m = meta.data || { courses: [], batches: [], sections: [] };
  const set = (k, v) => setF(s => ({ ...s, [k]: v }));

  async function upload(e) {
    const fl = e.target.files[0]; if (!fl) return;
    const fd = new FormData(); fd.append('file', fl); setUploading(true);
    try {
      const uploaded = await api('/uploads', { method: 'POST', form: fd });
      setFile(uploaded);
      setDraft(null);
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'success',
        title: 'Attachment uploaded',
        showConfirmButton: false,
        timer: 2000,
      });
    } catch (x) {
      toast(x.message, 'err');
      Swal.fire({
        icon: 'error',
        title: 'Upload Failed',
        text: x.message || 'Could not upload file.',
        confirmButtonColor: '#2563eb',
      });
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  }

  const body = () => ({
    title: f.title, message: f.message, channel: f.channel, subject: f.channel === 'email' ? f.subject || f.title : undefined,
    audience: mode === 'selected' ? { studentIds: picked } : { course: f.course || undefined, batch: f.batch || undefined, section: f.section || undefined },
    attachmentId: file?.id, aiAuditId: init.aiAuditId || undefined,
    waTemplate: f.channel === 'whatsapp' && f.tplName ? { name: f.tplName, language: f.tplLang, params: f.tplParams.split(',').map(s => s.trim()).filter(Boolean) } : undefined
  });

  async function saveDraft() {
    if (!f.title.trim() || !f.message.trim()) {
      toast('Title and message are required', 'err');
      Swal.fire({
        icon: 'warning',
        title: 'Missing Fields',
        text: 'Title and message are required.',
        confirmButtonColor: '#2563eb',
      });
      return;
    }
    if (mode === 'selected' && !picked.length) {
      toast('Choose at least one student', 'err');
      Swal.fire({
        icon: 'warning',
        title: 'No Students Selected',
        text: 'Choose at least one student.',
        confirmButtonColor: '#2563eb',
      });
      return;
    }
    setBusy(true);
    try {
      const r = draft ? await api(`/campaigns/${draft.campaign._id}`, { method: 'PUT', body: body() }) : await api('/campaigns', { method: 'POST', body: body() });
      setDraft(r);
      const msg = `Draft saved: ${r.eligible} eligible recipients`;
      toast(msg);
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'success',
        title: msg,
        showConfirmButton: false,
        timer: 2500,
      });
    } catch (e) {
      toast(e.message, 'err');
      Swal.fire({
        icon: 'error',
        title: 'Draft Save Failed',
        text: e.message || 'Could not save draft.',
        confirmButtonColor: '#2563eb',
      });
    } finally {
      setBusy(false);
    }
  }

  async function approve(schedule) {
    const when = schedule ? new Date(f.schedule) : null;
    const res = await Swal.fire({
      icon: 'question',
      title: when ? 'Schedule campaign?' : 'Send campaign now?',
      text: `Approve and ${when ? 'schedule for ' + when.toLocaleString() : 'send now'}: ${draft.eligible} individual ${f.channel} messages?`,
      showCancelButton: true,
      confirmButtonText: when ? 'Schedule' : 'Approve & Send',
      cancelButtonText: 'Cancel',
      confirmButtonColor: '#2563eb',
    });
    if (!res.isConfirmed) return;
    setBusy(true);
    try {
      const r = await api(`/campaigns/${draft.campaign._id}/approve`, { method: 'POST', body: { schedule: when ? when.toISOString() : undefined } });
      toast(when ? 'Campaign scheduled' : 'Campaign queued for sending');
      if (r.warning) {
        toast(r.warning, 'warn');
        await Swal.fire({
          icon: 'warning',
          title: 'Campaign Warning',
          text: r.warning,
          confirmButtonColor: '#2563eb',
        });
      }
      nav(`/campaigns/${draft.campaign._id}`);
    } catch (e) {
      toast(e.message, 'err');
      Swal.fire({
        icon: 'error',
        title: 'Approval Failed',
        text: e.message || 'Could not approve campaign.',
        confirmButtonColor: '#2563eb',
      });
    } finally {
      setBusy(false);
    }
  }

  const sample = f.message.replace(/\{\{\s*student_name\s*\}\}/g, 'Student Name');
  const dirty = () => setDraft(d => (d ? { ...d, stale: true } : d));
  const upd = (k, v) => { set(k, v); dirty(); };

  return (
    <div className="w-full max-w-full overflow-x-hidden">
      <PageHeader title="Create Announcement" sub="Compose, choose recipients, preview, then approve. Every student gets an individual message." />
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-5">
        <div className="min-w-0 space-y-5 xl:col-span-3">
          <div className="card space-y-4 p-4 sm:p-5">
            <Field label="Announcement title"><input className="input w-full" value={f.title} onChange={e => upd('title', e.target.value)} placeholder="e.g. Admissions open: Advanced AI" /></Field>
            <div><label className="label">Channel</label>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">{CH.map(([c, l, d]) => (
                <button key={c} type="button" onClick={() => upd('channel', c)} className={`rounded-xl border p-3 text-left transition ${f.channel === c ? 'border-brand-500 bg-brand-50' : 'border-navy-200 hover:bg-navy-50'}`}><div className="font-bold text-navy-900">{l}</div><div className="text-xs text-slate-500">{d}</div></button>))}</div></div>
            {f.channel === 'email' && <Field label="Email subject"><input className="input w-full" value={f.subject} onChange={e => upd('subject', e.target.value)} /></Field>}
            <div>
              <div className="mb-1 flex flex-wrap items-center justify-between gap-2"><label className="label mb-0">Message</label><button type="button" className="btn-ghost btn-sm" onClick={() => upd('message', f.message + '{{student_name}}')}>Insert {'{{student_name}}'}</button></div>
              <textarea className="input w-full" rows={8} value={f.message} onChange={e => upd('message', e.target.value)} placeholder="Dear {{student_name}}, ..." />
              <div className={`mt-1 text-xs ${f.channel === 'sms' && f.message.length > 160 ? 'text-red-600' : 'text-slate-500'}`}>{f.message.length} characters{f.channel === 'sms' ? ' (160 per SMS segment)' : ''}</div>
            </div>
            {f.channel === 'whatsapp' && (
              <div className="rounded-xl border border-navy-100 bg-navy-50 p-4">
                <div className="mb-2 text-sm font-semibold text-navy-800">WhatsApp approved template</div>
                <p className="mb-3 text-xs text-slate-600">Announcements to students need a template approved in Meta Business Manager. Leave the template name blank to use the server's configured default. Without a template, messages only reach students who wrote to you in the last 24 hours.</p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <Field label="Template name"><input className="input w-full" value={f.tplName} onChange={e => upd('tplName', e.target.value)} placeholder="admission_announcement" /></Field>
                  <Field label="Language code"><input className="input w-full" value={f.tplLang} onChange={e => upd('tplLang', e.target.value)} /></Field>
                  <Field label="Variables in order"><input className="input w-full" value={f.tplParams} onChange={e => upd('tplParams', e.target.value)} /></Field>
                </div>
              </div>
            )}
          </div>

          <div className="card space-y-4 p-4 sm:p-5">
            <h3 className="font-bold">Audience</h3>
            <div className="flex flex-wrap gap-2">{[['filters', 'All / course / batch / section'], ['selected', 'Specific students']].map(([k, l]) => (
              <button key={k} type="button" onClick={() => { setMode(k); dirty(); }} className={`rounded-lg px-3 py-1.5 text-sm font-semibold ${mode === k ? 'bg-navy-800 text-white' : 'border border-navy-200 bg-white text-navy-800'}`}>{l}</button>))}</div>
            {mode === 'filters' ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <Field label="Course"><select className="input w-full" value={f.course} onChange={e => upd('course', e.target.value)}><option value="">All courses</option>{m.courses.map(c => <option key={c}>{c}</option>)}</select></Field>
                <Field label="Batch"><select className="input w-full" value={f.batch} onChange={e => upd('batch', e.target.value)}><option value="">All batches</option>{m.batches.map(c => <option key={c}>{c}</option>)}</select></Field>
                <Field label="Section"><select className="input w-full" value={f.section} onChange={e => upd('section', e.target.value)}><option value="">All sections</option>{m.sections.map(c => <option key={c}>{c}</option>)}</select></Field>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-3"><button type="button" className="btn-ghost" onClick={() => setPicker(true)}><UsersIcon size={16} />Choose students</button><span className="text-sm text-slate-600">{picked.length} selected</span></div>
            )}
            <p className="text-xs text-slate-500">Only active students who gave consent and have a contact for the chosen channel are included.</p>
          </div>

          <div className="card space-y-3 p-4 sm:p-5">
            <h3 className="font-bold">Poster / attachment</h3>
            {file ? (
              <div className="flex flex-col gap-2 rounded-lg bg-navy-50 p-3 text-sm sm:flex-row sm:items-center sm:justify-between"><span className="flex min-w-0 items-center gap-2"><Paperclip size={16} className="shrink-0" /><span className="truncate">{file.name}</span> <span className="shrink-0 text-slate-500">({(file.size / 1024).toFixed(0)} KB)</span></span>
                <div className="flex shrink-0 gap-2">{file.mime.startsWith('image/') && <a className="btn-ghost btn-sm" href="#preview" onClick={async e => { e.preventDefault(); const r = await api(`/uploads/${file.id}/file`, { raw: true }); window.open(URL.createObjectURL(await r.blob())); }}>Preview</a>}<button type="button" className="btn-ghost btn-sm" onClick={() => { setFile(null); dirty(); }}><X size={14} /></button></div></div>
            ) : (
              <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-navy-200 p-6 text-center text-sm text-navy-700 hover:bg-navy-50">
                {uploading ? <Loader2 className="animate-spin" size={18} /> : <Paperclip size={18} />}Upload JPG, PNG, PDF or DOCX
                <input type="file" className="hidden" accept=".jpg,.jpeg,.png,.pdf,.docx" onChange={upload} /></label>)}
            <p className="text-xs text-slate-500">The original file is kept and sent as an attachment. On WhatsApp it appears as the template header or as a document/image.</p>
          </div>
        </div>

        <div className="min-w-0 space-y-5 xl:col-span-2">
          <div className="card p-4 sm:p-5 xl:sticky xl:top-20">
            <h3 className="mb-3 font-bold">Preview</h3>
            <div className="rounded-xl bg-[#e7efe4] p-4">
              <div className="ml-auto max-w-[90%] whitespace-pre-wrap break-words rounded-xl rounded-tr-sm bg-white p-3 text-sm shadow">{sample || <span className="text-slate-400">Your message appears here</span>}
                {file && <div className="mt-2 flex items-center gap-1 rounded bg-navy-50 p-2 text-xs"><Paperclip size={12} className="shrink-0" /><span className="truncate">{file.name}</span></div>}</div>
            </div>
            <div className="mt-4 space-y-2">
              <button type="button" className="btn-ghost w-full" disabled={busy} onClick={saveDraft}>{busy ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}{draft ? 'Update draft' : 'Save draft and check recipients'}</button>
              {draft && (
                <div className="rounded-xl border border-navy-100 bg-navy-50 p-3 text-sm">
                  <div className="flex items-center gap-2"><Badge k="Draft" /> <b>{draft.eligible}</b> eligible recipients</div>
                  {draft.excluded > 0 && <div className="mt-1 text-xs text-slate-600">{draft.excluded} in the audience were excluded (no consent, inactive, or no {f.channel} contact).</div>}
                  {draft.stale && <div className="mt-1 text-xs font-semibold text-amber-700">You changed something. Update the draft before approving.</div>}
                </div>)}
              <button type="button" className="btn-primary w-full" disabled={!draft || draft.stale || busy || !draft.eligible} onClick={() => approve(false)}><Send size={16} />Approve and send now</button>
              <div className="flex flex-col gap-2 sm:flex-row"><input type="datetime-local" className="input w-full" value={f.schedule} onChange={e => set('schedule', e.target.value)} />
                <button type="button" className="btn-navy shrink-0" disabled={!draft || draft.stale || busy || !draft.eligible || !f.schedule} onClick={() => approve(true)}><CalendarClock size={16} />Schedule</button></div>
              <p className="text-xs text-slate-500">Nothing is sent until you approve.</p>
            </div>
          </div>
        </div>
      </div>
      {picker && <Picker picked={picked} onClose={() => setPicker(false)} onSave={ids => { setPicked(ids); setPicker(false); dirty(); }} />}
    </div>
  );
}