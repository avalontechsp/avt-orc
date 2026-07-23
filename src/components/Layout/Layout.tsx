import { useState, useEffect } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import {
  LayoutDashboard,
  FileText,
  ClipboardList,
  Users,
  Settings,
  Menu,
  X,
  Building2,
  Search,
  DollarSign,
} from 'lucide-react';

import { SearchModal } from '../Search/SearchModal';
import { NotificationCenter } from '../Toast/NotificationCenter';
import { SettingsPanel } from '../UI/SettingsModal';

const navItems = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/orcamentos', icon: FileText, label: 'Orçamentos' },
  { to: '/ordens', icon: ClipboardList, label: 'OS - Ordem de Serviço' },
  { to: '/clientes', icon: Users, label: 'Clientes' },
  { to: '/fluxo-caixa', icon: DollarSign, label: 'Fluxo de Caixa' },
];

function useCompanyProfile() {
  const [name, setName] = useState(
    () => localStorage.getItem('avt_company_name') || 'Avalon Tech'
  );
  const [logo, setLogo] = useState<string | null>(
    () => localStorage.getItem('avt_logo') || null
  );

  useEffect(() => {
    const sync = () => {
      setName(localStorage.getItem('avt_company_name') || 'Avalon Tech');
      setLogo(localStorage.getItem('avt_logo') || null);
    };
    window.addEventListener('avt-settings-changed', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('avt-settings-changed', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  return { name, logo };
}

export function AppLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const { name, logo } = useCompanyProfile();

  return (
    <div className="min-h-screen bg-gradient-to-br from-black via-zinc-950 to-black">

      {/* DESKTOP SIDEBAR */}
      <aside className="hidden lg:flex fixed left-0 top-0 bottom-0 w-60 bg-black/70 border-r border-zinc-900/60 backdrop-blur-xl flex-col z-40">

        <nav className="flex-1 p-2 space-y-1">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/dashboard'}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2 rounded-full text-sm transition border ${
                  isActive
                    ? 'bg-red-950/30 text-white border-red-800/40'
                    : 'text-zinc-500 hover:text-white hover:bg-zinc-950 border-transparent'
                }`
              }
            >
              <item.icon className="w-4 h-4 shrink-0" />
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* PROFILE PILL */}
        <div className="p-3 border-t border-zinc-900/60">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-zinc-950/60 border border-zinc-800/60 min-w-0 cursor-pointer hover:border-zinc-700 transition"
            onClick={() => setSettingsOpen(true)}
          >
            <div className="w-7 h-7 rounded-full bg-red-950/40 border border-red-800/40 flex items-center justify-center shrink-0 overflow-hidden">
              {logo ? (
                <img src={logo} className="w-full h-full object-cover rounded-full" />
              ) : (
                <Building2 className="w-3.5 h-3.5 text-red-400" />
              )}
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-semibold text-white truncate">
                {name}
              </p>
            </div>

            <Settings className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
          </div>
        </div>
      </aside>

      {/* DESKTOP HEADER */}
      <header className="hidden lg:flex fixed top-0 left-60 right-0 z-40 bg-black/90 backdrop-blur-md border-b border-zinc-900/60">
        <div className="flex items-center w-full px-6 py-2">

          {/* CENTERED SEARCH WITH BELL INSIDE */}
          <div className="flex-1 flex justify-center">
            <div className="relative w-72">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-zinc-500" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={() => setSearchOpen(true)}
                placeholder="Buscar..."
                className="w-full pl-9 pr-11 py-1.5 rounded-full bg-zinc-900/60 border border-zinc-800/60 text-xs text-zinc-300 placeholder-zinc-600 focus:outline-none focus:border-zinc-700 focus:ring-1 focus:ring-zinc-700/30 transition"
              />
              <div className="absolute right-1.5 top-1/2 -translate-y-1/2">
                <NotificationCenter inline />
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* MOBILE HEADER */}
      <header className="lg:hidden fixed top-0 left-0 right-0 z-40 bg-black/90 backdrop-blur-md border-b border-zinc-900/60">
        <div className="flex items-center justify-between px-3 py-2">

          <div className="flex items-center gap-2">
            <button onClick={() => setMobileOpen(true)} className="btn-icon">
              <Menu className="w-5 h-5" />
            </button>

            <div className="w-7 h-7 rounded-full bg-red-950/40 border border-red-800/40 flex items-center justify-center overflow-hidden">
              {logo ? (
                <img src={logo} className="w-full h-full object-cover rounded-full" />
              ) : (
                <Building2 className="w-3.5 h-3.5 text-red-400" />
              )}
            </div>

            <span className="text-sm font-bold text-white">
              {name}
            </span>
          </div>

          <div className="flex items-center gap-1">
            <NotificationCenter />
            <button onClick={() => setSearchOpen(true)} className="btn-icon">
              <Search className="w-4 h-4" />
            </button>
            <button onClick={() => setSettingsOpen(true)} className="btn-icon">
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* MOBILE DRAWER */}
      {mobileOpen && (
        <>
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50"
            onClick={() => setMobileOpen(false)}
          />

          <div className="fixed left-0 top-0 bottom-0 w-64 bg-black z-50 border-r border-zinc-900 animate-slide-right">

            <div className="flex items-center justify-between p-4 border-b border-zinc-900">
              <span className="text-sm font-bold text-white">Menu</span>
              <button onClick={() => setMobileOpen(false)} className="btn-icon">
                <X className="w-5 h-5" />
              </button>
            </div>

            <nav className="p-2 space-y-1">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3 py-2 rounded-full text-sm border ${
                      isActive
                        ? 'bg-red-950/30 text-red-400 border-red-800/40'
                        : 'text-zinc-500 hover:text-white hover:bg-zinc-950 border-transparent'
                    }`
                  }
                >
                  <item.icon className="w-4 h-4" />
                  {item.label}
                </NavLink>
              ))}
            </nav>
          </div>
        </>
      )}

      {/* MAIN */}
      <main className="lg:ml-60 pt-12 lg:pt-12">
        <div className="max-w-6xl mx-auto p-4 lg:p-6">
          <Outlet />
        </div>
      </main>

      <SearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />

      <SettingsPanel open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </div>
  );
}
