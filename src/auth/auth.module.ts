import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { VerificationService } from './verification.service';
import { JwtStrategy } from './strategies/jwt.strategy';
import { UsersModule } from '../users/user.module';
import { User } from '../users/user.entity';
import { Otp } from './otp.entity';       
import { EmailModule } from '../common/email/email.module'; 
import { GoogleAuthModule } from './google/google-auth.module';

@Module({
  imports: [
    UsersModule,
    GoogleAuthModule,
    PassportModule,
    TypeOrmModule.forFeature([User, Otp]),
    EmailModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => ({
        secret: configService.get('JWT_SECRET'),
        signOptions: { expiresIn: '7d' },
      }),
      inject: [ConfigService],
    }),
  ],
  controllers: [AuthController], 
  providers: [AuthService, VerificationService, JwtStrategy],
  exports: [AuthService],
})
export class AuthModule {}