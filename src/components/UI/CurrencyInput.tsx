import { useState, useEffect, useRef } from 'react';
import { formatBRLInputRaw, parseBRL } from '../../lib/currency';

interface CurrencyInputProps {
  value: number;
  onChange: (v: number) => void;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
  autoFocus?: boolean;
  onFocus?: () => void;
  onBlur?: () => void;
  prefixLabel?: string;
  align?: 'left' | 'right';
}

export function CurrencyInput({
  value,
  onChange,
  placeholder = '0,00',
  className = '',
  disabled,
  autoFocus,
  onFocus,
  onBlur,
  prefixLabel = 'R$',
  align = 'right',
}: CurrencyInputProps) {
  const [display, setDisplay] = useState<string>(value ? formatBRLInputRaw(value) : '');
  const isEditing = useRef(false);

  useEffect(() => {
    if (!isEditing.current) {
      setDisplay(value ? formatBRLInputRaw(value) : '');
    }
  }, [value]);

  const handleChange = (raw: string) => {
    isEditing.current = true;
    const parsed = parseBRL(raw);
    onChange(parsed);
    setDisplay(parsed ? formatBRLInputRaw(parsed) : '');
  };

  return (
    <div className={`relative ${className}`}>
      <span
        className="
          pointer-events-none absolute left-3 top-1/2 -translate-y-1/2
          text-[11px] font-medium text-zinc-500
        "
      >
        {prefixLabel}
      </span>
      <input
        type="text"
        inputMode="numeric"
        autoFocus={autoFocus}
        disabled={disabled}
        placeholder={placeholder}
        value={display}
        onChange={(e) => handleChange(e.target.value)}
        onFocus={() => { isEditing.current = true; onFocus?.(); }}
        onBlur={() => { isEditing.current = false; setDisplay(value ? formatBRLInputRaw(value) : ''); onBlur?.(); }}
        className={`input-field pl-9 font-mono tabular-nums ${align === 'right' ? 'text-right' : 'text-left'}`}
      />
    </div>
  );
}
