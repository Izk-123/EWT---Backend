import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { User } from '../../users/user.entity';
import { Job } from './job.entity';
import { JobApplicationStatus } from '../enums/job-application-status.enum';

@Entity('job_applications')
export class JobApplication {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => Job, (job) => job.applications)
  @JoinColumn({ name: 'job_id' })
  job: Job;

  @Column({ name: 'job_id' })
  jobId: number;

  // Nullable now — anonymous applicants have no account
  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'applicant_id' })
  applicant: User | null;

  @Column({ name: 'applicant_id', nullable: true })
  applicantId: number | null;

  // New — always populated, whether logged in or not
  @Column({ length: 255 })
  applicantName: string;

  @Column({ length: 255 })
  applicantEmail: string;

  @Column({ type: 'text', nullable: true })
  coverLetter: string;

  @Column({ length: 255, nullable: true })
  resumeUrl: string;

  @Column({ length: 255, nullable: true })
  resumeCloudinaryPublicId: string;

  @Column({ length: 255, nullable: true })
  portfolioUrl: string;

  @Column({
    type: 'enum',
    enum: JobApplicationStatus,
    default: JobApplicationStatus.PENDING,
  })
  status: JobApplicationStatus;

  @Column({ type: 'text', nullable: true })
  adminNotes: string;

  @Column({ name: 'reviewed_by', nullable: true })
  reviewedBy: number;

  @Column({ name: 'reviewed_at', nullable: true })
  reviewedAt: Date;

  @CreateDateColumn({ name: 'applied_at' })
  appliedAt: Date;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}