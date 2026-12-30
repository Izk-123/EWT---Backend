import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
} from 'typeorm';
import { User } from '../../users/user.entity';
import { QuotationItem } from './quotation-item.entity';
import { QuotationStatus } from '../enums/quotation-status.enum';
import { QuotationType } from '../enums/quotation-type.enum';
import { DecimalTransformer } from '../../common/transformers/decimal.transformer';

@Entity('quotations')
export class Quotation {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ unique: true, length: 30 })
  quotationNumber: string;

  @Column({ type: 'enum', enum: QuotationStatus, default: QuotationStatus.DRAFT })
  status: QuotationStatus;

  // Which branded Word template to use for /docx download
  @Column({
    type: 'enum',
    enum: QuotationType,
    default: QuotationType.GENERAL,
  })
  quoteType: QuotationType;

  // Malawi Revenue Authority Tax ID shown in the Word template header
  @Column({ type: 'varchar', length: 50, nullable: true })
  taxId: string | null;

  // Delivery deadline (separate from validUntil — the date shown in the
  // "Delivery: 31 Oct 25" line, not the expiry date of the quote itself)
  @Column({ type: 'date', nullable: true, name: 'delivery_date' })
  deliveryDate: string | null;

  // Free-text note shown in parentheses next to deliveryDate, e.g. "two weeks"
  @Column({ type: 'varchar', length: 100, nullable: true, name: 'delivery_note' })
  deliveryNote: string | null;

  // ---- Sender (the agency) — snapshotted at creation time so historical
  // quotations stay accurate even if company details change later ----
  @Column({ type: 'varchar', length: 150 })
  senderName: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  senderAddress: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  senderCity: string;

  @Column({ type: 'varchar', length: 30, nullable: true })
  senderPostcode: string;

  @Column({ type: 'varchar', length: 30, nullable: true })
  senderPhone: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  senderEmail: string;

  // ---- Recipient (client). Optionally linked to a registered CUSTOMER
  // account; always has a text snapshot so walk-in / one-off clients work
  // even without a portal account ----
  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'client_user_id' })
  clientUser: User | null;

  @Column({ name: 'client_user_id', type: 'int', nullable: true })
  clientUserId: number | null;

  @Column({ type: 'varchar', length: 150 })
  clientName: string;

  @Column({ type: 'varchar', length: 150, nullable: true })
  clientCompany: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  clientEmail: string;

  @Column({ type: 'varchar', length: 30, nullable: true })
  clientPhone: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  clientAddress: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  clientCity: string;

  @Column({ type: 'varchar', length: 30, nullable: true })
  clientPostcode: string;

  @Column({ type: 'varchar', length: 50, nullable: true })
  clientReference: string;

  // ---- Who created it — must be ADMIN or TRANSLATOR ----
  @ManyToOne(() => User)
  @JoinColumn({ name: 'created_by' })
  createdByUser: User;

  @Column({ name: 'created_by' })
  createdBy: number;

  @Column({ type: 'date' })
  issueDate: Date;

  @Column({ type: 'date' })
  validUntil: Date;

  @OneToMany(() => QuotationItem, (item) => item.quotation, {
    cascade: true,
    eager: true,
  })
  items: QuotationItem[];

  @Column('decimal', { precision: 12, scale: 2, default: 0, transformer: new DecimalTransformer() })
  subTotal: number;

  @Column('decimal', { precision: 12, scale: 2, default: 0, transformer: new DecimalTransformer() })
  totalVat: number;

  @Column('decimal', { precision: 12, scale: 2, default: 0, transformer: new DecimalTransformer() })
  totalDue: number;

  @Column({ type: 'varchar', length: 10, default: 'USD' })
  currency: string;

  @Column({ type: 'text', nullable: true })
  notes: string;

  @Column({ type: 'text', nullable: true })
  termsAndConditions: string;

  // Set once this quotation has been turned into an invoice
  @Column({ name: 'converted_invoice_id', type: 'int', nullable: true })
  convertedInvoiceId: number | null;

  // ---- Language pair (translation & interpretation quotes) ----
  @Column({ type: 'varchar', length: 100, nullable: true, name: 'source_language' })
  sourceLanguage: string | null;

  @Column({ type: 'varchar', length: 100, nullable: true, name: 'target_language' })
  targetLanguage: string | null;

  // ---- Project scope row (the large descriptive row at the top of the
  //    cost table in translation/interpretation templates) ----
  @Column({ type: 'text', nullable: true, name: 'project_description' })
  projectDescription: string | null;

  // e.g. "97 pages"
  @Column({ type: 'varchar', length: 50, nullable: true, name: 'project_unit' })
  projectUnit: string | null;

  // e.g. "20,000 words" — shown in the scope row AND the TOTALS row
  @Column({ type: 'varchar', length: 50, nullable: true, name: 'project_quantity' })
  projectQuantity: string | null;

  // Number of target languages, usually "1"
  @Column({ type: 'varchar', length: 20, nullable: true, name: 'project_languages', default: '1' })
  projectLanguages: string | null;

  // Mirrors projectQuantity in the TOTALS row of the Word table; set to
  // projectQuantity automatically if not supplied
  @Column({ type: 'varchar', length: 50, nullable: true, name: 'total_quantity' })
  totalQuantity: string | null;

  // Withholding tax percentage applied to subTotal (20% for ETS Malawi).
  // The tax *amount* is stored in the existing `totalVat` column so no
  // extra column is needed there.
  @Column('decimal', {
    precision: 5,
    scale: 2,
    nullable: true,
    default: 20,
    name: 'withholding_tax_percent',
    transformer: new DecimalTransformer(),
  })
  withholdingTaxPercent: number | null;

  // ---- Sign-off block (page 2 of the Word template) ----
  @Column({ type: 'varchar', length: 100, nullable: true, name: 'prepared_by_name' })
  preparedByName: string | null;

  @Column({ type: 'varchar', length: 100, nullable: true, name: 'prepared_by_title' })
  preparedByTitle: string | null;

  // "Within 30 days" — the payment period shown before the payment detail text
  @Column({ type: 'varchar', length: 100, nullable: true, name: 'payment_days' })
  paymentDays: string | null;

  // Note: paymentDetails maps to the existing `termsAndConditions` column.
  // No new column needed — just use q.termsAndConditions in the renderer.

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}