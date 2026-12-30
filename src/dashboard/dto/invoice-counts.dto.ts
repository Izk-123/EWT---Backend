import { ApiProperty } from '@nestjs/swagger';

export class InvoiceCountsDto {
  @ApiProperty()
  total: number;

  @ApiProperty()
  draft: number;

  @ApiProperty()
  sent: number;

  @ApiProperty()
  paid: number;

  @ApiProperty()
  overdue: number;

  @ApiProperty()
  partiallyPaid: number;
}
