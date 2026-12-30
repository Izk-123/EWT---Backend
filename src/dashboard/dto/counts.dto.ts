import { ApiProperty } from '@nestjs/swagger';
import { UserCountsDto } from './user-counts.dto';
import { InvoiceCountsDto } from './invoice-counts.dto';
import { QuotationCountsDto } from './quotation-counts.dto';
import { PurchaseOrderCountsDto } from './purchase-order-counts.dto';
import { ArticleCountsDto } from './article-counts.dto';
import { AnnouncementCountsDto } from './announcement-counts.dto';

export class CountsDto {
  @ApiProperty()
  users: UserCountsDto;

  @ApiProperty()
  invoices: InvoiceCountsDto;

  @ApiProperty()
  quotations: QuotationCountsDto;

  @ApiProperty()
  purchaseOrders: PurchaseOrderCountsDto;

  @ApiProperty()
  articles: ArticleCountsDto;

  @ApiProperty()
  announcements: AnnouncementCountsDto;
}
