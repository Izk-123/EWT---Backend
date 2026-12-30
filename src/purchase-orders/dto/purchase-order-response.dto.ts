import { ApiProperty } from '@nestjs/swagger';
import { PurchaseOrderStatus } from '../enums/purchase-order-status.enum';

export class PurchaseOrderResponseDto {
  @ApiProperty() id: number;
  @ApiProperty() poNumber: string;
  @ApiProperty({ enum: PurchaseOrderStatus }) status: PurchaseOrderStatus;

  @ApiProperty() vendorName: string;
  @ApiProperty({ required: false }) vendorEmail?: string;
  @ApiProperty({ required: false }) vendorPhone?: string;
  @ApiProperty({ required: false }) vendorAddress?: string;

  @ApiProperty() senderName: string;
  @ApiProperty({ required: false }) senderAddress?: string;
  @ApiProperty({ required: false }) senderCityLine?: string;
  @ApiProperty({ required: false }) senderPhone?: string;
  @ApiProperty({ required: false }) senderEmail?: string;

  @ApiProperty({ required: false }) deliveryAddressLine1?: string;
  @ApiProperty({ required: false }) deliveryCountry?: string;

  @ApiProperty() orderDate: Date;
  @ApiProperty() deliveryDate: Date;
  @ApiProperty({ required: false }) invoiceByDate?: Date;
  @ApiProperty({ required: false }) paymentScheduleNote?: string;

  @ApiProperty() description: string;
  @ApiProperty() quantity: number;
  @ApiProperty() unit: string;
  @ApiProperty() unitPrice: number;
  @ApiProperty() currency: string;

  @ApiProperty() subTotal: number;
  @ApiProperty({ required: false }) withholdingTaxPercent?: number;
  @ApiProperty() withholdingTaxNote: string;
  @ApiProperty() withholdingTaxDeducted: boolean;
  @ApiProperty() totalDue: number;

  @ApiProperty({ required: false }) notes?: string;

  @ApiProperty() createdBy: number;
  @ApiProperty() createdAt: Date;
  @ApiProperty() updatedAt: Date;
}
