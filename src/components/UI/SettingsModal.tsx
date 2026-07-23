import { useState } from 'react';
import {
  Building2,
  Upload,
  Save,
  Info,
  X,
  Shield,
  Settings,
  Mail,
  Phone,
  MapPin,
  Hash,
  Camera,
  Store,
} from 'lucide-react';

import { useToastStore } from '../../hooks/useToast';
import { maskCNPJ, maskPhone } from '../../lib/masks';

interface Props {
  open: boolean;
  onClose: () => void;
}

type Tab = 'empresa' | 'preferencias' | 'seguranca';

function settingsChanged() {
  window.dispatchEvent(new Event('avt-settings-changed'));
}

export function SettingsPanel({ open, onClose }: Props) {
  const [tab, setTab] = useState<Tab>('empresa');

  const [companyName, setCompanyName] = useState(
    () => localStorage.getItem('avt_company_name') || ''
  );

  const [cnpj, setCnpj] = useState(
    () => localStorage.getItem('avt_cnpj') || ''
  );

  const [phone, setPhone] = useState(
    () => localStorage.getItem('avt_phone') || ''
  );

  const [email, setEmail] = useState(
    () => localStorage.getItem('avt_email') || ''
  );

  const [address, setAddress] = useState(
    () => localStorage.getItem('avt_address') || ''
  );

  const [logoUrl, setLogoUrl] = useState<string | undefined>(
    () => localStorage.getItem('avt_logo') || undefined
  );

  const toast = useToastStore((s) => s.addToast);

  if (!open) return null;

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const url = reader.result as string;
      setLogoUrl(url);
      localStorage.setItem('avt_logo', url);
      settingsChanged();
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveLogo = () => {
    setLogoUrl(undefined);
    localStorage.removeItem('avt_logo');
    settingsChanged();
  };

  const handleSave = () => {
    localStorage.setItem('avt_company_name', companyName);
    localStorage.setItem('avt_cnpj', cnpj);
    localStorage.setItem('avt_phone', phone);
    localStorage.setItem('avt_email', email);
    localStorage.setItem('avt_address', address);
    settingsChanged();
    toast('success', 'Configurações salvas');
  };

  const displayName = companyName || 'Avalon Tech Comércio de Informática LTDA';

  return (
    <>
      {/* OVERLAY */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-black/70 backdrop-blur-sm z-[90]"
      />

      {/* MODAL */}
      <div className="fixed inset-0 z-[91] flex items-center justify-center">
        <div className="w-[70vw] h-[85vh] bg-zinc-950 border border-zinc-800 rounded-2xl shadow-2xl flex overflow-hidden">

          {/* SIDEBAR */}
          <aside className="w-[240px] border-r border-zinc-800 p-4">
            <h2 className="text-white font-semibold mb-4">
              Configurações
            </h2>

            <nav className="space-y-1">
              <button
                onClick={() => setTab('empresa')}
                className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition ${
                  tab === 'empresa'
                    ? 'bg-zinc-800 text-white'
                    : 'text-zinc-400 hover:bg-zinc-900'
                }`}
              >
                <Building2 className="w-4 h-4" />
                Empresa
              </button>

              <button
                onClick={() => setTab('preferencias')}
                className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition ${
                  tab === 'preferencias'
                    ? 'bg-zinc-800 text-white'
                    : 'text-zinc-400 hover:bg-zinc-900'
                }`}
              >
                <Settings className="w-4 h-4" />
                Preferências
              </button>

              <button
                onClick={() => setTab('seguranca')}
                className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition ${
                  tab === 'seguranca'
                    ? 'bg-zinc-800 text-white'
                    : 'text-zinc-400 hover:bg-zinc-900'
                }`}
              >
                <Shield className="w-4 h-4" />
                Segurança
              </button>
            </nav>
          </aside>

          {/* CONTENT */}
          <main className="flex-1 flex flex-col">

            {/* HEADER */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-800">
              <span className="text-sm font-medium text-zinc-300 truncate">
                {displayName}
              </span>
              <button
                onClick={onClose}
                className="w-8 h-8 rounded-full border border-zinc-800 hover:bg-zinc-900 flex items-center justify-center transition"
              >
                <X className="w-3.5 h-3.5 text-zinc-400" />
              </button>
            </div>

            {/* BODY */}
            <div className="flex-1 overflow-y-auto p-6 space-y-5">

              {tab === 'empresa' && (
                <section className="card p-5 space-y-4">

                  <div className="flex items-center gap-2 mb-1">
                    <Store className="w-4 h-4 text-zinc-400" />
                    <h3 className="text-xs uppercase text-zinc-300 font-semibold">
                      Dados da Empresa
                    </h3>
                  </div>

                  {/* PROFILE PHOTO + NAME */}
                  <div className="flex items-center gap-4 pb-3 border-b border-zinc-800/60">
                    <div className="relative group">
                      <div className="w-14 h-14 rounded-full border border-zinc-800 bg-zinc-900 overflow-hidden flex items-center justify-center">
                        {logoUrl ? (
                          <img src={logoUrl} className="w-full h-full object-cover" />
                        ) : (
                          <Building2 className="w-5 h-5 text-zinc-500" />
                        )}
                      </div>
                      <label className="absolute inset-0 rounded-full bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition cursor-pointer">
                        <Camera className="w-4 h-4 text-white" />
                        <input hidden type="file" accept="image/*" onChange={handleLogoUpload} />
                      </label>
                    </div>

                    <div className="flex-1 min-w-0 space-y-2">
                      <div className="flex items-center gap-2 px-3 h-8 bg-zinc-900 border border-zinc-800 rounded-lg">
                        <Store className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
                        <input
                          className="w-full bg-transparent text-xs text-zinc-200 outline-none placeholder-zinc-600"
                          placeholder="Nome da empresa"
                          value={companyName}
                          onChange={(e) => setCompanyName(e.target.value)}
                        />
                      </div>

                      <div className="flex items-center gap-2">
                        <label className="text-[10px] px-2.5 py-1 rounded-full border border-zinc-800 hover:bg-zinc-900 cursor-pointer text-zinc-400 transition">
                          Upload foto
                          <input hidden type="file" accept="image/*" onChange={handleLogoUpload} />
                        </label>
                        {logoUrl && (
                          <button
                            onClick={handleRemoveLogo}
                            className="text-[10px] text-red-400/70 hover:text-red-400 transition"
                          >
                            Remover
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* COMPACT INPUTS — 2 columns */}
                  <div className="grid grid-cols-2 gap-2">
                    <div className="flex items-center gap-2 px-3 h-8 bg-zinc-900 border border-zinc-800 rounded-lg">
                      <Hash className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
                      <input
                        className="w-full bg-transparent text-xs text-zinc-200 outline-none placeholder-zinc-600 font-mono"
                        placeholder="CNPJ"
                        value={cnpj}
                        onChange={(e) => setCnpj(maskCNPJ(e.target.value))}
                      />
                    </div>

                    <div className="flex items-center gap-2 px-3 h-8 bg-zinc-900 border border-zinc-800 rounded-lg">
                      <Phone className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
                      <input
                        className="w-full bg-transparent text-xs text-zinc-200 outline-none placeholder-zinc-600"
                        placeholder="Telefone"
                        value={phone}
                        onChange={(e) => setPhone(maskPhone(e.target.value))}
                      />
                    </div>

                    <div className="flex items-center gap-2 px-3 h-8 bg-zinc-900 border border-zinc-800 rounded-lg">
                      <Mail className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
                      <input
                        className="w-full bg-transparent text-xs text-zinc-200 outline-none placeholder-zinc-600"
                        placeholder="E-mail"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                      />
                    </div>

                    <div className="flex items-center gap-2 px-3 h-8 bg-zinc-900 border border-zinc-800 rounded-lg">
                      <MapPin className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
                      <input
                        className="w-full bg-transparent text-xs text-zinc-200 outline-none placeholder-zinc-600"
                        placeholder="Endereço"
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                      />
                    </div>
                  </div>
                </section>
              )}

              {tab !== 'empresa' && (
                <div className="text-zinc-400 text-sm">
                  Conteúdo de {tab} em construção...
                </div>
              )}

              {/* SISTEMA */}
              <section className="card p-5">
                <div className="flex items-center gap-2 mb-2">
                  <Info className="w-4 h-4 text-zinc-400" />
                  <h3 className="text-xs uppercase text-zinc-300 font-semibold">
                    Sistema
                  </h3>
                </div>
                <p className="text-sm text-zinc-300">
                  Avalon Tech ERP
                </p>
                <p className="text-xs text-zinc-500 mt-1">
                  versão 2.6.4
                </p>
              </section>
            </div>

            {/* FOOTER */}
            <div className="p-4 border-t border-zinc-800 flex justify-end">
              <button
                onClick={handleSave}
                className="btn-primary flex items-center gap-2"
              >
                <Save className="w-4 h-4" />
                Salvar alterações
              </button>
            </div>
          </main>
        </div>
      </div>
    </>
  );
}
