import { ApiProperty } from '@nestjs/swagger';

export class RecentItemsDto {
  @ApiProperty()
  invoices: any[];

  @ApiProperty()
  quotations: any[];
}
