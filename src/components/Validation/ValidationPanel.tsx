import { useEffect, useRef, useState } from 'react';
import { Camera, CheckCircle2, XCircle, Loader2, ShieldCheck, RefreshCw, X } from 'lucide-react';
import { createPortal } from 'react-dom';
import { supabase } from '../../lib/supabase';
import type { Quote, QuoteItem } from '../../lib/types';
import { calcTotal, formatCurrencyStrict } from '../../lib/types';

interface Props {
  open: boolean;
  onClose: () => void;
}

type Status = 'idle' | 'scanning' | 'validating' | 'success' | 'error';

interface ValidatedQuote {
  quote: Quote;
  items: QuoteItem[];
  clientName: string;
  total: number;
}

export function ValidationPanel({ open, onClose }: Props) {
  const [status, setStatus] = useState<Status>('idle');
  const [error, setError] = useState<string>('');
  const [manualCode, setManualCode] = useState('');
  const [result, setResult] = useState<ValidatedQuote | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const scanRef = useRef<number | null>(null);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (scanRef.current) {
      clearInterval(scanRef.current);
      scanRef.current = null;
    }
  };

  useEffect(() => {
    if (!open) {
      stopCamera();
      setStatus('idle');
      setResult(null);
      setError('');
      setManualCode('');
    }
    return () => stopCamera();
  }, [open]);

  const validateId = async (id: string) => {
    setStatus('validating');
    setError('');
    try {
      const { data: quote } = await supabase
        .from('quotes')
        .select('*, client:clients(name)')
        .eq('id', id)
        .maybeSingle();

      if (!quote) {
        setStatus('error');
        setError('Orçamento não encontrado');
        return;
      }

      const { data: items } = await supabase
        .from('quote_items')
        .select('*')
        .eq('quote_id', id)
        .order('sort_order');

      const q = quote as Quote & { client?: { name: string } };
      const rawItems = (items as QuoteItem[]) ?? [];
      const total = calcTotal(rawItems, q.freight);

      setResult({
        quote: q,
        items: rawItems,
        clientName: q.client?.name ?? 'Cliente não definido',
        total,
      });
      setStatus('success');
      stopCamera();
    } catch {
      setStatus('error');
      setError('Erro na validação');
    }
  };

  const extractId = (raw: string): string | null => {
    const trimmed = raw.trim();
    const uuidRegex = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;
    const match = trimmed.match(uuidRegex);
    return match ? match[0] : null;
  };

  const startCamera = async () => {
    setStatus('scanning');
    setError('');
    setResult(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }

      const BarcodeDetectorCtor = (window as unknown as { BarcodeDetector?: new (opts?: unknown) => { detect: (v: HTMLVideoElement | HTMLCanvasElement) => Promise<{ rawValue: string }[]> } }).BarcodeDetector;

      if (BarcodeDetectorCtor) {
        const detector = new BarcodeDetectorCtor({ formats: ['qr_code'] });
        scanRef.current = window.setInterval(async () => {
          if (!videoRef.current) return;
          try {
            const codes = await detector.detect(videoRef.current);
            if (codes.length > 0) {
              const id = extractId(codes[0].rawValue);
              if (id) {
                stopCamera();
                validateId(id);
              }
            }
          } catch { /* ignore */ }
        }, 400);
      } else {
        setError('QR nativo indisponível — use o código manual abaixo');
      }
    } catch {
      setStatus('error');
      setError('Não foi possível acessar a câmera');
    }
  };

  const handleManualSubmit = () => {
    const id = extractId(manualCode) || manualCode.trim();
    if (id) validateId(id);
  };

  const reset = () => {
    stopCamera();
    setStatus('idle');
    setResult(null);
    setError('');
    setManualCode('');
  };

  if (!open) return null;

  const modal = (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-fade-in"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-zinc-950 border border-zinc-800 rounded-2xl shadow-2xl overflow-hidden animate-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* HEADER */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-800/70">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-red-950/40 border border-red-900/40 flex items-center justify-center">
              <ShieldCheck className="w-4.5 h-4.5 text-red-400" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-white">Validação de Documento</h2>
              <p className="text-[11px] text-zinc-500">Aponte a câmera para o QR Code do orçamento</p>
            </div>
          </div>
          <button onClick={onClose} className="btn-icon">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* BODY */}
        <div className="p-5 space-y-4">
          {/* CAMERA / RESULT AREA */}
          <div className="relative aspect-[4/3] rounded-xl border border-zinc-800 bg-black overflow-hidden">
            {status === 'scanning' && (
              <>
                <video ref={videoRef} className="w-full h-full object-cover" playsInline muted />
                <div className="absolute inset-0 pointer-events-none">
                  <div className="absolute inset-8 border-2 border-red-400/60 rounded-2xl" />
                  <div className="absolute inset-8 border-[3px] border-transparent rounded-2xl">
                    <div className="absolute inset-0 rounded-2xl overflow-hidden">
                      <div className="w-full h-[2px] bg-gradient-to-r from-transparent via-red-500 to-transparent animate-pulse-ring" style={{ animation: 'sweep 2s ease-in-out infinite' }} />
                    </div>
                  </div>
                  <div className="absolute bottom-3 left-1/2 -translate-x-1/2 bg-black/60 backdrop-blur px-3 py-1.5 rounded-full border border-zinc-800">
                    <p className="text-[11px] text-white flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
                      Lendo QR Code...
                    </p>
                  </div>
                </div>
                <style>{`@keyframes sweep {0%{transform:translateY(0)}50%{transform:translateY(calc(100% - 2px))}100%{transform:translateY(0)}}`}</style>
              </>
            )}

            {status === 'idle' && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3">
                <div className="w-16 h-16 rounded-2xl bg-zinc-900 border border-zinc-800 flex items-center justify-center">
                  <Camera className="w-7 h-7 text-zinc-500" />
                </div>
                <p className="text-sm text-zinc-300 font-medium">Câmera desligada</p>
                <p className="text-xs text-zinc-500 max-w-xs text-center">
                  Ative a câmera para escanear um QR Code de orçamento
                </p>
                <button onClick={startCamera} className="btn-accent mt-1">
                  <Camera className="w-4 h-4" />
                  Ativar câmera
                </button>
              </div>
            )}

            {status === 'validating' && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/80">
                <Loader2 className="w-8 h-8 text-red-400 animate-spin" />
                <p className="text-sm text-white">Validando documento...</p>
              </div>
            )}

            {status === 'success' && result && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-gradient-to-b from-emerald-950/40 to-black">
                <div className="w-16 h-16 rounded-full bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center">
                  <CheckCircle2 className="w-8 h-8 text-emerald-400" />
                </div>
                <p className="text-sm text-emerald-300 font-semibold">Documento válido</p>
                <p className="text-xs text-zinc-400">Verificado com sucesso</p>
              </div>
            )}

            {status === 'error' && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-gradient-to-b from-red-950/40 to-black">
                <div className="w-16 h-16 rounded-full bg-red-500/10 border border-red-500/30 flex items-center justify-center">
                  <XCircle className="w-8 h-8 text-red-400" />
                </div>
                <p className="text-sm text-red-300 font-semibold">Validação falhou</p>
                {error && <p className="text-xs text-zinc-400">{error}</p>}
              </div>
            )}
          </div>

          {/* RESULT DETAILS */}
          {status === 'success' && result && (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/10 p-4 space-y-2 animate-slide-up">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[10px] text-emerald-400 uppercase tracking-wider font-semibold">Orçamento</p>
                  <p className="text-sm font-mono text-white mt-0.5">{result.quote.number}</p>
                </div>
                <span className="badge badge-green">
                  <CheckCircle2 className="w-3 h-3" />
                  Autêntico
                </span>
              </div>
              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-emerald-500/10">
                <div>
                  <p className="text-[10px] text-zinc-500 uppercase tracking-wider">Cliente</p>
                  <p className="text-xs text-zinc-200 mt-0.5">{result.clientName}</p>
                </div>
                <div>
                  <p className="text-[10px] text-zinc-500 uppercase tracking-wider">Total</p>
                  <p className="text-xs text-zinc-200 mt-0.5 font-mono">{formatCurrencyStrict(result.total)}</p>
                </div>
              </div>
            </div>
          )}

          {/* MANUAL INPUT */}
          {(status === 'idle' || status === 'error') && (
            <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-3 space-y-2">
              <p className="text-[10px] text-zinc-500 uppercase tracking-wider font-semibold">Ou informe o código manualmente</p>
              <div className="flex gap-2">
                <input
                  className="input-field flex-1"
                  placeholder="ID do orçamento (UUID) ou URL"
                  value={manualCode}
                  onChange={(e) => setManualCode(e.target.value)}
                />
                <button onClick={handleManualSubmit} disabled={!manualCode.trim()} className="btn-accent">
                  Validar
                </button>
              </div>
            </div>
          )}
        </div>

        {/* FOOTER */}
        <div className="flex items-center justify-between px-5 py-3 border-t border-zinc-800/70 bg-black/40">
          <p className="text-[10px] text-zinc-600">Cache local · Validação via Supabase</p>
          <div className="flex items-center gap-2">
            {status !== 'idle' && (
              <button onClick={reset} className="btn-ghost">
                <RefreshCw className="w-3.5 h-3.5" />
                Nova validação
              </button>
            )}
            <button onClick={onClose} className="btn-secondary">Fechar</button>
          </div>
        </div>
      </div>
    </div>
  );

  return createPortal(modal, document.body);
}
