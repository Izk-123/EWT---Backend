import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { User } from '../../users/user.entity';
import { ContactMessageStatus } from '../enums/contact-message-status.enum';

@Entity('contact_messages')
export class ContactMessage {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 100, name: 'first_name' })
  firstName: string;

  @Column({ length: 100, name: 'last_name' })
  lastName: string;

  @Column({ length: 255 })
  email: string;

  @Column({ length: 255, nullable: true })
  organisation: string;

  @Column({ length: 100, nullable: true, name: 'source_language' })
  sourceLanguage: string;

  @Column({ length: 100, nullable: true, name: 'target_language' })
  targetLanguage: string;

  @Column({ type: 'text' })
  message: string;

  @Column({ type: 'text', nullable: true })
  attachments: string;

  @Column({
    type: 'enum',
    enum: ContactMessageStatus,
    default: ContactMessageStatus.PENDING,
  })
  status: ContactMessageStatus;

  @Column({ name: 'admin_notes', type: 'text', nullable: true })
  adminNotes: string;

  @Column({ name: 'replied_at', type: 'timestamp', nullable: true })
  repliedAt: Date;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'replied_by' })
  repliedByUser: User;

  @Column({ name: 'replied_by', nullable: true })
  repliedBy: number;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  get fullName(): string {
    return `${this.firstName} ${this.lastName}`.trim();
  }
}
