import { Injectable, Logger, UnauthorizedException, ConflictException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UserService } from '../users/user.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { GoogleAuthDto } from './dto/google-auth.dto';
import { AuthResponseDto } from './dto/auth-response.dto';
import { UserResponseDto } from '../users/dto/user-response.dto';
import { User, UserRole, UserStatus } from '../users/user.entity';
import { VerificationService } from './verification.service';
import { GoogleAuthService } from './google/google-auth.service';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private userService: UserService,
    private jwtService: JwtService,
    private verificationService: VerificationService,
    private googleAuthService: GoogleAuthService,
  ) {}

  async login(loginDto: LoginDto): Promise<AuthResponseDto> {
    try {
      this.logger.log(`Login attempt for: ${loginDto.email}`);

      const user = await this.userService.validateUser(
        loginDto.email,
        loginDto.password,
      );

      if (!user) {
        this.logger.warn(`Login failed for: ${loginDto.email}`);
        throw new UnauthorizedException('Invalid email or password');
      }

      await this.userService.updateLastLogin(user.id);

      const payload = {
        email: user.email,
        sub: user.id,
        role: user.role,
      };

      const accessToken = this.jwtService.sign(payload);
      const fullUser = await this.userService.findOne(user.id);

      return {
        accessToken,
        user: {
          id: fullUser.id,
          email: fullUser.email,
          firstName: fullUser.firstName,
          lastName: fullUser.lastName,
          fullName: fullUser.fullName,
          phoneNumber: fullUser.phoneNumber,
          profilePictureUrl: fullUser.profilePictureUrl,
          bio: fullUser.bio,
          role: fullUser.role,
          isActive: fullUser.isActive,
          isAdmin: fullUser.isAdmin,
          lastLoginAt: new Date(),
          createdAt: fullUser.createdAt,
          updatedAt: fullUser.updatedAt,
        },
      };
    } catch (error) {
      if (error instanceof UnauthorizedException) throw error;
      this.logger.error(`Login error: ${error.message}`);
      throw new UnauthorizedException('Login failed');
    }
  }



async register(registerDto: RegisterDto) {
  try {
    this.logger.log(`Registration attempt for: ${registerDto.email}`);

    const existingUser = await this.userService.findByEmail(registerDto.email);
    if (existingUser) {
      throw new ConflictException('Email already exists');
    }

    const role = registerDto.role || UserRole.TRANSLATOR;
    const user = await this.userService.create({
      firstName: registerDto.firstName,
      lastName: registerDto.lastName,
      email: registerDto.email,
      password: registerDto.password,
      role: role,
    });

    // 🔑 Generate and send OTP
    await this.verificationService.generateOtp(user);

    // ✅ Return success WITHOUT accessToken
    return {
      success: true,
      userId: user.id,
      email: user.email,
      message: 'Verification code sent to your email.',
    };
  } catch (error) {
    if (error instanceof ConflictException) throw error;
    this.logger.error(`Registration error: ${error.message}`);
    throw error;
  }
}

  /**
   * Sign up or log in with a Google ID token.
   *
   * - Existing account with this email, no googleId yet -> link Google to it
   *   (password login keeps working exactly as before).
   * - Existing account already linked -> normal login.
   * - No account with this email -> create one. Google already verified the
   *   email, so this skips the OTP step entirely.
   *
   * `isNewUser` tells the frontend whether this was a brand-new signup vs.
   * a returning user, so it can route each case to the right place
   * (returning translators shouldn't be sent back through complete-profile).
   *
   * Same JWT + cookie contract as login(), so the frontend token handling
   * doesn't need to change.
   */
  async loginWithGoogle(googleAuthDto: GoogleAuthDto): Promise<AuthResponseDto> {
    try {
      const payload = await this.googleAuthService.verifyIdToken(googleAuthDto.credential);
      const email = payload.email as string;

      let user = await this.userService.findByEmail(email);
      let isNewUser = false;

      if (!user) {
        const requestedRole = googleAuthDto.role as UserRole | undefined;
        const role = requestedRole && Object.values(UserRole).includes(requestedRole)
          ? requestedRole
          : UserRole.TRANSLATOR;

        this.logger.log(`Creating new user via Google: ${email}`);
        user = await this.userService.createFromGoogle({
          firstName: payload.given_name || 'Google',
          lastName: payload.family_name || 'User',
          email,
          googleId: payload.sub,
          profilePictureUrl: payload.picture,
          role,
        });
        isNewUser = true;
      } else if (!user.googleId) {
        this.logger.log(`Linking existing account to Google: ${email}`);
        await this.userService.linkGoogleAccount(user.id, payload.sub);
      }

      if (!user.isActive) {
        throw new UnauthorizedException('User account is inactive');
      }

      await this.userService.updateLastLogin(user.id);

      const jwtPayload = { email: user.email, sub: user.id, role: user.role };
      const accessToken = this.jwtService.sign(jwtPayload);
      const fullUser = await this.userService.findOne(user.id);

      return {
        accessToken,
        user: UserResponseDto.fromEntity(fullUser),
        isNewUser,
      };
    } catch (error) {
      if (error instanceof UnauthorizedException) throw error;
      this.logger.error(`Google login error: ${error.message}`);
      throw new UnauthorizedException('Google sign-in failed');
    }
  }

  async validateToken(token: string): Promise<any> {
    try {
      return this.jwtService.verify(token);
    } catch (error) {
      throw new UnauthorizedException('Invalid token');
    }
  }

  async logout(): Promise<{ message: string }> {
    return { message: 'Logged out successfully' };
  }

  async getProfile(userId: number): Promise<Partial<User>> {
    try {
      const user = await this.userService.findOne(userId);
      return user;
    } catch (error) {
      this.logger.error(`Failed to get profile for user ${userId}: ${error.message}`);
      throw error;
    }
  }
}