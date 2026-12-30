import { IsString, IsOptional, IsUrl, IsEmail } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ApplyJobDto {
  @ApiProperty({ example: 'Andrew' })
  @IsString()
  firstName: string;

  @ApiProperty({ example: 'Nyirenda' })
  @IsString()
  lastName: string;

  @ApiProperty({ example: 'ray@gmail.com' })
  @IsEmail()
  email: string;

  @ApiProperty({ example: 'I am applying for this position...' })
  @IsString()
  coverLetter: string;

  @ApiPropertyOptional({ example: 'https://portfolio.com/johndoe' })
  @IsOptional()
  @IsUrl()
  portfolioUrl?: string;
}