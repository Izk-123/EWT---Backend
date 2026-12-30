import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { DocumentSequence } from '../entities/document-sequence.entity';

@Injectable()
export class NumberingService {
  constructor(private readonly dataSource: DataSource) {}

  /**
   * Generates the next number for a given prefix, e.g. generate('QUO')
   * -> "QUO-2026-00001", generate('INV') -> "INV-2026-00001".
   * Resets per calendar year. Safe under concurrent requests.
   */
  async generate(prefix: string, padLength = 5): Promise<string> {
    const year = new Date().getFullYear();

    return this.dataSource.transaction(async (manager) => {
      let sequence = await manager.findOne(DocumentSequence, {
        where: { prefix, year },
        lock: { mode: 'pessimistic_write' },
      });

      if (!sequence) {
        sequence = manager.create(DocumentSequence, { prefix, year, lastNumber: 0 });
      }

      sequence.lastNumber += 1;
      await manager.save(sequence);

      const padded = String(sequence.lastNumber).padStart(padLength, '0');
      return `${prefix}-${year}-${padded}`;
    });
  }
}
