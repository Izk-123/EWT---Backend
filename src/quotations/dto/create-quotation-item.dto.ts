import { IsString, IsNumber, IsOptional, Min, Max, MaxLength } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateQuotationItemDto {
  @ApiProperty({ example: 'Document translation (English to French)' })
  @IsString()
  @MaxLength(255)
  description: string;

  @ApiProperty({ example: 1200 })
  @IsNumber()
  @Min(0.01)
  quantity: number;

  @ApiPropertyOptional({ example: 'word', description: "Unit of measure, e.g. 'word', 'page', 'hr'" })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  unit?: string;

  @ApiPropertyOptional({ example: '200 mwk/word', description: 'Free-text rate label shown in the Word cost table' })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  rateDisplay?: string;

  @ApiProperty({ example: 0.08, description: 'Price per unit' })
  @IsNumber()
  @Min(0)
  unitPrice: number;

  @ApiPropertyOptional({ example: 16.5, description: 'VAT percentage applied to this line, default 0' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  vatPercent?: number;
}