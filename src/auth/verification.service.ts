import { Injectable, Logger, BadRequestException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User, UserStatus } from '../users/user.entity';
import { EmailService } from '../common/email/email.service';
import { Otp } from './otp.entity'; // <-- new import
import * as crypto from 'crypto';

@Injectable()
export class VerificationService {
  private readonly logger = new Logger(VerificationService.name);

  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
    @InjectRepository(Otp) // <-- inject Otp repository
    private otpRepository: Repository<Otp>,
    private emailService: EmailService,
  ) {}

  // ============================================================
  //  OTP METHODS (new)
  // ============================================================

  /**
   * Generate a 6‑digit OTP, store it, and send via email.
   */
  async generateOtp(user: User): Promise<string> {
    // Remove any unused OTPs for this user to avoid clutter
    await this.otpRepository.delete({ userId: user.id, isUsed: false });

    // Generate random 6‑digit code
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes

    const otp = this.otpRepository.create({
      code,
      userId: user.id,
      expiresAt,
      isUsed: false,
    });
    await this.otpRepository.save(otp);

    // Send OTP via email (method exists in EmailService)
    await this.emailService.sendOtpEmail(user.email, user.firstName, code);

    this.logger.log(`OTP generated for user: ${user.email}`);
    return code;
  }

  /**
   * Verify a 6‑digit OTP for a given user.
   * Throws if invalid or expired.
   */
  async verifyOtp(userId: number, code: string): Promise<boolean> {
    const otp = await this.otpRepository.findOne({
      where: { userId, code, isUsed: false },
      order: { createdAt: 'DESC' },
    });

    if (!otp) {
      throw new BadRequestException('Invalid OTP');
    }

    if (new Date() > otp.expiresAt) {
      throw new BadRequestException('OTP has expired');
    }

    // Mark as used so it cannot be reused
    otp.isUsed = true;
    await this.otpRepository.save(otp);

    this.logger.log(`OTP verified for user ID: ${userId}`);
    return true;
  }

  // ============================================================
  //  LEGACY LINK‑BASED VERIFICATION METHODS (kept for compatibility)
  // ============================================================

  async sendVerificationEmail(user: User): Promise<void> {
    try {
      const token = crypto.randomBytes(32).toString('hex');
      const expires = new Date();
      expires.setHours(expires.getHours() + 24);

      user.verificationToken = token;
      user.verificationTokenExpires = expires;
      await this.userRepository.save(user);

      await this.emailService.sendVerificationEmail(user.email, user.firstName, token);

      this.logger.log(`Verification email sent to: ${user.email}`);
    } catch (error) {
      this.logger.error(`Failed to send verification email: ${error.message}`);
      throw new BadRequestException('Failed to send verification email');
    }
  }

  async verifyEmail(token: string, email: string): Promise<{ message: string; redirectUrl: string }> {
    const user = await this.userRepository.findOne({
      where: { email },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (user.isEmailVerified) {
      throw new BadRequestException('Email already verified');
    }

    if (user.verificationToken !== token) {
      throw new BadRequestException('Invalid verification token');
    }

    if (user.verificationTokenExpires && user.verificationTokenExpires < new Date()) {
      throw new BadRequestException('Verification token has expired. Please request a new one.');
    }

    user.isEmailVerified = true;
    user.emailVerifiedAt = new Date();
    user.status = UserStatus.EMAIL_VERIFIED;
    user.verificationToken = '';
    user.verificationTokenExpires = new Date(0);

    await this.userRepository.save(user);
    this.logger.log(`Email verified for user: ${email}`);

    return {
      message: 'Email verified successfully! Please complete your translator profile.',
      redirectUrl: `${process.env.FRONTEND_URL}/complete-profile/${user.id}`,
    };
  }

  async resendVerification(email: string): Promise<{ message: string }> {
    const user = await this.userRepository.findOne({
      where: { email },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (user.isEmailVerified) {
      throw new BadRequestException('Email already verified');
    }

    await this.sendVerificationEmail(user);

    return {
      message: 'Verification email sent. Please check your inbox.',
    };
  }
}