import { Injectable, InternalServerErrorException, Logger } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';
import PizZip from 'pizzip';
import Docxtemplater from 'docxtemplater';
import { Quotation } from './entities/quotation.entity';
import { QuotationType } from './enums/quotation-type.enum';
import { formatAmount, formatLongDate, formatShortDate } from './utils/format.util';

/**
 * Renders one of three ETS-branded Word quote templates depending on
 * the quotation's type (general | translation | interpretation).
 *
 * Each template is the client-approved Word file with every dynamic value
 * replaced by a {tag} at the XML level — fonts, colours, borders, logos,
 * and footer disclaimers are untouched. Docxtemplater fills the tags at
 * request time and streams back the result as a Buffer.
 *
 * Add new templates by:
 *   1. Putting the .docx in src/quotations/templates/
 *   2. Adding a case in templatePath() and a render method below.
 */
@Injectable()
export class QuotationDocumentService {
  private readonly logger = new Logger(QuotationDocumentService.name);

  private templatePath(type: QuotationType): string {
    const filenames: Record<QuotationType, string> = {
      [QuotationType.TRANSLATION]:    'translation-quote-template.docx',
      [QuotationType.INTERPRETATION]: 'interpretation-quote-template.docx',
      [QuotationType.GENERAL]:        'general-quote-template.docx',
    };
    return path.join(__dirname, 'templates', filenames[type]);
  }

  generate(quotation: Quotation): Buffer {
    const type = quotation.quoteType ?? QuotationType.GENERAL;
    this.logger.log(`Generating ${type} Word quote for ${quotation.quotationNumber}`);

    const tmplPath = this.templatePath(type);

    if (!fs.existsSync(tmplPath)) {
      throw new InternalServerErrorException(
        `Word template for quote type "${type}" not found at ${tmplPath}. ` +
        `Please add ${path.basename(tmplPath)} to src/quotations/templates/.`,
      );
    }

    const zip = new PizZip(fs.readFileSync(tmplPath, 'binary'));
    const doc = new Docxtemplater(zip, { paragraphLoop: true, linebreaks: true });

    try {
      const data = type === QuotationType.TRANSLATION
        ? this.translationData(quotation)
        : type === QuotationType.INTERPRETATION
          ? this.interpretationData(quotation)
          : this.generalData(quotation);

      doc.render(data);
    } catch (err) {
      throw new InternalServerErrorException(
        `Failed to render ${type} quote template: ${err.message}`,
      );
    }

    return doc.getZip().generate({ type: 'nodebuffer' }) as Buffer;
  }

  // ── Translation Quote ────────────────────────────────────────────────────────
  private translationData(q: Quotation): Record<string, unknown> {
    const sorted = [...(q.items ?? [])].sort((a, b) => a.sortOrder - b.sortOrder);

    return {
      // Header
      quoteDate:  formatLongDate(q.issueDate),
      taxId:      q.taxId ?? '',

      // Requester block
      requesterName:         q.clientName,
      requesterOrganization: q.clientCompany ?? '',
      requesterAddress:      q.clientAddress ?? '',
      requesterPhone:        q.clientPhone   ?? '',
      requesterEmail:        q.clientEmail   ?? '',

      // Delivery & reference
      deliveryDate: q.deliveryDate ? formatShortDate(q.deliveryDate) : '',
      deliveryNote: q.deliveryNote ?? '',
      quoteNumber:  q.quotationNumber,

      // Languages
      sourceLanguage: q.sourceLanguage ?? '',
      targetLanguage: q.targetLanguage ?? '',
      currency:       q.currency,

      // Project scope row
      projectDescription: q.projectDescription ?? '',
      projectUnit:        q.projectUnit        ?? '',
      projectQuantity:    q.projectQuantity    ?? '',
      projectLanguages:   q.projectLanguages   ?? '1',

      // Cost table line items (the {#lineItems}...{/lineItems} loop)
      lineItems: sorted.map((item) => ({
        description: item.description,
        rate:        item.rateDisplay ?? `${formatAmount(item.unitPrice)} ${q.currency}/unit`,
        cost:        formatAmount(item.lineTotal),
      })),

      // Totals
      subTotal:              formatAmount(q.subTotal),
      withholdingTaxPercent: String(Number(q.withholdingTaxPercent ?? 20)),
      withholdingTaxAmount:  formatAmount(q.totalVat),
      totalQuantity:         q.totalQuantity ?? q.projectQuantity ?? '',
      totalCost:             formatAmount(q.totalDue),

      // Sign-off
      preparedByName:  q.preparedByName  ?? '',
      preparedByTitle: q.preparedByTitle ?? '',
      paymentDays:     q.paymentDays     ?? 'Within 30 days',
      paymentDetails:  q.termsAndConditions ?? 'After delivery of the final draft through bank transfer.',
    };
  }

  // ── Interpretation Quote ─────────────────────────────────────────────────────
  // Mirrors translationData()'s field names, but the cost table loop here
  // carries per-item unit/quantity (interpretation jobs mix lump-sum travel,
  // per-day interpreters, per-day equipment, per-person technicians — unlike
  // translation's single-rate-per-line table). See
  // src/quotations/templates/interpretation-quote-template.docx for the tags.
  private interpretationData(q: Quotation): Record<string, unknown> {
    const sorted = [...(q.items ?? [])].sort((a, b) => a.sortOrder - b.sortOrder);

    return {
      // Header
      quoteDate: formatLongDate(q.issueDate),
      taxId:     q.taxId ?? '',

      // Requester block
      requesterName:         q.clientName,
      requesterOrganization: q.clientCompany ?? '',
      requesterPhone:        q.clientPhone   ?? '',
      requesterEmail:        q.clientEmail   ?? '',

      // Delivery & reference
      deliveryDate: q.deliveryDate ? formatShortDate(q.deliveryDate) : '',
      deliveryNote: q.deliveryNote ?? '',
      quoteNumber:  q.quotationNumber,

      // Languages
      sourceLanguage: q.sourceLanguage ?? '',
      targetLanguage: q.targetLanguage ?? '',
      currency:       q.currency,

      // "Conference dates: ..." line — free text, e.g. "25-27 March 2026 (3 days)"
      projectDescription: q.projectDescription ?? '',

      // Cost table line items (the {#lineItems}...{/lineItems} loop) — each row
      // keeps its own unit + quantity, unlike the translation template.
      lineItems: sorted.map((item, idx) => ({
        itemNo:      String(idx + 1),
        description: item.description,
        unit:        item.unit,
        quantity:    formatAmount(item.quantity),
        rate:        item.rateDisplay ?? `${formatAmount(item.unitPrice)} ${q.currency}`,
        cost:        formatAmount(item.lineTotal),
      })),

      // Totals
      subTotal:              formatAmount(q.subTotal),
      withholdingTaxPercent: String(Number(q.withholdingTaxPercent ?? 20)),
      withholdingTaxAmount:  formatAmount(q.totalVat),
      totalQuantity:         q.totalQuantity ?? q.projectQuantity ?? '',
      totalCost:             formatAmount(q.totalDue),

      // Sign-off
      preparedByName:  q.preparedByName  ?? '',
      preparedByTitle: q.preparedByTitle ?? '',
      paymentDays:     q.paymentDays     ?? 'Within 30 days',
      paymentDetails:  q.termsAndConditions ?? 'A 50% up-front payment is required before the start of the assignment.',
    };
  }

  // ── General Quote ────────────────────────────────────────────────────────────
  // Populate once you have the approved general quote template and its tags.
  private generalData(q: Quotation): Record<string, unknown> {
    // For now, falls back to the same data shape as translation.
    // Update this method once the general quote template tags are defined.
    return this.translationData(q);
  }
}