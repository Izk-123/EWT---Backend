import { Injectable, InternalServerErrorException, Logger } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';
import PizZip from 'pizzip';
import Docxtemplater from 'docxtemplater';
import { Receipt } from './entities/receipt.entity';

function fmt(value: number | null | undefined): string {
  if (value === null || value === undefined) return '-';
  return Number(value).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
}

/**
 * Fills the ETS "Payment Receipt" Word template with live data from a
 * Receipt entity and returns the resulting .docx as a Buffer.
 *
 * Template: src/receipts/templates/receipt-template.docx
 * Tags used: receiptNumber, billedTo, billedToAddress, arriveDate, departDate,
 *            lineItems[]{description,qty,unitPrice,total},
 *            amountReceived, discount, taxPercent, taxAmount,
 *            totalAmount, currency, paymentMethod, transactionId,
 *            notes, preparedByName, preparedByTitle
 */
@Injectable()
export class ReceiptDocumentService {
  private readonly logger = new Logger(ReceiptDocumentService.name);

  private readonly templatePath = path.join(
    __dirname,
    'templates',
    'receipt-template.docx',
  );

  generate(receipt: Receipt): Buffer {
    if (!fs.existsSync(this.templatePath)) {
      throw new InternalServerErrorException(
        `Receipt Word template not found at ${this.templatePath}. ` +
        `Ensure receipt-template.docx is in src/receipts/templates/ and the ` +
        `nest-cli.json assets rule copies it into dist/.`,
      );
    }

    const zip = new PizZip(fs.readFileSync(this.templatePath, 'binary'));
    const doc = new Docxtemplater(zip, { paragraphLoop: true, linebreaks: true });

    const sorted = [...(receipt.items ?? [])].sort((a, b) => a.sortOrder - b.sortOrder);

    try {
      doc.render({
        receiptNumber: receipt.receiptNumber +
          (receipt.invoiceReference ? ` ${receipt.invoiceReference}` : ''),
        billedTo:        (receipt.billedTo ?? '').toUpperCase(),
        billedToAddress: receipt.billedToAddress ?? '',
        arriveDate:      receipt.arriveDate ?? '',
        departDate:      receipt.departDate ?? '',

        lineItems: sorted.map((item) => ({
          description: item.description,
          qty:         String(item.quantity % 1 === 0 ? Math.round(item.quantity) : item.quantity),
          unitPrice:   fmt(item.unitPrice),
          total:       fmt(item.lineTotal),
        })),

        amountReceived: fmt(receipt.amountReceived),
        discount:       receipt.discount > 0 ? fmt(receipt.discount) : '-',
        taxPercent:     String(Number(receipt.taxPercent)),
        taxAmount:      fmt(receipt.taxAmount),
        totalAmount:    fmt(receipt.totalAmount),
        currency:       receipt.currency,

        paymentMethod:   receipt.paymentMethod   ?? '',
        transactionId:   receipt.transactionId   ?? '',
        notes:           receipt.notes           ??
          'For appointments or inquiries, reach out to us at payments@earthwidetranslation.co.uk or +265992799860.',
        preparedByName:  (receipt.preparedByName  ?? process.env.PREPARED_BY_NAME  ?? 'GOLDEN MHURA').toUpperCase(),
        preparedByTitle: (receipt.preparedByTitle ?? process.env.PREPARED_BY_TITLE ?? 'MANAGER').toUpperCase(),
      });
    } catch (err) {
      this.logger.error(`Receipt template render failed: ${err.message}`);
      throw new InternalServerErrorException(
        `Failed to render receipt Word document: ${err.message}`,
      );
    }

    this.logger.log(`Word receipt generated for ${receipt.receiptNumber}`);
    return doc.getZip().generate({ type: 'nodebuffer' }) as Buffer;
  }
}
