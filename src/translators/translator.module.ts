import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TranslatorController } from './translator.controller';
import { TranslatorService } from './translator.service';
import { Translator } from './entities/translator.entity';
import { CloudinaryModule } from '../common/cloudinary/cloudinary.module';
import { EmailModule } from '../common/email/email.module';
import { NotificationModule } from '../notifications/notification.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Translator]),
    CloudinaryModule,
    EmailModule,
    NotificationModule, // ✅ Add this to resolve NotificationService dependency
  ],
  controllers: [TranslatorController],
  providers: [TranslatorService],
  exports: [TranslatorService],
})
export class TranslatorModule {}
