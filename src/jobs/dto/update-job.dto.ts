// update-job.dto.ts
import { PartialType } from '@nestjs/swagger';
import { CreateJobDto } from './create-job.dto';
import { IsOptional, IsDate } from 'class-validator';

export class UpdateJobDto extends PartialType(CreateJobDto) {
  @IsOptional()
  @IsDate()
  publishDate?: Date | null;
}