import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  ParseIntPipe,
  UseGuards,
  Request,
  Logger,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiParam } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { UserRole } from '../users/user.entity';
import { NotificationService } from './notification.service';
import { EmailService } from '../common/email/email.service';
import { CreateNotificationDto, CreateBulkNotificationDto } from './dto/create-notification.dto';

@ApiTags('notifications')
@Controller('notifications')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class NotificationController {
  private readonly logger = new Logger(NotificationController.name);

  constructor(
    private readonly notificationService: NotificationService,
    private readonly emailService: EmailService,
  ) {}

  // ===== USER ENDPOINTS =====

  @Get()
  @ApiOperation({ summary: 'Get current user notifications' })
  @ApiResponse({ status: 200, description: 'Returns notifications' })
  async getMyNotifications(@Request() req, @Query('limit') limit = 50, @Query('offset') offset = 0) {
    const notifications = await this.notificationService.getUserNotifications(
      req.user.id,
      Math.min(limit, 100),
      offset,
    );
    const unreadCount = await this.notificationService.getUnreadCount(req.user.id);
    return { notifications, unreadCount };
  }

  @Get('unread-count')
  @ApiOperation({ summary: 'Get unread notification count' })
  @ApiResponse({ status: 200, description: 'Returns unread count' })
  async getUnreadCount(@Request() req) {
    const count = await this.notificationService.getUnreadCount(req.user.id);
    return { unreadCount: count };
  }

  @Put(':id/read')
  @ApiOperation({ summary: 'Mark a notification as read' })
  @ApiParam({ name: 'id', description: 'Notification ID' })
  @ApiResponse({ status: 200, description: 'Notification marked as read' })
  async markAsRead(@Param('id', ParseIntPipe) id: number, @Request() req) {
    await this.notificationService.markAsRead(id, req.user.id);
    return { success: true };
  }

  @Put('mark-all-read')
  @ApiOperation({ summary: 'Mark all notifications as read' })
  @ApiResponse({ status: 200, description: 'All notifications marked as read' })
  async markAllAsRead(@Request() req) {
    await this.notificationService.markAllAsRead(req.user.id);
    return { success: true };
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a notification' })
  @ApiParam({ name: 'id', description: 'Notification ID' })
  @ApiResponse({ status: 200, description: 'Notification deleted' })
  async deleteNotification(@Param('id', ParseIntPipe) id: number, @Request() req) {
    await this.notificationService.deleteNotification(id, req.user.id);
    return { success: true };
  }

  @Delete('delete-all')
  @ApiOperation({ summary: 'Delete all notifications' })
  @ApiResponse({ status: 200, description: 'All notifications deleted' })
  async deleteAllNotifications(@Request() req) {
    await this.notificationService.deleteAllNotifications(req.user.id);
    return { success: true };
  }

  // ===== ADMIN ENDPOINTS =====

  @Post('send')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Send notification to a specific user (Admin only)' })
  @ApiResponse({ status: 201, description: 'Notification sent' })
  async sendNotificationToUser(@Body() dto: CreateNotificationDto, @Request() req) {
    const notification = await this.notificationService.sendAdminMessage(
      dto.userId,
      dto.title,
      dto.message,
      dto.link || undefined,
      req.user.id,
    );

    // Also send email if requested
    if (dto.sendEmail && dto.email) {
      try {
        await this.emailService.sendEmail({
          to: dto.email,
          subject: dto.title,
          html: `
            <!DOCTYPE html>
            <html>
            <head><meta charset="utf-8"></head>
            <body style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
              <div style="background: linear-gradient(135deg, #059669, #047857); padding: 30px; border-radius: 10px; text-align: center; color: white;">
                <h1>${dto.title}</h1>
              </div>
              <div style="padding: 30px; background: #f8fafc; border-radius: 0 0 10px 10px;">
                <p>${dto.message}</p>
                <hr>
                <p style="font-size: 12px; color: #94a3b8; text-align: center;">
                  EarthWide Translations
                </p>
              </div>
            </body>
            </html>
          `,
        });
        this.logger.log(`Email sent to ${dto.email}`);
      } catch (error) {
        this.logger.error(`Failed to send email: ${error.message}`);
      }
    }

    return {
      success: true,
      notification,
      message: 'Notification sent successfully',
    };
  }

  @Post('send-bulk')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Send bulk notifications to multiple users (Admin only)' })
  @ApiResponse({ status: 201, description: 'Bulk notifications sent' })
  async sendBulkNotifications(@Body() dto: CreateBulkNotificationDto, @Request() req) {
    const result = await this.notificationService.sendBulkNotifications(
      dto.userIds,
      dto.title,
      dto.message,
      dto.link || undefined,
      dto.sendEmail || false,
      req.user.id,
    );

    return {
      success: true,
      sent: result.sent,
      failed: result.failed,
      message: `Sent to ${result.sent} users, ${result.failed} failed`,
    };
  }

  @Post('send-announcement')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Send announcement to all active users (Admin only)' })
  @ApiResponse({ status: 201, description: 'Announcement sent' })
  async sendAnnouncement(
    @Body() dto: { title: string; message: string; link?: string },
    @Request() req,
  ) {
    const result = await this.notificationService.sendAnnouncementToAll(
      dto.title,
      dto.message,
      dto.link || undefined,
      req.user.id,
    );

    return {
      success: true,
      sent: result.sent,
      failed: result.failed,
      message: `Announcement sent to ${result.sent} users`,
    };
  }

  @Get('admin/all')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Get all notifications (Admin only)' })
  @ApiResponse({ status: 200, description: 'Returns all notifications' })
  async getAllNotifications(@Query('limit') limit = 100, @Query('offset') offset = 0) {
    const notifications = await this.notificationService.getAllNotifications(
      Math.min(limit, 100),
      offset,
    );
    return { notifications };
  }
}
