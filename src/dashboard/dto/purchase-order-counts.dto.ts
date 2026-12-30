import { ApiProperty } from '@nestjs/swagger';

export class PurchaseOrderCountsDto {
  @ApiProperty()
  total: number;

  @ApiProperty()
  draft: number;

  @ApiProperty()
  sent: number;

  @ApiProperty()
  fulfilled: number;

  @ApiProperty()
  cancelled: number;
}
