import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Receipt } from './entities/receipt.entity';
import { ReceiptItem } from './entities/receipt-item.entity';
import { ReceiptStatus } from './enums/receipt-status.enum';
import { CreateReceiptDto } from './dto/create-receipt.dto';
import { UpdateReceiptDto } from './dto/update-receipt.dto';
import { NumberingService } from '../common/numbering/numbering.service';
import { NotFoundException } from '@nestjs/common';
import { User, UserRole } from '../users/user.entity';

@Injectable()
export class ReceiptService {
  private readonly logger = new Logger(ReceiptService.name);

  constructor(
    @InjectRepository(Receipt)
    private readonly receiptRepository: Repository<Receipt>,
    private readonly numberingService: NumberingService,
  ) {}

  // ── CRUD ────────────────────────────────────────────────────────────────────

  async create(dto: CreateReceiptDto, currentUser: User): Promise<Receipt> {
    const receiptNumber = await this.numberingService.generate('REC');
    const items         = this.buildItems(dto.items);
    const { taxAmount, totalAmount } = this.computeTotals(items, dto.amountReceived, dto.discount ?? 0, dto.taxPercent ?? 20);

    const receipt = this.receiptRepository.create({
      receiptNumber,
      status:          ReceiptStatus.DRAFT,
      billedTo:        dto.billedTo,
      billedToAddress: dto.billedToAddress   ?? null,
      invoiceId:       dto.invoiceId         ?? null,
      invoiceReference: dto.invoiceReference ?? null,
      arriveDate:      dto.arriveDate        ?? null,
      departDate:      dto.departDate        ?? null,
      paymentMethod:   dto.paymentMethod     ?? null,
      transactionId:   dto.transactionId     ?? null,
      currency:        dto.currency          ?? 'MWK',
      amountReceived:  dto.amountReceived,
      discount:        dto.discount          ?? 0,
      taxPercent:      dto.taxPercent        ?? 20,
      taxAmount,
      totalAmount,
      preparedByName:  dto.preparedByName    ?? process.env.PREPARED_BY_NAME  ?? null,
      preparedByTitle: dto.preparedByTitle   ?? process.env.PREPARED_BY_TITLE ?? null,
      notes:           dto.notes             ?? null,
      createdBy:       currentUser.id,
      items,
    });

    const saved = await this.receiptRepository.save(receipt);
    this.logger.log(`Receipt created: ${saved.receiptNumber} by user ${currentUser.id}`);
    return saved;
  }

  async findAll(currentUser: User): Promise<Receipt[]> {
    const where: Record<string, unknown> = {};

    // Translators see receipts they generated; customers see receipts billed to their account.
    // Admins see everything.
    if (currentUser.role === UserRole.TRANSLATOR) {
      where.createdBy = currentUser.id;
    }
    // Customers currently need an admin to look up receipts for them —
    // extend this with a clientUserId FK if you add client portal accounts.

    return this.receiptRepository.find({ where, order: { createdAt: 'DESC' } });
  }

  async findOne(id: number, currentUser: User): Promise<Receipt> {
    const receipt = await this.receiptRepository.findOne({ where: { id } });
    if (!receipt) throw new NotFoundException(`Receipt #${id} not found`);
    this.assertAccess(receipt, currentUser);
    return receipt;
  }

  async findByInvoice(invoiceId: number): Promise<Receipt[]> {
    return this.receiptRepository.find({
      where: { invoiceId },
      order: { createdAt: 'DESC' },
    });
  }

  async update(id: number, dto: UpdateReceiptDto, currentUser: User): Promise<Receipt> {
    const receipt = await this.findOne(id, currentUser);
    this.assertWrite(receipt, currentUser);

    if (dto.items) {
      receipt.items = this.buildItems(dto.items);
      const totals  = this.computeTotals(
        receipt.items,
        dto.amountReceived ?? receipt.amountReceived,
        dto.discount       ?? receipt.discount,
        dto.taxPercent     ?? receipt.taxPercent,
      );
      Object.assign(receipt, totals);
    }

    const { items: _, ...rest } = dto;
    Object.assign(receipt, rest);

    const saved = await this.receiptRepository.save(receipt);
    this.logger.log(`Receipt updated: ${saved.receiptNumber}`);
    return saved;
  }

  async remove(id: number, currentUser: User): Promise<void> {
    const receipt = await this.findOne(id, currentUser);
    this.assertWrite(receipt, currentUser);
    await this.receiptRepository.remove(receipt);
    this.logger.log(`Receipt deleted: ${id}`);
  }

  // ── Auto-generation from invoice payment ─────────────────────────────────────
  /**
   * Called by InvoiceService.recordPayment() whenever a payment is recorded
   * (full or partial). Creates a receipt automatically and returns it.
   *
   * @param invoice   - The invoice entity AFTER the payment has been applied
   * @param payment   - Payment details from RecordPaymentDto
   * @param paidNow   - The amount paid in this specific transaction
   */
  async createFromInvoicePayment(
    invoice: {
      id: number;
      invoiceNumber: string;
      clientName: string;
      clientCompany?: string | null;
      clientAddress?: string | null;
      currency: string;
      items: Array<{ description: string; quantity: number; unit?: string; unitPrice: number; lineTotal: number }>;
      totalDue: number;
      totalVat: number;
    },
    payment: {
      method?: string | null;
      transactionId?: string | null;
      notes?: string | null;
    },
    paidNow: number,
    createdBy: number | null = null,
  ): Promise<Receipt> {
    const receiptNumber = await this.numberingService.generate('REC');

    const taxPercent = 20;
    const amountBeforeTax = paidNow / (1 + taxPercent / 100);
    const taxAmount       = paidNow - amountBeforeTax;

    const items: ReceiptItem[] = invoice.items.map((item, index) => {
      const ri      = new ReceiptItem();
      ri.sortOrder  = index;
      ri.description = item.description;
      ri.quantity   = item.quantity;
      ri.unit       = item.unit ?? 'unit';
      ri.unitPrice  = item.unitPrice;
      ri.lineTotal  = item.lineTotal;
      return ri;
    });

    const today = new Date().toLocaleDateString('en-GB', {
      day: '2-digit', month: 'long', year: 'numeric',
    }).toUpperCase();

    const receipt = this.receiptRepository.create({
      receiptNumber,
      status:          ReceiptStatus.ISSUED,
      invoiceId:       invoice.id,
      invoiceReference: `FOR INVOICE #${invoice.invoiceNumber}`,
      billedTo:        invoice.clientName,
      billedToAddress: [invoice.clientCompany, invoice.clientAddress].filter(Boolean).join(', ') || null,
      arriveDate:      today,
      departDate:      today,
      paymentMethod:   payment.method      ?? null,
      transactionId:   payment.transactionId ?? null,
      currency:        invoice.currency,
      amountReceived:  paidNow,
      discount:        0,
      taxPercent,
      taxAmount:       Math.round(taxAmount * 100) / 100,
      totalAmount:     paidNow,
      preparedByName:  process.env.PREPARED_BY_NAME  ?? 'GOLDEN MHURA',
      preparedByTitle: process.env.PREPARED_BY_TITLE ?? 'MANAGER',
      notes:           payment.notes ??
        'For appointments or inquiries, reach out to us at payments@earthwidetranslation.co.uk or +265992799860.',
      createdBy,
      items,
    });

    const saved = await this.receiptRepository.save(receipt);
    this.logger.log(
      `Auto-receipt ${saved.receiptNumber} created for invoice ${invoice.invoiceNumber} (paid: ${paidNow} ${invoice.currency})`,
    );
    return saved;
  }

  // ── Helpers ──────────────────────────────────────────────────────────────────

  private buildItems(dtoItems: CreateReceiptDto['items']): ReceiptItem[] {
    return dtoItems.map((dto, index) => {
      const item       = new ReceiptItem();
      item.sortOrder   = index;
      item.description = dto.description;
      item.quantity    = dto.quantity;
      item.unit        = dto.unit ?? 'unit';
      item.unitPrice   = dto.unitPrice;
      item.lineTotal   = Math.round(dto.quantity * dto.unitPrice * 100) / 100;
      return item;
    });
  }

  private computeTotals(
    items: ReceiptItem[],
    amountReceived: number,
    discount: number,
    taxPercent: number,
  ): { taxAmount: number; totalAmount: number } {
    const subTotal  = items.reduce((s, i) => s + i.lineTotal, 0);
    const taxAmount = Math.round(((subTotal - discount) * taxPercent / 100) * 100) / 100;
    const totalAmount = Math.round((subTotal - discount + taxAmount) * 100) / 100;
    return { taxAmount, totalAmount };
  }

  private assertAccess(receipt: Receipt, user: User): void {
    if (user.role === UserRole.ADMIN) return;
    if (user.role === UserRole.TRANSLATOR && receipt.createdBy === user.id) return;
    throw new NotFoundException(`Receipt #${receipt.id} not found`);
  }

  private assertWrite(receipt: Receipt, user: User): void {
    if (user.role === UserRole.ADMIN) return;
    if (user.role === UserRole.TRANSLATOR && receipt.createdBy === user.id) return;
    throw new NotFoundException(`Receipt #${receipt.id} not found`);
  }
}
