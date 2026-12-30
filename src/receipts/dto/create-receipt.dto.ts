import {
  IsString, IsOptional, IsNumber, IsArray, ValidateNested,
  ArrayMinSize, MaxLength, Min, Max, IsEnum,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { CreateReceiptItemDto } from './create-receipt-item.dto';

export class CreateReceiptDto {
  // ── Client ─────────────────────────────────────────────────────────────────
  @ApiProperty({ example: 'CHIMWEMWE SIMWAKA' })
  @IsString()
  @MaxLength(150)
  billedTo: string;

  @ApiPropertyOptional({ example: 'Civil Society Network on Climate Change, Plot No. 49...' })
  @IsOptional()
  @IsString()
  billedToAddress?: string;

  // ── Source invoice (optional) ──────────────────────────────────────────────
  @ApiPropertyOptional({ description: 'ID of the invoice this receipt is issued against' })
  @IsOptional()
  @IsNumber()
  invoiceId?: number;

  @ApiPropertyOptional({ example: 'FOR INVOICE #250326' })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  invoiceReference?: string;

  // ── Event dates ────────────────────────────────────────────────────────────
  @ApiPropertyOptional({ example: '27 APRIL 2026' })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  arriveDate?: string;

  @ApiPropertyOptional({ example: '27 APRIL 2026' })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  departDate?: string;

  // ── Payment ────────────────────────────────────────────────────────────────
  @ApiPropertyOptional({ example: 'Bank Transfer' })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  paymentMethod?: string;

  @ApiPropertyOptional({ example: 'CISONECC 2611712047550000' })
  @IsOptional()
  @IsString()
  @MaxLength(150)
  transactionId?: string;

  // ── Financials ─────────────────────────────────────────────────────────────
  @ApiPropertyOptional({ default: 'MWK' })
  @IsOptional()
  @IsString()
  @MaxLength(10)
  currency?: string;

  @ApiProperty({ example: 2080000, description: 'Amount actually received from the client' })
  @IsNumber()
  @Min(0)
  amountReceived: number;

  @ApiPropertyOptional({ example: 0, default: 0, description: 'Discount amount (not percentage)' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  discount?: number;

  @ApiPropertyOptional({ example: 20, default: 20 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  taxPercent?: number;

  // ── Sign-off ───────────────────────────────────────────────────────────────
  @ApiPropertyOptional({ example: 'GOLDEN MHURA' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  preparedByName?: string;

  @ApiPropertyOptional({ example: 'MANAGER' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  preparedByTitle?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  notes?: string;

  // ── Line items ─────────────────────────────────────────────────────────────
  @ApiProperty({ type: [CreateReceiptItemDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => CreateReceiptItemDto)
  items: CreateReceiptItemDto[];
}
