import {
  IsString,
  IsOptional,
  IsEnum,
  IsBoolean,
  IsDateString,
  MinLength,
  MaxLength,
  IsArray,
} from 'class-validator';
import { Transform } from 'class-transformer';
import { AnnouncementPriority, AnnouncementStatus } from '../entities/announcement.entity';

export class CreateAnnouncementDto {
  @IsString()
  @MinLength(3)
  @MaxLength(255)
  title: string;

  @IsString()
  @MinLength(10)
  content: string;

  @IsString()
  @IsOptional()
  @MaxLength(500)
  excerpt?: string;

  @IsEnum(AnnouncementPriority)
  @IsOptional()
  priority?: AnnouncementPriority;

  @IsEnum(AnnouncementStatus)
  @IsOptional()
  status?: AnnouncementStatus;

  @IsDateString()
  @IsOptional()
  @Transform(({ value }) => {
    if (!value) return undefined;
    // Ensure date is in proper format
    const date = new Date(value);
    return date.toISOString();
  })
  publishedAt?: string;

  @IsDateString()
  @IsOptional()
  @Transform(({ value }) => {
    if (!value) return undefined;
    const date = new Date(value);
    return date.toISOString();
  })
  expiresAt?: string;

  @IsBoolean()
  @IsOptional()
  @Transform(({ value }) => {
    if (typeof value === 'string') {
      return value === 'true' || value === '1';
    }
    return value;
  })
  isPinned?: boolean;

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  @Transform(({ value }) => {
    if (typeof value === 'string') {
      return value.split(',').map((tag: string) => tag.trim());
    }
    return value;
  })
  tags?: string[];

  @IsString()
  @IsOptional()
  imageUrl?: string;

  @IsString()
  @IsOptional()
  cloudinaryPublicId?: string;

  // Accept these fields but map them to the correct ones
  @IsOptional()
  targetAudience?: string;

  @IsOptional()
  ctaText?: string;

  @IsOptional()
  ctaUrl?: string;
}