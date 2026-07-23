import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { QuoteItem } from './lib/types';
import { calcSubtotal, calcTotal, formatCurrencyStrict, formatDate, calcItemTotal } from './lib/types';
import { maskCNPJ, maskPhone } from './lib/masks';

// ── Color palette (Stripe-inspired) ──
const ACCENT: [number, number, number] = [180, 30, 30];
const DARK: [number, number, number] = [18, 18, 20];
const DARK_RAISED: [number, number, number] = [28, 28, 32];
const DARK_BORDER: [number, number, number] = [50, 50, 56];
const TEXT_PRIMARY: [number, number, number] = [35, 35, 40];
const TEXT_SECONDARY: [number, number, number] = [110, 110, 120];
const TEXT_MUTED: [number, number, number] = [160, 160, 170];
const TEXT_WHITE: [number, number, number] = [255, 255, 255];
const SURFACE: [number, number, number] = [248, 248, 250];
const SURFACE_BORDER: [number, number, number] = [230, 230, 234];
const SUB_ROW_BG: [number, number, number] = [244, 244, 248];

// ── Layout constants (replacing magic numbers) ──
const HEADER_HEIGHT = 50;
const FOOTER_HEIGHT = 22;
const LOGO_SIZE = 50;
const PAGE_MARGIN = 18;
const CARD_RADIUS = 3;
const SECTION_SPACING = 8;
const TABLE_TOP_MARGIN = 6;
const ACCENT_LINE_THIN = 0.6;
const ACCENT_LINE_FOOTER = 0.4;

type RGB = [number, number, number];
type TableRow = [string, string, string, string, string];

interface PdfQuoteData {
  number: string;
  cliente: string;
  cliente_phone: string;
  cliente_cnpj: string;
  date: string;
  validity_days: number;
  freight: number;
  observations: string;
  items: QuoteItem[];
  qr_url?: string;
  quote_id?: string;
}

// ── Drawing helpers ──

function drawRoundedRect(doc: jsPDF, x: number, y: number, w: number, h: number, r: number, style: 'F' | 'S' = 'F') {
  doc.roundedRect(x, y, w, h, r, r, style);
}

function setHeadingStyle(doc: jsPDF, size = 11, color: RGB = TEXT_WHITE) {
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(size);
  doc.setTextColor(...color);
}

function setBodyStyle(doc: jsPDF, size = 10, color: RGB = TEXT_PRIMARY, style: 'normal' | 'bold' | 'italic' = 'normal') {
  doc.setFont('helvetica', style);
  doc.setFontSize(size);
  doc.setTextColor(...color);
}

function setMutedStyle(doc: jsPDF, size = 6.5, color: RGB = TEXT_MUTED, style: 'normal' | 'bold' = 'bold') {
  doc.setFont('helvetica', style);
  doc.setFontSize(size);
  doc.setTextColor(...color);
}

function drawCard(doc: jsPDF, x: number, y: number, w: number, h: number, r = CARD_RADIUS) {
  doc.setFillColor(...SURFACE);
  drawRoundedRect(doc, x, y, w, h, r, 'F');
  doc.setDrawColor(...SURFACE_BORDER);
  doc.setLineWidth(0.25);
  drawRoundedRect(doc, x, y, w, h, r, 'S');
}

function drawDarkCard(doc: jsPDF, x: number, y: number, w: number, h: number, r = CARD_RADIUS) {
  doc.setFillColor(...DARK_RAISED);
  drawRoundedRect(doc, x, y, w, h, r, 'F');
  doc.setDrawColor(...DARK_BORDER);
  doc.setLineWidth(0.15);
  drawRoundedRect(doc, x, y, w, h, r, 'S');
}

function drawLogoPlaceholder(doc: jsPDF, x: number, y: number, size: number) {
  doc.setFillColor(...ACCENT);
  drawRoundedRect(doc, x, y, size, size, 4, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(Math.round(size * 0.5));
  doc.setTextColor(255, 255, 255);
  const tw = doc.getTextWidth('AT');
  doc.text('AT', x + (size - tw) / 2, y + size / 2 + size * 0.15);
}

// ── Company data (loaded once) ──
function loadCompanyData() {
  return {
    name: localStorage.getItem('avt_company_name') || 'Avalon Tech Comércio de Informática LTDA',
    cnpj: localStorage.getItem('avt_cnpj') || '67.169.860/0001-24',
    phone: localStorage.getItem('avt_company_phone') || '(11) 9 4747-5105',
    email: localStorage.getItem('avt_company_email') || 'avalontech.sp@gmail.com',
  };
}

export function generatePdf(data: PdfQuoteData, logoDataUrl?: string): jsPDF {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = PAGE_MARGIN;
  const contentW = pageW - margin * 2;
  const logo = logoDataUrl || undefined;
  const company = loadCompanyData();

  // ════════════════════════════════════
  //  DARK HEADER
  // ════════════════════════════════════
  doc.setFillColor(...DARK);
  doc.rect(0, 0, pageW, HEADER_HEIGHT, 'F');

  // Thin accent line at bottom of header
  doc.setFillColor(...ACCENT);
  doc.rect(0, HEADER_HEIGHT, pageW, ACCENT_LINE_THIN, 'F');

  // ════════════════════════════════════
  // LOGO AREA
  // ════════════════════════════════════
  const logoX = 0;
  const logoY = (HEADER_HEIGHT - LOGO_SIZE) / 2;

  if (logo) {
    try {
      doc.addImage(logo, 'PNG', logoX, logoY, LOGO_SIZE, LOGO_SIZE);
    } catch {
      drawLogoPlaceholder(doc, logoX, logoY, LOGO_SIZE);
    }
  } else {
    drawLogoPlaceholder(doc, logoX, logoY, LOGO_SIZE);
  }

  // ════════════════════════════════════
  // DIVIDER AFTER LOGO
  // ════════════════════════════════════
  doc.setDrawColor(...DARK_BORDER);
  doc.setLineWidth(0.25);
  doc.line(LOGO_SIZE, 0, LOGO_SIZE, HEADER_HEIGHT);

  // ════════════════════════════════════
  // COMPANY INFORMATION
  // ════════════════════════════════════
  const textX = logoX + LOGO_SIZE + 8;

  // Company name
  setHeadingStyle(doc, 11, TEXT_WHITE);
  doc.text(company.name, textX, 17);

  // CNPJ
  setBodyStyle(doc, 11, TEXT_MUTED);
  doc.text(`CNPJ: ${company.cnpj.replace('CNPJ: ', '')}`, textX, 25);

  // Brand line
  setHeadingStyle(doc, 13, ACCENT);
  doc.text('Avalon Tech | High-Performance Servers', textX, 38);

  // ════════════════════════════════════
  // RIGHT SIDE DIVIDER
  // ════════════════════════════════════
  const rightBlockX = pageW - 55;
  doc.setDrawColor(...DARK_BORDER);
  doc.setLineWidth(0.25);
  doc.line(rightBlockX, 0, rightBlockX, HEADER_HEIGHT);

  // ════════════════════════════════════
  // QUOTE BADGE
  // ════════════════════════════════════
  setHeadingStyle(doc, 9, TEXT_WHITE);

  const numText = data.number;
  const numW = doc.getTextWidth(numText) + 12;
  const numX = pageW - margin - numW + 8;
  const numY = 20;

  drawDarkCard(doc, numX, numY, numW, 14, 2);

  doc.text(numText, numX + 6, numY + 8.5);

  // Document label
  setBodyStyle(doc, 6.5, TEXT_WHITE, 'normal');
  doc.text('ORÇAMENTO', numX + numW / 2, numY - 2, { align: 'center' });

  // ════════════════════════════════════
  //  CLIENT / INFO SECTION
  // ════════════════════════════════════
  let cursorY = HEADER_HEIGHT + SECTION_SPACING;

  // Column layout: CLIENTE (flex) | DATA (fixed) | VALIDADE (fixed)
  const colDataW = 30;
  const colValidadeW = 30;
  const colValidadeX = pageW - margin - colValidadeW;
  const colDataX = colValidadeX - colDataW;
  const colClienteX = margin;
  const colClienteW = colDataX - margin - 6; // 6mm gap before DATA

  // Labels
  setMutedStyle(doc, 6.5, TEXT_MUTED);
  doc.text('CLIENTE', colClienteX, cursorY);
  doc.text('DATA', colDataX, cursorY);
  doc.text('VALIDADE', colValidadeX, cursorY);

  // Values
  cursorY += 6;
  setBodyStyle(doc, 10, TEXT_PRIMARY);

  // Client name with ellipsis if too long
  const clienteName = data.cliente || '—';
  const maxNameW = colClienteW;
  let displayName = clienteName;
  if (doc.getTextWidth(displayName) > maxNameW) {
    const ellipsis = '...';
    const ellipsisW = doc.getTextWidth(ellipsis);
    while (displayName.length > 1 && doc.getTextWidth(displayName) + ellipsisW > maxNameW) {
      displayName = displayName.slice(0, -1);
    }
    displayName += ellipsis;
  }
  doc.text(displayName, colClienteX, cursorY);
  doc.text(formatDate(data.date), colDataX, cursorY);
  doc.text(`${data.validity_days} dias`, colValidadeX, cursorY);

  // Client phone and CNPJ below the name (same column)
  cursorY += 5;
  const clientePhone = data.cliente_phone ? maskPhone(data.cliente_phone) : '';
  const clienteCnpj = data.cliente_cnpj ? maskCNPJ(data.cliente_cnpj) : '';

  if (clientePhone) {
    setBodyStyle(doc, 8, TEXT_SECONDARY);
    doc.text(clientePhone, colClienteX, cursorY);
    cursorY += 4;
  }
  if (clienteCnpj) {
    setBodyStyle(doc, 8, TEXT_SECONDARY);
    doc.text(clienteCnpj, colClienteX, cursorY);
    cursorY += 4;
  }

  // Thin separator
  cursorY += 4;
  doc.setDrawColor(...SURFACE_BORDER);
  doc.setLineWidth(0.15);
  doc.line(margin, cursorY, pageW - margin, cursorY);

  cursorY += SECTION_SPACING;

  // ════════════════════════════════════
  //  ITEMS TABLE
  // ════════════════════════════════════
  const body: TableRow[] = [];
  const subItemRowIndices: number[] = [];
  let rowIndex = 0;

  for (const item of data.items) {
    rowIndex++;
    const isMainIncluso = item.unit_price === 0;
    const mainTotal = calcItemTotal(item);
    body.push([
      String(rowIndex),
      item.description || '—',
      String(item.quantity),
      isMainIncluso ? 'Incluso' : formatCurrencyStrict(item.unit_price),
      mainTotal === 0 ? 'Incluso' : formatCurrencyStrict(mainTotal),
    ]);

    for (const sub of item.subItems ?? []) {
      rowIndex++;
      subItemRowIndices.push(rowIndex - 1);
      const subIsIncluso = sub.unit_price === 0;
      const subTotal = sub.quantity * sub.unit_price;
      body.push([
        '',
        `   ${sub.description}`,
        String(sub.quantity),
        subIsIncluso ? 'Incluso' : formatCurrencyStrict(sub.unit_price),
        subTotal === 0 ? 'Incluso' : formatCurrencyStrict(subTotal),
      ]);
    }
  }

  autoTable(doc, {
    startY: cursorY,
    margin: { left: margin, right: margin },
    head: [['#', 'Descrição', 'Qtd', 'Valor Unit.', 'Total']],
    body,
    theme: 'plain',
    headStyles: {
      fillColor: SURFACE,
      textColor: TEXT_MUTED,
      fontStyle: 'bold',
      fontSize: 7,
      halign: 'center',
      cellPadding: { top: 5, bottom: 5, left: 2, right: 2 },
    },
    bodyStyles: {
      fontSize: 8.5,
      textColor: TEXT_PRIMARY,
      cellPadding: { top: 4, bottom: 4, left: 2, right: 2 },
      lineColor: SURFACE_BORDER,
      lineWidth: 0.08,
    },
    columnStyles: {
      0: { halign: 'center', cellWidth: 10, fontStyle: 'bold' },
      1: { cellWidth: 'auto' },
      2: { halign: 'center', cellWidth: 16 },
      3: { halign: 'right', cellWidth: 28 },
      4: { halign: 'right', cellWidth: 28, fontStyle: 'bold' },
    },
    didParseCell: (hookData) => {
      if (hookData.section === 'body' && subItemRowIndices.includes(hookData.row.index)) {
        hookData.cell.styles.fillColor = [...SUB_ROW_BG];
        hookData.cell.styles.fontStyle = 'normal';
        hookData.cell.styles.fontSize = 7.5;
        hookData.cell.styles.textColor = TEXT_SECONDARY;
      }
      if (hookData.section === 'body') {
        const val = hookData.cell.raw;
        if (val === 'Incluso') {
          hookData.cell.styles.textColor = ACCENT;
          hookData.cell.styles.fontStyle = 'italic';
        }
      }
    },
  });

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  cursorY = (doc as any).lastAutoTable.finalY + TABLE_TOP_MARGIN;

  // ════════════════════════════════════
  //  PRE-COMPUTE: [QR | Totals] row + Observations as a group
  //  QR is on the left, Totals on the right (same row).
  //  Observations span full width below them.
  //  If the group doesn't fit, move ALL together to the next page.
  // ════════════════════════════════════
  const totalsW = 80;
  const totalsX = pageW - margin - totalsW;
  const cardX = totalsX - 4;
  const cardW = totalsW + 8;
  const totalsCardH = 36;

  const qrSize = 22;
  const qrCardW = 54;
  const qrCardH = data.qr_url ? qrSize + 18 : 0;

  // The top row height is the taller of QR card and Totals card
  const topRowH = Math.max(totalsCardH, qrCardH);

  // Compute observations height
  let obsH = 0;
  let obsLines: string[] = [];
  if (data.observations) {
    obsLines = doc.splitTextToSize(data.observations, contentW - 8);
    const lineHeight = doc.getTextDimensions('A', { fontSize: 8 }).h;
    const labelH = 7;
    const textH = obsLines.length * lineHeight + 2;
    obsH = Math.max(16, labelH + textH + 4);
  }

  // Total group height = top row + spacing + obs
  const groupH = topRowH + (obsH ? SECTION_SPACING + obsH : 0);

  // If the entire group doesn't fit on the current page, move it all to a new page
  if (cursorY + groupH > pageH - FOOTER_HEIGHT) {
    doc.addPage();
    cursorY = HEADER_HEIGHT + SECTION_SPACING;
  }

  // ════════════════════════════════════
  //  QR CODE (left) + TOTALS (right) — same row
  // ════════════════════════════════════
  const rowY = cursorY - 2;

  // QR card on the left
  if (data.qr_url) {
    const qrX = margin;
    const qrCardY = rowY;
    const qrY = qrCardY + 5;

    drawDarkCard(doc, qrX, qrCardY, qrCardW, qrCardH);

    try {
      const imgX = qrX + (qrCardW - qrSize) / 2;
      doc.addImage(data.qr_url, 'PNG', imgX, qrY, qrSize, qrSize);
    } catch { /* ignore */ }

    setHeadingStyle(doc, 5.5, ACCENT);
    doc.text('VALIDAÇÃO', qrX + qrCardW / 2, qrY + qrSize + 4, { align: 'center' });

    if (data.quote_id) {
      setBodyStyle(doc, 4.5, TEXT_MUTED, 'normal');
      doc.text(data.quote_id, qrX + qrCardW / 2, qrY + qrSize + 8, { align: 'center' });
    }
  }

  // Totals card on the right
  drawCard(doc, cardX, rowY, cardW, totalsCardH);

  setBodyStyle(doc, 8, TEXT_SECONDARY);
  doc.text('Subtotal', totalsX, cursorY + 5);
  setBodyStyle(doc, 8, TEXT_PRIMARY);
  doc.text(formatCurrencyStrict(calcSubtotal(data.items)), pageW - margin, cursorY + 5, { align: 'right' });

  setBodyStyle(doc, 8, TEXT_SECONDARY);
  doc.text('Frete', totalsX, cursorY + 12);
  setBodyStyle(doc, 8, TEXT_PRIMARY);
  doc.text(formatCurrencyStrict(data.freight), pageW - margin, cursorY + 12, { align: 'right' });

  doc.setDrawColor(...SURFACE_BORDER);
  doc.setLineWidth(0.2);
  doc.line(totalsX, cursorY + 16, pageW - margin, cursorY + 16);

  setHeadingStyle(doc, 9, ACCENT);
  doc.text('Total', totalsX, cursorY + 23);
  doc.setFontSize(11);
  doc.text(formatCurrencyStrict(calcTotal(data.items, data.freight)), pageW - margin, cursorY + 23, { align: 'right' });

  cursorY = rowY + topRowH + SECTION_SPACING;

  // ════════════════════════════════════
  //  OBSERVATIONS — full width below QR + Totals
  // ════════════════════════════════════
  if (data.observations) {
    drawCard(doc, margin, cursorY, contentW, obsH, 2);

    setMutedStyle(doc, 6.5, TEXT_MUTED);
    doc.text('OBSERVAÇÕES', margin + 4, cursorY + 5);

    setBodyStyle(doc, 8, TEXT_SECONDARY);
    doc.text(obsLines, margin + 4, cursorY + 10);

    cursorY += obsH + SECTION_SPACING;
  }

  // ════════════════════════════════════
  //  FOOTER — DARK, MINIMAL (on every page)
  // ════════════════════════════════════
  const pageCount = doc.getNumberOfPages();
  for (let p = 1; p <= pageCount; p++) {
    doc.setPage(p);

    doc.setFillColor(...DARK);
    doc.rect(0, pageH - FOOTER_HEIGHT, pageW, FOOTER_HEIGHT, 'F');

    // Thin accent line at top of footer
    doc.setFillColor(...ACCENT);
    doc.rect(0, pageH - FOOTER_HEIGHT, pageW, ACCENT_LINE_FOOTER, 'F');

    setHeadingStyle(doc, 7, [220, 220, 225]);
    doc.text(company.name, pageW / 2, pageH - 13, { align: 'center' });

    setBodyStyle(doc, 6.5, [140, 140, 150], 'normal');
    doc.text(`${company.phone}  ·  ${company.email}`, pageW / 2, pageH - 8, { align: 'center' });

    if (company.cnpj) {
      doc.text(`CNPJ: ${company.cnpj}`, pageW / 2, pageH - 3.5, { align: 'center' });
    }
  }

  return doc;
}
