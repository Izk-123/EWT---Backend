import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PurchaseOrder } from './entities/purchase-order.entity';
import { PurchaseOrderService } from './purchase-order.service';
import { PurchaseOrderController } from './purchase-order.controller';
import { PurchaseOrderDocumentService } from './purchase-order-document.service';
import { NumberingModule } from '../common/numbering/numbering.module';
import { PdfModule } from '../common/pdf/pdf.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([PurchaseOrder]),
    NumberingModule,
    PdfModule,
  ],
  controllers: [PurchaseOrderController],
  providers: [PurchaseOrderService, PurchaseOrderDocumentService],
  exports: [PurchaseOrderService],
})
export class PurchaseOrderModule {}
