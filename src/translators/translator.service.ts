import { Injectable, Logger, NotFoundException, ConflictException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Translator } from './entities/translator.entity';
import { CreateTranslatorDto } from './dto/create-translator.dto';
import { UpdateTranslatorDto } from './dto/update-translator.dto';
import { UserStatus, UserRole } from '../users/user.entity';
import { CloudinaryService } from '../common/cloudinary/cloudinary.service';
import { EmailService } from '../common/email/email.service';
import { NotificationService } from '../notifications/notification.service';
import { submissionTemplate } from '../common/email/templates/submission.template';
import { Express } from 'express';

@Injectable()
export class TranslatorService {
  private readonly logger = new Logger(TranslatorService.name);

  private readonly REQUIRED_FIELDS = [
    'country',
    'highestEducation',
    'languageTranslationPair',
    'hourlyRate',
  ];

  private readonly FIELD_WEIGHTS: Record<string, number> = {
    country: 8,
    highestEducation: 7,
    areaOfStudy: 5,
    subjectOfExpertise: 6,
    languageTranslationPair: 8,
    hourlyRate: 8,
    workingDuringWeekends: 4,
    personalExperience: 7,
    translationAgencies: 5,
    phoneNumber: 5,
    cvResumeUrl: 12,
    idProofUrl: 10,
    linkedinUrl: 4,
    prozUrl: 4,
    translatorCafeUrl: 4,
    additionalDetails: 3,
  };

  private readonly TOTAL_WEIGHT = Object.values(this.FIELD_WEIGHTS).reduce((sum, w) => sum + w, 0);

  constructor(
    @InjectRepository(Translator)
    private translatorRepository: Repository<Translator>,
    private cloudinaryService: CloudinaryService,
    private emailService: EmailService,
    private notificationService: NotificationService,
  ) {}

  async create(createTranslatorDto: CreateTranslatorDto): Promise<Translator> {
    try {
      const existing = await this.translatorRepository.findOne({
        where: { userId: createTranslatorDto.userId },
      });

      if (existing) {
        throw new ConflictException(`Translator profile already exists for user ${createTranslatorDto.userId}`);
      }

      const translator = this.translatorRepository.create(createTranslatorDto);
      const saved = await this.translatorRepository.save(translator);

      await this.calculateProfileCompletion(saved);

      this.logger.log(`Translator profile created for user: ${saved.userId}`);
      return saved;
    } catch (error) {
      this.logger.error(`Failed to create translator: ${error.message}`);
      throw error;
    }
  }

  async uploadCV(userId: number, file: Express.Multer.File): Promise<Translator> {
    try {
      const translator = await this.findByUserId(userId);

      const result = await this.cloudinaryService.uploadFile(file.buffer, {
        folder: 'translators/cv',
        resource_type: 'auto',
        allowed_formats: ['pdf', 'doc', 'docx', 'txt'],
      });

      if (translator.cvResumeUrl) {
        try {
          const publicId = this.extractPublicId(translator.cvResumeUrl);
          if (publicId) {
            await this.cloudinaryService.deleteFile(publicId);
          }
        } catch (error) {
          this.logger.warn(`Failed to delete old CV: ${error.message}`);
        }
      }

      translator.cvResumeUrl = result.secure_url;
      translator.cvCloudinaryPublicId = result.public_id;
      await this.translatorRepository.save(translator);

      await this.calculateProfileCompletion(translator);

      this.logger.log(`CV uploaded for user: ${userId}`);
      return translator;
    } catch (error) {
      this.logger.error(`Failed to upload CV: ${error.message}`);
      throw new BadRequestException(`Failed to upload CV: ${error.message}`);
    }
  }

  async uploadIDProof(userId: number, file: Express.Multer.File): Promise<Translator> {
    try {
      const translator = await this.findByUserId(userId);

      const result = await this.cloudinaryService.uploadFile(file.buffer, {
        folder: 'translators/idproof',
        resource_type: 'auto',
        allowed_formats: ['jpg', 'jpeg', 'png', 'pdf'],
      });

      if (translator.idProofUrl) {
        try {
          const publicId = this.extractPublicId(translator.idProofUrl);
          if (publicId) {
            await this.cloudinaryService.deleteFile(publicId);
          }
        } catch (error) {
          this.logger.warn(`Failed to delete old ID proof: ${error.message}`);
        }
      }

      translator.idProofUrl = result.secure_url;
      translator.idProofCloudinaryPublicId = result.public_id;
      await this.translatorRepository.save(translator);

      await this.calculateProfileCompletion(translator);

      this.logger.log(`ID proof uploaded for user: ${userId}`);
      return translator;
    } catch (error) {
      this.logger.error(`Failed to upload ID proof: ${error.message}`);
      throw new BadRequestException(`Failed to upload ID proof: ${error.message}`);
    }
  }

  private extractPublicId(url: string): string | null {
    try {
      const parts = url.split('/');
      const filename = parts[parts.length - 1];
      const publicId = filename.split('.')[0];
      return publicId;
    } catch (error) {
      return null;
    }
  }

  async findAll(): Promise<Translator[]> {
    try {
      return await this.translatorRepository.find({
        relations: { user: true },
        order: { createdAt: 'DESC' },
      });
    } catch (error) {
      this.logger.error(`Failed to fetch translators: ${error.message}`);
      throw error;
    }
  }

  async findOne(id: number): Promise<Translator> {
    try {
      const translator = await this.translatorRepository.findOne({
        where: { id },
        relations: { user: true },
      });

      if (!translator) {
        throw new NotFoundException(`Translator with ID ${id} not found`);
      }

      return translator;
    } catch (error) {
      this.logger.error(`Failed to fetch translator ${id}: ${error.message}`);
      throw error;
    }
  }

  async findByUserId(userId: number): Promise<Translator> {
    try {
      const translator = await this.translatorRepository.findOne({
        where: { userId },
        relations: { user: true },
      });

      if (!translator) {
        throw new NotFoundException(`Translator profile for user ${userId} not found`);
      }

      return translator;
    } catch (error) {
      this.logger.error(`Failed to fetch translator by user ${userId}: ${error.message}`);
      throw error;
    }
  }

  async findPending(): Promise<Translator[]> {
    try {
      return await this.translatorRepository
        .createQueryBuilder('translator')
        .leftJoinAndSelect('translator.user', 'user')
        .where('translator.profile_completed = :completed', { completed: true })
        .andWhere('translator.is_approved = :approved', { approved: false })
        .andWhere('user.status = :status', { status: UserStatus.PROFILE_PENDING })
        .orderBy('translator.createdAt', 'ASC')
        .getMany();
    } catch (error) {
      this.logger.error(`Failed to fetch pending translators: ${error.message}`);
      throw error;
    }
  }

  async update(id: number, updateTranslatorDto: UpdateTranslatorDto): Promise<Translator> {
    try {
      const translator = await this.findOne(id);

      const allowedUpdates = Object.keys(updateTranslatorDto);
      
      for (const key of allowedUpdates) {
        const value = (updateTranslatorDto as any)[key];
        if (value !== undefined) {
          if (key === 'hourlyRate' && typeof value === 'string') {
            translator.hourlyRate = parseFloat(value);
          } else {
            (translator as any)[key] = value;
          }
        }
      }

      const updated = await this.translatorRepository.save(translator);

      await this.calculateProfileCompletion(updated);

      this.logger.log(`Translator profile updated: ${id}`);
      return updated;
    } catch (error) {
      this.logger.error(`Failed to update translator ${id}: ${error.message}`);
      throw error;
    }
  }

  async remove(id: number): Promise<void> {
    try {
      const translator = await this.findOne(id);

      if (translator.cvCloudinaryPublicId) {
        await this.cloudinaryService.deleteFile(translator.cvCloudinaryPublicId);
      }
      if (translator.idProofCloudinaryPublicId) {
        await this.cloudinaryService.deleteFile(translator.idProofCloudinaryPublicId);
      }

      const result = await this.translatorRepository.delete(id);
      if (result.affected === 0) {
        throw new NotFoundException(`Translator with ID ${id} not found`);
      }
      this.logger.log(`Translator profile deleted: ${id}`);
    } catch (error) {
      this.logger.error(`Failed to delete translator ${id}: ${error.message}`);
      throw error;
    }
  }

  async removeByUserId(userId: number): Promise<void> {
    try {
      const translator = await this.translatorRepository.findOne({
        where: { userId },
      });

      if (!translator) {
        throw new NotFoundException(`Translator profile for user ${userId} not found`);
      }

      if (translator.cvCloudinaryPublicId) {
        await this.cloudinaryService.deleteFile(translator.cvCloudinaryPublicId);
      }
      if (translator.idProofCloudinaryPublicId) {
        await this.cloudinaryService.deleteFile(translator.idProofCloudinaryPublicId);
      }

      await this.translatorRepository.delete(translator.id);
      this.logger.log(`Translator profile deleted for user: ${userId}`);
    } catch (error) {
      this.logger.error(`Failed to delete translator for user ${userId}: ${error.message}`);
      throw error;
    }
  }

  async findByLanguagePair(languagePair: string): Promise<Translator[]> {
    try {
      return await this.translatorRepository
        .createQueryBuilder('translator')
        .where('translator.language_translation_pair ILIKE :pair', {
          pair: `%${languagePair}%`,
        })
        .leftJoinAndSelect('translator.user', 'user')
        .getMany();
    } catch (error) {
      this.logger.error(`Failed to find translators by language: ${error.message}`);
      throw error;
    }
  }

  private isFieldFilled(value: unknown): boolean {
    if (value === null || value === undefined) return false;
    if (Array.isArray(value)) return value.length > 0;
    if (typeof value === 'string') return value.trim() !== '';
    return true;
  }

  async calculateProfileCompletion(translator: Translator): Promise<number> {
    let earnedWeight = 0;
    for (const [field, weight] of Object.entries(this.FIELD_WEIGHTS)) {
      if (this.isFieldFilled((translator as any)[field])) {
        earnedWeight += weight;
      }
    }

    const percentage = Math.round((earnedWeight / this.TOTAL_WEIGHT) * 100);
    const isNowComplete = percentage === 100;

    translator.profileCompletionPercentage = percentage;
    translator.profileCompleted = isNowComplete;

    await this.translatorRepository.update(translator.id, {
      profileCompletionPercentage: percentage,
      profileCompleted: isNowComplete,
    });

    await this.translatorRepository.manager
      .createQueryBuilder()
      .update('users')
      .set({ profileCompletionPercentage: percentage })
      .where('id = :id', { id: translator.userId })
      .execute();

    return percentage;
  }

  private checkRequiredFields(translator: Translator): { allRequired: boolean; missing: string[] } {
    const missing = this.REQUIRED_FIELDS.filter((field) => !this.isFieldFilled((translator as any)[field]));

    return {
      allRequired: missing.length === 0,
      missing,
    };
  }

  async getProfileCompletionStatus(userId: number): Promise<{
    percentage: number;
    isComplete: boolean;
    requiredFieldsFilled: boolean;
    missingRequiredFields: string[];
  }> {
    const translator = await this.findByUserId(userId);
    const requiredCheck = this.checkRequiredFields(translator);

    return {
      percentage: translator.profileCompletionPercentage,
      isComplete: translator.profileCompleted,
      requiredFieldsFilled: requiredCheck.allRequired,
      missingRequiredFields: requiredCheck.missing,
    };
  }

  async approveTranslator(translatorId: number, adminId: number): Promise<Translator> {
    const translator = await this.findOne(translatorId);

    if (!translator.profileCompleted) {
      throw new BadRequestException('Translator profile is not complete. Cannot approve.');
    }

    translator.isApproved = true;
    translator.approvedAt = new Date();
    await this.translatorRepository.save(translator);

    await this.translatorRepository.manager
      .createQueryBuilder()
      .update('users')
      .set({
        role: UserRole.TRANSLATOR,
        status: UserStatus.APPROVED,
        approvedAt: new Date(),
        approvedBy: adminId,
      })
      .where('id = :id', { id: translator.userId })
      .execute();

    // Send in-app notification
    await this.notificationService.notifyProfileApproved(translator.userId);

    // Send approval email
    try {
      if (translator.user?.email) {
        await this.emailService.sendApprovalEmail(
          translator.user.email,
          translator.user.firstName || 'Translator'
        );
        this.logger.log(`Approval email sent to ${translator.user.email}`);
      }
    } catch (emailError) {
      this.logger.error(`Failed to send approval email: ${emailError.message}`);
    }

    this.logger.log(`Translator ${translatorId} approved by admin ${adminId}`);

    return this.findOne(translatorId);
  }

  async rejectTranslator(translatorId: number, rejectionReason: string): Promise<Translator> {
    const translator = await this.findOne(translatorId);

    await this.translatorRepository.manager
      .createQueryBuilder()
      .update('users')
      .set({
        status: UserStatus.REJECTED,
        rejectedAt: new Date(),
        rejectionReason: rejectionReason,
      })
      .where('id = :id', { id: translator.userId })
      .execute();

    // Send in-app notification
    await this.notificationService.notifyProfileRejected(translator.userId, rejectionReason);

    // Send rejection email
    try {
      if (translator.user?.email) {
        await this.emailService.sendRejectionEmail(
          translator.user.email,
          translator.user.firstName || 'Translator',
          rejectionReason || 'Your application did not meet our current requirements.'
        );
        this.logger.log(`Rejection email sent to ${translator.user.email}`);
      }
    } catch (emailError) {
      this.logger.error(`Failed to send rejection email: ${emailError.message}`);
    }

    this.logger.log(`Translator ${translatorId} rejected. Reason: ${rejectionReason}`);

    return this.findOne(translatorId);
  }

  async submitForReview(userId: number): Promise<Translator> {
    const translator = await this.findByUserId(userId);

    if (translator.profileCompletionPercentage < 100) {
      throw new BadRequestException(
        'Your profile must be 100% complete before it can be submitted for review.',
      );
    }

    const { allRequired, missing } = this.checkRequiredFields(translator);
    if (!allRequired) {
      throw new BadRequestException(
        `Missing required fields: ${missing.join(', ')}`,
      );
    }

    await this.translatorRepository.update(translator.id, { profileCompleted: true });

    await this.translatorRepository.manager
      .createQueryBuilder()
      .update('users')
      .set({ status: UserStatus.PROFILE_PENDING })
      .where('id = :id', { id: translator.userId })
      .execute();

    // Reload translator with user relation to get updated status
    const updatedTranslator = await this.findOne(translator.id);
    this.logger.log(`Translator ${translator.id} submitted profile for review`);

    // Send in-app notification
    await this.notificationService.notifyProfileSubmitted(translator.userId);

    // Send notification email to all admins
    await this.notifyAdminsOfSubmission(updatedTranslator);

    return updatedTranslator;
  }

  private async notifyAdminsOfSubmission(translator: Translator): Promise<void> {
    try {
      const adminUsers = await this.translatorRepository.manager
        .createQueryBuilder('users', 'user')
        .where('user.role = :role', { role: UserRole.ADMIN })
        .andWhere('user.is_active = :active', { active: true })
        .getMany();

      if (adminUsers.length === 0) {
        this.logger.warn('No admin users found to notify about translator submission');
        return;
      }

      const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
      const translatorName = translator.user?.fullName || translator.user?.firstName || 'A translator';
      const submittedAt = new Date().toLocaleString('en-US', {
        dateStyle: 'medium',
        timeStyle: 'short',
      });

      for (const admin of adminUsers) {
        if (!admin.email) continue;
        
        try {
          await this.emailService.sendEmail({
            to: admin.email,
            subject: submissionTemplate.subject,
            html: submissionTemplate.html({
              adminName: admin.firstName || 'Admin',
              translatorName: translatorName,
              translatorEmail: translator.user?.email || 'No email provided',
              translatorId: translator.id,
              country: translator.country || 'Not specified',
              languagePair: translator.languageTranslationPair || 'Not specified',
              frontendUrl: frontendUrl,
              submittedAt: submittedAt,
            }),
          });
          this.logger.log(`Submission notification sent to admin: ${admin.email}`);
        } catch (emailError) {
          this.logger.error(`Failed to send submission notification to admin ${admin.email}: ${emailError.message}`);
        }
      }

      this.logger.log(`Admin notification emails sent for translator ${translator.id}`);
    } catch (error) {
      this.logger.error(`Failed to send admin notification emails: ${error.message}`);
    }
  }
}
