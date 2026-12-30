import { ApiProperty } from '@nestjs/swagger';
import { ReceiptStatus } from '../enums/receipt-status.enum';

class ReceiptItemResponseDto {
  @ApiProperty() id: number;
  @ApiProperty() description: string;
  @ApiProperty() quantity: number;
  @ApiProperty() unit: string;
  @ApiProperty() unitPrice: number;
  @ApiProperty() lineTotal: number;
}

export class ReceiptResponseDto {
  @ApiProperty() id: number;
  @ApiProperty() receiptNumber: string;
  @ApiProperty({ enum: ReceiptStatus }) status: ReceiptStatus;

  @ApiProperty() billedTo: string;
  @ApiProperty({ required: false }) billedToAddress?: string;

  @ApiProperty({ required: false }) invoiceId?: number;
  @ApiProperty({ required: false }) invoiceReference?: string;

  @ApiProperty({ required: false }) arriveDate?: string;
  @ApiProperty({ required: false }) departDate?: string;

  @ApiProperty({ required: false }) paymentMethod?: string;
  @ApiProperty({ required: false }) transactionId?: string;

  @ApiProperty() currency: string;
  @ApiProperty() amountReceived: number;
  @ApiProperty() discount: number;
  @ApiProperty() taxPercent: number;
  @ApiProperty() taxAmount: number;
  @ApiProperty() totalAmount: number;

  @ApiProperty({ required: false }) preparedByName?: string;
  @ApiProperty({ required: false }) preparedByTitle?: string;
  @ApiProperty({ required: false }) notes?: string;

  @ApiProperty({ type: [ReceiptItemResponseDto] }) items: ReceiptItemResponseDto[];

  @ApiProperty() createdAt: Date;
  @ApiProperty() updatedAt: Date;
}
