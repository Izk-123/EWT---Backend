import { Injectable, Logger } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';
import PDFDocument = require('pdfkit');
import { Quotation } from '../../quotations/entities/quotation.entity';
import { Invoice } from '../../invoices/entities/invoice.entity';
import { PurchaseOrder } from '../../purchase-orders/entities/purchase-order.entity';
import { Receipt } from '../../receipts/entities/receipt.entity';

// ─── Earthwide Translation Services brand colours ─────────────────────────────
const TEAL_HEADER = '#15C261';
const BLACK       = '#0F0F0F';
const MUTED       = '#555555';
const WHITE       = '#FFFFFF';
const RULE_GREY   = '#BFBFBF';
const RULE_DARK   = '#333333';
const TABLE_HEADER_BG = WHITE;
const TABLE_ALT_BG    = '#F7F7F7';

const CONDENSED_NAME = 'Earthwide Translations Ltd';

const PAGE_W  = 595.28;
const PAGE_H  = 841.89;
const MARGIN  = 45;
const CONTENT = PAGE_W - MARGIN * 2;

// ─── Asset paths ─────────────────────────────────────────────────────────────
const findAssetPath = (filename: string): string => {
  const possiblePaths = [
    path.join(__dirname, '../common/assets', filename),
    path.join(__dirname, '../../assets', filename),
    path.join(__dirname, '../assets', filename),
    path.join(process.cwd(), 'dist/common/common/assets', filename),
    path.join(process.cwd(), 'src/common/assets', filename),
  ];
  for (const p of possiblePaths) {
    if (fs.existsSync(p)) return p;
  }
  return path.join(__dirname, '../common/assets', filename);
};

const LOGO_PATH   = findAssetPath('banner.png');
const BANNER_PATH = findAssetPath('banner.png');
const BG_PATH     = findAssetPath('bg.png');

const BANNER_ASPECT_RATIO = 4950 / 1238;
const BANNER_H = PAGE_W / BANNER_ASPECT_RATIO; // ≈ 148.88pt

@Injectable()
export class PdfService {
  private readonly logger = new Logger(PdfService.name);

  constructor() {
    this.logger.log(`Assets directory: ${path.dirname(LOGO_PATH)}`);
    this.logger.log(`Logo exists: ${fs.existsSync(LOGO_PATH)}`);
    this.logger.log(`Banner exists: ${fs.existsSync(BANNER_PATH)}`);
    this.logger.log(`Watermark exists: ${fs.existsSync(BG_PATH)}`);
  }

  // ─── Core render wrapper ──────────────────────────────────────────────────
  private render(fn: (doc: PDFKit.PDFDocument) => void): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      const doc = new PDFDocument({
        size: 'A4',
        margins: { top: 0, bottom: 0, left: 0, right: 0 },
        autoFirstPage: true,
        info: { Creator: 'EWT Billing System' },
      });
      const chunks: Buffer[] = [];
      doc.on('data', (c: Buffer) => chunks.push(c));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);
      try { fn(doc); } catch (e) { reject(e); return; }
      doc.end();
    });
  }

  // ─── Quotation PDF ────────────────────────────────────────────────────────
  generateQuotationPdf(quotation: Quotation): Promise<Buffer> {
    return this.render((doc) => {
      this.drawWatermark(doc);
      this.drawBannerHeader(doc);
      this.drawDocumentHead(doc, 'QUOTATION', quotation);
      this.drawThinRule(doc, doc.y + 4);
      let y = doc.y + 10;

      y = this.drawBillToAndMeta(doc, quotation, [
        { label: 'Quotation Number', value: quotation.quotationNumber },
        { label: 'Date',             value: this.fmtDate(quotation.issueDate) },
        { label: 'Due date',         value: this.fmtDate(quotation.validUntil) },
        { label: 'PO#',              value: (quotation as any).clientReference ?? '—' },
      ], y);

      if (quotation.notes) y = this.drawNotes(doc, quotation.notes, y);
      y = this.drawItemsTable(doc, quotation.items, quotation.currency, y);
      y = this.drawTotalsRow(doc, quotation.subTotal, quotation.totalVat, quotation.totalDue, quotation.currency, y);
      y = this.drawPaymentSection(doc, {
        bankName:         (quotation as any).bankName,
        bankAccountName:  (quotation as any).bankAccountName,
        bankAccountNumber:(quotation as any).bankAccountNumber,
        bankSwiftCode:    (quotation as any).bankSwiftCode,
        bankSortCode:     (quotation as any).bankSortCode,
        bankAddress:      (quotation as any).bankAddress,
        paymentNote:      quotation.termsAndConditions,
        paymentEmail:     (quotation as any).senderEmail,
      }, y);
    });
  }

  // ─── Invoice PDF ──────────────────────────────────────────────────────────
  generateInvoicePdf(invoice: Invoice): Promise<Buffer> {
    return this.render((doc) => {
      this.drawWatermark(doc);
      this.drawBannerHeader(doc);
      this.drawDocumentHead(doc, 'INVOICE', invoice);
      this.drawThinRule(doc, doc.y + 4);
      let y = doc.y + 10;

      y = this.drawBillToAndMeta(doc, invoice, [
        { label: 'Invoice Number', value: invoice.invoiceNumber },
        { label: 'Date',           value: this.fmtDate(invoice.issueDate) },
        { label: 'Due date',       value: this.fmtDate(invoice.dueDate) },
        { label: 'PO#',            value: invoice.clientReference ?? '—' },
      ], y);

      if (invoice.notes) y = this.drawNotes(doc, invoice.notes, y);
      y = this.drawItemsTable(doc, invoice.items, invoice.currency, y);
      y = this.drawTotalsRow(doc, invoice.subTotal, invoice.totalVat, invoice.totalDue, invoice.currency, y);
      y = this.drawPaymentSection(doc, {
        bankName:          invoice.bankName,
        bankAccountName:   invoice.bankAccountName,
        bankAccountNumber: invoice.bankAccountNumber,
        bankSwiftCode:     (invoice as any).bankSwiftCode,
        bankSortCode:      invoice.bankSortCode,
        bankAddress:       (invoice as any).bankAddress,
        paymentNote:       invoice.notes,
        paymentEmail:      'payments@earthwidetranslation.co.uk',
      }, y);
    });
  }

  // ─── Receipt PDF ──────────────────────────────────────────────────────────
  generateReceiptPdf(receipt: Receipt): Promise<Buffer> {
    return this.render((doc) => {
      this.drawWatermark(doc);
      this.drawBannerHeader(doc);

      // ── Title ─────────────────────────────────────────────────────────────
      const y0 = doc.y;
      doc.fillColor(BLACK).fontSize(28).font('Helvetica-Bold')
        .text('PAYMENT RECEIPT', MARGIN, y0, { width: CONTENT, align: 'right' });
      doc.y = y0 + 40;

      this.drawThinRule(doc, doc.y);
      doc.y += 10;

      // ── Meta block ────────────────────────────────────────────────────────
      const labelW = 100;
      const valueW = 210;
      const col2X  = MARGIN + labelW + valueW + 20;
      let   metaY  = doc.y;

      const metaLeft: [string, string][] = [
        ['RECEIPT NO.:',
          receipt.receiptNumber + (receipt.invoiceReference ? ` ${receipt.invoiceReference}` : '')],
        ['BILLED TO:', (receipt.billedTo ?? '').toUpperCase()],
        ['ADDRESS:',   receipt.billedToAddress ?? '—'],
      ];
      const metaRight: [string, string][] = [
        ['ARRIVE:', receipt.arriveDate ?? ''],
        ['DEPART:', receipt.departDate ?? ''],
      ];

      metaLeft.forEach(([label, value]) => {
        doc.fontSize(9).font('Helvetica-Bold').fillColor(BLACK)
          .text(label, MARGIN, metaY, { width: labelW, continued: false });
        doc.font('Helvetica')
          .text(value, MARGIN + labelW, metaY, { width: valueW });
        metaY = doc.y + 2;
      });

      let rightY = doc.y - metaLeft.length * 13 - 6;
      metaRight.forEach(([label, value]) => {
        doc.font('Helvetica-Bold').text(label, col2X, rightY, { width: 70, continued: false });
        doc.font('Helvetica').text(value, col2X + 72, rightY, { width: 170 });
        rightY += 13;
      });

      doc.y = metaY + 8;
      this.drawGrayRule(doc, doc.y);
      doc.y += 10;

      // ── Items table ───────────────────────────────────────────────────────
      const sorted = [...(receipt.items ?? [])].sort((a, b) => a.sortOrder - b.sortOrder);

      // Receipt uses its own 4-column table: DESCRIPTION | QTY | UNIT PRICE | TOTAL
      const rcols: [string, number, number, 'left' | 'right' | 'center'][] = [
        ['DESCRIPTION',  0,   270, 'left'],
        ['QTY.',       270,    50, 'center'],
        ['UNIT PRICE', 320,   120, 'right'],
        ['TOTAL',      440, CONTENT - 440, 'right'],
      ];
      const headH = 24;
      const rowH  = 28;
      const pad   = 6;
      const tableY = doc.y;

      // Teal header
      doc.rect(MARGIN, tableY, CONTENT, headH).fill('#3DAEA3');
      rcols.forEach(([label, ox, w, align]) => {
        doc.fillColor(WHITE).fontSize(9).font('Helvetica-Bold')
          .text(label, MARGIN + ox + pad, tableY + 7, { width: w - pad * 2, align });
      });

      let rowY = tableY + headH;
      sorted.forEach((item, idx) => {
        const bg = idx % 2 === 0 ? '#F2F2F2' : WHITE;
        doc.rect(MARGIN, rowY, CONTENT, rowH).fill(bg);
        const vals: [string, number, number, 'left' | 'right' | 'center'][] = [
          [item.description,          0,   270, 'center'],
          [String(item.quantity % 1 === 0 ? Math.round(item.quantity) : item.quantity), 270, 50, 'center'],
          [this.fmtMoney(item.unitPrice), 320, 120, 'center'],
          [this.fmtMoney(item.lineTotal), 440, CONTENT - 440, 'center'],
        ];
        vals.forEach(([text, ox, w, align]) => {
          doc.fillColor(BLACK).fontSize(9).font('Helvetica')
            .text(text, MARGIN + ox + pad, rowY + 9, { width: w - pad * 2, align });
        });
        // Thin border around row
        doc.rect(MARGIN, rowY, CONTENT, rowH).strokeColor(RULE_GREY).lineWidth(0.4).stroke();
        rowY += rowH;
      });

      // 3 empty padding rows
      for (let i = 0; i < 3; i++) {
        doc.rect(MARGIN, rowY, CONTENT, rowH).fill(WHITE)
          .strokeColor(RULE_GREY).lineWidth(0.4).stroke();
        rowY += rowH;
      }

      doc.y = rowY + 16;

      // ── Lower section: logo left, totals right ────────────────────────────
      const logoY   = doc.y;
      const totalsX = MARGIN + 250;
      const totalsW = CONTENT - 250;

      // ETS logo on the left
      if (fs.existsSync(LOGO_PATH)) {
        try {
          doc.image(LOGO_PATH, MARGIN + 10, logoY, { width: 180, height: 115 });
        } catch (_) { /* skip if corrupt */ }
      }

      // Totals mini-table on the right
      const tLabelW = totalsW / 2;
      const tValueW = totalsW / 2;
      const tRows: [string, string, boolean][] = [
        ['RECEIVED:',
          this.fmtMoney(receipt.amountReceived),
          true],
        ['DISCOUNT:',
          receipt.discount > 0 ? this.fmtMoney(receipt.discount) : '-',
          false],
        [`TAX (${Number(receipt.taxPercent)}%)`,
          this.fmtMoney(receipt.taxAmount),
          false],
        [`TOTAL:`,
          `${this.fmtMoney(receipt.totalAmount)} ${receipt.currency}`,
          true],
      ];

      let tRowY = logoY;
      const tRowH = 22;

      tRows.forEach(([label, value, bold]) => {
        const bg = bold ? '#F2F2F2' : WHITE;
        doc.rect(totalsX, tRowY, totalsW, tRowH).fill(bg)
          .strokeColor(RULE_GREY).lineWidth(0.4).stroke();
        doc.fillColor(BLACK).fontSize(bold ? 10 : 9)
          .font(bold ? 'Helvetica-Bold' : 'Helvetica')
          .text(label, totalsX + pad, tRowY + 6, { width: tLabelW - pad * 2 });
        doc.font(bold ? 'Helvetica-Bold' : 'Helvetica')
          .text(value, totalsX + tLabelW, tRowY + 6, {
            width: tValueW - pad, align: 'right',
          });
        tRowY += tRowH;
      });

      doc.y = Math.max(logoY + 130, tRowY) + 16;

      // ── "Thank you for your business" ─────────────────────────────────────
      doc.fillColor('#2C3E50').fontSize(18).font('Helvetica-Bold')
        .text('Thank you for your business', MARGIN, doc.y, {
          width: CONTENT, align: 'center',
        });
      doc.y += 20;

      this.drawGrayRule(doc, doc.y);
      doc.y += 12;

      // ── Footer: payment info left, signature right ─────────────────────────
      const footerY = doc.y;
      const sigX    = PAGE_W - MARGIN - 170;

      // Left column — payment details
      const footerLines: [string, string][] = [
        ['PAYMENT METHOD:', receipt.paymentMethod  ?? ''],
        ['TRANSACTION ID:', receipt.transactionId ?? ''],
      ];
      doc.fontSize(9).fillColor(BLACK);
      footerLines.forEach(([label, value]) => {
        doc.font('Helvetica-Bold').text(label, MARGIN, doc.y, { width: 115, continued: false });
        doc.font('Helvetica').text(value, MARGIN + 117, doc.y - 13, { width: 220 });
        doc.y += 2;
      });

      if (receipt.notes) {
        doc.font('Helvetica-Bold').text('NOTES:', MARGIN, doc.y + 4);
        doc.font('Helvetica-Oblique').fillColor(MUTED)
          .text(receipt.notes, MARGIN, doc.y + 2, { width: 310 });
      }

      // Right column — signature block
      doc.fillColor(MUTED).fontSize(8).font('Helvetica')
        .text('SIGNATURE', sigX, footerY, { width: 170, align: 'center' });

      const sigImgPath = findAssetPath('signature.png');
      if (fs.existsSync(sigImgPath)) {
        try {
          doc.image(sigImgPath, sigX + 35, footerY + 14, { width: 100, height: 55 });
        } catch (_) { /* skip */ }
      }

      doc.moveTo(sigX, footerY + 76)
        .lineTo(sigX + 170, footerY + 76)
        .strokeColor(RULE_DARK).lineWidth(0.5).stroke();

      const preparedByName = (
        receipt.preparedByName ?? process.env.PREPARED_BY_NAME ?? 'GOLDEN MHURA'
      ).toUpperCase();
      const preparedByTitle = (
        receipt.preparedByTitle ?? process.env.PREPARED_BY_TITLE ?? 'MANAGER'
      ).toUpperCase();

      doc.fillColor(BLACK).fontSize(9).font('Helvetica-Bold')
        .text(preparedByName, sigX, footerY + 80, { width: 170, align: 'center' });
      doc.font('Helvetica').fillColor(MUTED)
        .text(preparedByTitle, sigX, doc.y + 2, { width: 170, align: 'center' });
    });
  }

  // ─── Purchase Order PDF ───────────────────────────────────────────────────
  generatePurchaseOrderPdf(po: PurchaseOrder): Promise<Buffer> {
    return this.render((doc) => {
      this.drawWatermark(doc);
      this.drawBannerHeader(doc);
      const y0 = this.drawPODocumentHead(doc, po);
      let y = this.drawPOItemsTable(doc, po, y0 + 14);
      y = this.drawPODeliveryDetails(doc, po, y + 18);
    });
  }

  // ─── PO document head ─────────────────────────────────────────────────────
  private drawPODocumentHead(doc: PDFKit.PDFDocument, po: PurchaseOrder): number {
    const y0 = doc.y;

    doc.fillColor(BLACK).fontSize(28).font('Helvetica-Bold')
      .text('PURCHASE ORDER', MARGIN, y0, { width: 300 });
    doc.fontSize(13).font('Helvetica-Bold')
      .text(po.vendorName, MARGIN, doc.y + 4, { width: 300 });

    const metaX  = MARGIN + 300;
    const metaW  = (CONTENT - 300) / 2 - 8;
    const sentX  = metaX + metaW + 16;

    let metaY = y0;
    const metaRow = (label: string, value: string, x: number, w: number) => {
      doc.fillColor(BLACK).fontSize(8.5).font('Helvetica-Bold').text(label, x, metaY, { width: w });
      doc.fillColor(MUTED).fontSize(9).font('Helvetica').text(value, x, doc.y, { width: w });
      return doc.y + 8;
    };

    let leftY = metaY;
    leftY = metaRow('Purchase Order Date', this.fmtDate(po.orderDate),    metaX, metaW);
    leftY = metaRow('Delivery Date',       this.fmtDate(po.deliveryDate), metaX, metaW);
    leftY = metaRow('Purchase Order Number', po.poNumber,                 metaX, metaW);

    let rightY = metaY;
    const senderLines = [po.senderName, po.senderAddress, po.senderCityLine].filter(Boolean) as string[];
    senderLines.forEach((line, i) => {
      doc.font(i === 0 ? 'Helvetica-Bold' : 'Helvetica').fontSize(9)
        .fillColor(i === 0 ? BLACK : MUTED)
        .text(line, sentX, rightY, { width: metaW });
      rightY = doc.y + 1;
    });

    const sectionBottom = Math.max(doc.y, leftY, rightY) + 10;
    this.drawGrayRule(doc, sectionBottom);
    doc.y = sectionBottom + 10;
    return doc.y;
  }

  // ─── PO items table ───────────────────────────────────────────────────────
  private drawPOItemsTable(doc: PDFKit.PDFDocument, po: PurchaseOrder, y: number): number {
    const descW  = 230;
    const qtyW   = 90;
    const rightW = CONTENT - descW - qtyW;
    const headH  = 22;
    const rowH   = 24;
    const pad    = 6;

    doc.rect(MARGIN, y, CONTENT, headH).fill(TABLE_HEADER_BG);
    doc.fillColor(BLACK).fontSize(8.5).font('Helvetica-Bold')
      .text('Description',              MARGIN + pad,           y + 6, { width: descW - pad * 2 })
      .text(`Quantity (${po.unit})`,    MARGIN + descW + pad,   y + 6, { width: qtyW - pad * 2 })
      .text('Unit Price',               MARGIN + descW + qtyW + pad, y + 6, { width: rightW - pad * 2 });
    doc.moveTo(MARGIN, y + headH).lineTo(MARGIN + CONTENT, y + headH)
      .strokeColor(RULE_DARK).lineWidth(1).stroke();

    const bodyTop = y + headH;
    const bodyH   = rowH * 3;

    doc.fillColor(BLACK).fontSize(9).font('Helvetica')
      .text(po.description, MARGIN + pad, bodyTop + 7, { width: descW - pad * 2 });
    doc.fontSize(9)
      .text(String(po.quantity), MARGIN + descW + pad, bodyTop + 7, { width: qtyW - pad * 2 });

    const rightRows: [string, string, boolean][] = [
      ['Unit Price', `${this.fmtMoney(po.unitPrice)} ${po.currency}`, false],
      [
        `Withholding Tax (${Number(po.withholdingTaxPercent ?? 0)}%)`,
        po.withholdingTaxDeducted
          ? `${this.fmtMoney(po.subTotal - po.totalDue)} ${po.currency}`
          : po.withholdingTaxNote,
        false,
      ],
      ['Total', `${this.fmtMoney(po.totalDue)} ${po.currency}`, true],
    ];

    rightRows.forEach(([label, value, emphasize], i) => {
      const ry = bodyTop + i * rowH;
      if (emphasize) doc.rect(MARGIN + descW + qtyW, ry, rightW, rowH).fill(TABLE_ALT_BG);
      doc.fillColor(BLACK).fontSize(9).font(emphasize ? 'Helvetica-Bold' : 'Helvetica')
        .text(label, MARGIN + descW + qtyW + pad, ry + 7, { width: rightW / 2 - pad, align: 'right' });
      doc.font(emphasize ? 'Helvetica-Bold' : 'Helvetica')
        .text(value, MARGIN + descW + qtyW + rightW / 2, ry + 7, { width: rightW / 2 - pad, align: 'right' });
    });

    doc.rect(MARGIN, y, CONTENT, headH + bodyH).strokeColor(RULE_GREY).lineWidth(0.5).stroke();
    doc.moveTo(MARGIN + descW, y).lineTo(MARGIN + descW, y + headH + bodyH).strokeColor(RULE_GREY).lineWidth(0.5).stroke();
    doc.moveTo(MARGIN + descW + qtyW, y).lineTo(MARGIN + descW + qtyW, y + headH + bodyH).strokeColor(RULE_GREY).lineWidth(0.5).stroke();
    for (let i = 1; i < 3; i++) {
      const ly = bodyTop + i * rowH;
      doc.moveTo(MARGIN + descW + qtyW, ly).lineTo(MARGIN + CONTENT, ly).strokeColor(RULE_GREY).lineWidth(0.5).stroke();
    }

    doc.y = bodyTop + bodyH + 14;
    return doc.y;
  }

  // ─── PO delivery details ──────────────────────────────────────────────────
  private drawPODeliveryDetails(doc: PDFKit.PDFDocument, po: PurchaseOrder, y: number): number {
    doc.fillColor(BLACK).fontSize(16).font('Helvetica-Bold').text('DELIVERY DETAILS', MARGIN, y);
    y = doc.y + 6;
    this.drawGrayRule(doc, y);
    y += 12;

    const colW  = CONTENT / 3 - 10;
    const col2X = MARGIN + colW + 15;
    const col3X = MARGIN + (colW + 15) * 2;

    const writeBlock = (x: number, w: number, title: string, lines: string[]) => {
      let by = y;
      doc.fillColor(BLACK).fontSize(9.5).font('Helvetica-Bold').text(title, x, by, { width: w });
      by = doc.y + 5;
      doc.fontSize(9).font('Helvetica').fillColor(MUTED);
      lines.forEach((line) => {
        doc.text(line, x, by, { width: w });
        by += doc.heightOfString(line, { width: w }) + 3;
      });
      return by;
    };

    const b1 = writeBlock(MARGIN, colW, 'Delivery Address', [
      po.deliveryAddressLine1 ?? '',
      po.deliveryCountry      ?? '',
    ].filter(Boolean));

    const b2 = writeBlock(col2X, colW, 'Correspondence', [
      'Telephone', po.senderPhone ?? '', '', 'Email:', po.senderEmail ?? '',
    ].filter(Boolean));

    const invoiceByText = po.invoiceByDate
      ? `Feel free to invoice us based on this PO# by ${this.fmtDate(po.invoiceByDate)}.`
      : 'Feel free to invoice us based on this PO#.';
    const b3 = writeBlock(col3X, colW, 'Delivery Instructions', [
      invoiceByText,
      'In your invoice, please include: First and Last name, personal address (country/city/street/postal code), email address, bank details. Bank Transfer is the only acceptable method of payment.',
      `The payment for this PO is scheduled ${po.paymentScheduleNote ?? 'between the 1st and 9th of the following month, or earlier.'}`,
    ]);

    doc.y = Math.max(b1, b2, b3) + 10;
    return doc.y;
  }

  // ─── Shared draw helpers ──────────────────────────────────────────────────

  private drawWatermark(doc: PDFKit.PDFDocument): void {
    try {
      if (fs.existsSync(BG_PATH)) {
        doc.save();
        doc.opacity(0.11);
        const wmSize = 546.6;
        doc.image(BG_PATH, (PAGE_W - wmSize) / 2, (PAGE_H - wmSize) / 2, {
          width: wmSize, height: wmSize,
        });
        doc.restore();
      }
    } catch (error) {
      this.logger.error(`Failed to draw watermark: ${error.message}`);
    }
  }

  private drawBannerHeader(doc: PDFKit.PDFDocument): void {
    try {
      if (fs.existsSync(BANNER_PATH)) {
        doc.image(BANNER_PATH, 0, 0, { width: PAGE_W, height: BANNER_H });
      } else {
        this.drawFallbackHeader(doc, BANNER_H);
      }
    } catch (error) {
      this.logger.error(`Failed to load banner image: ${error.message}`);
      this.drawFallbackHeader(doc, BANNER_H);
    }
    doc.y = BANNER_H + 14;
  }

  private drawFallbackHeader(doc: PDFKit.PDFDocument, bannerH: number): void {
    doc.rect(0, 0, PAGE_W, bannerH).fill(TEAL_HEADER);
    try {
      if (fs.existsSync(LOGO_PATH)) {
        doc.image(LOGO_PATH, 10, 8, { height: Math.min(72, bannerH - 16) });
      }
    } catch (_) {}
    doc.fillColor(WHITE).fontSize(13).font('Helvetica-Bold').text('Earthwide Translation', 90, 18, { width: 160 });
    doc.fontSize(9).font('Helvetica').text('Services®', 90, 34);
    doc.fontSize(8).font('Helvetica-Oblique').text('Transcending any language barriers!', 90, 48, { width: 160 });
    const cx = PAGE_W - 200;
    doc.fontSize(8).font('Helvetica')
      .text('Blantyre, Malawi,', cx, 18, { width: 190 })
      .text('100% remote', cx, 30, { width: 190 })
      .text('+265 992 799 860', cx, 42, { width: 190 })
      .text('+265 987 807 720', cx, 54, { width: 190 })
      .text('hello@earthwidetranslation.co.uk', cx, 66, { width: 190 })
      .text('www.earthwidetranslation.co.uk', cx, 78, { width: 190 });
  }

  private drawDocumentHead(
    doc: PDFKit.PDFDocument,
    type: string,
    entity: Invoice | Quotation,
  ): void {
    const y0 = doc.y;
    const rawSenderName = (entity as any).senderName as string | undefined;
    const senderName =
      !rawSenderName || rawSenderName.trim().toLowerCase() === 'your company name'
        ? CONDENSED_NAME
        : rawSenderName;

    doc.fillColor(BLACK).fontSize(9).font('Helvetica-Bold')
      .text(senderName.toUpperCase(), MARGIN, y0, { width: 300 });

    const lines: string[] = [
      'Translation and Interpretation services',
      (entity as any).senderAddress ?? 'P.O. Box 30001',
      [(entity as any).senderCity, (entity as any).senderPostcode].filter(Boolean).join(', ')
        || 'Blantyre City, Chichiri 3.',
      (entity as any).senderPhone ? `Phone: ${(entity as any).senderPhone}` : '',
      (entity as any).senderEmail ? `Email: ${(entity as any).senderEmail}` : '',
      (entity as any).taxId ? `MRA Tax ID: ${(entity as any).taxId}` : '',
    ].filter(Boolean);

    let leftY = y0 + 14;
    doc.fontSize(8.5).font('Helvetica').fillColor(MUTED);
    lines.forEach((line) => { doc.text(line, MARGIN, leftY, { width: 300 }); leftY += 12; });

    doc.fillColor(BLACK).fontSize(36).font('Helvetica-Bold')
      .text(type, MARGIN + 300, y0, { width: CONTENT - 300, align: 'right' });

    doc.y = Math.max(leftY, y0 + 70) + 4;
  }

  private drawThinRule(doc: PDFKit.PDFDocument, y: number): void {
    doc.moveTo(MARGIN, y).lineTo(PAGE_W - MARGIN, y)
      .strokeColor(RULE_DARK).lineWidth(1.2).stroke();
    doc.y = y + 1;
  }

  private drawBillToAndMeta(
    doc: PDFKit.PDFDocument,
    entity: Invoice | Quotation,
    metaItems: { label: string; value: string }[],
    startY: number,
  ): number {
    const colSplit = CONTENT * 0.52;
    const col2X    = MARGIN + colSplit + 8;
    const col2W    = CONTENT - colSplit - 8;

    doc.fillColor(BLACK).fontSize(8).font('Helvetica-Bold').text('Bill To', MARGIN, startY);
    let leftY = startY + 14;

    const clientName = (entity as any).clientName ?? '';
    doc.fillColor(BLACK).fontSize(10).font('Helvetica-Bold')
      .text(clientName, MARGIN, leftY, { width: colSplit - 8 });
    leftY = doc.y + 3;

    const billLines = [
      (entity as any).clientCompany,
      (entity as any).clientAddress,
      (entity as any).clientCity,
      [(entity as any).clientPhone, (entity as any).clientEmail].filter(Boolean).join(', '),
    ].filter(Boolean) as string[];

    doc.fontSize(9).font('Helvetica').fillColor(MUTED);
    const billLineWidth = colSplit - 8;
    billLines.forEach((line) => {
      doc.text(line, MARGIN, leftY, { width: billLineWidth });
      leftY += doc.heightOfString(line, { width: billLineWidth }) + 2;
    });

    const rowH = 22; const rowGap = 3; let rightY = startY;
    metaItems.forEach(({ label, value }) => {
      doc.rect(col2X, rightY, col2W, rowH).strokeColor(RULE_GREY).lineWidth(0.5).stroke();
      doc.fillColor(BLACK).fontSize(7.5).font('Helvetica-Bold')
        .text(label + ':', col2X + 6, rightY + 4, { width: col2W / 2 - 6 });
      doc.fillColor(BLACK).fontSize(9).font('Helvetica')
        .text(value, col2X + col2W / 2, rightY + 5, { width: col2W / 2 - 6, align: 'right' });
      rightY += rowH + rowGap;
    });

    const sectionBottom = Math.max(leftY, rightY) + 10;
    this.drawGrayRule(doc, sectionBottom);
    doc.y = sectionBottom + 10;
    return doc.y;
  }

  private drawNotes(doc: PDFKit.PDFDocument, notes: string, y: number): number {
    doc.fillColor(MUTED).fontSize(9).font('Helvetica').text(notes, MARGIN, y, { width: CONTENT });
    doc.y += 10;
    this.drawGrayRule(doc, doc.y);
    doc.y += 10;
    return doc.y;
  }

  private drawItemsTable(
    doc: PDFKit.PDFDocument,
    items: Array<{
      description: string; quantity: number; unit?: string;
      unitPrice: number; vatPercent: number; vatAmount: number; lineTotal: number;
    }>,
    currency: string,
    y: number,
  ): number {
    const cols: [string, number, number, 'left' | 'right' | 'center'][] = [
      ['Description',              0,   220, 'left'],
      ['Quantity',               220,    50, 'center'],
      [`Unit price (${currency})`, 270, 100, 'right'],
      ['Gross Amount',           370,    82, 'right'],
      [`Tax (${currency})`,      452, CONTENT - 452, 'right'],
    ];
    const headH = 24; const rowH = 24; const pad = 6;

    doc.rect(MARGIN, y, CONTENT, headH).fill(TABLE_HEADER_BG);
    cols.forEach(([label, ox, w, align]) => {
      doc.fillColor(BLACK).fontSize(8).font('Helvetica-Bold')
        .text(label, MARGIN + ox + pad, y + 7, { width: w - pad * 2, align });
    });
    this.drawTableBorders(doc, y, headH, cols);
    doc.moveTo(MARGIN, y + headH).lineTo(MARGIN + CONTENT, y + headH)
      .strokeColor(RULE_DARK).lineWidth(1).stroke();

    let rowY = y + headH;
    items.forEach((item, idx) => {
      doc.rect(MARGIN, rowY, CONTENT, rowH).fill(idx % 2 === 0 ? WHITE : TABLE_ALT_BG);
      const vals: [string, number, number, 'left' | 'right' | 'center'][] = [
        [item.description,          0,   220, 'left'],
        [String(item.quantity),   220,    50, 'center'],
        [this.fmtMoney(item.unitPrice),  270, 100, 'right'],
        [this.fmtMoney(item.lineTotal),  370,  82, 'right'],
        [this.fmtMoney(item.vatAmount),  452, CONTENT - 452, 'right'],
      ];
      vals.forEach(([text, ox, w, align]) => {
        doc.fillColor(BLACK).fontSize(9).font('Helvetica')
          .text(text, MARGIN + ox + pad, rowY + 7, { width: w - pad * 2, align });
      });
      this.drawTableBorders(doc, rowY, rowH, cols);
      rowY += rowH;
    });

    doc.rect(MARGIN, rowY, CONTENT, rowH).fill(WHITE);
    doc.fillColor(BLACK).fontSize(9.5).font('Helvetica-Bold')
      .text('Total', MARGIN + 270 + pad, rowY + 7, { width: 100 - pad * 2, align: 'right' });
    const totalGross = items.reduce((s, i) => s + i.lineTotal, 0);
    const totalTax   = items.reduce((s, i) => s + i.vatAmount, 0);
    doc.fillColor(BLACK).fontSize(9.5).font('Helvetica-Bold')
      .text(this.fmtMoney(totalGross), MARGIN + 370 + pad, rowY + 7, { width: 82 - pad * 2, align: 'right' })
      .text(this.fmtMoney(totalTax),   MARGIN + 452 + pad, rowY + 7, { width: CONTENT - 452 - pad * 2, align: 'right' });
    this.drawTableBorders(doc, rowY, rowH, cols);
    rowY += rowH;
    doc.y = rowY + 14;
    return doc.y;
  }

  private drawTableBorders(
    doc: PDFKit.PDFDocument,
    y: number,
    h: number,
    cols: [string, number, number, string][],
  ): void {
    doc.rect(MARGIN, y, CONTENT, h).strokeColor(RULE_GREY).lineWidth(0.4).stroke();
    let cx = MARGIN;
    cols.forEach(([,, w]) => {
      cx += w;
      if (cx < MARGIN + CONTENT) {
        doc.moveTo(cx, y).lineTo(cx, y + h).strokeColor(RULE_GREY).lineWidth(0.4).stroke();
      }
    });
  }

  private drawTotalsRow(
    doc: PDFKit.PDFDocument,
    subTotal: number, totalVat: number, totalDue: number,
    currency: string, y: number,
  ): number {
    const sym    = this.currencySymbol(currency);
    const labelX = PAGE_W - MARGIN - 200;
    const valW   = 100;
    const valX   = PAGE_W - MARGIN - valW;
    const lineH  = 18;
    let ry = y;

    doc.fillColor(MUTED).fontSize(9).font('Helvetica').text('Sub Total', labelX, ry, { width: 90 });
    doc.fillColor(BLACK).font('Helvetica')
      .text(`${sym}${this.fmtMoney(subTotal)}`, valX, ry, { width: valW, align: 'right' });
    ry += lineH;

    doc.fillColor(MUTED).fontSize(9).font('Helvetica').text('Total Tax', labelX, ry, { width: 90 });
    doc.fillColor(BLACK).font('Helvetica')
      .text(`${sym}${this.fmtMoney(totalVat)}`, valX, ry, { width: valW, align: 'right' });
    ry += lineH;

    doc.moveTo(labelX, ry).lineTo(PAGE_W - MARGIN, ry).strokeColor(RULE_DARK).lineWidth(0.75).stroke();
    ry += 4;

    const totalRowH = 22;
    doc.rect(labelX - 6, ry, PAGE_W - MARGIN - labelX + 6, totalRowH).fill(BLACK);
    doc.fillColor(WHITE).fontSize(10).font('Helvetica-Bold').text('Total', labelX, ry + 5, { width: 90 });
    doc.fillColor(WHITE).font('Helvetica-Bold')
      .text(`${sym}${this.fmtMoney(totalDue)}`, valX, ry + 5, { width: valW, align: 'right' });
    ry += totalRowH + 12;
    doc.y = ry;
    return doc.y;
  }

  private drawPaymentSection(
    doc: PDFKit.PDFDocument,
    info: {
      bankName?: string; bankAccountName?: string; bankAccountNumber?: string;
      bankSwiftCode?: string; bankSortCode?: string; bankAddress?: string;
      paymentNote?: string; paymentEmail?: string;
    },
    y: number,
  ): number {
    const noteText = info.paymentNote ??
      `Payment is due within 30 days. Please review the document and contact us at ${info.paymentEmail ?? 'payments@earthwidetranslation.co.uk'} for any adjustments.`;
    doc.fillColor(BLACK).fontSize(9).font('Helvetica').text(noteText, MARGIN, y, { width: CONTENT });
    y = doc.y + 12;

    if (info.bankName) {
      doc.fillColor(BLACK).fontSize(10).font('Helvetica-Bold').text('PAY TO:', MARGIN, y);
      y = doc.y + 10;
      const bankLines = [
        `Main MWK Account:  ${info.bankName}`,
        info.bankAccountName   ? `Account name:    ${info.bankAccountName}`   : '',
        info.bankAccountNumber ? `Account Number (MWK):   ${info.bankAccountNumber}` : '',
        info.bankSwiftCode     ? `Swift code: ${info.bankSwiftCode}`           : '',
        info.bankSortCode      ? `Sort Code: ${info.bankSortCode}`             : '',
        info.bankAddress       ? `Address: ${info.bankAddress}`               : '',
      ].filter(Boolean);
      doc.fontSize(9).font('Helvetica').fillColor(BLACK);
      bankLines.forEach((line) => { doc.text(line, MARGIN + 16, y, { width: CONTENT - 16 }); y += 14; });
    }

    doc.y = y + 10;
    return doc.y;
  }

  private drawGrayRule(doc: PDFKit.PDFDocument, y: number): void {
    doc.moveTo(MARGIN, y).lineTo(PAGE_W - MARGIN, y).strokeColor(RULE_GREY).lineWidth(0.5).stroke();
  }

  // ─── Helpers ──────────────────────────────────────────────────────────────

  private fmtMoney(n: number): string {
    if (!n && n !== 0) return '—';
    return Math.round(n).toLocaleString('en-US');
  }

  private fmtDate(d: Date | string | null | undefined): string {
    if (!d) return '—';
    return new Date(d).toLocaleDateString('en-GB', {
      day: '2-digit', month: '2-digit', year: 'numeric',
    });
  }

  private currencySymbol(code: string): string {
    const map: Record<string, string> = {
      USD: '$', GBP: '£', EUR: '€', MWK: 'MK', ZAR: 'R',
      KES: 'KSh', TZS: 'TSh', UGX: 'USh',
    };
    return map[code?.toUpperCase()] ?? `${code} `;
  }
}