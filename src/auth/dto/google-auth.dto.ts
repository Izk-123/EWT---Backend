import { IsString, IsOptional } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class GoogleAuthDto {
  @ApiProperty({ 
    description: 'Google ID token from frontend',
    example: 'eyJhbGciOiJSUzI1NiIsImtpZCI6Ii4uLg' 
  })
  @IsString()
  credential: string;

  @ApiPropertyOptional({ 
    description: 'User role to assign',
    enum: ['translator', 'admin', 'customer'],
    default: 'translator'
  })
  @IsOptional()
  @IsString()
  role?: string;
}
