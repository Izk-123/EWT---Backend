// src/translators/dto/create-translator.dto.ts
import {
  IsString,
  IsOptional,
  IsArray,
  IsNumber,
  IsBoolean,
  IsEnum,
  IsUrl,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { HighestEducation } from '../enums/highest-education.enum';
import { WorkingWeekend } from '../enums/working-weekend.enum';

export class LanguagePairDto {
  @ApiProperty({ example: 'English' })
  @IsString()
  sourceLanguage: string;

  @ApiProperty({ example: 'Chichewa' })
  @IsString()
  targetLanguage: string;

  @ApiPropertyOptional({ example: 25.00 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  hourlyRate?: number;

  @ApiPropertyOptional({ example: 'USD' })
  @IsOptional()
  @IsString()
  currency?: string;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  isPrimary?: boolean;
}

export class CreateTranslatorDto {
  @ApiProperty({ example: 1 })
  @IsNumber()
  userId: number;

  @ApiProperty({ example: 'Malawi' })
  @IsString()
  @MaxLength(100)
  country: string;

  @ApiProperty({
    enum: HighestEducation,
    example: HighestEducation.BACHELORS,
  })
  @IsEnum(HighestEducation)
  highestEducation: HighestEducation;

  @ApiPropertyOptional({ example: 'Professional Certification' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  highestEducationOther?: string;

  @ApiPropertyOptional({ example: 'English to Chichewa' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  languageTranslationPair?: string;

  @ApiPropertyOptional({
    type: [LanguagePairDto],
    example: [
      { sourceLanguage: 'English', targetLanguage: 'Chichewa', hourlyRate: 25, currency: 'USD', isPrimary: true },
      { sourceLanguage: 'English', targetLanguage: 'French', hourlyRate: 30, currency: 'USD' },
    ],
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => LanguagePairDto)
  languagePairs?: LanguagePairDto[];

  @ApiPropertyOptional({ example: 25.00 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  hourlyRate?: number;

  @ApiPropertyOptional({ example: 'USD' })
  @IsOptional()
  @IsString()
  @MaxLength(10)
  currency?: string;

  @ApiProperty({ example: false })
  @IsBoolean()
  isRepOfMultilingualLSP: boolean;

  @ApiProperty({ enum: WorkingWeekend, example: WorkingWeekend.SOMETIMES })
  @IsEnum(WorkingWeekend)
  workingDuringWeekends: WorkingWeekend;

  @ApiPropertyOptional({ example: 'Computer Science' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  areaOfStudy?: string;

  @ApiPropertyOptional({ example: 'Interdisciplinary Studies' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  areaOfStudyOther?: string;

  @ApiPropertyOptional({ example: ['Annual Reports', 'Contracts', 'Medical'] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  subjectOfExpertise?: string[];

  @ApiPropertyOptional({ example: '5 years experience in legal translation' })
  @IsOptional()
  @IsString()
  personalExperience?: string;

  @ApiPropertyOptional({ example: ['SDL', 'TransPerfect'] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  translationAgencies?: string[];

  @ApiPropertyOptional({ example: '+265 888 123 456' })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  phoneNumber?: string;

  @ApiPropertyOptional({ example: 'https://cloudinary.com/cv.pdf' })
  @IsOptional()
  @IsUrl()
  @MaxLength(500)
  cvResumeUrl?: string;

  @ApiPropertyOptional({ example: 'https://cloudinary.com/id.jpg' })
  @IsOptional()
  @IsUrl()
  @MaxLength(500)
  idProofUrl?: string;

  @ApiPropertyOptional({ example: 'https://linkedin.com/in/johndoe' })
  @IsOptional()
  @IsUrl()
  @MaxLength(255)
  linkedinUrl?: string;

  @ApiPropertyOptional({ example: 'https://proz.com/profile/johndoe' })
  @IsOptional()
  @IsUrl()
  @MaxLength(255)
  prozUrl?: string;

  @ApiPropertyOptional({ example: 'https://translatorscafe.com/johndoe' })
  @IsOptional()
  @IsUrl()
  @MaxLength(255)
  translatorCafeUrl?: string;

  @ApiPropertyOptional({ example: 'Certified in medical translation' })
  @IsOptional()
  @IsString()
  additionalDetails?: string;
}