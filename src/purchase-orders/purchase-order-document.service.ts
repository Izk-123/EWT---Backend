import { Injectable, InternalServerErrorException, Logger } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';
import PizZip = require('pizzip');
import Docxtemplater = require('docxtemplater');
import { PurchaseOrder } from './entities/purchase-order.entity';

const MONTHS_SHORT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

/** "2025-11-19" -> "19 Nov 2025" — the exact date format used on the
 *  approved purchase-order Word template (day-first, short month, full
 *  year — distinct from the "Month Day, Year" style used on quotations). */
function formatDayMonthYear(value: Date | string): string {
  const date = typeof value === 'string' ? new Date(`${value}T00:00:00Z`) : value;
  return `${date.getUTCDate()} ${MONTHS_SHORT[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
}

function formatAmount(value: number | string): string {
  return Number(value).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
}

const TEMPLATE_PATH = path.join(__dirname, 'templates', 'purchase-order-template.docx');

@Injectable()
export class PurchaseOrderDocumentService {
  private readonly logger = new Logger(PurchaseOrderDocumentService.name);

  /** Builds the tag data object the template's {tags} are rendered against. */
  private buildData(po: PurchaseOrder): Record<string, unknown> {
    return {
      vendorName: po.vendorName,

      orderDate: formatDayMonthYear(po.orderDate),
      deliveryDate: formatDayMonthYear(po.deliveryDate),
      poNumber: po.poNumber,

      senderAddress: po.senderAddress ?? 'P.O. BOX 30001',
      senderCityLine: po.senderCityLine ?? 'CHICHIRI, BLANTYRE 3 MALAWI',
      senderPhone: po.senderPhone ?? '00265 987 807 720',

      deliveryAddressLine1: po.deliveryAddressLine1 ?? 'C/O ETS, P.O.BOX 30001 CHICHIRI BLANTYRE 3',
      deliveryCountry: po.deliveryCountry ?? 'Malawi',

      invoiceByDate: po.invoiceByDate ? formatDayMonthYear(po.invoiceByDate) : 'the agreed date',
      paymentScheduleNote: po.paymentScheduleNote ?? 'Between the 1st and 9th of the following month, or earlier.',

      unit: po.unit,
      description: po.description,
      quantity: formatAmount(po.quantity),
      unitPrice: formatAmount(po.unitPrice),
      subTotal: formatAmount(po.subTotal),

      withholdingTaxPercent: String(Number(po.withholdingTaxPercent ?? 0)),
      withholdingTaxNote: po.withholdingTaxNote,

      totalDue: `${formatAmount(po.totalDue)} ${po.currency}`,
    };
  }

  /** Renders the branded purchase-order Word template for the given PO. */
  generate(po: PurchaseOrder): Buffer {
    if (!fs.existsSync(TEMPLATE_PATH)) {
      this.logger.error(`Purchase order template not found at: ${TEMPLATE_PATH}`);
      throw new InternalServerErrorException('Purchase order Word template is missing on the server.');
    }

    const zip = new PizZip(fs.readFileSync(TEMPLATE_PATH, 'binary'));
    const doc = new Docxtemplater(zip, { paragraphLoop: true, linebreaks: true });

    try {
      doc.render(this.buildData(po));
    } catch (error) {
      this.logger.error(`Failed to render purchase order ${po.poNumber}: ${error.message}`);
      throw new InternalServerErrorException('Failed to generate the purchase order Word document.');
    }

    return doc.getZip().generate({ type: 'nodebuffer' });
  }
}
