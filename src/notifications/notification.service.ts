import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { Notification, NotificationType } from './entities/notification.entity';
import { EmailService } from '../common/email/email.service';

@Injectable()
export class NotificationService {
  private readonly logger = new Logger(NotificationService.name);

  constructor(
    @InjectRepository(Notification)
    private notificationRepository: Repository<Notification>,
    private emailService: EmailService,
  ) {}

  async createNotification(
    userId: number,
    type: NotificationType,
    title: string,
    message: string,
    link?: string,
    senderId?: number,
  ): Promise<Notification> {
    const notification = this.notificationRepository.create({
      userId,
      type,
      title,
      message,
      link,
      senderId,
    });

    const saved = await this.notificationRepository.save(notification);
    this.logger.log(`Notification created for user ${userId}: ${title}`);
    return saved;
  }

  async sendBulkNotifications(
    userIds: number[],
    title: string,
    message: string,
    link?: string,
    sendEmail?: boolean,
    senderId?: number,
  ): Promise<{ sent: number; failed: number }> {
    let sent = 0;
    let failed = 0;

    for (const userId of userIds) {
      try {
        await this.createNotification(
          userId,
          NotificationType.BULK_ANNOUNCEMENT,
          title,
          message,
          link,
          senderId,
        );
        sent++;
      } catch (error) {
        this.logger.error(`Failed to send notification to user ${userId}: ${error.message}`);
        failed++;
      }
    }

    this.logger.log(`Bulk notification sent: ${sent} succeeded, ${failed} failed`);
    return { sent, failed };
  }

  async getUserNotifications(userId: number, limit = 50, offset = 0): Promise<Notification[]> {
    return this.notificationRepository.find({
      where: { userId },
      order: { createdAt: 'DESC' },
      take: limit,
      skip: offset,
      relations: { sender: true },
    });
  }

  async getUnreadCount(userId: number): Promise<number> {
    return this.notificationRepository.count({
      where: { userId, isRead: false },
    });
  }

  async getAllNotifications(limit = 100, offset = 0): Promise<Notification[]> {
    return this.notificationRepository.find({
      order: { createdAt: 'DESC' },
      take: limit,
      skip: offset,
      relations: { user: true, sender: true },
    });
  }

  async markAsRead(notificationId: number, userId: number): Promise<void> {
    const result = await this.notificationRepository.update(
      { id: notificationId, userId },
      { isRead: true, readAt: new Date() },
    );

    if (result.affected === 0) {
      throw new NotFoundException(`Notification ${notificationId} not found`);
    }
  }

  async markAllAsRead(userId: number): Promise<void> {
    await this.notificationRepository.update(
      { userId, isRead: false },
      { isRead: true, readAt: new Date() },
    );
  }

  async deleteNotification(notificationId: number, userId: number): Promise<void> {
    const result = await this.notificationRepository.delete({
      id: notificationId,
      userId,
    });

    if (result.affected === 0) {
      throw new NotFoundException(`Notification ${notificationId} not found`);
    }
  }

  async deleteAllNotifications(userId: number): Promise<void> {
    await this.notificationRepository.delete({ userId });
  }

  // Convenience methods for translator status changes
  async notifyProfileSubmitted(userId: number): Promise<void> {
    await this.createNotification(
      userId,
      NotificationType.SUBMISSION_CONFIRMATION,
      'Profile Submitted for Review',
      'Your translator profile has been submitted for review. You will be notified once it is approved.',
      '/translator',
    );
  }

  async notifyProfileApproved(userId: number): Promise<void> {
    await this.createNotification(
      userId,
      NotificationType.APPROVAL,
      'Profile Approved',
      'Congratulations! Your translator profile has been approved. You can now accept translation jobs.',
      '/translator',
    );
  }

  async notifyProfileRejected(userId: number, reason: string): Promise<void> {
    await this.createNotification(
      userId,
      NotificationType.REJECTION,
      'Profile Update Needed',
      `Your translator profile needs attention: ${reason}`,
      '/translator/submit-profile',
    );
  }

  async notifyStatusChange(userId: number, newStatus: string): Promise<void> {
    await this.createNotification(
      userId,
      NotificationType.STATUS_CHANGE,
      'Application Status Updated',
      `Your translator application status has been updated to: ${newStatus}`,
      '/translator',
    );
  }

  // Admin convenience methods
  async sendAdminMessage(
    userId: number,
    title: string,
    message: string,
    link?: string,
    senderId?: number,
  ): Promise<Notification> {
    return this.createNotification(
      userId,
      NotificationType.ADMIN_MESSAGE,
      title,
      message,
      link,
      senderId,
    );
  }

  async sendAnnouncementToAll(
    title: string,
    message: string,
    link?: string,
    senderId?: number,
  ): Promise<{ sent: number; failed: number }> {
    const users = await this.notificationRepository.manager
      .createQueryBuilder('users', 'user')
      .where('user.is_active = :active', { active: true })
      .getMany();

    const userIds = users.map(u => u.id);
    return this.sendBulkNotifications(userIds, title, message, link, false, senderId);
  }
}
