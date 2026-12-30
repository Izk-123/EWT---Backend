import { ValueTransformer } from 'typeorm';

/**
 * Stores numbers as SQL DECIMAL but returns real JS numbers instead of the
 * strings TypeORM and the database driver give you back by default. Keeps money math sane.
 */
export class DecimalTransformer implements ValueTransformer {
  to(data?: number | null): number | null {
    return data === undefined ? null : data;
  }

  from(data?: string | number | null): number | null {
    if (data === undefined || data === null) return null;
    return typeof data === 'number' ? data : parseFloat(data);
  }
}
