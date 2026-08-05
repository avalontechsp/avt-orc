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
  PanelLeftClose,
  PanelLeft,
  Command,
} from 'lucide-react';

import { SearchModal } from '../Search/SearchModal';
import { NotificationCenter } from '../Toast/NotificationCenter';
import { SettingsPanel } from '../UI/SettingsModal';
import { useCompanyProfile, usePreferences } from '../../hooks/useSettings';

interface NavItem {
  to: string;
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  group: 'main' | 'ops' | 'admin';
}

const navItems: NavItem[] = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard', group: 'main' },
  { to: '/orcamentos', icon: FileText, label: 'Orçamentos', group: 'ops' },
  { to: '/ordens', icon: ClipboardList, label: 'Ordens de Serviço', group: 'ops' },
  { to: '/clientes', icon: Users, label: 'Clientes', group: 'ops' },
  { to: '/fluxo-caixa', icon: DollarSign, label: 'Fluxo de Caixa', group: 'admin' },
];

const GROUP_LABELS: Record<NavItem['group'], string> = {
  main: 'Visão geral',
  ops: 'Operacional',
  admin: 'Financeiro',
};

function NavLinkItem({
  item,
  collapsed,
  onClick,
}: {
  item: NavItem;
  collapsed: boolean;
  onClick?: () => void;
}) {
  return (
    <NavLink
      to={item.to}
      onClick={onClick}
      end={item.to === '/dashboard'}
      className={({ isActive }) =>
        `group relative flex items-center gap-3 h-9 rounded-lg text-[13px] font-medium transition-all duration-150 ${
          collapsed ? 'justify-center px-0 mx-1' : 'px-3'
        } ${
          isActive
            ? 'bg-zinc-800/70 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]'
            : 'text-zinc-400 hover:text-white hover:bg-zinc-900/60'
        }`
      }
    >
      {({ isActive }) => (
        <>
          {isActive && !collapsed && (
            <span className="absolute left-0 top-1.5 bottom-1.5 w-[2px] rounded-r-full bg-red-500" />
          )}
          <item.icon
            className={`w-[16px] h-[16px] shrink-0 transition-colors ${
              isActive ? 'text-red-400' : ''
            }`}
          />
          {!collapsed && <span className="truncate">{item.label}</span>}

          {collapsed && (
            <span
              className="
                pointer-events-none absolute left-full ml-3
                px-2 py-1 rounded-md
                bg-zinc-900 border border-zinc-800
                text-xs text-zinc-100 whitespace-nowrap
                opacity-0 group-hover:opacity-100
                translate-x-[-4px] group-hover:translate-x-0
                transition-all duration-150
                z-50 shadow-lg
              "
            >
              {item.label}
            </span>
          )}
        </>
      )}
    </NavLink>
  );
}

export function AppLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [company] = useCompanyProfile();
  const [prefs, updatePrefs] = usePreferences();

  const collapsed = prefs.sidebar_collapsed;
  const toggleCollapsed = () => updatePrefs({ sidebar_collapsed: !collapsed });

  useEffect(() => {
    document.documentElement.setAttribute('data-density', prefs.density);
  }, [prefs.density]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        setSearchOpen(true);
      }
      if ((e.ctrlKey || e.metaKey) && e.key === '\\') {
        e.preventDefault();
        toggleCollapsed();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  });

  const sidebarWidth = collapsed ? 'w-[64px]' : 'w-[232px]';
  const mainOffset = collapsed ? 'lg:ml-[64px]' : 'lg:ml-[232px]';

  const groups = (['main', 'ops', 'admin'] as const).map((g) => ({
    label: GROUP_LABELS[g],
    items: navItems.filter((i) => i.group === g),
  }));

  return (
    <div className="min-h-screen text-zinc-100">

      {/* DESKTOP SIDEBAR */}
      <aside
        className={`
          hidden lg:flex fixed left-0 top-0 bottom-0 z-40
          ${sidebarWidth}
          flex-col
          bg-zinc-950/80 backdrop-blur-xl
          border-r border-zinc-900
          transition-[width] duration-200 ease-out
        `}
      >
        {/* BRAND */}
        <div
          className={`
            flex items-center h-14 border-b border-zinc-900
            ${collapsed ? 'justify-center px-0' : 'justify-between px-3'}
          `}
        >
          <button
            onClick={() => setSettingsOpen(true)}
            className={`flex items-center gap-2 min-w-0 hover:opacity-90 transition ${collapsed ? '' : 'flex-1'}`}
            title={company.name}
          >
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-red-500/20 to-red-950/40 border border-red-900/40 flex items-center justify-center overflow-hidden shrink-0">
              {company.logo ? (
                <img src={company.logo} className="w-full h-full object-cover" alt="" />
              ) : (
                <Building2 className="w-4 h-4 text-red-400" />
              )}
            </div>
            {!collapsed && (
              <div className="min-w-0 text-left">
                <p className="text-[13px] font-semibold text-white truncate leading-tight">
                  {company.name}
                </p>
                <p className="text-[10px] text-zinc-500 truncate">Plano Business</p>
              </div>
            )}
          </button>

          {!collapsed && (
            <button
              onClick={toggleCollapsed}
              className="btn-icon-ghost w-7 h-7"
              title="Recolher (Ctrl+\\)"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* NAV */}
        <nav className={`flex-1 overflow-y-auto py-3 space-y-4 ${collapsed ? 'px-1' : 'px-2'}`}>
          {groups.map((group) => (
            <div key={group.label}>
              {!collapsed && (
                <p className="px-3 mb-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-zinc-600">
                  {group.label}
                </p>
              )}
              <div className="space-y-0.5">
                {group.items.map((item) => (
                  <NavLinkItem key={item.to} item={item} collapsed={collapsed} />
                ))}
              </div>
            </div>
          ))}
        </nav>

        {/* FOOTER ACTIONS */}
        <div className={`border-t border-zinc-900 ${collapsed ? 'p-1' : 'p-2'} space-y-1`}>
          <button
            onClick={() => setSearchOpen(true)}
            className={`
              w-full h-9 rounded-lg flex items-center gap-2 text-[12px]
              bg-zinc-900/50 border border-zinc-800/70
              text-zinc-400 hover:text-white hover:border-zinc-700 hover:bg-zinc-900
              transition-all duration-150
              ${collapsed ? 'justify-center px-0' : 'px-3'}
            `}
            title="Buscar (Ctrl+K)"
          >
            <Search className="w-4 h-4 shrink-0" />
            {!collapsed && (
              <>
                <span className="flex-1 text-left">Buscar</span>
                <span className="kbd">⌘K</span>
              </>
            )}
          </button>

          <button
            onClick={() => setSettingsOpen(true)}
            className={`
              w-full h-9 rounded-lg flex items-center gap-2 text-[12px]
              text-zinc-400 hover:text-white hover:bg-zinc-900
              transition-all duration-150
              ${collapsed ? 'justify-center px-0' : 'px-3'}
            `}
            title="Configurações"
          >
            <Settings className="w-4 h-4 shrink-0" />
            {!collapsed && <span>Configurações</span>}
          </button>

          {collapsed && (
            <button
              onClick={toggleCollapsed}
              className="w-full h-9 rounded-lg flex items-center justify-center text-zinc-500 hover:text-white hover:bg-zinc-900 transition"
              title="Expandir (Ctrl+\\)"
            >
              <PanelLeft className="w-4 h-4" />
            </button>
          )}
        </div>
      </aside>

      {/* DESKTOP TOPBAR */}
      <header
        className={`
          hidden lg:flex fixed top-0 right-0 z-30 h-14
          ${mainOffset}
          left-0
          bg-black/70 backdrop-blur-xl
          border-b border-zinc-900
          transition-[left] duration-200 ease-out
        `}
      >
        <div className="flex items-center w-full px-6 gap-4">
          <button
            onClick={() => setSearchOpen(true)}
            className="flex-1 max-w-md h-9 rounded-lg bg-zinc-900/50 border border-zinc-800 hover:border-zinc-700 hover:bg-zinc-900 flex items-center gap-2 px-3 text-[12px] text-zinc-500 hover:text-zinc-300 transition-all"
          >
            <Search className="w-4 h-4" />
            <span className="flex-1 text-left">Buscar clientes, orçamentos, ordens...</span>
            <span className="kbd flex items-center gap-0.5"><Command className="w-2.5 h-2.5" />K</span>
          </button>

          <div className="ml-auto flex items-center gap-1">
            <NotificationCenter />
          </div>
        </div>
      </header>

      {/* MOBILE HEADER */}
      <header className="lg:hidden fixed top-0 left-0 right-0 z-40 bg-black/85 backdrop-blur-xl border-b border-zinc-900">
        <div className="flex items-center justify-between px-3 h-12">
          <div className="flex items-center gap-2 min-w-0">
            <button onClick={() => setMobileOpen(true)} className="btn-icon-ghost">
              <Menu className="w-5 h-5" />
            </button>
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-red-500/20 to-red-950/40 border border-red-900/40 flex items-center justify-center overflow-hidden">
              {company.logo ? (
                <img src={company.logo} className="w-full h-full object-cover" alt="" />
              ) : (
                <Building2 className="w-3.5 h-3.5 text-red-400" />
              )}
            </div>
            <span className="text-sm font-semibold text-white truncate">{company.name}</span>
          </div>

          <div className="flex items-center gap-1">
            <NotificationCenter />
            <button onClick={() => setSearchOpen(true)} className="btn-icon-ghost">
              <Search className="w-4 h-4" />
            </button>
            <button onClick={() => setSettingsOpen(true)} className="btn-icon-ghost">
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* MOBILE DRAWER */}
      {mobileOpen && (
        <>
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 animate-fade-in"
            onClick={() => setMobileOpen(false)}
          />
          <div className="fixed left-0 top-0 bottom-0 w-72 bg-zinc-950 z-50 border-r border-zinc-900 animate-slide-right flex flex-col">
            <div className="flex items-center justify-between h-14 px-4 border-b border-zinc-900">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-red-500/20 to-red-950/40 border border-red-900/40 flex items-center justify-center overflow-hidden">
                  {company.logo ? (
                    <img src={company.logo} className="w-full h-full object-cover" alt="" />
                  ) : (
                    <Building2 className="w-4 h-4 text-red-400" />
                  )}
                </div>
                <span className="text-sm font-semibold text-white">{company.name}</span>
              </div>
              <button onClick={() => setMobileOpen(false)} className="btn-icon-ghost">
                <X className="w-5 h-5" />
              </button>
            </div>

            <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-4">
              {groups.map((group) => (
                <div key={group.label}>
                  <p className="px-3 mb-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-zinc-600">
                    {group.label}
                  </p>
                  <div className="space-y-0.5">
                    {group.items.map((item) => (
                      <NavLinkItem
                        key={item.to}
                        item={item}
                        collapsed={false}
                        onClick={() => setMobileOpen(false)}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </nav>

            <div className="border-t border-zinc-900 p-2">
              <button
                onClick={() => { setMobileOpen(false); setSettingsOpen(true); }}
                className="w-full h-10 rounded-lg flex items-center gap-2 px-3 text-[13px] text-zinc-400 hover:text-white hover:bg-zinc-900"
              >
                <Settings className="w-4 h-4" />
                Configurações
              </button>
            </div>
          </div>
        </>
      )}

      {/* MAIN */}
      <main className={`${mainOffset} pt-12 lg:pt-14 transition-[margin] duration-200 ease-out`}>
        <div className="max-w-[1400px] mx-auto px-4 py-6 lg:px-8 lg:py-8">
          <Outlet />
        </div>
      </main>

      <SearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
      <SettingsPanel open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </div>
  );
}
