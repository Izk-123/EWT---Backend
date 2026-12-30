import { Entity, Column, PrimaryGeneratedColumn, ManyToOne, JoinColumn } from 'typeorm';
import { Invoice } from './invoice.entity';
import { DecimalTransformer } from '../../common/transformers/decimal.transformer';

@Entity('invoice_items')
export class InvoiceItem {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => Invoice, (invoice) => invoice.items, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'invoice_id' })
  invoice: Invoice;

  @Column({ name: 'invoice_id' })
  invoiceId: number;

  @Column({ type: 'int', default: 0 })
  sortOrder: number;

  @Column({ length: 255 })
  description: string;

  @Column('decimal', { precision: 10, scale: 2, transformer: new DecimalTransformer() })
  quantity: number;

  @Column({ length: 20, default: 'unit' })
  unit: string;

  @Column('decimal', { precision: 12, scale: 2, transformer: new DecimalTransformer() })
  unitPrice: number;

  @Column('decimal', { precision: 5, scale: 2, default: 0, transformer: new DecimalTransformer() })
  vatPercent: number;

  @Column('decimal', { precision: 12, scale: 2, default: 0, transformer: new DecimalTransformer() })
  vatAmount: number;

  @Column('decimal', { precision: 12, scale: 2, default: 0, transformer: new DecimalTransformer() })
  lineTotal: number;
}
