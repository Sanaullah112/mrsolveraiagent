import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Swal from 'sweetalert2';
import { Sparkles, Loader2, Copy, ArrowRight, AlertTriangle } from 'lucide-react';
import { api } from '../api.js';
import { PageHeader, useToast } from '../components/ui.jsx';

const LANGS = [['en', 'English'], ['ur', 'Urdu'], ['ar', 'Arabic'], ['hi', 'Hindi'], ['pa', 'Punjabi'], ['sd', 'Sindhi'], ['ps', 'Pashto']];
const TONES = ['professional', 'friendly', 'formal', 'urgent', 'motivational'];
const ACTIONS = [['rewrite', 'Rewrite'], ['grammar', 'Fix grammar'], ['shorter', 'Shorter'], ['longer', 'Longer']];

export default function Generator() {
  const toast = useToast(); const nav = useNavigate();
  const [instruction, setInstruction] = useState('');
  const [facts, setFacts] = useState('');
  const [langs, setLangs] = useState(['en']);
  const [tone, setTone] = useState('professional');
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState(null);
  const [tab, setTab] = useState('en');
  const [working, setWorking] = useState('');
  const [trLang, setTrLang] = useState('Urdu');

  async function generate() {
    if (!instruction.trim()) {
      Swal.fire({
        icon: 'warning',
        title: 'Instruction Required',
        text: 'Please enter an instruction.',
        confirmButtonColor: '#2563eb',
      });
      return;
    }

    if (langs.length === 0) {
      Swal.fire({
        icon: 'warning',
        title: 'Language Required',
        text: 'Please select at least one language.',
        confirmButtonColor: '#2563eb',
      });
      return;
    }

    if (langs.length > 3) {
      Swal.fire({
        icon: 'warning',
        title: 'Language Limit Exceeded',
        text: 'You can select up to 3 languages.',
        confirmButtonColor: '#2563eb',
      });
      return;
    }

    setBusy(true);

    try {
      const result = await api('/ai/generate', {
        method: 'POST',
        body: {
          instruction: instruction.trim(),
          facts: facts.trim(),
          languages: langs,
          tone,
        },
      });

      if (!result?.versions || !Object.keys(result.versions).length) {
        throw new Error('AI returned an invalid response. Please try again.');
      }

      setRes(result);
      setTab(Object.keys(result.versions)[0]);

      toast('Messages generated successfully!', 'success');
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'success',
        title: 'Messages generated!',
        showConfirmButton: false,
        timer: 2500,
        timerProgressBar: true,
      });
    } catch (error) {
      const msg = error.message || 'Message generation failed.';
      toast(msg, 'err');
      Swal.fire({
        icon: 'error',
        title: 'Generation Failed',
        text: msg,
        confirmButtonColor: '#2563eb',
      });
    } finally {
      setBusy(false);
    }
  }

  const edit = (k, v) => setRes(r => ({ ...r, versions: { ...r.versions, [tab]: { ...r.versions[tab], [k]: v } } }));

  async function transform(key, action) {
    const currentText = res?.versions?.[tab]?.[key];

    if (!currentText?.trim()) {
      Swal.fire({
        icon: 'info',
        title: 'Nothing to Transform',
        text: 'There is no text to transform.',
        confirmButtonColor: '#2563eb',
      });
      return;
    }

    setWorking(key + action);

    try {
      const result = await api('/ai/transform', {
        method: 'POST',
        body: {
          text: currentText,
          action,
          target: action === 'translate' ? trLang : undefined,
          maxChars: key === 'sms' ? 160 : undefined,
        },
      });

      if (!result?.text?.trim()) {
        throw new Error('AI returned an empty response.');
      }

      edit(key, result.text);

      toast('Message updated successfully!', 'success');
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'success',
        title: 'Message updated!',
        showConfirmButton: false,
        timer: 2000,
        timerProgressBar: true,
      });
    } catch (error) {
      const msg = error.message || 'Transformation failed.';
      toast(msg, 'err');
      Swal.fire({
        icon: 'error',
        title: 'Transformation Failed',
        text: msg,
        confirmButtonColor: '#2563eb',
      });
    } finally {
      setWorking('');
    }
  }

  const use = (channel) => {
    const v = res.versions[tab];
    nav('/compose', { state: { channel, title: instruction.slice(0, 60), aiAuditId: res.auditId, message: channel === 'email' ? v.email_body : channel === 'sms' ? v.sms : v.whatsapp, subject: v.email_subject } });
  };

  const v = res?.versions?.[tab];

  const Block = ({ k, label, rows = 5, showSmsCount }) => (
    <div className="min-w-0 rounded-xl border border-navy-100 p-3 sm:p-4">
      <div className="mb-2 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <span className="label mb-0">{label}</span>
        <div className="flex flex-wrap gap-1">
          {k !== 'email_subject' && ACTIONS.map(([a, l]) => (
            <button key={a} type="button" className="btn-ghost btn-sm" disabled={!!working} onClick={() => transform(k, a)}>
              {working === k + a ? <Loader2 size={12} className="animate-spin" /> : null}
              {l}
            </button>
          ))}
          {k !== 'email_subject' && (
            <button type="button" className="btn-ghost btn-sm" disabled={!!working} onClick={() => transform(k, 'translate')}>
              Translate to {trLang}
            </button>
          )}
          <button
            type="button"
            className="btn-ghost btn-sm"
            onClick={() => {
              navigator.clipboard.writeText(v[k] || '');
              toast('Copied');
              Swal.fire({
                toast: true,
                position: 'top-end',
                icon: 'success',
                title: 'Copied to clipboard',
                showConfirmButton: false,
                timer: 1500,
              });
            }}
          >
            <Copy size={12} />
          </button>
        </div>
      </div>
      <textarea className="input w-full" rows={rows} value={v[k] || ''} onChange={e => edit(k, e.target.value)} />
      {showSmsCount && (
        <div className={`mt-1 text-xs ${(v[k] || '').length > 160 ? 'text-red-600' : 'text-slate-500'}`}>
          {(v[k] || '').length} characters (160 per SMS segment)
        </div>
      )}
    </div>
  );

  return (
    <div className="w-full max-w-full overflow-x-hidden">
      <PageHeader title="AI Message Generator" sub="Describe the announcement. The AI drafts it. You edit and approve. Nothing is sent from here." />
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-5">
        <div className="card min-w-0 space-y-4 p-4 sm:p-5 xl:col-span-2">
          <div>
            <label className="label">Instruction</label>
            <textarea
              className="input w-full"
              rows={4}
              value={instruction}
              onChange={e => setInstruction(e.target.value)}
              placeholder="Write an announcement informing students that admissions are open for our new Advanced AI course."
            />
          </div>
          <div>
            <label className="label">Verified facts (dates, fees, timings, contact)</label>
            <textarea
              className="input w-full"
              rows={5}
              value={facts}
              onChange={e => setFacts(e.target.value)}
              placeholder="Only what you type here is used. Missing details appear as [PLACEHOLDERS] for you to fill in."
            />
          </div>
          <div>
            <label className="label">Languages (max 3)</label>
            <div className="flex flex-wrap gap-2">
              {LANGS.map(([c, l]) => (
                <label
                  key={c}
                  className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-semibold ${langs.includes(c) ? 'border-brand-500 bg-brand-50 text-brand-700' : 'border-navy-200 text-slate-600'}`}
                >
                  <input
                    type="checkbox"
                    className="hidden"
                    checked={langs.includes(c)}
                    onChange={() => setLangs(s => s.includes(c) ? s.filter(x => x !== c) : s.length < 3 ? [...s, c] : s)}
                  />
                  {l}
                </label>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="label">Tone</label>
              <select className="input w-full" value={tone} onChange={e => setTone(e.target.value)}>
                {TONES.map(t => <option key={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Translate button target</label>
              <select className="input w-full" value={trLang} onChange={e => setTrLang(e.target.value)}>
                {LANGS.map(([, l]) => <option key={l}>{l}</option>)}
              </select>
            </div>
          </div>
          <button
            type="button"
            className="btn-primary w-full"
            disabled={busy || instruction.trim().length < 5 || !langs.length}
            onClick={generate}
          >
            {busy ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
            Generate message
          </button>
        </div>

        <div className="min-w-0 space-y-4 xl:col-span-3">
          {!res && (
            <div className="card grid place-items-center p-8 text-center text-slate-500 sm:p-12">
              <Sparkles className="mb-2 text-brand-500" size={36} />
              Your generated drafts will appear here.
            </div>
          )}
          {res && v && (
            <>
              {res.needs_info?.length > 0 && (
                <div className="flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 sm:flex-row">
                  <AlertTriangle size={18} className="mt-0.5 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <b>Please provide or confirm:</b>
                    <ul className="ml-4 list-disc break-words">
                      {res.needs_info.map((n, i) => <li key={i}>{n}</li>)}
                    </ul>
                  </div>
                </div>
              )}
              <div className="flex flex-wrap gap-2">
                {Object.keys(res.versions).map(c => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setTab(c)}
                    className={`rounded-lg px-4 py-1.5 text-sm font-semibold ${tab === c ? 'bg-navy-800 text-white' : 'border border-navy-200 bg-white text-navy-800'}`}
                  >
                    {(LANGS.find(l => l[0] === c) || [c, c])[1]}
                  </button>
                ))}
              </div>
              <Block k="announcement" label="Full announcement" rows={7} />
              <Block k="whatsapp" label="WhatsApp message" rows={5} />
              <Block k="email_subject" label="Email subject" rows={1} />
              <Block k="email_body" label="Email body" rows={8} />
              <Block k="sms" label="SMS (short)" rows={3} showSmsCount />
              <div className="card flex flex-col gap-3 p-4 sm:flex-row sm:flex-wrap sm:items-center">
                <span className="text-sm font-semibold text-navy-800 sm:mr-auto">Continue to Create Announcement:</span>
                <div className="flex flex-wrap gap-2">
                  {[['whatsapp', 'WhatsApp'], ['email', 'Email'], ['sms', 'SMS']].map(([c, l]) => (
                    <button key={c} type="button" className="btn-navy btn-sm" onClick={() => use(c)}>
                      Use {l} version <ArrowRight size={14} />
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}