import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Quotation } from './entities/quotation.entity';
import { QuotationItem } from './entities/quotation-item.entity';
import { QuotationService } from './quotation.service';
import { QuotationController } from './quotation.controller';
import { QuotationDocumentService } from './quotation-document.service';  
import { NumberingModule } from '../common/numbering/numbering.module';
import { PdfModule } from '../common/pdf/pdf.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Quotation, QuotationItem]),
    NumberingModule,
    PdfModule,
  ],
  controllers: [QuotationController],
  providers: [QuotationService, QuotationDocumentService],
  exports: [QuotationService],
})
export class QuotationModule {}
