import { ApiProperty } from '@nestjs/swagger';

export class FinancialsDto {
  @ApiProperty()
  totalRevenue: number;

  @ApiProperty()
  paidRevenue: number;

  @ApiProperty()
  outstandingRevenue: number;

  @ApiProperty()
  totalPurchaseOrderValue: number;

  @ApiProperty()
  averageInvoiceValue: number;

  @ApiProperty()
  conversionRate: number;

  @ApiProperty()
  sentToPaidRate: number;
}
