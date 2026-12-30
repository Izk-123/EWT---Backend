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
import { InvoiceItem } from './invoice-item.entity';
import { InvoiceStatus } from '../enums/invoice-status.enum';
import { DecimalTransformer } from '../../common/transformers/decimal.transformer';

@Entity('invoices')
export class Invoice {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ unique: true, length: 30 })
  invoiceNumber: string;

  @Column({ type: 'enum', enum: InvoiceStatus, default: InvoiceStatus.DRAFT })
  status: InvoiceStatus;

  // Set when this invoice was generated from an accepted quotation
  @Column({ name: 'source_quotation_id', type: 'int', nullable: true })
  sourceQuotationId: number | null;

  // ---- Sender snapshot ----
  @Column({ length: 150 })
  senderName: string;

  @Column({ length: 255, nullable: true })
  senderAddress: string;

  @Column({ length: 100, nullable: true })
  senderCity: string;

  @Column({ length: 30, nullable: true })
  senderPostcode: string;

  @Column({ length: 30, nullable: true })
  senderPhone: string;

  @Column({ length: 100, nullable: true })
  senderEmail: string;

  // ---- Recipient ----
  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'client_user_id' })
  clientUser: User | null;

  @Column({ name: 'client_user_id', type: 'int', nullable: true })
  clientUserId: number | null;

  @Column({ length: 150 })
  clientName: string;

  @Column({ length: 150, nullable: true })
  clientCompany: string;

  @Column({ length: 100, nullable: true })
  clientEmail: string;

  @Column({ length: 30, nullable: true })
  clientPhone: string;

  @Column({ length: 255, nullable: true })
  clientAddress: string;

  @Column({ length: 100, nullable: true })
  clientCity: string;

  @Column({ length: 30, nullable: true })
  clientPostcode: string;

  @Column({ length: 50, nullable: true })
  clientReference: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'created_by' })
  createdByUser: User;

  @Column({ name: 'created_by' })
  createdBy: number;

  @Column({ type: 'date' })
  issueDate: Date;

  @Column({ type: 'date' })
  dueDate: Date;

  @OneToMany(() => InvoiceItem, (item) => item.invoice, { cascade: true, eager: true })
  items: InvoiceItem[];

  @Column('decimal', { precision: 12, scale: 2, default: 0, transformer: new DecimalTransformer() })
  subTotal: number;

  @Column('decimal', { precision: 12, scale: 2, default: 0, transformer: new DecimalTransformer() })
  totalVat: number;

  @Column('decimal', { precision: 12, scale: 2, default: 0, transformer: new DecimalTransformer() })
  totalDue: number;

  @Column('decimal', { precision: 12, scale: 2, default: 0, transformer: new DecimalTransformer() })
  amountPaid: number;

  @Column({ length: 10, default: 'USD' })
  currency: string;

  @Column({ type: 'text', nullable: true })
  notes: string;

  // ---- Payment details ----
  @Column({ length: 100, nullable: true })
  bankName: string;

  @Column({ length: 30, nullable: true })
  bankSortCode: string;

  @Column({ length: 30, nullable: true })
  bankAccountNumber: string;

  @Column({ length: 100, nullable: true })
  bankAccountName: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  /** Not persisted — convenience for API consumers. */
  get balanceDue(): number {
    return Math.round((this.totalDue - this.amountPaid + Number.EPSILON) * 100) / 100;
  }
}
