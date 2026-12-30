import { ApiProperty } from '@nestjs/swagger';
import { Job } from '../entities/job.entity';
import { JobStatus } from '../enums/job-status.enum';

export class JobResponseDto {
  @ApiProperty() id: number;
  @ApiProperty() title: string;
  @ApiProperty() description: string;
  @ApiProperty({ required: false }) company?: string;
  @ApiProperty({ required: false }) location?: string;
  @ApiProperty({ required: false }) jobType?: string;
  @ApiProperty({ required: false }) category?: string;
  @ApiProperty({ required: false }) requirements?: string;
  @ApiProperty({ required: false }) responsibilities?: string;
  @ApiProperty({ required: false }) benefits?: string;
  @ApiProperty({ required: false }) salaryMin?: number;
  @ApiProperty({ required: false }) salaryMax?: number;
  @ApiProperty({ required: false }) currency?: string;
  @ApiProperty() isRemote: boolean;
  @ApiProperty({ enum: JobStatus }) status: JobStatus;
  @ApiProperty({ required: false }) applicationDeadline?: Date;
  @ApiProperty() viewsCount: number;
  @ApiProperty() applicationsCount: number;
  @ApiProperty() createdBy: number;
  @ApiProperty() createdAt: Date;
  @ApiProperty() updatedAt: Date;
  @ApiProperty({ required: false }) applications?: any[];

  static fromEntity(job: Job): JobResponseDto {
    const dto = new JobResponseDto();
    Object.assign(dto, job);
    return dto;
  }

  static fromEntities(jobs: Job[]): JobResponseDto[] {
    return jobs.map(job => this.fromEntity(job));
  }
}
