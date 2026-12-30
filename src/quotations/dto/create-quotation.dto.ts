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
  IsEnum,
  IsNumber,
  Min,
  Max,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { CreateQuotationItemDto } from './create-quotation-item.dto';
import { QuotationType } from '../enums/quotation-type.enum';

export class CreateQuotationDto {
  @ApiPropertyOptional({ description: 'Link this quotation to an existing CUSTOMER account' })
  @IsOptional()
  @IsInt()
  clientUserId?: number;

  @ApiProperty({ example: 'Jane Banda' })
  @IsString()
  @MaxLength(150)
  clientName: string;

  @ApiPropertyOptional({ example: 'Banda Publishing Ltd' })
  @IsOptional()
  @IsString()
  @MaxLength(150)
  clientCompany?: string;

  @ApiPropertyOptional({ example: 'jane@bandapublishing.com' })
  @IsOptional()
  @IsEmail()
  clientEmail?: string;

  @ApiPropertyOptional({ example: '+265888000000' })
  @IsOptional()
  @IsString()
  @MaxLength(30)
  clientPhone?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(255)
  clientAddress?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(100)
  clientCity?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(30)
  clientPostcode?: string;

  @ApiPropertyOptional({ example: 'PO-2026-114', description: "The client's own internal reference" })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  clientReference?: string;

  @ApiProperty({ example: '2026-07-21', description: 'Date this quotation expires' })
  @IsDateString()
  validUntil: string;

  @ApiPropertyOptional({ example: 'USD' })
  @IsOptional()
  @IsString()
  @MaxLength(10)
  currency?: string;

  @ApiPropertyOptional({ description: "Maps to the invoice template's 'Additional information' field" })
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  termsAndConditions?: string;

  // Optional overrides for the issuing-business snapshot. If omitted, the
  // service falls back to COMPANY_* environment variables.
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(150) senderName?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(255) senderAddress?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(100) senderCity?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(30) senderPostcode?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(30) senderPhone?: string;
  @ApiPropertyOptional() @IsOptional() @IsEmail() senderEmail?: string;

  @ApiPropertyOptional({ enum: QuotationType, default: QuotationType.GENERAL })
  @IsOptional()
  @IsEnum(QuotationType)
  quoteType?: QuotationType;

  @ApiPropertyOptional({ example: '70171039', description: 'MRA Tax ID shown in the Word template header' })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  taxId?: string;

  @ApiPropertyOptional({ example: '2025-10-31', description: 'Delivery deadline (shown in the Word template, separate from validUntil)' })
  @IsOptional()
  @IsDateString()
  deliveryDate?: string;

  @ApiPropertyOptional({ example: 'two weeks', description: 'Shown in parentheses next to delivery date' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  deliveryNote?: string;

  @ApiPropertyOptional({ example: 'English' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  sourceLanguage?: string;

  @ApiPropertyOptional({ example: 'Chichewa (Malawi)' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  targetLanguage?: string;

  @ApiPropertyOptional({ description: 'Large project scope description shown in the first table row' })
  @IsOptional()
  @IsString()
  projectDescription?: string;

  @ApiPropertyOptional({ example: '97 pages' })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  projectUnit?: string;

  @ApiPropertyOptional({ example: '20,000 words' })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  projectQuantity?: string;

  @ApiPropertyOptional({ example: '1', default: '1' })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  projectLanguages?: string;

  @ApiPropertyOptional({ example: 20, description: 'Withholding tax % applied to sub-total (default 20 for MWK)' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  withholdingTaxPercent?: number;

  @ApiPropertyOptional({ example: 'Golden Mhura' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  preparedByName?: string;

  @ApiPropertyOptional({ example: 'Projects Manager' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  preparedByTitle?: string;

  @ApiPropertyOptional({ example: 'Within 30 days' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  paymentDays?: string;

  @ApiProperty({ type: [CreateQuotationItemDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => CreateQuotationItemDto)
  items: CreateQuotationItemDto[];
}