import { ApiProperty } from '@nestjs/swagger';

export class UserCountsDto {
  @ApiProperty()
  total: number;

  @ApiProperty()
  active: number;

  @ApiProperty()
  translators: number;

  @ApiProperty()
  customers: number;

  @ApiProperty()
  admins: number;
}
