import { ApiProperty } from '@nestjs/swagger';

export class ProjectTypeDto {
  @ApiProperty()
  type: string;

  @ApiProperty()
  count: number;

  @ApiProperty()
  revenue: number;
}
