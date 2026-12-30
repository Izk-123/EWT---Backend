import {
  IsString,
  IsOptional,
  IsEmail,
  IsDateString,
  IsNumber,
  IsBoolean,
  Min,
  MaxLength,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreatePurchaseOrderDto {
  // ---- Vendor (payee) ----
  @ApiProperty({ example: 'Cynthia Lichapa' })
  @IsString()
  @MaxLength(150)
  vendorName: string;

  @ApiPropertyOptional() @IsOptional() @IsEmail() vendorEmail?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(30) vendorPhone?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(255) vendorAddress?: string;

  // ---- Sender snapshot overrides (defaults to COMPANY_* env vars) ----
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(150) senderName?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(255) senderAddress?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(150) senderCityLine?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(30) senderPhone?: string;
  @ApiPropertyOptional() @IsOptional() @IsEmail() senderEmail?: string;

  // ---- Delivery details box ----
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(255) deliveryAddressLine1?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(100) deliveryCountry?: string;

  // ---- Dates ----
  @ApiProperty({ example: '2025-11-19' })
  @IsDateString()
  orderDate: string;

  @ApiProperty({ example: '2025-11-19' })
  @IsDateString()
  deliveryDate: string;

  @ApiPropertyOptional({ example: '2025-12-01' })
  @IsOptional()
  @IsDateString()
  invoiceByDate?: string;

  @ApiPropertyOptional({ example: 'Between the 1st and 9th of the following month, or earlier.' })
  @IsOptional()
  @IsString()
  paymentScheduleNote?: string;

  // ---- Line item ----
  @ApiProperty({ example: 'Final Checking of MH SRH Manual Oct 2025 ENGLISH into CHICHEWA' })
  @IsString()
  description: string;

  @ApiProperty({ example: 4 })
  @IsNumber()
  @Min(0)
  quantity: number;

  @ApiPropertyOptional({ example: 'HOURS' })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  unit?: string;

  @ApiProperty({ example: 25000 })
  @IsNumber()
  @Min(0)
  unitPrice: number;

  @ApiPropertyOptional({ example: 'MWK' })
  @IsOptional()
  @IsString()
  @MaxLength(10)
  currency?: string;

  @ApiPropertyOptional({ example: 20, description: 'Informational withholding tax %, shown next to withholdingTaxNote' })
  @IsOptional()
  @IsNumber()
  withholdingTaxPercent?: number;

  @ApiPropertyOptional({ example: 'Paid by ETS' })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  withholdingTaxNote?: string;

  @ApiPropertyOptional({
    default: false,
    description: 'If true, withholding tax is subtracted from totalDue instead of being informational only',
  })
  @IsOptional()
  @IsBoolean()
  withholdingTaxDeducted?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  notes?: string;
}
