import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsBoolean, IsEmail, IsNumber, IsString, IsArray } from 'class-validator';
import { NotificationType } from '../entities/notification.entity';

export class CreateNotificationDto {
  @ApiProperty({ description: 'User ID to send notification to' })
  @IsNumber()
  @IsNotEmpty()
  userId: number;

  @ApiPropertyOptional({ description: 'Notification type' })
  @IsOptional()
  type?: NotificationType;

  @ApiProperty({ description: 'Notification title' })
  @IsString()
  @IsNotEmpty()
  title: string;

  @ApiProperty({ description: 'Notification message' })
  @IsString()
  @IsNotEmpty()
  message: string;

  @ApiPropertyOptional({ description: 'Optional link to navigate to' })
  @IsOptional()
  @IsString()
  link?: string;

  @ApiPropertyOptional({ description: 'Send email notification as well' })
  @IsOptional()
  @IsBoolean()
  sendEmail?: boolean;

  @ApiPropertyOptional({ description: 'User email for email notification' })
  @IsOptional()
  @IsEmail()
  email?: string;
}

export class CreateBulkNotificationDto {
  @ApiProperty({ description: 'Array of user IDs' })
  @IsArray()
  @IsNotEmpty()
  userIds: number[];

  @ApiProperty({ description: 'Notification title' })
  @IsString()
  @IsNotEmpty()
  title: string;

  @ApiProperty({ description: 'Notification message' })
  @IsString()
  @IsNotEmpty()
  message: string;

  @ApiPropertyOptional({ description: 'Optional link to navigate to' })
  @IsOptional()
  @IsString()
  link?: string;

  @ApiPropertyOptional({ description: 'Send email notifications as well' })
  @IsOptional()
  @IsBoolean()
  sendEmail?: boolean;
}
