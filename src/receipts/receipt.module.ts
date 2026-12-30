import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Receipt } from './entities/receipt.entity';
import { ReceiptItem } from './entities/receipt-item.entity';
import { ReceiptService } from './receipt.service';
import { ReceiptController } from './receipt.controller';
import { ReceiptDocumentService } from './receipt-document.service';
import { NumberingModule } from '../common/numbering/numbering.module';
import { PdfModule } from '../common/pdf/pdf.module';
import { InvoiceModule } from '../invoices/invoice.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Receipt, ReceiptItem]),
    NumberingModule,
    PdfModule,
    forwardRef(() => InvoiceModule), // Handle circular dependency
  ],
  controllers: [ReceiptController],
  providers: [ReceiptService, ReceiptDocumentService],
  exports: [ReceiptService],
})
export class ReceiptModule {}