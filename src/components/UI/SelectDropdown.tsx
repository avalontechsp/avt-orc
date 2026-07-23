import { useState, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, Check } from 'lucide-react';

interface SelectOption {
  value: string;
  label: string;
  icon?: React.ReactNode;
  description?: string;
}

interface SelectGroup {
  label: string;
  options: SelectOption[];
}

interface SelectDropdownProps {
  value: string;
  options?: SelectOption[];
  groups?: SelectGroup[];
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  leftIcon?: React.ReactNode;
  disabled?: boolean;
}

export function SelectDropdown({
  value,
  options,
  groups,
  onChange,
  placeholder = 'Selecione...',
  className = '',
  leftIcon,
  disabled = false,
}: SelectDropdownProps) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState({ top: 0, left: 0, width: 0 });
  const [direction, setDirection] = useState<'down' | 'up'>('down');

  const triggerRef = useRef<HTMLDivElement>(null);
  const dropRef = useRef<HTMLDivElement>(null);

  const allOptions = groups
    ? groups.flatMap((g) => g.options)
    : options || [];

  const updatePos = useCallback(() => {
    if (!triggerRef.current) return;

    const rect = triggerRef.current.getBoundingClientRect();
    const viewportHeight = window.innerHeight;
    const spaceBelow = viewportHeight - rect.bottom;
    const spaceAbove = rect.top;
    const dropHeight = 280; // approximate dropdown height

    const showAbove = spaceBelow < dropHeight && spaceAbove > spaceBelow;

    setDirection(showAbove ? 'up' : 'down');
    setPos({
      top: showAbove ? rect.top - 6 : rect.bottom + 6,
      left: rect.left,
      width: Math.max(rect.width, 180),
    });
  }, []);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      const target = e.target as Node;

      if (
        triggerRef.current?.contains(target) ||
        dropRef.current?.contains(target)
      ) {
        return;
      }

      setOpen(false);
    };

    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  useEffect(() => {
    if (!open) return;

    const handleScroll = (e: Event) => {
      const target = e.target as Node | null;

      // Não fecha se o scroll veio do próprio dropdown portal
      // ou do trigger
      if (
        target &&
        (triggerRef.current?.contains(target) ||
          dropRef.current?.contains(target))
      ) {
        return;
      }

      setOpen(false);
    };

    window.addEventListener('scroll', handleScroll, true);
    return () => window.removeEventListener('scroll', handleScroll, true);
  }, [open]);

  const handleToggle = () => {
    if (disabled) return;

    if (!open) updatePos();
    setOpen((v) => !v);
  };

  const handleSelect = (v: string) => {
    onChange(v);
    setOpen(false);
  };

  const selected = allOptions.find((o) => o.value === value);

  const renderOptions = (opts: SelectOption[]) =>
    opts.map((opt) => {
      const active = opt.value === value;

      return (
        <button
          key={opt.value}
          type="button"
          onClick={() => handleSelect(opt.value)}
          className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 text-xs transition-all duration-150 ${
            active
              ? 'bg-red-950/40 text-red-400 border-l-2 border-red-500'
              : 'text-zinc-300 hover:bg-zinc-800/60 hover:text-white border-l-2 border-transparent'
          }`}
        >
          <span className="flex items-center gap-2 min-w-0">
            {opt.icon && (
              <span className={`${active ? 'text-red-400' : 'text-zinc-500'}`}>
                {opt.icon}
              </span>
            )}
            <span className="truncate">{opt.label}</span>
          </span>

          {active && <Check className="w-3.5 h-3.5 text-red-400 shrink-0" />}
        </button>
      );
    });

  return (
    <div ref={triggerRef} className={`relative inline-block ${className}`}>
      <button
        type="button"
        onClick={handleToggle}
        disabled={disabled}
        className={`w-full flex items-center justify-between gap-2 px-4 py-2.5 rounded-full border transition-all text-left shadow-sm ${
          disabled
            ? 'bg-zinc-900/30 border-zinc-800/40 text-zinc-600 cursor-not-allowed'
            : open
            ? 'bg-zinc-900/80 border-red-700/50 ring-2 ring-red-700/20'
            : 'bg-black/50 border-zinc-800/70 hover:bg-zinc-950 hover:border-zinc-700'
        }`}
      >
        <span className="flex items-center gap-2 min-w-0">
          {leftIcon && (
            <span className="text-red-500 shrink-0">{leftIcon}</span>
          )}

          {selected?.icon && !leftIcon && (
            <span className="text-zinc-500 shrink-0">{selected.icon}</span>
          )}

          <span
            className={`text-sm truncate ${
              selected ? 'text-zinc-100' : 'text-zinc-500'
            }`}
          >
            {selected?.label || placeholder}
          </span>
        </span>

        <ChevronDown
          className={`w-4 h-4 text-zinc-500 transition-transform duration-200 shrink-0 ${
            open ? 'rotate-180 text-red-400' : ''
          }`}
        />
      </button>

      {open &&
        createPortal(
          <div
            ref={dropRef}
            style={{
              position: 'fixed',
              top: direction === 'down' ? pos.top : 'auto',
              bottom:
                direction === 'up'
                  ? `calc(100vh - ${pos.top}px)`
                  : 'auto',
              left: pos.left,
              width: pos.width,
              zIndex: 9999,
            }}
            className="rounded-2xl border border-zinc-700/70 bg-zinc-950/98 backdrop-blur-xl shadow-2xl overflow-hidden animate-fade-in"
          >
            <div className="max-h-64 overflow-y-auto scrollbar-thin py-1">
              {groups ? (
                groups.map((group, idx) => (
                  <div key={group.label}>
                    <div className="px-3 py-1.5 text-[10px] font-semibold text-zinc-500 uppercase tracking-wider bg-zinc-900/50 sticky top-0">
                      {group.label}
                    </div>

                    {renderOptions(group.options)}

                    {idx < groups.length - 1 && (
                      <div className="my-1 border-t border-zinc-800/60" />
                    )}
                  </div>
                ))
              ) : (
                renderOptions(allOptions)
              )}

              {allOptions.length === 0 && (
                <div className="px-3 py-3 text-xs text-zinc-500 text-center">
                  Nenhuma opção disponível
                </div>
              )}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}