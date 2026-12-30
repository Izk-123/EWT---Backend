import { IsEmail, IsString, MinLength, MaxLength, IsOptional, IsIn } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { UserRole } from '../../users/user.entity';

export class RegisterDto {
  @ApiProperty({ example: 'Andrew' })
  @IsString()
  @MaxLength(100)
  firstName: string;

  @ApiProperty({ example: 'Kaynyirenda' })
  @IsString()
  @MaxLength(100)
  lastName: string;

  @ApiProperty({ example: 'andrewkaynyirenda@gmail.com' })
  @IsEmail()
  email: string;

  @ApiProperty({ example: 'Test@123456' })
  @IsString()
  @MinLength(8)
  password: string;

  @ApiPropertyOptional({ 
    enum: UserRole, 
    example: UserRole.TRANSLATOR,
    description: 'Role: translator, customer'
  })
  @IsOptional()
  @IsIn([UserRole.TRANSLATOR, UserRole.CUSTOMER])
  role?: UserRole;
}
