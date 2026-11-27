import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { X, Loader2, CheckCircle2, AlertTriangle, Inbox } from 'lucide-react';

const ToastCtx = createContext(() => {});
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);
  const toast = useCallback((msg, type = 'ok') => {
    const id = Math.random();
    setItems(s => [...s, { id, msg, type }]);
    setTimeout(() => setItems(s => s.filter(i => i.id !== id)), 5000);
  }, []);
  return (
    <ToastCtx.Provider value={toast}>
      {children}
      <div className="fixed bottom-4 right-4 z-[100] flex w-[min(92vw,380px)] flex-col gap-2">
        {items.map(i => (
          <div key={i.id} className={`flex items-start gap-2 rounded-xl border px-4 py-3 text-sm shadow-lg ${i.type === 'err' ? 'border-red-200 bg-red-50 text-red-800' : i.type === 'warn' ? 'border-amber-200 bg-amber-50 text-amber-900' : 'border-emerald-200 bg-emerald-50 text-emerald-800'}`}>
            {i.type === 'ok' ? <CheckCircle2 size={18} className="mt-0.5 shrink-0" /> : <AlertTriangle size={18} className="mt-0.5 shrink-0" />}
            <span>{i.msg}</span>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

const STATUS = {
  Draft: 'bg-slate-100 text-slate-700', Scheduled: 'bg-blue-100 text-blue-800', Queued: 'bg-amber-100 text-amber-800',
  Sent: 'bg-sky-100 text-sky-800', Delivered: 'bg-emerald-100 text-emerald-800', Read: 'bg-teal-100 text-teal-800',
  Failed: 'bg-red-100 text-red-700', Cancelled: 'bg-slate-200 text-slate-600', Completed: 'bg-emerald-100 text-emerald-800',
  active: 'bg-emerald-100 text-emerald-800', inactive: 'bg-slate-200 text-slate-600',
  consent: 'bg-emerald-100 text-emerald-800', noconsent: 'bg-red-100 text-red-700',
  whatsapp: 'bg-green-100 text-green-800', email: 'bg-blue-100 text-blue-800', sms: 'bg-violet-100 text-violet-800'
};
export const Badge = ({ k, children }) => (
  <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS[k] || 'bg-slate-100 text-slate-700'}`}>{children ?? k}</span>
);

export const Spinner = ({ label = 'Loading...' }) => (
  <div className="flex items-center justify-center gap-2 py-12 text-navy-700"><Loader2 className="animate-spin" size={20} />{label}</div>
);
export const ErrorBox = ({ msg, onRetry }) => (
  <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
    {msg} {onRetry && <button className="ml-2 font-semibold underline" onClick={onRetry}>Retry</button>}
  </div>
);
export const Empty = ({ children = 'Nothing here yet.' }) => (
  <div className="flex flex-col items-center gap-2 py-12 text-slate-500"><Inbox size={32} className="text-navy-200" />{children}</div>
);

export const PageHeader = ({ title, sub, children }) => (
  <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
    <div>
      <h1 className="text-2xl font-extrabold">{title}</h1>
      {sub && <p className="mt-1 text-sm text-slate-500">{sub}</p>}
      <div className="mt-2 h-1 w-14 rounded bg-brand-500" />
    </div>
    <div className="flex flex-wrap gap-2">{children}</div>
  </div>
);

export function Modal({ title, onClose, children, wide }) {
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-navy-900/60 p-4" onMouseDown={e => e.target === e.currentTarget && onClose()}>
      <div className={`card my-8 w-full ${wide ? 'max-w-3xl' : 'max-w-xl'}`}>
        <div className="flex items-center justify-between border-b border-navy-100 px-5 py-3">
          <h3 className="text-lg font-bold">{title}</h3>
          <button onClick={onClose} className="rounded-lg p-1 hover:bg-navy-50"><X size={20} /></button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

export const Field = ({ label, children }) => (<div><label className="label">{label}</label>{children}</div>);

export function Pager({ page, pages, onPage }) {
  if (!pages || pages <= 1) return null;
  return (
    <div className="flex items-center justify-between border-t border-navy-100 px-4 py-3 text-sm">
      <span className="text-slate-500">Page {page} of {pages}</span>
      <div className="flex gap-2">
        <button className="btn-ghost btn-sm" disabled={page <= 1} onClick={() => onPage(page - 1)}>Previous</button>
        <button className="btn-ghost btn-sm" disabled={page >= pages} onClick={() => onPage(page + 1)}>Next</button>
      </div>
    </div>
  );
}

export const Stat = ({ label, value, icon: Icon, tone = 'navy' }) => (
  <div className="card flex items-center gap-4 p-4">
    <div className={`grid h-12 w-12 place-items-center rounded-xl ${tone === 'orange' ? 'bg-brand-100 text-brand-600' : tone === 'green' ? 'bg-emerald-100 text-emerald-700' : tone === 'red' ? 'bg-red-100 text-red-700' : 'bg-navy-100 text-navy-700'}`}>
      {Icon && <Icon size={24} />}
    </div>
    <div><div className="text-2xl font-extrabold text-navy-900">{value}</div><div className="text-xs font-medium text-slate-500">{label}</div></div>
  </div>
);

export function useDebounced(value, ms = 350) {
  const [v, setV] = useState(value);
  useEffect(() => { const t = setTimeout(() => setV(value), ms); return () => clearTimeout(t); }, [value, ms]);
  return v;
}
