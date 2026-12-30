// src/translators/dto/translator-response.dto.ts
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Translator } from '../entities/translator.entity';
import { HighestEducation } from '../enums/highest-education.enum';
import { WorkingWeekend } from '../enums/working-weekend.enum';

export class LanguagePairResponseDto {
  @ApiProperty()
  sourceLanguage: string;

  @ApiProperty()
  targetLanguage: string;

  @ApiPropertyOptional()
  hourlyRate?: number;

  @ApiPropertyOptional()
  currency?: string;

  @ApiPropertyOptional()
  isPrimary?: boolean;
}

export class TranslatorResponseDto {
  @ApiProperty()
  id: number;

  @ApiProperty()
  userId: number;

  @ApiPropertyOptional()
  country?: string;

  @ApiProperty({ enum: HighestEducation })
  highestEducation: HighestEducation;

  @ApiPropertyOptional()
  highestEducationOther?: string;

  @ApiPropertyOptional()
  areaOfStudy?: string;

  @ApiPropertyOptional()
  areaOfStudyOther?: string;

  @ApiPropertyOptional()
  subjectOfExpertise?: string[];

  @ApiPropertyOptional()
  languageTranslationPair?: string;

  @ApiPropertyOptional({ type: [LanguagePairResponseDto] })
  languagePairs?: LanguagePairResponseDto[];

  @ApiPropertyOptional()
  hourlyRate?: number;

  @ApiPropertyOptional({ default: 'USD' })
  currency?: string;

  @ApiProperty()
  isRepOfMultilingualLSP: boolean;

  @ApiProperty({ enum: WorkingWeekend })
  workingDuringWeekends: WorkingWeekend;

  @ApiPropertyOptional()
  personalExperience?: string;

  @ApiPropertyOptional()
  translationAgencies?: string[];

  @ApiPropertyOptional()
  phoneNumber?: string;

  @ApiPropertyOptional()
  cvResumeUrl?: string;

  @ApiPropertyOptional()
  idProofUrl?: string;

  @ApiPropertyOptional()
  linkedinUrl?: string;

  @ApiPropertyOptional()
  prozUrl?: string;

  @ApiPropertyOptional()
  translatorCafeUrl?: string;

  @ApiPropertyOptional()
  additionalDetails?: string;

  @ApiProperty()
  profileCompleted: boolean;

  @ApiProperty()
  profileCompletionPercentage: number;

  @ApiProperty()
  isApproved: boolean;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;

  @ApiPropertyOptional()
  user?: {
    id: number;
    firstName: string;
    lastName: string;
    email: string;
    profilePictureUrl?: string;
    status: string;
  };

  static fromEntity(translator: Translator): TranslatorResponseDto {
    const dto = new TranslatorResponseDto();
    dto.id = translator.id;
    dto.userId = translator.userId;
    dto.country = translator.country;
    dto.highestEducation = translator.highestEducation as HighestEducation;
    dto.highestEducationOther = translator.highestEducationOther;
    dto.areaOfStudy = translator.areaOfStudy;
    dto.areaOfStudyOther = translator.areaOfStudyOther;
    dto.subjectOfExpertise = translator.subjectOfExpertise;
    dto.languageTranslationPair = translator.languageTranslationPair;
    dto.languagePairs = translator.languagePairs;
    dto.hourlyRate = translator.hourlyRate;
    dto.currency = translator.currency || 'USD';
    dto.isRepOfMultilingualLSP = translator.isRepOfMultilingualLSP;
    dto.workingDuringWeekends = translator.workingDuringWeekends as WorkingWeekend;
    dto.personalExperience = translator.personalExperience;
    dto.translationAgencies = translator.translationAgencies;
    dto.phoneNumber = translator.phoneNumber;
    dto.cvResumeUrl = translator.cvResumeUrl;
    dto.idProofUrl = translator.idProofUrl;
    dto.linkedinUrl = translator.linkedinUrl;
    dto.prozUrl = translator.prozUrl;
    dto.translatorCafeUrl = translator.translatorCafeUrl;
    dto.additionalDetails = translator.additionalDetails;
    dto.profileCompleted = translator.profileCompleted;
    dto.profileCompletionPercentage = translator.profileCompletionPercentage;
    dto.isApproved = translator.isApproved;
    dto.createdAt = translator.createdAt;
    dto.updatedAt = translator.updatedAt;

    if (translator.user) {
      dto.user = {
        id: translator.user.id,
        firstName: translator.user.firstName,
        lastName: translator.user.lastName,
        email: translator.user.email,
        profilePictureUrl: translator.user.profilePictureUrl,
        status: translator.user.status,
      };
    }

    return dto;
  }

  static fromEntities(translators: Translator[]): TranslatorResponseDto[] {
    return translators.map((t) => this.fromEntity(t));
  }
}