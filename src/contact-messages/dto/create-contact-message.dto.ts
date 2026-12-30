import {
  IsString,
  IsOptional,
  IsEmail,
  IsArray,
  MaxLength,
  MinLength,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateContactMessageDto {
  @ApiProperty({ example: 'Jane' })
  @IsString()
  @MaxLength(100)
  firstName: string;

  @ApiProperty({ example: 'Smith' })
  @IsString()
  @MaxLength(100)
  lastName: string;

  @ApiProperty({ example: 'jane@example.com' })
  @IsEmail()
  email: string;

  @ApiPropertyOptional({ example: 'Acme Corp' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  organisation?: string;

  @ApiPropertyOptional({ example: 'English' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  sourceLanguage?: string;

  @ApiPropertyOptional({ example: 'Chichewa' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  targetLanguage?: string;

  @ApiProperty({ example: 'I need translation of a 50-page document...' })
  @IsString()
  @MinLength(10)
  message: string;

  @ApiPropertyOptional({ type: [String], example: ['file1.pdf', 'file2.docx'] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  attachments?: string[];
}
