// src/translators/entities/translator.entity.ts
import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
  OneToOne,
  JoinColumn,
} from 'typeorm';
import { User } from '../../users/user.entity';
import { HighestEducation } from '../enums/highest-education.enum';
import { WorkingWeekend } from '../enums/working-weekend.enum';

@Entity('translators')
export class Translator {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'user_id', type: 'int', unique: true })
  userId: number;

  @OneToOne(() => User, (user) => user.translatorProfile)
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ name: 'profile_completed', type: 'boolean', default: false })
  profileCompleted: boolean;

  @Column({ name: 'profile_completion_percentage', type: 'int', default: 0 })
  profileCompletionPercentage: number;

  @Column({ name: 'is_approved', type: 'boolean', default: false })
  isApproved: boolean;

  @Column({ name: 'approved_at', type: 'timestamp', nullable: true })
  approvedAt: Date;

  @Column({ name: 'country', type: 'varchar', length: 100, nullable: true })
  country?: string;

  @Column({
    name: 'highest_education',
    type: 'varchar',
    length: 50,
    nullable: true,
  })
  highestEducation?: string;

  @Column({
    name: 'highest_education_other',
    type: 'varchar',
    length: 255,
    nullable: true,
  })
  highestEducationOther?: string;

  @Column({
    name: 'area_of_study',
    type: 'varchar',
    length: 255,
    nullable: true,
  })
  areaOfStudy?: string;

  @Column({
    name: 'area_of_study_other',
    type: 'varchar',
    length: 255,
    nullable: true,
  })
  areaOfStudyOther?: string;

  @Column({
    name: 'subject_of_expertise',
    type: 'simple-array',
    nullable: true,
  })
  subjectOfExpertise?: string[];

  // Keep for backward compatibility
  @Column({
    name: 'language_translation_pair',
    type: 'varchar',
    length: 100,
    nullable: true,
  })
  languageTranslationPair?: string;

  // NEW: JSON array of language pairs
  @Column({
    name: 'language_pairs',
    type: 'json',
    nullable: true,
  })
  languagePairs?: Array<{
    sourceLanguage: string;
    targetLanguage: string;
    hourlyRate?: number;
    currency?: string;
    isPrimary?: boolean;
  }>;

  @Column({
    name: 'hourly_rate',
    type: 'decimal',
    precision: 10,
    scale: 2,
    nullable: true,
  })
  hourlyRate?: number;

  @Column({
    name: 'currency',
    type: 'varchar',
    length: 10,
    nullable: true,
    default: 'USD',
  })
  currency?: string;

  @Column({
    name: 'is_rep_of_multilingual_lsp',
    type: 'boolean',
    default: false,
  })
  isRepOfMultilingualLSP: boolean;

  @Column({
    name: 'working_during_weekends',
    type: 'enum',
    enum: WorkingWeekend,
    nullable: true,
  })
  workingDuringWeekends?: WorkingWeekend;

  @Column({
    name: 'personal_experience',
    type: 'text',
    nullable: true,
  })
  personalExperience?: string;

  @Column({
    name: 'translation_agencies',
    type: 'simple-array',
    nullable: true,
  })
  translationAgencies?: string[];

  @Column({
    name: 'phone_number',
    type: 'varchar',
    length: 20,
    nullable: true,
  })
  phoneNumber?: string;

  @Column({
    name: 'cv_resume_url',
    type: 'varchar',
    length: 500,
    nullable: true,
  })
  cvResumeUrl?: string;

  @Column({
    name: 'id_proof_url',
    type: 'varchar',
    length: 500,
    nullable: true,
  })
  idProofUrl?: string;

  @Column({
    name: 'linkedin_url',
    type: 'varchar',
    length: 255,
    nullable: true,
  })
  linkedinUrl?: string;

  @Column({
    name: 'proz_url',
    type: 'varchar',
    length: 255,
    nullable: true,
  })
  prozUrl?: string;

  @Column({
    name: 'translator_cafe_url',
    type: 'varchar',
    length: 255,
    nullable: true,
  })
  translatorCafeUrl?: string;

  @Column({
    name: 'additional_details',
    type: 'text',
    nullable: true,
  })
  additionalDetails?: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @Column({ name: 'cv_cloudinary_public_id', nullable: true })
  cvCloudinaryPublicId?: string;

  @Column({ name: 'id_proof_cloudinary_public_id', nullable: true })
  idProofCloudinaryPublicId?: string;
}