import { ApiProperty } from '@nestjs/swagger';
import { QuotationStatus } from '../enums/quotation-status.enum';

class QuotationItemResponseDto {
  @ApiProperty() id: number;
  @ApiProperty() description: string;
  @ApiProperty() quantity: number;
  @ApiProperty() unit: string;
  @ApiProperty() unitPrice: number;
  @ApiProperty() vatPercent: number;
  @ApiProperty() vatAmount: number;
  @ApiProperty() lineTotal: number;
}

export class QuotationResponseDto {
  @ApiProperty() id: number;
  @ApiProperty() quotationNumber: string;
  @ApiProperty({ enum: QuotationStatus }) status: QuotationStatus;

  @ApiProperty() senderName: string;
  @ApiProperty({ required: false }) senderAddress?: string;

  @ApiProperty() clientName: string;
  @ApiProperty({ required: false }) clientCompany?: string;
  @ApiProperty({ required: false }) clientEmail?: string;
  @ApiProperty({ required: false }) clientReference?: string;

  @ApiProperty() issueDate: Date;
  @ApiProperty() validUntil: Date;

  @ApiProperty({ type: [QuotationItemResponseDto] }) items: QuotationItemResponseDto[];

  @ApiProperty() subTotal: number;
  @ApiProperty() totalVat: number;
  @ApiProperty() totalDue: number;
  @ApiProperty() currency: string;

  @ApiProperty({ required: false }) notes?: string;
  @ApiProperty({ required: false }) convertedInvoiceId?: number;

  @ApiProperty() createdAt: Date;
  @ApiProperty() updatedAt: Date;
}
