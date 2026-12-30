import { ApiProperty } from '@nestjs/swagger';

export class AnnouncementCountsDto {
  @ApiProperty()
  total: number;

  @ApiProperty()
  published: number;

  @ApiProperty()
  draft: number;

  @ApiProperty()
  archived: number;
}
