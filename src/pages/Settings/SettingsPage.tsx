import { useState } from 'react';
import { Building2, Upload, Save, Info } from 'lucide-react';
import { useToastStore } from '../../hooks/useToast';
import { maskCNPJ, maskPhone } from '../../lib/masks';

export function SettingsPage() {
  const [logoUrl, setLogoUrl] = useState<string | undefined>(() =>
    localStorage.getItem('avt_logo') || undefined
  );
  const [cnpj, setCnpj] = useState(() => localStorage.getItem('avt_cnpj') || '');
  const [phone, setPhone] = useState(
    () => localStorage.getItem('avt_phone') || '(11) 9 4747-5105'
  );
  const [email, setEmail] = useState(
    () => localStorage.getItem('avt_email') || 'avalontech.sp@gmail.com'
  );

  const toast = useToastStore((s) => s.addToast);

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const url = reader.result as string;
      setLogoUrl(url);
      localStorage.setItem('avt_logo', url);
    };
    reader.readAsDataURL(file);
  };

  const handleSave = () => {
    localStorage.setItem('avt_cnpj', cnpj);
    localStorage.setItem('avt_phone', phone);
    localStorage.setItem('avt_email', email);
    toast('success', 'Configurações salvas');
  };

  return (
    <div className="space-y-6 pb-10">

      {/* HEADER */}
      <div>
        <h1 className="text-lg font-bold text-white">Configurações</h1>
        <p className="text-xs text-slate-500">
          Dados da empresa e preferências do sistema
        </p>
      </div>

      {/* COMPANY DATA */}
      <section className="card p-5 space-y-4">
        <div className="flex items-center gap-2 mb-2">
          <Building2 className="w-4 h-4 text-slate-400" />
          <h2 className="text-[11px] uppercase tracking-wider text-slate-300 font-semibold">
            Dados da Empresa
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label className="text-[11px] text-slate-400">CNPJ</label>
            <input
              className="input-field font-mono text-xs"
              value={cnpj}
              onChange={(e) => setCnpj(maskCNPJ(e.target.value))}
              placeholder="00.000.000/0001-00"
            />
          </div>

          <div>
            <label className="text-[11px] text-slate-400">WhatsApp</label>
            <input
              className="input-field text-xs"
              value={phone}
              onChange={(e) => setPhone(maskPhone(e.target.value))}
            />
          </div>

          <div className="md:col-span-2">
            <label className="text-[11px] text-slate-400">E-mail</label>
            <input
              className="input-field text-xs"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
        </div>
      </section>

      {/* LOGO */}
      <section className="card p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Upload className="w-4 h-4 text-slate-400" />
          <h2 className="text-[11px] uppercase tracking-wider text-slate-300 font-semibold">
            Logo da Empresa
          </h2>
        </div>

        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center overflow-hidden">
            {logoUrl ? (
              <img src={logoUrl} className="w-full h-full object-contain" />
            ) : (
              <Building2 className="w-6 h-6 text-slate-500" />
            )}
          </div>

          <div className="space-y-1">
            <label className="btn-ghost text-xs cursor-pointer py-1.5 px-3 inline-flex items-center gap-1.5">
              <Upload className="w-3.5 h-3.5" />
              {logoUrl ? 'Trocar logo' : 'Enviar logo'}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleLogoUpload}
              />
            </label>

            <p className="text-[11px] text-slate-500">
              Usado em PDFs e documentos do sistema
            </p>

            {logoUrl && (
              <button
                onClick={() => {
                  setLogoUrl(undefined);
                  localStorage.removeItem('avt_logo');
                }}
                className="text-[10px] text-red-400 hover:text-red-300 underline"
              >
                Remover logo
              </button>
            )}
          </div>
        </div>
      </section>

      {/* ABOUT */}
      <section className="card p-5 space-y-2">
        <div className="flex items-center gap-2">
          <Info className="w-4 h-4 text-slate-400" />
          <h2 className="text-[11px] uppercase tracking-wider text-slate-300 font-semibold">
            Sistema
          </h2>
        </div>

        <div className="text-xs text-slate-300">
          Avalon Tech Comércio de Informática LTDA
        </div>

        <div className="text-[11px] text-slate-500">
          EPR • versão 2.6.4
        </div>
      </section>

      {/* SAVE */}
      <div className="flex justify-end">
        <button
          onClick={handleSave}
          className="btn-primary flex items-center gap-1.5 text-xs px-4 py-2"
        >
          <Save className="w-3.5 h-3.5" />
          Salvar alterações
        </button>
      </div>
    </div>
  );
}