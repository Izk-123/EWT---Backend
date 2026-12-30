import { Injectable, Logger, NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, ILike, FindOptionsWhere } from 'typeorm';
import { Job } from './entities/job.entity';
import { JobApplication } from './entities/job-application.entity';
import { JobStatus } from './enums/job-status.enum';
import { JobApplicationStatus } from './enums/job-application-status.enum';
import { CreateJobDto } from './dto/create-job.dto';
import { UpdateJobDto } from './dto/update-job.dto';
import { ApplyJobDto } from './dto/apply-job.dto';
import { JobQueryDto } from './dto/job-query.dto';
import { User, UserRole } from '../users/user.entity';
import { CloudinaryService } from '../common/cloudinary/cloudinary.service';
import { EmailService } from '../common/email/email.service';
import { NotificationService } from '../notifications/notification.service';
import { Express } from 'express';
import { NotificationType } from '../notifications/entities/notification.entity';

@Injectable()
export class JobsService {
  private readonly logger = new Logger(JobsService.name);
  private readonly COMPANY_EMAIL = 'earthwidetranslations@gmail.com';

  constructor(
    @InjectRepository(Job)
    private jobRepository: Repository<Job>,
    @InjectRepository(JobApplication)
    private applicationRepository: Repository<JobApplication>,
    private cloudinaryService: CloudinaryService,
    private emailService: EmailService,
    private notificationService: NotificationService,
  ) {}

  async create(createJobDto: CreateJobDto, currentUser: User): Promise<Job> {
    const publishDate = createJobDto.status === JobStatus.PUBLISHED ? new Date() : null;

    const jobData = {
      ...createJobDto,
      publishDate,
      createdBy: currentUser.id,
      createdByUser: currentUser,
    };

    this.validateJob(jobData);

    const job = this.jobRepository.create(jobData);
    const saved = await this.jobRepository.save(job);
    this.logger.log(`Job created: ${saved.title} by user ${currentUser.id}`);
    return saved;
  }

  async findAll(query: JobQueryDto, currentUser?: User): Promise<Job[]> {
    const where: FindOptionsWhere<Job> = {};

    if (query.status) {
      where.status = query.status;
    } else {
      if (!currentUser || currentUser.role !== UserRole.ADMIN) {
        where.status = JobStatus.PUBLISHED;
      }
    }

    if (query.category) {
      where.category = query.category;
    }

    if (query.jobType) {
      where.jobType = query.jobType;
    }

    if (query.isRemote !== undefined) {
      where.isRemote = query.isRemote;
    }

    if (query.search) {
      where.title = ILike(`%${query.search}%`);
    }

    return this.jobRepository.find({
      where,
      order: { createdAt: 'DESC' },
      relations: { applications: true },
    });
  }

  async findOne(id: number, currentUser?: User): Promise<Job> {
    const job = await this.jobRepository.findOne({
      where: { id },
      relations: { applications: true, createdByUser: true },
    });

    if (!job) {
      throw new NotFoundException(`Job with ID ${id} not found`);
    }

    if (job.status === JobStatus.DRAFT && (!currentUser || currentUser.role !== UserRole.ADMIN)) {
      throw new NotFoundException(`Job with ID ${id} not found`);
    }

    return job;
  }

  async update(id: number, updateJobDto: UpdateJobDto, currentUser: User): Promise<Job> {
    const job = await this.findOne(id, currentUser);
    
    if (currentUser.role !== UserRole.ADMIN) {
      throw new ForbiddenException('Only admin can update jobs');
    }

    const oldStatus = job.status;
    const newStatus = updateJobDto.status;
    const updateData = { ...updateJobDto };

    if (newStatus === JobStatus.PUBLISHED && oldStatus !== JobStatus.PUBLISHED) {
      updateData.publishDate = new Date();
    }
    
    if (newStatus !== JobStatus.PUBLISHED && oldStatus === JobStatus.PUBLISHED) {
      updateData.publishDate = null;
    }

    Object.assign(job, updateData);
    job.updatedBy = currentUser.id;
    job.updatedByUser = currentUser;

    this.validateJob(job);

    const saved = await this.jobRepository.save(job);
    this.logger.log(`Job updated: ${saved.title}`);
    return saved;
  }

  async remove(id: number, currentUser: User): Promise<void> {
    const job = await this.findOne(id, currentUser);
    
    if (currentUser.role !== UserRole.ADMIN) {
      throw new ForbiddenException('Only admin can delete jobs');
    }

    await this.jobRepository.remove(job);
    this.logger.log(`Job deleted: ${id}`);
  }

  async publishJob(id: number, currentUser: User): Promise<Job> {
    const job = await this.findOne(id, currentUser);
    
    if (currentUser.role !== UserRole.ADMIN) {
      throw new ForbiddenException('Only admin can publish jobs');
    }
    
    if (job.status === JobStatus.PUBLISHED) {
      throw new BadRequestException('Job is already published');
    }

    job.status = JobStatus.PUBLISHED;
    job.publishDate = new Date();
    job.updatedBy = currentUser.id;
    job.updatedByUser = currentUser;

    const saved = await this.jobRepository.save(job);
    this.logger.log(`Job published: ${saved.title}`);
    return saved;
  }

  async closeJob(id: number, currentUser: User): Promise<Job> {
    const job = await this.findOne(id, currentUser);
    
    if (currentUser.role !== UserRole.ADMIN) {
      throw new ForbiddenException('Only admin can close jobs');
    }
    
    if (job.status === JobStatus.CLOSED) {
      throw new BadRequestException('Job is already closed');
    }

    job.status = JobStatus.CLOSED;
    job.publishDate = null;
    job.updatedBy = currentUser.id;
    job.updatedByUser = currentUser;

    const saved = await this.jobRepository.save(job);
    this.logger.log(`Job closed: ${saved.title}`);
    return saved;
  }

  async apply(
    jobId: number,
    applyJobDto: ApplyJobDto,
    file: Express.Multer.File,
    currentUser?: User,
  ): Promise<JobApplication> {
    const job = await this.jobRepository.findOne({ where: { id: jobId } });
    
    if (!job) {
      throw new NotFoundException(`Job with ID ${jobId} not found`);
    }

    if (job.status !== JobStatus.PUBLISHED) {
      throw new ForbiddenException('This job is not accepting applications');
    }

    // Check for existing application if user is logged in
    if (currentUser) {
      const existing = await this.applicationRepository.findOne({
        where: { jobId, applicantId: currentUser.id },
      });
      if (existing) {
        throw new ForbiddenException('You have already applied to this job');
      }
    }

    // Check if same email already applied (anti-spam)
    const existingByEmail = await this.applicationRepository.findOne({
      where: { jobId, applicantEmail: applyJobDto.email },
    });
    if (existingByEmail) {
      throw new ForbiddenException('An application with this email already exists');
    }

    let resumeUrl: string | undefined;
    let publicId: string | undefined;

    if (file) {
      const result = await this.cloudinaryService.uploadFile(file.buffer, {
        folder: 'jobs/applications/resumes',
        resource_type: 'auto',
        allowed_formats: ['pdf', 'doc', 'docx', 'txt'],
      });
      resumeUrl = result.secure_url;
      publicId = result.public_id;
    }

    const application = this.applicationRepository.create({
      jobId,
      applicantId: currentUser?.id || null,
      applicant: currentUser || null,
      applicantName: `${applyJobDto.firstName} ${applyJobDto.lastName}`,
      applicantEmail: applyJobDto.email,
      coverLetter: applyJobDto.coverLetter,
      resumeUrl,
      resumeCloudinaryPublicId: publicId,
      portfolioUrl: applyJobDto.portfolioUrl,
      status: JobApplicationStatus.PENDING,
    });

    const saved = await this.applicationRepository.save(application);
    
    job.applicationsCount += 1;
    await this.jobRepository.save(job);

    await this.sendApplicationConfirmation(applyJobDto, job);
    await this.notifyAdminsOfApplication(applyJobDto, job);

    this.logger.log(`Application submitted for job ${jobId} by ${applyJobDto.email}`);
    return saved;
  }

  async getMyApplications(userId: number): Promise<JobApplication[]> {
    return this.applicationRepository.find({
      where: { applicantId: userId },
      relations: { job: true },
      order: { appliedAt: 'DESC' },
    });
  }

  async getJobApplications(jobId: number, currentUser: User): Promise<JobApplication[]> {
    if (currentUser.role !== UserRole.ADMIN) {
      throw new ForbiddenException('Only admin can view all applications');
    }

    return this.applicationRepository.find({
      where: { jobId },
      relations: { applicant: true, job: true },
      order: { appliedAt: 'DESC' },
    });
  }

  async updateApplicationStatus(
    applicationId: number,
    status: JobApplicationStatus,
    adminNotes: string,
    currentUser: User,
  ): Promise<JobApplication> {
    if (currentUser.role !== UserRole.ADMIN) {
      throw new ForbiddenException('Only admin can update application status');
    }

    const application = await this.applicationRepository.findOne({
      where: { id: applicationId },
      relations: { applicant: true, job: true },
    });

    if (!application) {
      throw new NotFoundException(`Application ${applicationId} not found`);
    }

    application.status = status;
    application.adminNotes = adminNotes || application.adminNotes;
    application.reviewedBy = currentUser.id;
    application.reviewedAt = new Date();

    const saved = await this.applicationRepository.save(application);
    await this.notifyApplicantOfStatusChange(saved);

    this.logger.log(`Application ${applicationId} status updated to ${status}`);
    return saved;
  }

  async withdrawApplication(applicationId: number, currentUser: User): Promise<void> {
    const application = await this.applicationRepository.findOne({
      where: { id: applicationId },
    });

    if (!application) {
      throw new NotFoundException(`Application ${applicationId} not found`);
    }

    if (application.applicantId !== currentUser.id) {
      throw new ForbiddenException('You can only withdraw your own applications');
    }

    if (application.status !== JobApplicationStatus.PENDING) {
      throw new ForbiddenException('Cannot withdraw application that is already being reviewed');
    }

    application.status = JobApplicationStatus.WITHDRAWN;
    await this.applicationRepository.save(application);
    
    this.logger.log(`Application ${applicationId} withdrawn by user ${currentUser.id}`);
  }

  // ── VALIDATION METHODS ─────────────────────────────────────────────

  private validateJob(job: any): void {
    if (job.status === JobStatus.PUBLISHED && !job.publishDate) {
      throw new BadRequestException('Published jobs must have a publish date');
    }

    if (job.applicationDeadline) {
      const deadline = new Date(job.applicationDeadline);
      if (isNaN(deadline.getTime())) {
        throw new BadRequestException('Invalid application deadline format');
      }
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      if (deadline < today) {
        throw new BadRequestException('Application deadline must be today or in the future');
      }
    }

    if (job.salaryMin !== undefined && job.salaryMax !== undefined) {
      if (job.salaryMin > job.salaryMax) {
        throw new BadRequestException('Salary minimum cannot be greater than maximum');
      }
    }
  }

  // ── NOTIFICATION METHODS ────────────────────────────────────────────

  private async sendApplicationConfirmation(applyJobDto: ApplyJobDto, job: Job): Promise<void> {
    try {
      const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
      await this.emailService.sendEmail({
        to: applyJobDto.email,
        subject: `Application Received: ${job.title}`,
        html: `
          <!DOCTYPE html>
          <html>
          <head><meta charset="utf-8"></head>
          <body style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <div style="background: linear-gradient(135deg, #059669, #047857); padding: 30px; border-radius: 10px; text-align: center; color: white;">
              <h1>Application Received</h1>
            </div>
            <div style="padding: 30px; background: #f8fafc; border-radius: 0 0 10px 10px;">
              <p>Dear ${applyJobDto.firstName},</p>
              <p>Thank you for applying to <strong>${job.title}</strong> at ${job.company || 'EarthWide Translations Ltd'}.</p>
              <p>We have received your application and will review it shortly.</p>
              <p>You will be notified of any updates regarding your application.</p>
              <hr>
              <p style="font-size: 12px; color: #94a3b8; text-align: center;">
                EarthWide Translations Ltd<br>
                <a href="${frontendUrl}">${frontendUrl}</a>
              </p>
            </div>
          </body>
          </html>
        `,
      });
      this.logger.log(`Application confirmation email sent to ${applyJobDto.email}`);
    } catch (error) {
      this.logger.error(`Failed to send application confirmation email: ${error.message}`);
    }
  }

  private async notifyAdminsOfApplication(applyJobDto: ApplyJobDto, job: Job): Promise<void> {
    try {
      const adminUsers = await this.jobRepository.manager
        .createQueryBuilder('users', 'user')
        .where('user.role = :role', { role: UserRole.ADMIN })
        .andWhere('user.is_active = :active', { active: true })
        .getMany();

      const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';

      for (const admin of adminUsers) {
        await this.notificationService.createNotification(
          admin.id,
          NotificationType.ADMIN_MESSAGE,
          `New Job Application: ${job.title}`,
          `${applyJobDto.firstName} ${applyJobDto.lastName} has applied for the ${job.title} position.`,
          `/admin/jobs/${job.id}/applications`,
          undefined,
        );
      }

      const adminEmails = adminUsers.map(a => a.email).filter(Boolean);
      const recipients = [...adminEmails];
      
      if (!recipients.includes(this.COMPANY_EMAIL)) {
        recipients.push(this.COMPANY_EMAIL);
      }

      if (recipients.length === 0) {
        this.logger.warn('No recipients found for email notification');
        return;
      }

      await this.emailService.sendEmail({
        to: recipients,
        subject: `📩 New Job Application: ${job.title}`,
        html: `
          <!DOCTYPE html>
          <html>
          <head><meta charset="utf-8"></head>
          <body style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <div style="background: linear-gradient(135deg, #059669, #047857); padding: 30px; border-radius: 10px; text-align: center; color: white;">
              <h1>📩 New Job Application</h1>
            </div>
            <div style="padding: 30px; background: #f8fafc; border-radius: 0 0 10px 10px;">
              <p><strong>Job:</strong> ${job.title}</p>
              <p><strong>Company:</strong> ${job.company || 'EarthWide Translations Ltd'}</p>
              <p><strong>Location:</strong> ${job.location || 'Remote'}</p>
              <p><strong>Applicant:</strong> ${applyJobDto.firstName} ${applyJobDto.lastName}</p>
              <p><strong>Email:</strong> <a href="mailto:${applyJobDto.email}">${applyJobDto.email}</a></p>
              <p><strong>Applied At:</strong> ${new Date().toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' })}</p>
              <p style="margin-top: 20px;">
                <a href="${frontendUrl}/admin/jobs/${job.id}/applications" 
                   style="background: #059669; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">
                  View All Applications
                </a>
              </p>
              <hr>
              <p style="font-size: 12px; color: #94a3b8; text-align: center;">
                EarthWide Translations Ltd<br>
                <a href="${frontendUrl}">${frontendUrl}</a>
              </p>
            </div>
          </body>
          </html>
        `,
      });
      this.logger.log(`Admin notification emails sent to ${recipients.join(', ')} for job application`);
    } catch (error) {
      this.logger.error(`Failed to send admin notifications: ${error.message}`);
    }
  }

  private async notifyApplicantOfStatusChange(application: JobApplication): Promise<void> {
    try {
      // For anonymous applicants, use the email from the application record
      const applicantEmail = application.applicantEmail;
      const applicantName = application.applicantName || 'Applicant';

      if (!applicantEmail) {
        this.logger.warn(`No email found for application ${application.id}`);
        return;
      }

      const statusMessages = {
        [JobApplicationStatus.PENDING]: 'Your application is being reviewed.',
        [JobApplicationStatus.REVIEWING]: 'Your application is currently under review.',
        [JobApplicationStatus.SHORTLISTED]: 'Congratulations! You have been shortlisted for this position.',
        [JobApplicationStatus.ACCEPTED]: 'Congratulations! You have been offered the position.',
        [JobApplicationStatus.REJECTED]: 'We appreciate your interest, but we have moved forward with other candidates.',
        [JobApplicationStatus.WITHDRAWN]: 'Your application has been withdrawn.',
      };

      const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';

      // If applicant exists in system, send notification
      if (application.applicant) {
        await this.notificationService.createNotification(
          application.applicant.id,
          NotificationType.JOB_STATUS_UPDATE,
          `Application Status Update: ${application.job.title}`,
          `Your application status has been updated to: ${application.status}. ${statusMessages[application.status] || ''}`,
          `/jobs/${application.jobId}/applications`,
        );
      }

      await this.emailService.sendEmail({
        to: applicantEmail,
        subject: `Application Status Update: ${application.job.title}`,
        html: `
          <!DOCTYPE html>
          <html>
          <head><meta charset="utf-8"></head>
          <body style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <div style="background: linear-gradient(135deg, #059669, #047857); padding: 30px; border-radius: 10px; text-align: center; color: white;">
              <h1>Application Status Update</h1>
            </div>
            <div style="padding: 30px; background: #f8fafc; border-radius: 0 0 10px 10px;">
              <p>Dear ${applicantName},</p>
              <p>Your application for <strong>${application.job.title}</strong> has been updated.</p>
              <p><strong>New Status:</strong> ${application.status}</p>
              <p>${statusMessages[application.status] || ''}</p>
              ${application.adminNotes ? `<p><strong>Admin Notes:</strong> ${application.adminNotes}</p>` : ''}
              <p style="margin-top: 20px;">
                <a href="${frontendUrl}/jobs/${application.jobId}" 
                   style="background: #059669; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">
                  View Job
                </a>
              </p>
              <hr>
              <p style="font-size: 12px; color: #94a3b8; text-align: center;">
                EarthWide Translations Ltd<br>
                <a href="${frontendUrl}">${frontendUrl}</a>
              </p>
            </div>
          </body>
          </html>
        `,
      });
      this.logger.log(`Status change email sent to ${applicantEmail}`);
    } catch (error) {
      this.logger.error(`Failed to send status change notification: ${error.message}`);
    }
  }
}