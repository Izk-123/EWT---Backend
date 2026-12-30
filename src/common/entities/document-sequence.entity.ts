import { Entity, Column, PrimaryGeneratedColumn, Unique } from 'typeorm';

/**
 * Backs sequential, human-readable document numbers (QUO-2026-00001,
 * INV-2026-00001, ...). One row per prefix+year. Incremented inside a
 * pessimistic-locked transaction so two simultaneous "create" requests can
 * never collide on the same number.
 */
@Entity('document_sequences')
@Unique(['prefix', 'year'])
export class DocumentSequence {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 10 })
  prefix: string;

  @Column()
  year: number;

  @Column({ default: 0 })
  lastNumber: number;
}
