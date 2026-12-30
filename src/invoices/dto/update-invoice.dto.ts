import { PartialType, OmitType } from '@nestjs/swagger';
import { CreateInvoiceDto } from './create-invoice.dto';

// clientUserId omitted from updates — reassigning the client account after
// creation is an edge case best handled by cancel + recreate.
export class UpdateInvoiceDto extends PartialType(OmitType(CreateInvoiceDto, ['clientUserId'] as const)) {}
