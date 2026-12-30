/**
 * Shared line-item math used by both Quotations and Invoices so the two
 * resources can never drift out of sync on how totals are calculated.
 */

export interface LineItemInput {
  description: string;
  quantity: number;
  unit?: string;
  unitPrice: number;
  vatPercent?: number;
}

export interface ComputedLineItem {
  description: string;
  quantity: number;
  unit: string;
  unitPrice: number;
  vatPercent: number;
  vatAmount: number;
  lineTotal: number;
}

export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function computeLineItems(items: LineItemInput[]): ComputedLineItem[] {
  return items.map((dto) => {
    const vatPercent = dto.vatPercent ?? 0;
    const lineSubtotal = round2(dto.quantity * dto.unitPrice);
    const vatAmount = round2((lineSubtotal * vatPercent) / 100);
    return {
      description: dto.description,
      quantity: dto.quantity,
      unit: dto.unit?.trim() || 'unit',
      unitPrice: dto.unitPrice,
      vatPercent,
      vatAmount,
      lineTotal: round2(lineSubtotal + vatAmount),
    };
  });
}

export function computeTotals(
  items: { quantity: number; unitPrice: number; vatAmount: number }[],
): { subTotal: number; totalVat: number; totalDue: number } {
  const subTotal = round2(items.reduce((sum, i) => sum + i.quantity * i.unitPrice, 0));
  const totalVat = round2(items.reduce((sum, i) => sum + i.vatAmount, 0));
  const totalDue = round2(subTotal + totalVat);
  return { subTotal, totalVat, totalDue };
}
