import { jsPDF } from 'jspdf';
import type { InvoiceItem, InvoiceRecord } from '../types/dashboard';
import { formatCurrency, formatDateTime } from './formatters';
import {
  sanitizeCustomerName,
  sanitizeEmployeeName,
  sanitizeItemName,
  sanitizeSafeUrl,
  sanitizeStoreName,
  sanitizeText,
} from './sanitize';

const DEFAULT_LOGO_PATH = '/assets/aistudio/Gemini_Generated_Image_95vt8t95vt8t95vt_3a4f76e9.png';

async function loadImageElement(url: string): Promise<HTMLImageElement | null> {
  const safeUrl = sanitizeSafeUrl(url);
  if (!safeUrl) return null;
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = safeUrl;
  });
}

function parseInvoiceItems(invoice: InvoiceRecord): Array<{
  description: string;
  qty: string;
  unitPrice: string;
  amount: string;
}> {
  let rawItems: InvoiceItem[] = [];

  if (Array.isArray(invoice.items)) {
    rawItems = invoice.items;
  } else if (typeof invoice.items === 'string' && invoice.items.trim()) {
    try {
      const parsed = JSON.parse(invoice.items);
      if (Array.isArray(parsed)) {
        rawItems = parsed;
      }
    } catch {
      rawItems = [];
    }
  }

  if (rawItems.length === 0) {
    return [
      {
        description: 'جلسة ألعاب ومبيعات الصالة',
        qty: '1',
        unitPrice: formatCurrency(invoice.total),
        amount: formatCurrency(invoice.total),
      },
    ];
  }

  return rawItems.map((item) => {
    const qty = Number(item.qty ?? item.quantity ?? 1) || 1;
    const lineTotal =
      item.total !== undefined
        ? Number(item.total)
        : Number(item.price ?? item.unit_price ?? 0) * qty;
    const unit =
      item.price !== undefined || item.unit_price !== undefined
        ? Number(item.price ?? item.unit_price ?? 0)
        : lineTotal / qty;

    return {
      description: sanitizeItemName(item.item_name ?? item.name) || 'صنف',
      qty: String(qty),
      unitPrice: formatCurrency(unit),
      amount: formatCurrency(lineTotal),
    };
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

async function buildInvoicePdfDoc(
  invoice: InvoiceRecord,
  storeName: string,
  logoUrl?: string | null
): Promise<jsPDF> {
  const safeStore = sanitizeStoreName(storeName) || 'صالة الألعاب';
  const safeId = sanitizeText(invoice.invoice_id, 40) || '0000';
  const safeCustomer = sanitizeCustomerName(invoice.customer_name) || 'زبون مباشر';
  const safeEmployee = sanitizeEmployeeName(invoice.employee_name) || 'موظف الصالة';

  // High-DPI A4 canvas (1240 x 1754) styled with #F9FAFB / #111827 / #F59E0B and Changa typography
  const width = 1240;
  const height = 1754;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  if (!ctx) {
    throw new Error('Canvas unavailable');
  }

  if (document.fonts?.ready) {
    await document.fonts.ready;
  }

  // Flat #F9FAFB backdrop
  ctx.fillStyle = '#F9FAFB';
  ctx.fillRect(0, 0, width, height);

  // Outer #E5E7EB hairline frame
  ctx.strokeStyle = '#E5E7EB';
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, 40, 40, width - 80, height - 80, 6);
  ctx.stroke();

  // Header #111827 solid block
  ctx.fillStyle = '#111827';
  drawRoundedRect(ctx, 64, 64, width - 128, 212, 6);
  ctx.fill();

  // #F59E0B accent strip
  ctx.fillStyle = '#F59E0B';
  ctx.fillRect(64, 270, width - 128, 6);

  // Load Store Logo or Default Logo
  let logoImg: HTMLImageElement | null = null;
  if (logoUrl) {
    logoImg = await loadImageElement(logoUrl);
  }
  if (!logoImg) {
    logoImg = await loadImageElement(DEFAULT_LOGO_PATH);
  }

  if (logoImg) {
    ctx.save();
    drawRoundedRect(ctx, width - 244, 92, 152, 152, 6);
    ctx.clip();
    ctx.fillStyle = '#111827';
    ctx.fillRect(width - 244, 92, 152, 152);
    ctx.drawImage(logoImg, width - 244, 92, 152, 152);
    ctx.restore();
  }

  // RTL Header Typography (Changa)
  ctx.direction = 'rtl';
  ctx.textAlign = 'right';

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 42px "Changa", "Cairo", sans-serif';
  ctx.fillText(safeStore, width - 276, 158);

  ctx.fillStyle = '#9CA3AF';
  ctx.font = '600 22px "Changa", "Cairo", sans-serif';
  ctx.fillText('إيصال مبيعات صالة الألعاب · نظام البشتي', width - 276, 210);

  // Left-side Invoice ID & Date
  ctx.textAlign = 'left';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 30px "Changa", "Cairo", sans-serif';
  ctx.fillText(`#${safeId}`, 98, 152);

  ctx.fillStyle = '#9CA3AF';
  ctx.font = '500 20px "Changa", "Cairo", sans-serif';
  ctx.fillText(formatDateTime(invoice.created_at), 98, 204);

  // Details Card
  ctx.fillStyle = '#FFFFFF';
  drawRoundedRect(ctx, 64, 316, width - 128, 146, 6);
  ctx.fill();
  ctx.strokeStyle = '#E5E7EB';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.textAlign = 'right';
  ctx.fillStyle = '#6B7280';
  ctx.font = '600 20px "Changa", "Cairo", sans-serif';
  ctx.fillText('اسم الزبون', width - 104, 366);
  ctx.fillText('الكاشير / الموظف', width / 2 + 60, 366);
  ctx.textAlign = 'left';
  ctx.fillText('تاريخ الفاتورة', 104, 366);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#111827';
  ctx.font = '700 26px "Changa", "Cairo", sans-serif';
  ctx.fillText(safeCustomer, width - 104, 420);
  ctx.fillText(safeEmployee, width / 2 + 60, 420);
  ctx.textAlign = 'left';
  ctx.font = '600 22px "Changa", "Cairo", sans-serif';
  ctx.fillText(formatDateTime(invoice.created_at), 104, 420);

  // Flat Table Container
  const rows = parseInvoiceItems(invoice);
  const tableStartY = 502;
  const headerH = 62;
  const rowH = 68;
  const visibleRows = rows.slice(0, 12);
  const tableTotalH = headerH + visibleRows.length * rowH;

  ctx.fillStyle = '#FFFFFF';
  drawRoundedRect(ctx, 64, tableStartY, width - 128, tableTotalH, 6);
  ctx.fill();
  ctx.strokeStyle = '#E5E7EB';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Table Header (#F3F4F6)
  ctx.save();
  drawRoundedRect(ctx, 64, tableStartY, width - 128, headerH, 6);
  ctx.clip();
  ctx.fillStyle = '#F3F4F6';
  ctx.fillRect(64, tableStartY, width - 128, headerH);
  ctx.restore();

  ctx.strokeStyle = '#E5E7EB';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(64, tableStartY + headerH);
  ctx.lineTo(width - 64, tableStartY + headerH);
  ctx.stroke();

  ctx.fillStyle = '#4B5563';
  ctx.font = '600 21px "Changa", "Cairo", sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('الصنف / الخدمة', width - 104, tableStartY + 40);
  ctx.textAlign = 'center';
  ctx.fillText('الكمية', 520, tableStartY + 40);
  ctx.fillText('السعر', 330, tableStartY + 40);
  ctx.textAlign = 'left';
  ctx.fillText('الإجمالي', 104, tableStartY + 40);

  let rowY = tableStartY + headerH;
  visibleRows.forEach((row, index) => {
    if (index > 0) {
      ctx.strokeStyle = '#E5E7EB';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(64, rowY);
      ctx.lineTo(width - 64, rowY);
      ctx.stroke();
    }

    ctx.fillStyle = '#111827';
    ctx.font = '600 22px "Changa", "Cairo", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(row.description.slice(0, 38), width - 104, rowY + 42);

    ctx.font = '600 22px "Changa", "Cairo", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#4B5563';
    ctx.fillText(row.qty, 520, rowY + 42);
    ctx.fillText(row.unitPrice, 330, rowY + 42);

    ctx.fillStyle = '#111827';
    ctx.font = '700 23px "Changa", "Cairo", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(row.amount, 104, rowY + 42);

    rowY += rowH;
  });

  // Total Summary Block (#111827 + #F59E0B border)
  const totalBoxY = Math.max(rowY + 36, height - 290);
  ctx.fillStyle = '#111827';
  drawRoundedRect(ctx, 64, totalBoxY, 440, 124, 6);
  ctx.fill();
  ctx.strokeStyle = '#F59E0B';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.textAlign = 'right';
  ctx.fillStyle = '#9CA3AF';
  ctx.font = '600 22px "Changa", "Cairo", sans-serif';
  ctx.fillText('الإجمالي الكلي المستحق', 474, totalBoxY + 44);

  ctx.fillStyle = '#F59E0B';
  ctx.font = '800 40px "Changa", "Cairo", sans-serif';
  ctx.fillText(formatCurrency(invoice.total), 474, totalBoxY + 98);

  // Clean Footer
  ctx.strokeStyle = '#E5E7EB';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(64, height - 114);
  ctx.lineTo(width - 64, height - 114);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#6B7280';
  ctx.font = '500 20px "Changa", "Cairo", sans-serif';
  ctx.fillText(`${safeStore} · شكراً لزيارتكم ونتمنولكم وقت ممتع`, width / 2, height - 70);

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const imgData = canvas.toDataURL('image/jpeg', 0.94);
  doc.addImage(imgData, 'JPEG', 0, 0, pageWidth, pageHeight);

  return doc;
}

export async function downloadInvoicePdf(
  invoice: InvoiceRecord,
  storeName: string,
  logoUrl?: string | null
): Promise<void> {
  const doc = await buildInvoicePdfDoc(invoice, storeName, logoUrl);
  const safeId = sanitizeText(invoice.invoice_id, 40).replace(/[^a-zA-Z0-9_-]/g, '_') || 'receipt';
  doc.save(`invoice-${safeId}.pdf`);
}

export async function shareInvoicePdf(
  invoice: InvoiceRecord,
  storeName: string,
  logoUrl?: string | null
): Promise<'shared' | 'downloaded' | 'cancelled'> {
  const doc = await buildInvoicePdfDoc(invoice, storeName, logoUrl);
  const safeStore = sanitizeStoreName(storeName) || 'صالة الألعاب';
  const safeId = sanitizeText(invoice.invoice_id, 40).replace(/[^a-zA-Z0-9_-]/g, '_') || 'receipt';
  const safeCustomer = sanitizeCustomerName(invoice.customer_name) || 'زبون مباشر';
  const fileName = `invoice-${safeId}.pdf`;
  const pdfBlob = doc.output('blob');
  const file = new File([pdfBlob], fileName, { type: 'application/pdf' });

  const nav = navigator as Navigator & {
    canShare?: (data?: ShareData) => boolean;
  };

  if (typeof nav.share === 'function' && (!nav.canShare || nav.canShare({ files: [file] }))) {
    try {
      await nav.share({
        title: `فاتورة ${safeStore} #${safeId}`,
        text: `فاتورة #${safeId} للزبون ${safeCustomer} — الإجمالي ${formatCurrency(invoice.total)}`,
        files: [file],
      });
      return 'shared';
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        return 'cancelled';
      }
    }
  }

  doc.save(fileName);
  return 'downloaded';
}
