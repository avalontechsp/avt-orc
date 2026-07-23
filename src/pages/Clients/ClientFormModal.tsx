import { useState } from 'react';
import { X } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import type { Client, CreateClient } from '../../lib/types';
import { useToastStore } from '../../hooks/useToast';
import { maskCPFCNPJ, validateCPFCNPJ, maskPhone } from '../../lib/masks';
import { ConfirmModal } from '../../components/UI/ConfirmModal';

interface Props {
  client: Client | null;
  onClose: () => void;
  onSaved: () => void;
}

export function ClientFormModal({ client, onClose, onSaved }: Props) {
  const [form, setForm] = useState<CreateClient>({
    name: client?.name ?? '',
    cpf_cnpj: client?.cpf_cnpj ?? '',
    phone: client?.phone ?? '',
    email: client?.email ?? '',
    address: client?.address ?? '',
    notes: client?.notes ?? '',
  });

  const [saving, setSaving] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [confirmClose, setConfirmClose] = useState(false);

  const toast = useToastStore((s) => s.addToast);

  const update = (key: keyof CreateClient, value: string) => {
    setForm((f) => ({ ...f, [key]: value }));
    if (key === 'cpf_cnpj') setValidationError(null);
  };

  const handleCPFCNPJChange = (raw: string) => {
    const masked = maskCPFCNPJ(raw);
    update('cpf_cnpj', masked);

    const digits = raw.replace(/\D/g, '');
    if (digits.length === 11 || digits.length === 14) {
      const result = validateCPFCNPJ(masked);
      setValidationError(result.valid ? null : `${result.type} inválido`);
    }
  };

  const handleSave = async () => {
    if (!form.name.trim()) {
      toast('warning', 'Nome é obrigatório');
      return;
    }

    const digits = form.cpf_cnpj.replace(/\D/g, '');
    if (digits.length === 11 || digits.length === 14) {
      const result = validateCPFCNPJ(form.cpf_cnpj);
      if (!result.valid) {
        toast('error', `${result.type} inválido`);
        return;
      }
    }

    setSaving(true);

    try {
      if (client) {
        const { error } = await supabase
          .from('clients')
          .update(form)
          .eq('id', client.id);

        if (error) throw error;
        toast('success', 'Cliente atualizado');
      } else {
        const { error } = await supabase
          .from('clients')
          .insert(form);

        if (error) throw error;
        toast('success', 'Cliente cadastrado');
      }

      onSaved();
    } catch {
      toast('error', 'Erro ao salvar cliente');
    } finally {
      setSaving(false);
    }
  };

  const hasChanges =
    form.name !== (client?.name ?? '') ||
    form.cpf_cnpj !== (client?.cpf_cnpj ?? '') ||
    form.phone !== (client?.phone ?? '') ||
    form.email !== (client?.email ?? '') ||
    form.address !== (client?.address ?? '') ||
    form.notes !== (client?.notes ?? '');

  return (
    <>
      {/* MODAL */}
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4"
        onClick={() => (hasChanges ? setConfirmClose(true) : onClose())}
      >
        <div
          className="bg-zinc-950/90 border border-zinc-800/70 rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden animate-fade-in"
          onClick={(e) => e.stopPropagation()}
        >
          {/* HEADER */}
          <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-800/60">
            <h3 className="text-sm font-semibold text-white">
              {client ? 'Editar Cliente' : 'Novo Cliente'}
            </h3>

            <button
              onClick={() => (hasChanges ? setConfirmClose(true) : onClose())}
              className="btn-icon"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* CONTENT */}
          <div className="p-5 space-y-4">
            <div>
              <label className="block text-xs text-zinc-500 mb-1">
                Nome / Razão Social *
              </label>
              <input
                className="input-field"
                value={form.name}
                onChange={(e) => update('name', e.target.value)}
                placeholder="Nome completo"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-zinc-500 mb-1">
                  CPF / CNPJ
                </label>
                <input
                  className={`input-field font-mono ${
                    validationError
                      ? 'border-red-500/60 focus:ring-red-500/30 focus:border-red-500/50'
                      : ''
                  }`}
                  value={form.cpf_cnpj}
                  onChange={(e) => handleCPFCNPJChange(e.target.value)}
                  placeholder="000.000.000-00"
                />
                {validationError && (
                  <p className="text-[10px] text-red-400 mt-0.5">
                    {validationError}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs text-zinc-500 mb-1">
                  Telefone
                </label>
                <input
                  className="input-field"
                  value={form.phone}
                  onChange={(e) =>
                    update('phone', maskPhone(e.target.value))
                  }
                  placeholder="(11) 9 4747-5105"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs text-zinc-500 mb-1">
                E-mail
              </label>
              <input
                className="input-field"
                value={form.email}
                onChange={(e) => update('email', e.target.value)}
                placeholder="email@exemplo.com"
              />
            </div>

            <div>
              <label className="block text-xs text-zinc-500 mb-1">
                Endereço
              </label>
              <input
                className="input-field-rect"
                value={form.address}
                onChange={(e) => update('address', e.target.value)}
                placeholder="Rua, número, bairro, cidade"
              />
            </div>

            <div>
              <label className="block text-xs text-zinc-500 mb-1">
                Observações
              </label>
              <textarea
                className="input-field-rect h-20 resize-none"
                value={form.notes}
                onChange={(e) => update('notes', e.target.value)}
                placeholder="Notas sobre o cliente..."
              />
            </div>
          </div>

          {/* FOOTER */}
          <div className="flex items-center justify-end gap-2 px-5 py-4 border-t border-zinc-800/60">
            <button
              onClick={() =>
                hasChanges ? setConfirmClose(true) : onClose()
              }
              className="btn-ghost"
            >
              Cancelar
            </button>

            <button
              onClick={handleSave}
              disabled={saving}
              className="btn-primary"
            >
              {saving ? 'Salvando...' : client ? 'Salvar' : 'Cadastrar'}
            </button>
          </div>
        </div>
      </div>

      {/* CONFIRM MODAL */}
      <ConfirmModal
        open={confirmClose}
        onClose={() => setConfirmClose(false)}
        onConfirm={() => {
          setConfirmClose(false);
          onClose();
        }}
        title="Descartar alterações?"
        description="Você tem alterações não salvas. Deseja realmente sair?"
        variant="warning"
        confirmLabel="Descartar"
      />
    </>
  );
}