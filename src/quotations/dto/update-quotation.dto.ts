import { PartialType } from '@nestjs/swagger';
import { CreateQuotationDto } from './create-quotation.dto';

// All fields optional. If `items` is supplied, the full line-item set is
// replaced and totals are recalculated. Only DRAFT quotations are editable.
export class UpdateQuotationDto extends PartialType(CreateQuotationDto) {}
