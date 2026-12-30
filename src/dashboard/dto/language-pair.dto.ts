import { ApiProperty } from '@nestjs/swagger';

export class LanguagePairDto {
  @ApiProperty()
  source: string;

  @ApiProperty()
  target: string;

  @ApiProperty()
  count: number;

  @ApiProperty()
  revenue: number;
}
