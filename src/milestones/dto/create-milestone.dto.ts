import { IsString, IsOptional, IsInt, Min, IsBoolean, IsIn } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';

export class CreateMilestoneDto {
  @ApiProperty({ example: '01' })
  @IsString()
  index: string;

  @ApiProperty({ example: 'Medical & Pharmaceutical' })
  @IsString()
  tag: string;

  @ApiProperty({ example: 'Bridging the Language Gap in Healthcare' })
  @IsString()
  title: string;

  @ApiProperty({ example: 'Medical documents carried life-critical terminology...' })
  @IsString()
  challenge: string;

  @ApiProperty({ example: 'We assembled a specialist team...' })
  @IsString()
  solution: string;

  @ApiProperty({ example: 'Partner hospitals reported a measurable drop...' })
  @IsString()
  impact: string;

  @ApiPropertyOptional({ example: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Transform(({ value }) => parseInt(value, 10))
  displayOrder?: number;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  active?: boolean;
}
