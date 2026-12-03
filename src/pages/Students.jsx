import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Swal from 'sweetalert2';
import { Plus, Upload, Download, Search, Pencil, Trash2, Megaphone } from 'lucide-react';
import { api, download, qs, useLoad, fmtDay } from '../api.js';
import { useAuth } from '../auth.jsx';
import { Badge, Empty, ErrorBox, Field, Modal, PageHeader, Pager, Spinner, useDebounced, useToast } from '../components/ui.jsx';

const BLANK = { sid: '', name: '', guardian: '', phone: '', whatsapp: '', email: '', course: '', batch: '', section: '', admissionDate: '', consent: false, status: 'active' };
const COURSES = [
  'Teacher', 'Web Development', 'AI(Artificial Intelligence)', 'DIT', 'CIT', 'FIT', 'Microsoft Office',
  'Software Development', 'App Development', 'Graphic Designing', 'Cybersecurity',
  'English Basic', 'English Advanced', 'Saafety', 'Academic Coaching', 'E-Commerce',
  'Digital Marketing', 'YouTube Animation',
];
const SECTIONS = ['Boys', 'Girls'];

export default function Students() {
  const toast = useToast(); const nav = useNavigate(); const { user } = useAuth();
  const [f, setF] = useState({ q: '', course: '', batch: '', section: '', status: '', consent: '' });
  const [page, setPage] = useState(1);
  const [sel, setSel] = useState({});
  const [form, setForm] = useState(null);
  const [importRes, setImportRes] = useState(null);
  const fileRef = useRef();
  const q = useDebounced(f.q);

  const meta = useLoad(() => api('/students/meta'), []);
  const list = useLoad(() => api('/students?' + qs({ ...f, q, page, limit: 25 })), [q, f.course, f.batch, f.section, f.status, f.consent, page]);
  const set = (k, v) => { setF(s => ({ ...s, [k]: v })); setPage(1); };
  const selected = Object.keys(sel).filter(k => sel[k]);

  async function save(allowDuplicate) {
    const body = { ...form, allowDuplicate };
    try {
      if (form._id) await api(`/students/${form._id}`, { method: 'PUT', body });
      else await api('/students', { method: 'POST', body });
      toast('Student saved'); setForm(null); list.reload(); meta.reload();
    } catch (e) {
      if (e.status === 409 && e.data?.duplicates) {
        const names = e.data.duplicates.map(d => `${d.name} (${d.phone || d.whatsapp})`).join(', ');
        const res = await Swal.fire({
          icon: 'warning',
          title: 'Possible Duplicate Found',
          html: `${e.message}:<br/><b>${names}</b><br/><br/>Do you want to save this student anyway?`,
          showCancelButton: true,
          confirmButtonText: 'Save Anyway',
          cancelButtonText: 'Cancel',
          confirmButtonColor: '#2563eb',
        });
        if (res.isConfirmed) return save(true);
      } else toast(e.message, 'err');
    }
  }

  async function remove(s) {
    const res = await Swal.fire({
      icon: 'warning',
      title: `Delete ${s.name}?`,
      text: 'Their message history is kept.',
      showCancelButton: true,
      confirmButtonText: 'Delete',
      cancelButtonText: 'Cancel',
      confirmButtonColor: '#dc2626',
    });
    if (!res.isConfirmed) return;
    try { await api(`/students/${s._id}`, { method: 'DELETE' }); toast('Student deleted'); list.reload(); } catch (e) { toast(e.message, 'err'); }
  }

  async function doImport(e) {
    const file = e.target.files[0]; if (!file) return;
    const fd = new FormData(); fd.append('file', file);
    try { setImportRes(await api('/students/import', { method: 'POST', form: fd })); list.reload(); meta.reload(); } catch (x) { toast(x.message, 'err'); }
    e.target.value = '';
  }

  const m = meta.data || { courses: [], batches: [], sections: [] };
  const items = list.data?.items || [];

  return (
    <div className="w-full max-w-full overflow-x-hidden">
      <PageHeader title="Student Management" sub="Add, import and organise student records">
        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
          {selected.length > 0 && <button className="btn-navy flex-1 sm:flex-initial" onClick={() => nav('/compose', { state: { studentIds: selected } })}><Megaphone size={16} />Message {selected.length} selected</button>}
          <button className="btn-ghost flex-1 sm:flex-initial" onClick={() => fileRef.current.click()}><Upload size={16} />Import CSV / Excel</button>
          <input ref={fileRef} type="file" accept=".csv,.xlsx" className="hidden" onChange={doImport} />
          <button className="btn-ghost flex-1 sm:flex-initial" onClick={() => download('/students/export', 'students.csv').catch(e => toast(e.message, 'err'))}><Download size={16} />Export</button>
          <button className="btn-primary flex-1 sm:flex-initial" onClick={() => setForm({ ...BLANK })}><Plus size={16} />Add student</button>
        </div>
      </PageHeader>

      <div className="card mb-4 grid grid-cols-1 gap-3 p-3 sm:grid-cols-2 sm:p-4 lg:grid-cols-6">
        <div className="relative sm:col-span-2 lg:col-span-2"><Search size={16} className="absolute left-3 top-2.5 text-slate-400" /><input className="input w-full pl-9" placeholder="Search name, ID or phone" value={f.q} onChange={e => set('q', e.target.value)} /></div>
        <select className="input w-full" value={f.course} onChange={e => set('course', e.target.value)}><option value="">All courses</option>{m.courses.map(c => <option key={c}>{c}</option>)}</select>
        <select className="input w-full" value={f.batch} onChange={e => set('batch', e.target.value)}><option value="">All batches</option>{m.batches.map(c => <option key={c}>{c}</option>)}</select>
        <select className="input w-full" value={f.section} onChange={e => set('section', e.target.value)}><option value="">All sections</option>{m.sections.map(c => <option key={c}>{c}</option>)}</select>
        <select className="input w-full" value={f.consent} onChange={e => set('consent', e.target.value)}><option value="">Any consent</option><option value="true">Consent given</option><option value="false">No consent</option></select>
      </div>

      <div className="card min-w-0 overflow-hidden">
        {list.loading ? <Spinner /> : list.error ? <div className="p-4"><ErrorBox msg={list.error} onRetry={list.reload} /></div> : items.length === 0 ? <Empty>No students found. Add one or import a file.</Empty> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px]"><thead className="bg-navy-50"><tr>
              <th className="th w-8"><input type="checkbox" onChange={e => setSel(e.target.checked ? Object.fromEntries(items.map(i => [i._id, true])) : {})} /></th>
              <th className="th">ID</th><th className="th">Name</th><th className="th">Phone / WhatsApp</th><th className="th">Email</th><th className="th">Course</th><th className="th">Consent</th><th className="th">Status</th><th className="th" /></tr></thead>
              <tbody>{items.map(s => (
                <tr key={s._id} className="border-t border-navy-100 hover:bg-navy-50/50">
                  <td className="td"><input type="checkbox" checked={!!sel[s._id]} onChange={e => setSel(p => ({ ...p, [s._id]: e.target.checked }))} /></td>
                  <td className="td whitespace-nowrap text-slate-500">{s.sid || '-'}</td>
                  <td className="td"><div className="font-semibold text-navy-900">{s.name}</div><div className="text-xs text-slate-500">{s.guardian}</div></td>
                  <td className="td whitespace-nowrap">{s.phone || '-'}{s.whatsapp && s.whatsapp !== s.phone ? <div className="text-xs text-slate-500">WA {s.whatsapp}</div> : null}</td>
                  <td className="td break-all sm:break-normal">{s.email || '-'}</td>
                  <td className="td">{s.course || '-'}<div className="text-xs text-slate-500">{[s.batch, s.section].filter(Boolean).join(' / ')}</div></td>
                  <td className="td whitespace-nowrap"><Badge k={s.consent ? 'consent' : 'noconsent'}>{s.consent ? 'Given' : 'None'}</Badge></td>
                  <td className="td whitespace-nowrap"><Badge k={s.status} /></td>
                  <td className="td whitespace-nowrap text-right"><button className="btn-ghost btn-sm" onClick={() => setForm({ ...BLANK, ...s, admissionDate: fmtDay(s.admissionDate) })}><Pencil size={14} /></button>{user.role === 'admin' && <button className="btn-ghost btn-sm ml-1 text-red-600" onClick={() => remove(s)}><Trash2 size={14} /></button>}</td>
                </tr>))}</tbody></table>
          </div>
        )}
        <Pager page={list.data?.page} pages={list.data?.pages} onPage={setPage} />
      </div>
      <p className="mt-3 break-words text-xs text-slate-500">{list.data ? `${list.data.total} students.` : ''} Import columns: sid, name, guardian, phone, whatsapp, email, course, batch, section, admissionDate, consent (yes/no), status.</p>

      {form && (
        <Modal title={form._id ? 'Edit student' : 'Add student'} onClose={() => setForm(null)} wide>
          <form onSubmit={e => { e.preventDefault(); save(false); }} className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {[['sid', 'Student ID'], ['name', 'Full name *'], ['guardian', 'Guardian name'], ['phone', 'Phone number'], ['whatsapp', 'WhatsApp number'], ['email', 'Email address'], ['course', 'Course name'], ['batch', 'Batch'], ['section', 'Section']].map(([k, l]) => (
                <Field key={k} label={l}>
                  {k === 'course' || k === 'section' ? (
                    <select className="input w-full" value={form[k] || ''} onChange={e => setForm({ ...form, [k]: e.target.value })}>
                      <option value="">Select {k === 'course' ? 'course' : 'section'}</option>
                      {(k === 'course' ? COURSES : SECTIONS).map(option => <option key={option} value={option}>{option}</option>)}
                    </select>
                  ) : (
                    <input className="input w-full" value={form[k] || ''} required={k === 'name'} type={k === 'email' ? 'email' : 'text'} onChange={e => setForm({ ...form, [k]: e.target.value })} />
                  )}
                </Field>))}
              <Field label="Admission date"><input className="input w-full" type="date" value={form.admissionDate || ''} onChange={e => setForm({ ...form, admissionDate: e.target.value })} /></Field>
              <Field label="Account status"><select className="input w-full" value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}><option value="active">Active</option><option value="inactive">Inactive</option></select></Field>
            </div>
            <label className="flex items-start gap-2 rounded-lg bg-navy-50 p-3 text-sm"><input type="checkbox" className="mt-1 shrink-0" checked={!!form.consent} onChange={e => setForm({ ...form, consent: e.target.checked })} />
              <span>This student (or guardian) has agreed to receive messages from the institute. Only students with consent can be sent announcements.</span></label>
            <div className="flex flex-wrap justify-end gap-2"><button type="button" className="btn-ghost" onClick={() => setForm(null)}>Cancel</button><button className="btn-primary">Save student</button></div>
          </form>
        </Modal>
      )}
      {importRes && (
        <Modal title="Import result" onClose={() => setImportRes(null)}>
          <p className="text-sm">Created <b>{importRes.created}</b> students. Skipped <b>{importRes.skippedDuplicates}</b> duplicate phone numbers.</p>
          {importRes.errors?.length > 0 && <div className="mt-3 max-h-56 overflow-y-auto rounded-lg bg-red-50 p-3 text-xs text-red-800">{importRes.errors.slice(0, 50).map((e, i) => <div key={i}>Row {e.row}: {e.error}</div>)}</div>}
          <div className="mt-4 flex justify-end"><button className="btn-primary" onClick={() => setImportRes(null)}>Done</button></div>
        </Modal>
      )}
    </div>
  );
}
