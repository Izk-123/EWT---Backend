import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as crypto from 'crypto';
import { User, UserRole, UserStatus } from './user.entity';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import {
  UserNotFoundException,
  UserEmailExistsException,
} from '../common/exceptions/user.exception';

@Injectable()
export class UserService {
  private readonly logger = new Logger(UserService.name);

  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
  ) {}

  async findAll(): Promise<User[]> {
    try {
      return await this.userRepository.find({
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          phoneNumber: true,
          profilePictureUrl: true,
          bio: true,
          role: true,
          isActive: true,
          isAdmin: true,
          createdAt: true,
          updatedAt: true,
        },
        order: { createdAt: 'DESC' },
      });
    } catch (error) {
      this.logger.error(`Failed to fetch users: ${error.message}`);
      throw error;
    }
  }

  async findOne(id: number): Promise<User> {
    try {
      const user = await this.userRepository.findOne({
        where: { id },
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          phoneNumber: true,
          profilePictureUrl: true,
          bio: true,
          role: true,
          isActive: true,
          isAdmin: true,
          lastLoginAt: true,
          createdAt: true,
          updatedAt: true,
        },
        relations: { articles: true }, // Fixed: array to object notation
      });
      
      if (!user) {
        throw new UserNotFoundException(id);
      }
      return user;
    } catch (error) {
      if (error instanceof UserNotFoundException) throw error;
      this.logger.error(`Failed to fetch user ${id}: ${error.message}`);
      throw error;
    }
  }

  async findByEmail(email: string): Promise<User | null> {
    return await this.userRepository.findOne({
      where: { email },
    });
  }

  async findByEmailWithPassword(email: string): Promise<User | null> {
    return await this.userRepository.findOne({
      where: { email },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        password: true,
        role: true,
        isActive: true,
        isAdmin: true,
      },
    });
  }

  async create(createUserDto: CreateUserDto): Promise<User> {
    try {
      const existingUser = await this.findByEmail(createUserDto.email);
      if (existingUser) {
        throw new UserEmailExistsException(createUserDto.email);
      }

      const user = this.userRepository.create({
        ...createUserDto,
        role: createUserDto.role || UserRole.CUSTOMER,
      });
      
      const savedUser = await this.userRepository.save(user);
      this.logger.log(`User created: ${savedUser.email} (${savedUser.role})`);
      
      const { password, ...result } = savedUser;
      return result as User;
    } catch (error) {
      if (error instanceof UserEmailExistsException) throw error;
      this.logger.error(`Failed to create user: ${error.message}`);
      throw error;
    }
  }

  /**
   * Creates a user from a verified Google profile.
   * Google already verified the email, so no OTP step is needed here.
   * A random, never-shared password is generated so comparePassword()
   * still behaves safely if this account is ever probed with the
   * password-login path.
   */
  async createFromGoogle(data: {
    firstName: string;
    lastName: string;
    email: string;
    googleId: string;
    profilePictureUrl?: string;
    role: UserRole;
  }): Promise<User> {
    try {
      const existingUser = await this.findByEmail(data.email);
      if (existingUser) {
        throw new UserEmailExistsException(data.email);
      }

      const randomPassword = crypto.randomBytes(32).toString('hex');

      const user = this.userRepository.create({
        firstName: data.firstName,
        lastName: data.lastName,
        email: data.email,
        password: randomPassword,
        role: data.role,
        googleId: data.googleId,
        profilePictureUrl: data.profilePictureUrl,
        isEmailVerified: true,
        emailVerifiedAt: new Date(),
        status: UserStatus.EMAIL_VERIFIED,
      });

      const savedUser = await this.userRepository.save(user);
      this.logger.log(`User created via Google: ${savedUser.email} (${savedUser.role})`);

      const { password, ...result } = savedUser;
      return result as User;
    } catch (error) {
      if (error instanceof UserEmailExistsException) throw error;
      this.logger.error(`Failed to create user via Google: ${error.message}`);
      throw error;
    }
  }

  /**
   * Links a Google identity to an existing password-based account
   * (same verified email). Doesn't touch the existing password.
   */
  async linkGoogleAccount(userId: number, googleId: string): Promise<void> {
    try {
      await this.userRepository.update(userId, { googleId });
      this.logger.log(`Linked Google account for user: ${userId}`);
    } catch (error) {
      this.logger.error(`Failed to link Google account for user ${userId}: ${error.message}`);
      throw error;
    }
  }

  async findByGoogleId(googleId: string): Promise<User | null> {
    return await this.userRepository.findOne({
      where: { googleId },
    });
  }

  async update(id: number, updateUserDto: UpdateUserDto): Promise<User> {
    try {
      const user = await this.userRepository.findOne({ where: { id } });
      if (!user) {
        throw new UserNotFoundException(id);
      }

      if (updateUserDto.email && updateUserDto.email !== user.email) {
        const existingUser = await this.findByEmail(updateUserDto.email);
        if (existingUser) {
          throw new UserEmailExistsException(updateUserDto.email);
        }
      }

      Object.assign(user, updateUserDto);
      const updatedUser = await this.userRepository.save(user);
      this.logger.log(`User updated: ${updatedUser.email}`);
      
      const { password, ...result } = updatedUser;
      return result as User;
    } catch (error) {
      if (error instanceof UserNotFoundException || error instanceof UserEmailExistsException) {
        throw error;
      }
      this.logger.error(`Failed to update user ${id}: ${error.message}`);
      throw error;
    }
  }

  async updateLastLogin(id: number): Promise<void> {
    try {
      await this.userRepository.update(id, { lastLoginAt: new Date() });
    } catch (error) {
      this.logger.error(`Failed to update last login for user ${id}: ${error.message}`);
      throw error;
    }
  }


async remove(id: number): Promise<void> {
  try {
    // Use a transaction to delete related OTPs and the user atomically
    await this.userRepository.manager.transaction(async (manager) => {
      // 1. Delete OTPs referencing this user
      await manager.createQueryBuilder()
        .delete()
        .from('otps')
        .where('userId = :userId', { userId: id })
        .execute();

      // 2. Delete the user
      const result = await manager.delete(User, id);
      if (result.affected === 0) {
        throw new UserNotFoundException(id);
      }
    });

    this.logger.log(`User deleted: ${id}`);
  } catch (error) {
    if (error instanceof UserNotFoundException) throw error;
    this.logger.error(`Failed to delete user ${id}: ${error.message}`);
    throw error;
  }
}

  async validateUser(email: string, password: string): Promise<User | null> {
    try {
      const user = await this.findByEmailWithPassword(email);
      
      if (!user) {
        return null;
      }

      if (!user.isActive) {
        throw new Error('User account is inactive');
      }

      const isPasswordValid = await user.comparePassword(password);
      if (!isPasswordValid) {
        return null;
      }

      const { password: _, ...result } = user;
      return result as User;
    } catch (error) {
      this.logger.error(`User validation failed: ${error.message}`);
      throw error;
    }
  }

  async findByRole(role: UserRole): Promise<User[]> {
    try {
      return await this.userRepository.find({
        where: { role },
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          phoneNumber: true,
          profilePictureUrl: true,
          bio: true,
          role: true,
          isActive: true,
          isAdmin: true,
          createdAt: true,
          updatedAt: true,
        },
        order: { createdAt: 'DESC' },
      });
    } catch (error) {
      this.logger.error(`Failed to fetch users by role ${role}: ${error.message}`);
      throw error;
    }
  }

  async search(query: string): Promise<User[]> {
    try {
      return await this.userRepository
        .createQueryBuilder('user')
        .where('user.email ILIKE :query', { query: `%${query}%` })
        .orWhere('user.first_name ILIKE :query', { query: `%${query}%` })
        .orWhere('user.last_name ILIKE :query', { query: `%${query}%` })
        .orWhere("CONCAT(user.first_name, ' ', user.last_name) ILIKE :query", { query: `%${query}%` })
        .select([
          'user.id',
          'user.email',
          'user.firstName',
          'user.lastName',
          'user.phoneNumber',
          'user.profilePictureUrl',
          'user.bio',
          'user.role',
          'user.isActive',
          'user.isAdmin',
          'user.createdAt',
          'user.updatedAt',
        ])
        .orderBy('user.createdAt', 'DESC')
        .getMany();
    } catch (error) {
      this.logger.error(`Failed to search users: ${error.message}`);
      throw error;
    }
  }

  async updateProfilePicture(id: number, profilePictureUrl: string): Promise<User> {
    try {
      const user = await this.findOne(id);
      user.profilePictureUrl = profilePictureUrl;
      const updatedUser = await this.userRepository.save(user);
      this.logger.log(`Profile picture updated for user: ${id}`);
      const { password, ...result } = updatedUser;
      return result as User;
    } catch (error) {
      this.logger.error(`Failed to update profile picture for user ${id}: ${error.message}`);
      throw error;
    }
  }
  

async markEmailVerified(userId: number): Promise<void> {
  try {
    // FIX: previously only flipped isEmailVerified, leaving `status` stuck
    // at PENDING_VERIFICATION. Now advances status in step, matching the
    // link-based verifyEmail() flow in VerificationService.
    await this.userRepository.update(userId, {
      isEmailVerified: true,
      emailVerifiedAt: new Date(),
      status: UserStatus.EMAIL_VERIFIED,
    });
    this.logger.log(`User ${userId} email verified`);
  } catch (error) {
    this.logger.error(`Failed to mark email verified for user ${userId}: ${error.message}`);
    throw error;
  }
} 
}