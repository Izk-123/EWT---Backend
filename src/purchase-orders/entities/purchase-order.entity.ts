import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { User } from '../../users/user.entity';
import { PurchaseOrderStatus } from '../enums/purchase-order-status.enum';
import { DecimalTransformer } from '../../common/transformers/decimal.transformer';

/**
 * A purchase order EWT issues to a vendor/freelancer (e.g. a translator
 * being paid for a single piece of work) — the inverse direction of a
 * Quotation/Invoice, which are issued BY EWT TO a client.
 *
 * Modelled with a single inline line item (description/quantity/unit/
 * unitPrice) rather than an items array like Quotation/Invoice, because
 * the approved Word template (see templates/purchase-order-template.docx)
 * has one merged-cell line item per PO by design — this mirrors a real
 * EWT purchase order exactly rather than forcing a generic items table
 * onto a one-line-item document.
 */
@Entity('purchase_orders')
export class PurchaseOrder {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ unique: true, length: 30 })
  poNumber: string;

  @Column({ type: 'enum', enum: PurchaseOrderStatus, default: PurchaseOrderStatus.DRAFT })
  status: PurchaseOrderStatus;

  // ---- Vendor (the payee — a freelancer/supplier, not a portal account) ----
  @Column({ type: 'varchar', length: 150 })
  vendorName: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  vendorEmail: string | null;

  @Column({ type: 'varchar', length: 30, nullable: true })
  vendorPhone: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  vendorAddress: string | null;

  // ---- Sender (EWT) — snapshotted at creation time, same convention as
  // Quotation/Invoice senderName/senderAddress/etc ----
  @Column({ type: 'varchar', length: 150 })
  senderName: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  senderAddress: string | null;

  // The template prints city/region/country as a single combined line
  // (e.g. "CHICHIRI, BLANTYRE 3 MALAWI") rather than separate fields.
  @Column({ type: 'varchar', length: 150, nullable: true })
  senderCityLine: string | null;

  @Column({ type: 'varchar', length: 30, nullable: true })
  senderPhone: string | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  senderEmail: string | null;

  // ---- Delivery details box — where the *deliverable* should be sent,
  // which for EWT purchase orders is typically EWT's own address, not
  // the vendor's (see uploaded sample template) ----
  @Column({ type: 'varchar', length: 255, nullable: true })
  deliveryAddressLine1: string | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  deliveryCountry: string | null;

  // ---- Who created it — must be ADMIN or TRANSLATOR ----
  @ManyToOne(() => User)
  @JoinColumn({ name: 'created_by' })
  createdByUser: User;

  @Column({ name: 'created_by' })
  createdBy: number;

  @Column({ type: 'date' })
  orderDate: Date;

  @Column({ type: 'date' })
  deliveryDate: Date;

  // Date used in the "invoice us by ..." instruction sentence.
  @Column({ type: 'date', nullable: true })
  invoiceByDate: Date | null;

  // Free-text fallback for the payment-scheduling sentence, e.g.
  // "Between the 1st and 9th of the following month, or earlier."
  @Column({ type: 'text', nullable: true })
  paymentScheduleNote: string | null;

  // ---- The single line item ----
  @Column({ type: 'text' })
  description: string;

  @Column('decimal', { precision: 10, scale: 2, transformer: new DecimalTransformer() })
  quantity: number;

  // e.g. "HOURS", "WORDS", "PAGES" — interpolated into the table's
  // "Quantity (HOURS)" column header on the Word document.
  @Column({ type: 'varchar', length: 20, default: 'HOURS' })
  unit: string;

  @Column('decimal', { precision: 12, scale: 2, transformer: new DecimalTransformer() })
  unitPrice: number;

  @Column({ type: 'varchar', length: 10, default: 'MWK' })
  currency: string;

  // subTotal = quantity * unitPrice (computed server-side on save)
  @Column('decimal', { precision: 12, scale: 2, default: 0, transformer: new DecimalTransformer() })
  subTotal: number;

  // Withholding tax is informational only on this document — EWT pays it
  // directly to MRA rather than deducting it from the vendor, which is why
  // the template shows a percentage next to a literal note ("Paid by ETS")
  // rather than a computed amount. totalDue therefore equals subTotal
  // unless withholdingTaxDeducted is explicitly set.
  @Column('decimal', {
    precision: 5,
    scale: 2,
    nullable: true,
    default: 20,
    transformer: new DecimalTransformer(),
  })
  withholdingTaxPercent: number | null;

  @Column({ type: 'varchar', length: 50, default: 'Paid by ETS' })
  withholdingTaxNote: string;

  @Column({ type: 'boolean', default: false })
  withholdingTaxDeducted: boolean;

  @Column('decimal', { precision: 12, scale: 2, default: 0, transformer: new DecimalTransformer() })
  totalDue: number;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
