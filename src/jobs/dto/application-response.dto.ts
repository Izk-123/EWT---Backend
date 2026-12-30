import { ApiProperty } from '@nestjs/swagger';
import { JobApplication } from '../entities/job-application.entity';
import { JobApplicationStatus } from '../enums/job-application-status.enum';

export class ApplicationResponseDto {
  @ApiProperty() id: number;
  @ApiProperty() jobId: number;
  @ApiProperty() jobTitle: string;
  @ApiProperty({ required: false, nullable: true }) applicantId: number | null;
  @ApiProperty() applicantName: string;
  @ApiProperty() applicantEmail: string;
  @ApiProperty() coverLetter: string;
  @ApiProperty({ required: false }) resumeUrl?: string;
  @ApiProperty({ required: false }) portfolioUrl?: string;
  @ApiProperty({ enum: JobApplicationStatus }) status: JobApplicationStatus;
  @ApiProperty() appliedAt: Date;

  static fromEntity(app: JobApplication): ApplicationResponseDto {
    const dto = new ApplicationResponseDto();
    dto.id = app.id;
    dto.jobId = app.jobId;
    dto.jobTitle = app.job?.title || '';
    dto.applicantId = app.applicantId;
    dto.applicantName = app.applicantName;
    dto.applicantEmail = app.applicantEmail;
    dto.coverLetter = app.coverLetter;
    dto.resumeUrl = app.resumeUrl;
    dto.portfolioUrl = app.portfolioUrl;
    dto.status = app.status;
    dto.appliedAt = app.appliedAt;
    return dto;
  }

  static fromEntities(apps: JobApplication[]): ApplicationResponseDto[] {
    return apps.map((app) => this.fromEntity(app));
  }
}