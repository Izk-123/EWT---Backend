import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Job } from './entities/job.entity';
import { JobApplication } from './entities/job-application.entity';
import { JobsService } from './jobs.service';
import { JobsController } from './jobs.controller';
import { CloudinaryModule } from '../common/cloudinary/cloudinary.module';
import { EmailModule } from '../common/email/email.module';
import { NotificationModule } from '../notifications/notification.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Job, JobApplication]),
    CloudinaryModule,
    EmailModule,
    NotificationModule,
  ],
  controllers: [JobsController],
  providers: [JobsService],
  exports: [JobsService],
})
export class JobsModule {}
