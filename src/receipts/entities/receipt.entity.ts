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
import { ReceiptItem } from './receipt-item.entity';
import { ReceiptStatus } from '../enums/receipt-status.enum';
import { DecimalTransformer } from '../../common/transformers/decimal.transformer';

@Entity('receipts')
export class Receipt {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({
    type: 'varchar',
    length: 30,
    unique: true,
    name: 'receipt_number',
  })
  receiptNumber: string;

  @Column({
    type: 'enum',
    enum: ReceiptStatus,
    default: ReceiptStatus.DRAFT,
  })
  status: ReceiptStatus;

  @Column({
    type: 'int',
    nullable: true,
    name: 'invoice_id',
  })
  invoiceId: number | null;

  @Column({
    type: 'varchar',
    length: 80,
    nullable: true,
    name: 'invoice_reference',
  })
  invoiceReference: string | null;

  @Column({
    type: 'varchar',
    length: 150,
    name: 'billed_to',
  })
  billedTo: string;

  @Column({
    type: 'text',
    nullable: true,
    name: 'billed_to_address',
  })
  billedToAddress: string | null;

  @Column({
    type: 'varchar',
    length: 50,
    nullable: true,
    name: 'arrive_date',
  })
  arriveDate: string | null;

  @Column({
    type: 'varchar',
    length: 50,
    nullable: true,
    name: 'depart_date',
  })
  departDate: string | null;

  @Column({
    type: 'varchar',
    length: 80,
    nullable: true,
    name: 'payment_method',
  })
  paymentMethod: string | null;

  @Column({
    type: 'varchar',
    length: 150,
    nullable: true,
    name: 'transaction_id',
  })
  transactionId: string | null;

  @Column({
    type: 'varchar',
    length: 10,
    default: 'MWK',
  })
  currency: string;

  @Column({
    type: 'decimal',
    precision: 14,
    scale: 2,
    default: 0,
    name: 'amount_received',
    transformer: new DecimalTransformer(),
  })
  amountReceived: number;

  @Column({
    type: 'decimal',
    precision: 14,
    scale: 2,
    default: 0,
    transformer: new DecimalTransformer(),
  })
  discount: number;

  @Column({
    type: 'decimal',
    precision: 5,
    scale: 2,
    default: 20,
    name: 'tax_percent',
    transformer: new DecimalTransformer(),
  })
  taxPercent: number;

  @Column({
    type: 'decimal',
    precision: 14,
    scale: 2,
    default: 0,
    name: 'tax_amount',
    transformer: new DecimalTransformer(),
  })
  taxAmount: number;

  @Column({
    type: 'decimal',
    precision: 14,
    scale: 2,
    default: 0,
    name: 'total_amount',
    transformer: new DecimalTransformer(),
  })
  totalAmount: number;

  @Column({
    type: 'varchar',
    length: 100,
    nullable: true,
    name: 'prepared_by_name',
  })
  preparedByName: string | null;

  @Column({
    type: 'varchar',
    length: 100,
    nullable: true,
    name: 'prepared_by_title',
  })
  preparedByTitle: string | null;

  @Column({
    type: 'text',
    nullable: true,
  })
  notes: string | null;

  @OneToMany(() => ReceiptItem, (item) => item.receipt, {
    cascade: true,
    eager: true,
  })
  items: ReceiptItem[];

  @ManyToOne(() => User, {
    nullable: true,
    onDelete: 'SET NULL',
  })
  @JoinColumn({ name: 'created_by' })
  createdByUser: User;

  @Column({
    type: 'int',
    nullable: true,
    name: 'created_by',
  })
  createdBy: number | null;

  @CreateDateColumn({
    name: 'created_at',
  })
  createdAt: Date;

  @UpdateDateColumn({
    name: 'updated_at',
  })
  updatedAt: Date;
}