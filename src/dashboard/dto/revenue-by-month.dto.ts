import { ApiProperty } from '@nestjs/swagger';

export class RevenueByMonthDto {
  @ApiProperty()
  month: Date;

  @ApiProperty()
  revenue: number;

  @ApiProperty()
  count: number;
}
