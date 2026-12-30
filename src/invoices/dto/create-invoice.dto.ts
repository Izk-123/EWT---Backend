import {
  IsString,
  IsOptional,
  IsEmail,
  IsInt,
  IsDateString,
  IsArray,
  ValidateNested,
  ArrayMinSize,
  MaxLength,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { CreateInvoiceItemDto } from './create-invoice-item.dto';

export class CreateInvoiceDto {
  @ApiPropertyOptional({ description: 'Link this invoice to an existing CUSTOMER account' })
  @IsOptional()
  @IsInt()
  clientUserId?: number;

  @ApiProperty({ example: 'Jane Banda' })
  @IsString()
  @MaxLength(150)
  clientName: string;

  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(150) clientCompany?: string;
  @ApiPropertyOptional() @IsOptional() @IsEmail() clientEmail?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(30) clientPhone?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(255) clientAddress?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(100) clientCity?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(30) clientPostcode?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(50) clientReference?: string;

  @ApiProperty({ example: '2026-07-21' })
  @IsDateString()
  dueDate: string;

  @ApiPropertyOptional({ example: 'USD' })
  @IsOptional()
  @IsString()
  @MaxLength(10)
  currency?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  notes?: string;

  // Sender snapshot overrides (defaults to COMPANY_* env vars)
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(150) senderName?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(255) senderAddress?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(100) senderCity?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(30) senderPostcode?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(30) senderPhone?: string;
  @ApiPropertyOptional() @IsOptional() @IsEmail() senderEmail?: string;

  // Payment / bank details (defaults to BANK_* env vars if omitted)
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(100) bankName?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(30) bankSortCode?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(30) bankAccountNumber?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(100) bankAccountName?: string;

  @ApiProperty({ type: [CreateInvoiceItemDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => CreateInvoiceItemDto)
  items: CreateInvoiceItemDto[];
}
