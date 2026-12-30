import { ApiProperty } from '@nestjs/swagger';

export class ArticleCountsDto {
  @ApiProperty()
  total: number;

  @ApiProperty()
  published: number;

  @ApiProperty()
  draft: number;
}
