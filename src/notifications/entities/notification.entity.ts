import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { User } from '../../users/user.entity';

export enum NotificationType {
  SUBMISSION_CONFIRMATION = 'submission_confirmation',
  APPROVAL = 'approval',
  REJECTION = 'rejection',
  STATUS_CHANGE = 'status_change',
  ADMIN_MESSAGE = 'admin_message',
  BULK_ANNOUNCEMENT = 'bulk_announcement',
  JOB_APPLICATION = 'job_application',
  JOB_STATUS_UPDATE = 'job_status_update',
}

@Entity('notifications')
export class Notification {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'user_id' })
  userId: number;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({
    type: 'enum',
    enum: NotificationType,
    default: NotificationType.ADMIN_MESSAGE,
  })
  type: NotificationType;

  @Column()
  title: string;

  @Column({ type: 'text' })
  message: string;

  @Column({ name: 'is_read', default: false })
  isRead: boolean;

  @Column({ name: 'link', nullable: true })
  link: string;

  @Column({ name: 'sender_id', nullable: true })
  senderId: number;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'sender_id' })
  sender: User;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @Column({ name: 'read_at', nullable: true })
  readAt: Date;
}
