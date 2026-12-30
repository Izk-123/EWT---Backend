import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DashboardController } from './dashboard.controller';
import { DashboardService } from './dashboard.service';
import { User } from '../users/user.entity';
import { Invoice } from '../invoices/entities/invoice.entity';
import { InvoiceItem } from '../invoices/entities/invoice-item.entity';
import { Quotation } from '../quotations/entities/quotation.entity';
import { QuotationItem } from '../quotations/entities/quotation-item.entity';
import { PurchaseOrder } from '../purchase-orders/entities/purchase-order.entity';
import { Article } from '../articles/entities/article.entity';
import { Announcement } from '../announcements/entities/announcement.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      User,
      Invoice,
      InvoiceItem,
      Quotation,
      QuotationItem,
      PurchaseOrder,
      Article,
      Announcement,
    ]),
  ],
  controllers: [DashboardController],
  providers: [DashboardService],
  exports: [DashboardService],
})
export class DashboardModule {}