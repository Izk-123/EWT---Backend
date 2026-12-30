import { IsDateString, IsOptional, IsString, MaxLength } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateInvoiceFromQuotationDto {
  @ApiProperty({ example: '2026-07-21', description: 'Payment due date for the generated invoice' })
  @IsDateString()
  dueDate: string;

  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(100) bankName?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(30) bankSortCode?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(30) bankAccountNumber?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(100) bankAccountName?: string;

  @ApiPropertyOptional({ description: 'Override the notes carried over from the quotation' })
  @IsOptional()
  @IsString()
  notes?: string;
}
