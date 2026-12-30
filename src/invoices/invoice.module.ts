import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Invoice } from './entities/invoice.entity';
import { InvoiceItem } from './entities/invoice-item.entity';
import { InvoiceService } from './invoice.service';
import { InvoiceController } from './invoice.controller';
import { NumberingModule } from '../common/numbering/numbering.module';
import { QuotationModule } from '../quotations/quotation.module';
import { PdfModule } from '../common/pdf/pdf.module';
import { ReceiptModule } from '../receipts/receipt.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Invoice, InvoiceItem]),
    NumberingModule,
    QuotationModule,
    PdfModule,
    forwardRef(() => ReceiptModule), //handle circular dependency
  ],
  controllers: [InvoiceController],
  providers: [InvoiceService],
  exports: [InvoiceService],
})
export class InvoiceModule {}