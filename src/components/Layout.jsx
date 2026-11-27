import { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { LayoutDashboard, Users, Sparkles, Megaphone, Send, History, Settings, Menu, LogOut, ChevronsLeft, ChevronsRight, X } from 'lucide-react';
import { useAuth } from '../auth.jsx';

const NAV = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/students', label: 'Student Management', icon: Users },
  { to: '/generator', label: 'AI Message Generator', icon: Sparkles },
  { to: '/compose', label: 'Create Announcement', icon: Megaphone },
  { to: '/campaigns', label: 'Campaigns', icon: Send },
  { to: '/history', label: 'Message History', icon: History },
  { to: '/settings', label: 'Settings', icon: Settings }
];

function Brand({ small }) {
  return (
    <div className="flex items-center gap-3">
      <img src="/logo.jpg" alt="MR SOLVER" className="h-11 w-11 shrink-0 rounded-full bg-white object-cover ring-2 ring-gold-400" />
      {!small && (
        <div className="leading-tight">
          <div className="text-base font-extrabold tracking-wide text-white">MR <span className="text-brand-500">SOLVER</span></div>
          <div className="text-[10px] font-medium uppercase tracking-widest text-navy-200">Tech &amp; IT Learning Hub</div>
        </div>
      )}
    </div>
  );
}

export default function Layout() {
  const { user, logout } = useAuth();
  const [collapsed, setCollapsed] = useState(false);
  const [open, setOpen] = useState(false);

  const sidebar = (mobile) => (
    <div className="flex h-full flex-col bg-gradient-to-b from-navy-900 to-navy-800">
      <div className="flex items-center justify-between border-b border-white/10 p-4">
        <Brand small={collapsed && !mobile} />
        {mobile && <button onClick={() => setOpen(false)} className="text-white"><X /></button>}
      </div>
      <nav className="flex-1 space-y-1 overflow-y-auto p-3">
        {NAV.map(n => (
          <NavLink key={n.to} to={n.to} end={n.end} onClick={() => setOpen(false)} title={n.label}
            className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${isActive ? 'bg-brand-500 text-white shadow' : 'text-navy-100 hover:bg-white/10'}`}>
            <n.icon size={20} className="shrink-0" />
            {(!collapsed || mobile) && <span>{n.label}</span>}
          </NavLink>
        ))}
      </nav>
      <div className="border-t border-white/10 p-3">
        {(!collapsed || mobile) && <div className="mb-2 truncate px-2 text-xs text-navy-200">{user.name} ({user.role})</div>}
        <button onClick={logout} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-navy-100 hover:bg-white/10">
          <LogOut size={20} className="shrink-0" />{(!collapsed || mobile) && 'Sign out'}
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen">
      <aside className={`sticky top-0 hidden h-screen shrink-0 transition-all lg:block ${collapsed ? 'w-[76px]' : 'w-64'}`}>{sidebar(false)}</aside>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-navy-900/60" onClick={() => setOpen(false)} />
          <div className="absolute left-0 top-0 h-full w-72">{sidebar(true)}</div>
        </div>
      )}
      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-navy-100 bg-white/90 px-4 py-3 backdrop-blur">
          <button className="rounded-lg p-2 hover:bg-navy-50 lg:hidden" onClick={() => setOpen(true)}><Menu /></button>
          <button className="hidden rounded-lg p-2 hover:bg-navy-50 lg:block" onClick={() => setCollapsed(c => !c)} title="Collapse sidebar">
            {collapsed ? <ChevronsRight size={20} /> : <ChevronsLeft size={20} />}
          </button>
          <div className="flex-1 text-sm font-semibold text-navy-800">MR SOLVER LEARNING HUB &amp; SOFTWARE HOUSE <span className="hidden text-brand-600 sm:inline">| Where Skills Meet Success</span></div>
        </header>
        <main className="mx-auto w-full max-w-7xl p-4 sm:p-6"><Outlet /></main>
      </div>
    </div>
  );
}
