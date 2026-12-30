import { ApiProperty } from '@nestjs/swagger';

export class QuotationCountsDto {
  @ApiProperty()
  total: number;

  @ApiProperty()
  draft: number;

  @ApiProperty()
  sent: number;

  @ApiProperty()
  accepted: number;

  @ApiProperty()
  rejected: number;

  @ApiProperty()
  expired: number;

  @ApiProperty()
  converted: number;
}
