import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DataSource, DataSourceOptions } from 'typeorm';
import { UsersModule } from './users/user.module';
import { AuthModule } from './auth/auth.module';
import { HealthModule } from './health/health.module';
import { RateLimitModule } from './rate-limit/rate-limit.module';
import { QuotationModule } from './quotations/quotation.module';
import { InvoiceModule } from './invoices/invoice.module';
import { ReceiptModule } from './receipts/receipt.module'; 
import { PurchaseOrderModule } from './purchase-orders/purchase-order.module';
import { AnnouncementsModule } from './announcements/announcements.module';
import { ArticlesModule } from './articles/articles.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { TranslatorModule } from './translators/translator.module';
import { EmailModule } from './common/email/email.module';
import { JobsModule } from './jobs/jobs.module';
import { CloudinaryModule } from './common/cloudinary/cloudinary.module';
import { NotificationModule } from './notifications/notification.module';
import { MilestonesModule } from './milestones/milestones.module';
import { ContactMessagesModule } from './contact-messages/contact-messages.module';


@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        console.log('Connecting to PostgreSQL...');
        return {
          type: 'postgres',
          host: configService.get<string>('DB_HOST'),
          port: configService.get<number>('DB_PORT'),
          username: configService.get<string>('DB_USER'),
          password: configService.get<string>('DB_PASSWORD'),
          database: configService.get<string>('DB_DATABASE'),
          entities: [__dirname + '/**/*.entity{.ts,.js}'],
          synchronize: configService.get<string>('DB_SYNCHRONIZE') === 'true',
          logging: configService.get<string>('DB_LOGGING') === 'true',
        } as DataSourceOptions;
      },
      dataSourceFactory: async (options) => {
        if (!options) {
          throw new Error('Database options are undefined');
        }
        const dataSource = new DataSource(options);
        try {
          await dataSource.initialize();
          console.log('Connected to PostgreSQL successfully!');
          const pgOptions = options as any;
          console.log(`Database: ${pgOptions.database} on ${pgOptions.host}:${pgOptions.port}`);
          return dataSource;
        } catch (error) {
          console.error('Failed to connect to PostgreSQL:', error.message);
          throw error;
        }
      },
    }),
    RateLimitModule,
    UsersModule,
    AuthModule,
    HealthModule,
    InvoiceModule,
    ReceiptModule,
    QuotationModule,
    PurchaseOrderModule,
    AnnouncementsModule,
    ArticlesModule,
    DashboardModule,
    TranslatorModule,
    EmailModule,
    CloudinaryModule,
    NotificationModule,
    JobsModule,
    ContactMessagesModule,
    MilestonesModule
  ],
})
export class AppModule {}