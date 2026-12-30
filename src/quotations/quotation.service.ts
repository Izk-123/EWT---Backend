import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Quotation } from './entities/quotation.entity';
import { QuotationItem } from './entities/quotation-item.entity';
import { QuotationStatus } from './enums/quotation-status.enum';
import { QuotationType } from './enums/quotation-type.enum';
import { CreateQuotationDto } from './dto/create-quotation.dto';
import { UpdateQuotationDto } from './dto/update-quotation.dto';
import { User, UserRole } from '../users/user.entity';
import { NumberingService } from '../common/numbering/numbering.service';
import { computeLineItems, computeTotals } from '../common/utils/money.util';
import {
  QuotationNotFoundException,
  QuotationAccessDeniedException,
  QuotationNotEditableException,
  InvalidQuotationStatusTransitionException,
  QuotationNotAcceptedException,
} from '../common/exceptions/quotation.exception';

// Manual status changes a user is allowed to make via PATCH /:id/status.
// CONVERTED is reached only through the dedicated conversion flow.
const ALLOWED_TRANSITIONS: Record<QuotationStatus, QuotationStatus[]> = {
  [QuotationStatus.DRAFT]: [QuotationStatus.SENT],
  [QuotationStatus.SENT]: [QuotationStatus.ACCEPTED, QuotationStatus.REJECTED, QuotationStatus.EXPIRED],
  [QuotationStatus.ACCEPTED]: [],
  [QuotationStatus.REJECTED]: [],
  [QuotationStatus.EXPIRED]: [],
  [QuotationStatus.CONVERTED]: [],
};

@Injectable()
export class QuotationService {
  private readonly logger = new Logger(QuotationService.name);

  constructor(
    @InjectRepository(Quotation) private readonly quotationRepository: Repository<Quotation>,
    @InjectRepository(QuotationItem) private readonly itemRepository: Repository<QuotationItem>,
    private readonly numberingService: NumberingService,
  ) {}

  private buildItems(dtoItems: CreateQuotationDto['items']): QuotationItem[] {
    return computeLineItems(dtoItems).map((computed, index) => {
      const item = new QuotationItem();
      item.sortOrder = index;
      item.description = computed.description;
      item.quantity = computed.quantity;
      item.unit = computed.unit;
      item.unitPrice = computed.unitPrice;
      item.vatPercent = computed.vatPercent;
      item.vatAmount = computed.vatAmount;
      item.lineTotal = computed.lineTotal;
      item.rateDisplay = dtoItems[index].rateDisplay ?? null;
      return item;
    });
  }

  async create(dto: CreateQuotationDto, currentUser: User): Promise<Quotation> {
    const items = this.buildItems(dto.items);
    const totals = computeTotals(items);
    const quotationNumber = await this.numberingService.generate('QUO');

    const quotation = this.quotationRepository.create({
      quotationNumber,
      status: QuotationStatus.DRAFT,
      senderName: dto.senderName ?? process.env.COMPANY_NAME ?? 'Your Company Name',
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
      validUntil: new Date(dto.validUntil),
      items,
      ...totals,
      currency: dto.currency ?? 'USD',
      notes: dto.notes,
      termsAndConditions: dto.termsAndConditions,
      quoteType: dto.quoteType ?? QuotationType.GENERAL,
      taxId: dto.taxId ?? null,
      deliveryDate: dto.deliveryDate ?? null,
      deliveryNote: dto.deliveryNote ?? null,
      sourceLanguage: dto.sourceLanguage ?? null,
      targetLanguage: dto.targetLanguage ?? null,
      projectDescription: dto.projectDescription ?? null,
      projectUnit: dto.projectUnit ?? null,
      projectQuantity: dto.projectQuantity ?? null,
      projectLanguages: dto.projectLanguages ?? '1',
      totalQuantity: dto.projectQuantity ?? null,
      withholdingTaxPercent: dto.withholdingTaxPercent ?? 20,
      preparedByName: dto.preparedByName ?? process.env.PREPARED_BY_NAME ?? null,
      preparedByTitle: dto.preparedByTitle ?? process.env.PREPARED_BY_TITLE ?? null,
      paymentDays: dto.paymentDays ?? null,
    });

    const saved = await this.quotationRepository.save(quotation);
    this.logger.log(`Quotation created: ${saved.quotationNumber} by user ${currentUser.id}`);
    return saved;
  }

  async findAll(currentUser: User, status?: QuotationStatus): Promise<Quotation[]> {
    const where: Record<string, unknown> = {};
    if (status) where.status = status;

    // Translators only see quotations they wrote; customers only see
    // quotations addressed to their linked account; admins see everything.
    if (currentUser.role === UserRole.TRANSLATOR) {
      where.createdBy = currentUser.id;
    } else if (currentUser.role === UserRole.CUSTOMER) {
      where.clientUserId = currentUser.id;
    }

    return this.quotationRepository.find({ where, order: { createdAt: 'DESC' } });
  }

  async findOne(id: number, currentUser: User): Promise<Quotation> {
    const quotation = await this.quotationRepository.findOne({ where: { id } });
    if (!quotation) throw new QuotationNotFoundException(id);
    this.assertReadAccess(quotation, currentUser);
    return quotation;
  }

  private assertReadAccess(quotation: Quotation, currentUser: User): void {
    if (currentUser.role === UserRole.ADMIN) return;
    if (currentUser.role === UserRole.TRANSLATOR && quotation.createdBy === currentUser.id) return;
    if (currentUser.role === UserRole.CUSTOMER && quotation.clientUserId === currentUser.id) return;
    throw new QuotationAccessDeniedException();
  }

  private assertWriteAccess(quotation: Quotation, currentUser: User): void {
    if (currentUser.role === UserRole.ADMIN) return;
    if (currentUser.role === UserRole.TRANSLATOR && quotation.createdBy === currentUser.id) return;
    throw new QuotationAccessDeniedException();
  }

  async update(id: number, dto: UpdateQuotationDto, currentUser: User): Promise<Quotation> {
    const quotation = await this.findOne(id, currentUser);
    this.assertWriteAccess(quotation, currentUser);

    if (quotation.status !== QuotationStatus.DRAFT) {
      throw new QuotationNotEditableException(quotation.status);
    }

    const { items: dtoItems, validUntil, ...rest } = dto;

    if (dtoItems) {
      await this.itemRepository.delete({ quotationId: id });
      const items = this.buildItems(dtoItems);
      const totals = computeTotals(items);
      quotation.items = items;
      Object.assign(quotation, totals);
    }

    Object.assign(quotation, rest);
    if (validUntil) quotation.validUntil = new Date(validUntil);

    const saved = await this.quotationRepository.save(quotation);
    this.logger.log(`Quotation updated: ${saved.quotationNumber}`);
    return saved;
  }

  async updateStatus(id: number, status: QuotationStatus, currentUser: User): Promise<Quotation> {
    const quotation = await this.findOne(id, currentUser);
    this.assertWriteAccess(quotation, currentUser);

    const allowed = ALLOWED_TRANSITIONS[quotation.status] ?? [];
    if (!allowed.includes(status)) {
      throw new InvalidQuotationStatusTransitionException(quotation.status, status);
    }

    quotation.status = status;
    const saved = await this.quotationRepository.save(quotation);
    this.logger.log(`Quotation ${saved.quotationNumber} status -> ${status}`);
    return saved;
  }

  async remove(id: number, currentUser: User): Promise<void> {
    const quotation = await this.findOne(id, currentUser);
    this.assertWriteAccess(quotation, currentUser);

    if (quotation.status !== QuotationStatus.DRAFT) {
      throw new QuotationNotEditableException(quotation.status);
    }

    await this.quotationRepository.remove(quotation);
    this.logger.log(`Quotation deleted: ${id}`);
  }

  /**
   * Used by InvoiceService when generating an invoice from a quotation.
   * Validates access + status, then hands back the full entity (with items).
   */
  async getForConversion(id: number, currentUser: User): Promise<Quotation> {
    const quotation = await this.findOne(id, currentUser);
    this.assertWriteAccess(quotation, currentUser);

    if (quotation.status !== QuotationStatus.ACCEPTED) {
      throw new QuotationNotAcceptedException(quotation.status);
    }
    return quotation;
  }

  /** Called by InvoiceService once the invoice has actually been saved. */
  async markConverted(id: number, invoiceId: number): Promise<void> {
    await this.quotationRepository.update(id, {
      status: QuotationStatus.CONVERTED,
      convertedInvoiceId: invoiceId,
    });
    this.logger.log(`Quotation ${id} marked CONVERTED -> invoice ${invoiceId}`);
  }
}