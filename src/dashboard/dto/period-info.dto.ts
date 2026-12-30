import { ApiProperty } from '@nestjs/swagger';

export class PeriodInfoDto {
  @ApiProperty({ nullable: true })
  startDate: string | null;

  @ApiProperty({ nullable: true })
  endDate: string | null;

  @ApiProperty()
  label: string;
}
