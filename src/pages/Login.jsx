import { useState } from 'react';
import Swal from 'sweetalert2';
import { Loader2 } from 'lucide-react';
import { useAuth } from '../auth.jsx';

export default function Login() {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setErr('');
    setBusy(true);
    try {
      await login(email, password);
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'success',
        title: 'Signed in successfully',
        showConfirmButton: false,
        timer: 2000,
        timerProgressBar: true,
      });
    } catch (x) {
      const msg = x?.message || 'Unable to sign in.';
      setErr(msg);
      Swal.fire({
        icon: 'error',
        title: 'Sign In Failed',
        text: msg,
        confirmButtonColor: '#2563eb',
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid min-h-screen w-full max-w-full grid-cols-1 overflow-x-hidden lg:grid-cols-2">
      <div className="relative hidden flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-navy-900 via-navy-800 to-navy-700 p-12 text-center lg:flex">
        <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-brand-500/20" />
        <div className="absolute -bottom-20 -left-20 h-64 w-64 rounded-full bg-gold-400/10" />
        <img src="/logo.jpg" alt="MR SOLVER" className="relative h-56 w-56 rounded-full bg-white object-cover ring-4 ring-gold-400 shadow-2xl" />
        <h2 className="relative mt-8 text-3xl font-extrabold text-white">MR <span className="text-brand-500">SOLVER</span></h2>
        <p className="relative mt-1 text-sm uppercase tracking-[0.3em] text-navy-200">Tech &amp; IT Learning Hub</p>
        <p className="relative mt-6 text-lg font-semibold text-gold-400">Where Skills Meet Success</p>
        <p className="relative mt-2 text-sm tracking-widest text-navy-100">LEARN · INNOVATE · SUCCEED</p>
      </div>
      <div className="flex min-w-0 items-center justify-center px-4 py-6 sm:p-6">
        <form onSubmit={submit} className="card w-full max-w-md space-y-4 p-5 sm:p-8">
          <img src="/logo.jpg" alt="" className="mx-auto h-16 w-16 rounded-full object-cover ring-2 ring-gold-400 sm:h-20 sm:w-20 lg:hidden" />
          <div>
            <h1 className="text-xl font-extrabold sm:text-2xl">Admin sign in</h1>
            <p className="text-sm text-slate-500">Student Communication Agent</p>
            <div className="mt-2 h-1 w-14 rounded bg-brand-500" />
          </div>
          {err && <div className="break-words rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{err}</div>}
          <div>
            <label className="label">Email</label>
            <input className="input w-full" type="email" autoComplete="username" required value={email} onChange={e => setEmail(e.target.value)} />
          </div>
          <div>
            <label className="label">Password</label>
            <input className="input w-full" type="password" autoComplete="current-password" required value={password} onChange={e => setPassword(e.target.value)} />
          </div>
          <button type="submit" className="btn-primary w-full" disabled={busy}>
            {busy && <Loader2 size={16} className="animate-spin" />}
            Sign in
          </button>
        </form>
      </div>
    </div>
  );
}