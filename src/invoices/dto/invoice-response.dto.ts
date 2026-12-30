import { ApiProperty } from '@nestjs/swagger';
import { InvoiceStatus } from '../enums/invoice-status.enum';

class InvoiceItemResponseDto {
  @ApiProperty() id: number;
  @ApiProperty() description: string;
  @ApiProperty() quantity: number;
  @ApiProperty() unit: string;
  @ApiProperty() unitPrice: number;
  @ApiProperty() vatPercent: number;
  @ApiProperty() vatAmount: number;
  @ApiProperty() lineTotal: number;
}

export class InvoiceResponseDto {
  @ApiProperty() id: number;
  @ApiProperty() invoiceNumber: string;
  @ApiProperty({ enum: InvoiceStatus }) status: InvoiceStatus;
  @ApiProperty({ required: false }) sourceQuotationId?: number;

  @ApiProperty() senderName: string;
  @ApiProperty() clientName: string;
  @ApiProperty({ required: false }) clientCompany?: string;

  @ApiProperty() issueDate: Date;
  @ApiProperty() dueDate: Date;

  @ApiProperty({ type: [InvoiceItemResponseDto] }) items: InvoiceItemResponseDto[];

  @ApiProperty() subTotal: number;
  @ApiProperty() totalVat: number;
  @ApiProperty() totalDue: number;
  @ApiProperty() amountPaid: number;
  @ApiProperty() balanceDue: number;
  @ApiProperty() currency: string;

  @ApiProperty({ required: false }) bankName?: string;
  @ApiProperty({ required: false }) bankAccountNumber?: string;

  @ApiProperty() createdAt: Date;
  @ApiProperty() updatedAt: Date;
}
