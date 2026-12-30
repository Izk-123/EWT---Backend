import { IsString, IsNumber, IsOptional, Min, MaxLength } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateReceiptItemDto {
  @ApiProperty({ example: 'Simultaneous Interpretation into French' })
  @IsString()
  @MaxLength(255)
  description: string;

  @ApiProperty({ example: 4 })
  @IsNumber()
  @Min(0)
  quantity: number;

  @ApiPropertyOptional({ example: 'session' })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  unit?: string;

  @ApiProperty({ example: 600000 })
  @IsNumber()
  @Min(0)
  unitPrice: number;
}
