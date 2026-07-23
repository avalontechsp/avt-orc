import QRCode from 'qrcode';

export async function generateQRDataURL(id: string): Promise<string> {
  const url = `https://avalontech.com.br/v/${id}`;
  return QRCode.toDataURL(url, { width: 120, margin: 1, color: { dark: '#000000', light: '#ffffff' } });
}
