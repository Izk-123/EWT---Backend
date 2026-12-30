import { Entity, Column, PrimaryGeneratedColumn, ManyToOne, JoinColumn } from 'typeorm';
import { Quotation } from './quotation.entity';
import { DecimalTransformer } from '../../common/transformers/decimal.transformer';

@Entity('quotation_items')
export class QuotationItem {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => Quotation, (quotation) => quotation.items, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'quotation_id' })
  quotation: Quotation;

  @Column({ name: 'quotation_id' })
  quotationId: number;

  @Column({ type: 'int', default: 0 })
  sortOrder: number;

  @Column({ length: 255 })
  description: string;

  @Column('decimal', { precision: 10, scale: 2, transformer: new DecimalTransformer() })
  quantity: number;

  @Column({ length: 20, default: 'unit' })
  unit: string;

  // Free-text rate label shown in the Word "Cost per Hour/Word/Page" column,
  // e.g. "200 mwk/word" or "50,000 mwk/page". Optional — if not set, the
  // document service falls back to "<unitPrice> <currency>/unit".
  @Column({ type: 'varchar', length: 50, nullable: true, name: 'rate_display' })
  rateDisplay: string | null;

  @Column('decimal', { precision: 12, scale: 2, transformer: new DecimalTransformer() })
  unitPrice: number;

  @Column('decimal', { precision: 5, scale: 2, default: 0, transformer: new DecimalTransformer() })
  vatPercent: number;

  @Column('decimal', { precision: 12, scale: 2, default: 0, transformer: new DecimalTransformer() })
  vatAmount: number;

  @Column('decimal', { precision: 12, scale: 2, default: 0, transformer: new DecimalTransformer() })
  lineTotal: number;
}