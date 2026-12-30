import {
  Entity, Column, PrimaryGeneratedColumn, ManyToOne, JoinColumn,
} from 'typeorm';
import { Receipt } from './receipt.entity';
import { DecimalTransformer } from '../../common/transformers/decimal.transformer';

@Entity('receipt_items')
export class ReceiptItem {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => Receipt, (r) => r.items, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'receipt_id' })
  receipt: Receipt;

  @Column({ name: 'receipt_id' })
  receiptId: number;

  @Column({ type: 'int', default: 0, name: 'sort_order' })
  sortOrder: number;

  @Column({ length: 255 })
  description: string;

  @Column('decimal', { precision: 10, scale: 2, transformer: new DecimalTransformer() })
  quantity: number;

  @Column({ length: 20, default: 'unit' })
  unit: string;

  @Column('decimal', { precision: 12, scale: 2, transformer: new DecimalTransformer() })
  unitPrice: number;

  @Column('decimal', { precision: 12, scale: 2, default: 0, transformer: new DecimalTransformer() })
  lineTotal: number;
}
