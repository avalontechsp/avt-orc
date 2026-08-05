export function parseBRL(input: string): number {
  if (!input) return 0;
  const digits = input.replace(/\D/g, '');
  if (!digits) return 0;
  return Number(digits) / 100;
}

export function formatBRL(value: number): string {
  return value.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function formatBRLInputRaw(value: number): string {
  return value.toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}
