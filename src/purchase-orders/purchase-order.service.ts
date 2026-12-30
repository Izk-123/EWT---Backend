import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PurchaseOrder } from './entities/purchase-order.entity';
import { PurchaseOrderStatus } from './enums/purchase-order-status.enum';
import { CreatePurchaseOrderDto } from './dto/create-purchase-order.dto';
import { UpdatePurchaseOrderDto } from './dto/update-purchase-order.dto';
import { User, UserRole } from '../users/user.entity';
import { NumberingService } from '../common/numbering/numbering.service';
import { round2 } from '../common/utils/money.util';
import {
  PurchaseOrderNotFoundException,
  PurchaseOrderAccessDeniedException,
  PurchaseOrderNotEditableException,
  InvalidPurchaseOrderStatusTransitionException,
} from '../common/exceptions/purchase-order.exception';

// Manual status changes a user is allowed to make via PATCH /:id/status.
// Mirrors QuotationService's ALLOWED_TRANSITIONS map.
const ALLOWED_TRANSITIONS: Record<PurchaseOrderStatus, PurchaseOrderStatus[]> = {
  [PurchaseOrderStatus.DRAFT]: [PurchaseOrderStatus.SENT, PurchaseOrderStatus.CANCELLED],
  [PurchaseOrderStatus.SENT]: [PurchaseOrderStatus.FULFILLED, PurchaseOrderStatus.CANCELLED],
  [PurchaseOrderStatus.FULFILLED]: [],
  [PurchaseOrderStatus.CANCELLED]: [],
};

@Injectable()
export class PurchaseOrderService {
  private readonly logger = new Logger(PurchaseOrderService.name);

  constructor(
    @InjectRepository(PurchaseOrder) private readonly purchaseOrderRepository: Repository<PurchaseOrder>,
    private readonly numberingService: NumberingService,
  ) {}

  /** subTotal = quantity * unitPrice; totalDue subtracts tax only if explicitly requested. */
  private computeTotals(dto: { quantity: number; unitPrice: number; withholdingTaxPercent?: number; withholdingTaxDeducted?: boolean }) {
    const subTotal = round2(dto.quantity * dto.unitPrice);
    const deducted = dto.withholdingTaxDeducted
      ? round2(subTotal * ((dto.withholdingTaxPercent ?? 0) / 100))
      : 0;
    const totalDue = round2(subTotal - deducted);
    return { subTotal, totalDue };
  }

  async create(dto: CreatePurchaseOrderDto, currentUser: User): Promise<PurchaseOrder> {
    const { subTotal, totalDue } = this.computeTotals(dto);
    const poNumber = await this.numberingService.generate('PO');

    const purchaseOrder = this.purchaseOrderRepository.create({
      poNumber,
      status: PurchaseOrderStatus.DRAFT,

      vendorName: dto.vendorName,
      vendorEmail: dto.vendorEmail ?? null,
      vendorPhone: dto.vendorPhone ?? null,
      vendorAddress: dto.vendorAddress ?? null,

      senderName: dto.senderName ?? process.env.COMPANY_NAME ?? 'Earthwide Translation Services',
      senderAddress: dto.senderAddress ?? process.env.COMPANY_ADDRESS ?? 'P.O. BOX 30001',
      senderCityLine: dto.senderCityLine ?? process.env.COMPANY_CITY_LINE ?? 'CHICHIRI, BLANTYRE 3 MALAWI',
      senderPhone: dto.senderPhone ?? process.env.COMPANY_PHONE ?? null,
      senderEmail: dto.senderEmail ?? process.env.COMPANY_EMAIL ?? null,

      deliveryAddressLine1: dto.deliveryAddressLine1 ?? 'C/O ETS, P.O.BOX 30001 CHICHIRI BLANTYRE 3',
      deliveryCountry: dto.deliveryCountry ?? 'Malawi',

      createdBy: currentUser.id,
      orderDate: new Date(dto.orderDate),
      deliveryDate: new Date(dto.deliveryDate),
      invoiceByDate: dto.invoiceByDate ? new Date(dto.invoiceByDate) : null,
      paymentScheduleNote: dto.paymentScheduleNote ?? null,

      description: dto.description,
      quantity: dto.quantity,
      unit: dto.unit ?? 'HOURS',
      unitPrice: dto.unitPrice,
      currency: dto.currency ?? 'MWK',

      subTotal,
      withholdingTaxPercent: dto.withholdingTaxPercent ?? 20,
      withholdingTaxNote: dto.withholdingTaxNote ?? 'Paid by ETS',
      withholdingTaxDeducted: dto.withholdingTaxDeducted ?? false,
      totalDue,

      notes: dto.notes ?? null,
    });

    const saved = await this.purchaseOrderRepository.save(purchaseOrder);
    this.logger.log(`Purchase order created: ${saved.poNumber} by user ${currentUser.id}`);
    return saved;
  }

  async findAll(currentUser: User, status?: PurchaseOrderStatus): Promise<PurchaseOrder[]> {
    const where: Record<string, unknown> = {};
    if (status) where.status = status;

    // Purchase orders are internal documents — translators only see ones
    // they raised; admins see everything. There is no CUSTOMER-facing view.
    if (currentUser.role === UserRole.TRANSLATOR) {
      where.createdBy = currentUser.id;
    }

    return this.purchaseOrderRepository.find({ where, order: { createdAt: 'DESC' } });
  }

  async findOne(id: number, currentUser: User): Promise<PurchaseOrder> {
    const purchaseOrder = await this.purchaseOrderRepository.findOne({ where: { id } });
    if (!purchaseOrder) throw new PurchaseOrderNotFoundException(id);
    this.assertReadAccess(purchaseOrder, currentUser);
    return purchaseOrder;
  }

  private assertReadAccess(purchaseOrder: PurchaseOrder, currentUser: User): void {
    if (currentUser.role === UserRole.ADMIN) return;
    if (currentUser.role === UserRole.TRANSLATOR && purchaseOrder.createdBy === currentUser.id) return;
    throw new PurchaseOrderAccessDeniedException();
  }

  private assertWriteAccess(purchaseOrder: PurchaseOrder, currentUser: User): void {
    if (currentUser.role === UserRole.ADMIN) return;
    if (currentUser.role === UserRole.TRANSLATOR && purchaseOrder.createdBy === currentUser.id) return;
    throw new PurchaseOrderAccessDeniedException();
  }

  async update(id: number, dto: UpdatePurchaseOrderDto, currentUser: User): Promise<PurchaseOrder> {
    const purchaseOrder = await this.findOne(id, currentUser);
    this.assertWriteAccess(purchaseOrder, currentUser);

    if (purchaseOrder.status !== PurchaseOrderStatus.DRAFT) {
      throw new PurchaseOrderNotEditableException(purchaseOrder.status);
    }

    const { orderDate, deliveryDate, invoiceByDate, ...rest } = dto;

    Object.assign(purchaseOrder, rest);
    if (orderDate) purchaseOrder.orderDate = new Date(orderDate);
    if (deliveryDate) purchaseOrder.deliveryDate = new Date(deliveryDate);
    if (invoiceByDate) purchaseOrder.invoiceByDate = new Date(invoiceByDate);

    // Recompute totals if anything affecting them changed.
    if (dto.quantity !== undefined || dto.unitPrice !== undefined || dto.withholdingTaxPercent !== undefined || dto.withholdingTaxDeducted !== undefined) {
      const { subTotal, totalDue } = this.computeTotals({
        quantity: purchaseOrder.quantity,
        unitPrice: purchaseOrder.unitPrice,
        withholdingTaxPercent: purchaseOrder.withholdingTaxPercent ?? 0,
        withholdingTaxDeducted: purchaseOrder.withholdingTaxDeducted,
      });
      purchaseOrder.subTotal = subTotal;
      purchaseOrder.totalDue = totalDue;
    }

    const saved = await this.purchaseOrderRepository.save(purchaseOrder);
    this.logger.log(`Purchase order updated: ${saved.poNumber}`);
    return saved;
  }

  async updateStatus(id: number, status: PurchaseOrderStatus, currentUser: User): Promise<PurchaseOrder> {
    const purchaseOrder = await this.findOne(id, currentUser);
    this.assertWriteAccess(purchaseOrder, currentUser);

    const allowed = ALLOWED_TRANSITIONS[purchaseOrder.status] ?? [];
    if (!allowed.includes(status)) {
      throw new InvalidPurchaseOrderStatusTransitionException(purchaseOrder.status, status);
    }

    purchaseOrder.status = status;
    const saved = await this.purchaseOrderRepository.save(purchaseOrder);
    this.logger.log(`Purchase order ${saved.poNumber} status -> ${status}`);
    return saved;
  }

  async remove(id: number, currentUser: User): Promise<void> {
    const purchaseOrder = await this.findOne(id, currentUser);
    this.assertWriteAccess(purchaseOrder, currentUser);

    if (purchaseOrder.status !== PurchaseOrderStatus.DRAFT) {
      throw new PurchaseOrderNotEditableException(purchaseOrder.status);
    }

    await this.purchaseOrderRepository.remove(purchaseOrder);
    this.logger.log(`Purchase order deleted: ${id}`);
  }
}
