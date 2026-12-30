import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
  BeforeInsert,
  BeforeUpdate,
  OneToMany,
  OneToOne,
} from 'typeorm';
import { Exclude } from 'class-transformer';
import * as bcrypt from 'bcryptjs';
import { Article } from '../articles/entities/article.entity';
import { Translator } from '../translators/entities/translator.entity';

export enum UserRole {
  ADMIN = 'admin',
  CUSTOMER = 'customer',
  TRANSLATOR = 'translator',
  APPROVED_TRANSLATOR = 'approved_translator',
  EDITOR = 'editor',
}

export enum UserStatus {
  PENDING_VERIFICATION = 'pending_verification',
  EMAIL_VERIFIED = 'email_verified',
  PROFILE_PENDING = 'profile_pending',
  APPROVED = 'approved',
  REJECTED = 'rejected',
  SUSPENDED = 'suspended',
}

@Entity('users')
export class User {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 100, unique: true })
  email: string;

  @Column({ name: 'first_name', length: 100 })
  firstName: string;

  @Column({ name: 'last_name', length: 100 })
  lastName: string;

  @Column({ name: 'phone_number', length: 20, nullable: true })
  phoneNumber: string;

  @Column({ name: 'profile_picture_url', nullable: true })
  profilePictureUrl: string;

  // NEW: set when a user signs up/links their account via "Sign in with Google".
  // Nullable + unique so password-only accounts are unaffected; MySQL allows
  // multiple NULLs under a unique index, so existing rows need no backfill.
  @Column({ name: 'google_id', unique: true, nullable: true })
  googleId?: string;

  @Column({ type: 'text', nullable: true })
  bio: string;

  @Column()
  @Exclude()
  password: string;

  @Column({
    type: 'enum',
    enum: UserRole,
    default: UserRole.TRANSLATOR,
  })
  role: UserRole;

  @Column({
    name: 'status',
    type: 'enum',
    enum: UserStatus,
    default: UserStatus.PENDING_VERIFICATION,
  })
  status: UserStatus;

  @Column({ name: 'is_active', default: true })
  isActive: boolean;

  @Column({ name: 'is_email_verified', default: false })
  isEmailVerified: boolean;

  @Column({ name: 'email_verified_at', nullable: true })
  emailVerifiedAt: Date;

  @Column({ name: 'verification_token', nullable: true })
  verificationToken: string;

  @Column({ name: 'verification_token_expires', nullable: true })
  verificationTokenExpires: Date;

  @Column({ name: 'last_login_at', nullable: true })
  lastLoginAt: Date;

  @Column({ name: 'is_admin', default: false })
  isAdmin: boolean;

  @Column({ name: 'approved_at', nullable: true })
  approvedAt: Date;

  @Column({ name: 'approved_by', nullable: true })
  approvedBy: number;

  @Column({ name: 'rejected_at', nullable: true })
  rejectedAt: Date;

  @Column({ name: 'rejection_reason', type: 'text', nullable: true })
  rejectionReason: string;

  @Column({ name: 'profile_completion_percentage', default: 0 })
  profileCompletionPercentage: number;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @OneToMany(() => Article, (article) => article.author)
  articles: Article[];

  @OneToOne(() => Translator, (translator) => translator.user)
  translatorProfile: Translator;

  // Only hash if password is provided and not already hashed
  @BeforeInsert()
  @BeforeUpdate()
  async hashPassword() {
    // Check if password exists and is not already hashed (starts with $2b$)
    if (this.password && !this.password.startsWith('$2b$')) {
      const salt = await bcrypt.genSalt(10);
      this.password = await bcrypt.hash(this.password, salt);
    }
  }

  async comparePassword(attempt: string): Promise<boolean> {
    return await bcrypt.compare(attempt, this.password);
  }

  get fullName(): string {
    return `${this.firstName} ${this.lastName}`.trim();
  }
}