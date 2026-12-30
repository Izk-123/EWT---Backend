// src/translators/dto/update-translator.dto.ts
import { PartialType } from '@nestjs/swagger';
import { CreateTranslatorDto, LanguagePairDto } from './create-translator.dto';
import { IsOptional, IsEnum, IsNumber, IsBoolean, Min, MaxLength, IsString, IsArray, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { HighestEducation } from '../enums/highest-education.enum';
import { WorkingWeekend } from '../enums/working-weekend.enum';

export class UpdateTranslatorDto extends PartialType(CreateTranslatorDto) {
  @IsOptional()
  @MaxLength(100)
  country?: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  phoneNumber?: string;

  @IsOptional()
  @IsEnum(HighestEducation)
  highestEducation?: HighestEducation;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  highestEducationOther?: string;

  @IsOptional()
  @MaxLength(100)
  languageTranslationPair?: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => LanguagePairDto)
  languagePairs?: LanguagePairDto[];

  @IsOptional()
  @IsNumber()
  @Min(0)
  hourlyRate?: number;

  @IsOptional()
  @IsString()
  @MaxLength(10)
  currency?: string;

  @IsOptional()
  @IsBoolean()
  isRepOfMultilingualLSP?: boolean;

  @IsOptional()
  @IsEnum(WorkingWeekend)
  workingDuringWeekends?: WorkingWeekend;

  @IsOptional()
  @MaxLength(255)
  areaOfStudy?: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  areaOfStudyOther?: string;

  @IsOptional()
  personalExperience?: string;

  @IsOptional()
  cvResumeUrl?: string;

  @IsOptional()
  idProofUrl?: string;

  @IsOptional()
  @MaxLength(255)
  linkedinUrl?: string;

  @IsOptional()
  @MaxLength(255)
  prozUrl?: string;

  @IsOptional()
  @MaxLength(255)
  translatorCafeUrl?: string;

  @IsOptional()
  additionalDetails?: string;
}