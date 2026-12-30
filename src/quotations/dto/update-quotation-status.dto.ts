import { IsEnum } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { QuotationStatus } from '../enums/quotation-status.enum';

export class UpdateQuotationStatusDto {
  @ApiProperty({ enum: QuotationStatus, example: QuotationStatus.SENT })
  @IsEnum(QuotationStatus)
  status: QuotationStatus;
}
