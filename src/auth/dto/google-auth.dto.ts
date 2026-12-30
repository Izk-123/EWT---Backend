import { IsString, IsOptional, IsIn } from 'class-validator';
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
    enum: ['translator', 'customer'],
    default: 'translator'
  })
  @IsOptional()
  @IsIn(['translator', 'customer'])
  role?: string;
}
