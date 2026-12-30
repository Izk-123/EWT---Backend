import { Injectable, Logger, forwardRef, Inject } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Invoice } from './entities/invoice.entity';
import { InvoiceItem } from './entities/invoice-item.entity';
import { InvoiceStatus } from './enums/invoice-status.enum';
import { CreateInvoiceDto } from './dto/create-invoice.dto';
import { CreateInvoiceFromQuotationDto } from './dto/create-invoice-from-quotation.dto';
import { UpdateInvoiceDto } from './dto/update-invoice.dto';
import { RecordPaymentDto } from './dto/record-payment.dto';
import { User, UserRole } from '../users/user.entity';
import { NumberingService } from '../common/numbering/numbering.service';
import { QuotationService } from '../quotations/quotation.service';
import { ReceiptService } from '../receipts/receipt.service';
import { computeLineItems, computeTotals, round2 } from '../common/utils/money.util';
import {
  InvoiceNotFoundException,
  InvoiceAccessDeniedException,
  InvoiceNotEditableException,
  InvalidInvoiceStatusTransitionException,
  InvalidPaymentAmountException,
} from '../common/exceptions/invoice.exception';

// FIX: condensed/trading name, single source of truth for the fallback
const DEFAULT_SENDER_NAME = 'Earthwide Translations Ltd';

// Manual transitions via PATCH /:id/status
const ALLOWED_TRANSITIONS: Record<InvoiceStatus, InvoiceStatus[]> = {
  [InvoiceStatus.DRAFT]: [InvoiceStatus.SENT, InvoiceStatus.CANCELLED],
  [InvoiceStatus.SENT]: [InvoiceStatus.OVERDUE, InvoiceStatus.CANCELLED],
  [InvoiceStatus.PARTIALLY_PAID]: [InvoiceStatus.OVERDUE, InvoiceStatus.CANCELLED],
  [InvoiceStatus.OVERDUE]: [InvoiceStatus.CANCELLED],
  [InvoiceStatus.PAID]: [],
  [InvoiceStatus.CANCELLED]: [],
};

@Injectable()
export class InvoiceService {
  private readonly logger = new Logger(InvoiceService.name);

  constructor(
    @InjectRepository(Invoice) private readonly invoiceRepository: Repository<Invoice>,
    @InjectRepository(InvoiceItem) private readonly itemRepository: Repository<InvoiceItem>,
    private readonly numberingService: NumberingService,
    private readonly quotationService: QuotationService,
    @Inject(forwardRef(() => ReceiptService))
    private readonly receiptService: ReceiptService,
  ) {}

  private buildItems(dtoItems: CreateInvoiceDto['items']): InvoiceItem[] {
    return computeLineItems(dtoItems).map((computed, index) => {
      const item = new InvoiceItem();
      item.sortOrder = index;
      item.description = computed.description;
      item.quantity = computed.quantity;
      item.unit = computed.unit;
      item.unitPrice = computed.unitPrice;
      item.vatPercent = computed.vatPercent;
      item.vatAmount = computed.vatAmount;
      item.lineTotal = computed.lineTotal;
      return item;
    });
  }

  async create(dto: CreateInvoiceDto, currentUser: User): Promise<Invoice> {
    const items = this.buildItems(dto.items);
    const totals = computeTotals(items);
    const invoiceNumber = await this.numberingService.generate('INV');

    const invoice = this.invoiceRepository.create({
      invoiceNumber,
      status: InvoiceStatus.DRAFT,
      senderName: dto.senderName ?? process.env.COMPANY_NAME ?? DEFAULT_SENDER_NAME,
      senderAddress: dto.senderAddress ?? process.env.COMPANY_ADDRESS,
      senderCity: dto.senderCity ?? process.env.COMPANY_CITY,
      senderPostcode: dto.senderPostcode ?? process.env.COMPANY_POSTCODE,
      senderPhone: dto.senderPhone ?? process.env.COMPANY_PHONE,
      senderEmail: dto.senderEmail ?? process.env.COMPANY_EMAIL,
      clientUserId: dto.clientUserId ?? null,
      clientName: dto.clientName,
      clientCompany: dto.clientCompany,
      clientEmail: dto.clientEmail,
      clientPhone: dto.clientPhone,
      clientAddress: dto.clientAddress,
      clientCity: dto.clientCity,
      clientPostcode: dto.clientPostcode,
      clientReference: dto.clientReference,
      createdBy: currentUser.id,
      issueDate: new Date(),
      dueDate: new Date(dto.dueDate),
      items,
      ...totals,
      amountPaid: 0,
      currency: dto.currency ?? 'USD',
      notes: dto.notes,
      bankName: dto.bankName ?? process.env.BANK_NAME,
      bankSortCode: dto.bankSortCode ?? process.env.BANK_SORT_CODE,
      bankAccountNumber: dto.bankAccountNumber ?? process.env.BANK_ACCOUNT_NUMBER,
      bankAccountName: dto.bankAccountName ?? process.env.BANK_ACCOUNT_NAME,
    });

    const saved = await this.invoiceRepository.save(invoice);
    this.logger.log(`Invoice created: ${saved.invoiceNumber} by user ${currentUser.id}`);
    return saved;
  }

  /** Generates an invoice from a quotation that's already in ACCEPTED status. */
  async createFromQuotation(
    quotationId: number,
    dto: CreateInvoiceFromQuotationDto,
    currentUser: User,
  ): Promise<Invoice> {
    const quotation = await this.quotationService.getForConversion(quotationId, currentUser);

    const items = quotation.items.map((qItem, index) => {
      const item = new InvoiceItem();
      item.sortOrder = index;
      item.description = qItem.description;
      item.quantity = qItem.quantity;
      item.unit = qItem.unit;
      item.unitPrice = qItem.unitPrice;
      item.vatPercent = qItem.vatPercent;
      item.vatAmount = qItem.vatAmount;
      item.lineTotal = qItem.lineTotal;
      return item;
    });

    const invoiceNumber = await this.numberingService.generate('INV');

    const invoice = this.invoiceRepository.create({
      invoiceNumber,
      status: InvoiceStatus.DRAFT,
      sourceQuotationId: quotation.id,
      senderName: quotation.senderName ?? DEFAULT_SENDER_NAME,
      senderAddress: quotation.senderAddress,
      senderCity: quotation.senderCity,
      senderPostcode: quotation.senderPostcode,
      senderPhone: quotation.senderPhone,
      senderEmail: quotation.senderEmail,
      clientUserId: quotation.clientUserId,
      clientName: quotation.clientName,
      clientCompany: quotation.clientCompany,
      clientEmail: quotation.clientEmail,
      clientPhone: quotation.clientPhone,
      clientAddress: quotation.clientAddress,
      clientCity: quotation.clientCity,
      clientPostcode: quotation.clientPostcode,
      clientReference: quotation.clientReference,
      createdBy: currentUser.id,
      issueDate: new Date(),
      dueDate: new Date(dto.dueDate),
      items,
      subTotal: quotation.subTotal,
      totalVat: quotation.totalVat,
      totalDue: quotation.totalDue,
      amountPaid: 0,
      currency: quotation.currency,
      notes: dto.notes ?? quotation.notes,
      bankName: dto.bankName ?? process.env.BANK_NAME,
      bankSortCode: dto.bankSortCode ?? process.env.BANK_SORT_CODE,
      bankAccountNumber: dto.bankAccountNumber ?? process.env.BANK_ACCOUNT_NUMBER,
      bankAccountName: dto.bankAccountName ?? process.env.BANK_ACCOUNT_NAME,
    });

    const saved = await this.invoiceRepository.save(invoice);
    await this.quotationService.markConverted(quotation.id, saved.id);

    this.logger.log(`Invoice ${saved.invoiceNumber} generated from quotation ${quotation.quotationNumber}`);
    return saved;
  }

  async findAll(currentUser: User, status?: InvoiceStatus): Promise<Invoice[]> {
    const where: Record<string, unknown> = {};
    if (status) where.status = status;

    if (currentUser.role === UserRole.TRANSLATOR) {
      where.createdBy = currentUser.id;
    } else if (currentUser.role === UserRole.CUSTOMER) {
      where.clientUserId = currentUser.id;
    }

    return this.invoiceRepository.find({ 
      where, 
      order: { createdAt: 'DESC' },
      relations: { items: true },
    });
  }

  async findOne(id: number, currentUser: User): Promise<Invoice> {
    const invoice = await this.invoiceRepository.findOne({ 
      where: { id },
      relations: { items: true },
    });
    if (!invoice) throw new InvoiceNotFoundException(id);
    this.assertReadAccess(invoice, currentUser);
    return invoice;
  }

  private assertReadAccess(invoice: Invoice, currentUser: User): void {
    if (currentUser.role === UserRole.ADMIN) return;
    if (currentUser.role === UserRole.TRANSLATOR && invoice.createdBy === currentUser.id) return;
    if (currentUser.role === UserRole.CUSTOMER && invoice.clientUserId === currentUser.id) return;
    throw new InvoiceAccessDeniedException();
  }

  private assertWriteAccess(invoice: Invoice, currentUser: User): void {
    if (currentUser.role === UserRole.ADMIN) return;
    if (currentUser.role === UserRole.TRANSLATOR && invoice.createdBy === currentUser.id) return;
    throw new InvoiceAccessDeniedException();
  }

  async update(id: number, dto: UpdateInvoiceDto, currentUser: User): Promise<Invoice> {
    const invoice = await this.findOne(id, currentUser);
    this.assertWriteAccess(invoice, currentUser);

    if (invoice.status !== InvoiceStatus.DRAFT) {
      throw new InvoiceNotEditableException(invoice.status);
    }

    const { items: dtoItems, dueDate, ...rest } = dto;

    if (dtoItems) {
      await this.itemRepository.delete({ invoiceId: id });
      const items = this.buildItems(dtoItems);
      const totals = computeTotals(items);
      invoice.items = items;
      Object.assign(invoice, totals);
    }

    Object.assign(invoice, rest);
    if (dueDate) invoice.dueDate = new Date(dueDate);

    const saved = await this.invoiceRepository.save(invoice);
    this.logger.log(`Invoice updated: ${saved.invoiceNumber}`);
    return saved;
  }

  async updateStatus(id: number, status: InvoiceStatus, currentUser: User): Promise<Invoice> {
    const invoice = await this.findOne(id, currentUser);
    this.assertWriteAccess(invoice, currentUser);

    const allowed = ALLOWED_TRANSITIONS[invoice.status] ?? [];
    if (!allowed.includes(status)) {
      throw new InvalidInvoiceStatusTransitionException(invoice.status, status);
    }

    invoice.status = status;
    const saved = await this.invoiceRepository.save(invoice);
    this.logger.log(`Invoice ${saved.invoiceNumber} status -> ${status}`);
    return saved;
  }

  async recordPayment(id: number, dto: RecordPaymentDto, currentUser: User): Promise<Invoice> {
    const invoice = await this.findOne(id, currentUser);
    this.assertWriteAccess(invoice, currentUser);

    if (![InvoiceStatus.SENT, InvoiceStatus.PARTIALLY_PAID, InvoiceStatus.OVERDUE].includes(invoice.status)) {
      throw new InvoiceNotEditableException(invoice.status);
    }

    const balanceDue = round2(invoice.totalDue - invoice.amountPaid);
    if (dto.amount > balanceDue) {
      throw new InvalidPaymentAmountException(
        `Payment of ${dto.amount} exceeds the outstanding balance of ${balanceDue}`,
      );
    }

    invoice.amountPaid = round2(invoice.amountPaid + dto.amount);
    invoice.status =
      invoice.amountPaid >= invoice.totalDue ? InvoiceStatus.PAID : InvoiceStatus.PARTIALLY_PAID;

    const saved = await this.invoiceRepository.save(invoice);
    
    // Auto-generate a receipt for every payment recorded (full or partial)
    try {
      await this.receiptService.createFromInvoicePayment(
        saved,                     // the updated invoice entity
        {
          method: dto.paymentMethod ?? null,
          transactionId: dto.transactionId ?? null,
          notes: dto.notes ?? null,
        },
        dto.amount,                // the amount paid in THIS transaction
        currentUser.id,            // who recorded the payment
      );
      this.logger.log(`Receipt auto-generated for invoice ${saved.invoiceNumber} payment of ${dto.amount}`);
    } catch (err) {
      // Log but don't fail the payment if receipt generation errors
      this.logger.error(`Auto-receipt generation failed for invoice ${saved.invoiceNumber}: ${err.message}`);
    }

    this.logger.log(
      `Payment of ${dto.amount} recorded on invoice ${saved.invoiceNumber} (status: ${saved.status})`,
    );
    return saved;
  }

  async remove(id: number, currentUser: User): Promise<void> {
    const invoice = await this.findOne(id, currentUser);
    this.assertWriteAccess(invoice, currentUser);

    if (invoice.status !== InvoiceStatus.DRAFT) {
      throw new InvoiceNotEditableException(invoice.status);
    }

    await this.invoiceRepository.remove(invoice);
    this.logger.log(`Invoice deleted: ${id}`);
  }

  // Helper method to get invoice with items for PDF generation
  async findOneWithItems(id: number, currentUser: User): Promise<Invoice> {
    return this.findOne(id, currentUser);
  }
}