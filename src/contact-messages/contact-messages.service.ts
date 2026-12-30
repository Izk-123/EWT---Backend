import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ContactMessage } from './entities/contact-message.entity';
import { ContactMessageStatus } from './enums/contact-message-status.enum';
import { CreateContactMessageDto } from './dto/create-contact-message.dto';
import { UpdateContactMessageDto } from './dto/update-contact-message.dto';
import { EmailService } from '../common/email/email.service';
import { User, UserRole } from '../users/user.entity';

@Injectable()
export class ContactMessagesService {
  private readonly logger = new Logger(ContactMessagesService.name);

  constructor(
    @InjectRepository(ContactMessage)
    private contactMessageRepository: Repository<ContactMessage>,
    private emailService: EmailService,
  ) {}

  async create(dto: CreateContactMessageDto): Promise<ContactMessage> {
    const message = new ContactMessage();
    message.firstName = dto.firstName;
    message.lastName = dto.lastName;
    message.email = dto.email;
    message.organisation = dto.organisation || '';
    message.sourceLanguage = dto.sourceLanguage || '';
    message.targetLanguage = dto.targetLanguage || '';
    message.message = dto.message;
    message.attachments = dto.attachments ? JSON.stringify(dto.attachments) : '';
    message.status = ContactMessageStatus.PENDING;

    const saved = await this.contactMessageRepository.save(message);
    this.logger.log(`Contact message received from ${saved.email}`);

    await this.notifyAdmins(saved);

    return saved;
  }

  async findAll(): Promise<ContactMessage[]> {
    return this.contactMessageRepository.find({
      order: { createdAt: 'DESC' },
      relations: { repliedByUser: true },
    });
  }

  async findOne(id: number): Promise<ContactMessage> {
    const message = await this.contactMessageRepository.findOne({
      where: { id },
      relations: { repliedByUser: true },
    });

    if (!message) {
      throw new NotFoundException(`Contact message with ID ${id} not found`);
    }

    return message;
  }

  async update(id: number, dto: UpdateContactMessageDto): Promise<ContactMessage> {
    const message = await this.findOne(id);

    if (dto.status) {
      message.status = dto.status;
      if (dto.status === ContactMessageStatus.REPLIED && !message.repliedAt) {
        message.repliedAt = new Date();
      }
    }

    if (dto.adminNotes !== undefined) {
      message.adminNotes = dto.adminNotes;
    }

    const saved = await this.contactMessageRepository.save(message);
    this.logger.log(`Contact message ${id} updated to ${message.status}`);
    return saved;
  }

  async remove(id: number): Promise<void> {
    const message = await this.findOne(id);
    await this.contactMessageRepository.remove(message);
    this.logger.log(`Contact message ${id} deleted`);
  }

  async getStats(): Promise<{
    total: number;
    pending: number;
    read: number;
    replied: number;
    archived: number;
  }> {
    const [total, pending, read, replied, archived] = await Promise.all([
      this.contactMessageRepository.count(),
      this.contactMessageRepository.count({ where: { status: ContactMessageStatus.PENDING } }),
      this.contactMessageRepository.count({ where: { status: ContactMessageStatus.READ } }),
      this.contactMessageRepository.count({ where: { status: ContactMessageStatus.REPLIED } }),
      this.contactMessageRepository.count({ where: { status: ContactMessageStatus.ARCHIVED } }),
    ]);

    return { total, pending, read, replied, archived };
  }

  private async notifyAdmins(message: ContactMessage): Promise<void> {
    try {
      const adminUsers = await this.contactMessageRepository.manager
        .createQueryBuilder('users', 'user')
        .where('user.role = :role', { role: UserRole.ADMIN })
        .andWhere('user.is_active = :active', { active: true })
        .getMany();

      if (adminUsers.length === 0) {
        this.logger.warn('No admin users found to notify');
        return;
      }

      const adminEmails = adminUsers.map(a => a.email).filter(Boolean);
      if (adminEmails.length === 0) {
        this.logger.warn('No admin emails found');
        return;
      }

      const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
      const fullName = message.fullName;
      const sourceLang = message.sourceLanguage || 'Not specified';
      const targetLang = message.targetLanguage || 'Not specified';

      await this.emailService.sendEmail({
        to: adminEmails,
        subject: `📩 New Contact Message from ${fullName}`,
        html: `
          <!DOCTYPE html>
          <html>
          <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
          </head>
          <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background: #f8fafc; color: #0f172a;">
            <div style="background: linear-gradient(135deg, #0d6e6e, #0a4a50); padding: 30px; border-radius: 12px 12px 0 0; text-align: center; color: white;">
              <h1 style="margin: 0; font-size: 24px; font-weight: 800;">📩 New Contact Message</h1>
              <p style="margin: 6px 0 0; opacity: 0.8; font-size: 14px;">From ${fullName}</p>
            </div>

            <div style="background: white; padding: 30px; border-radius: 0 0 12px 12px; box-shadow: 0 2px 8px rgba(0,0,0,0.06);">
              <h2 style="font-size: 16px; font-weight: 700; margin: 0 0 16px; color: #0f172a;">Contact Details</h2>

              <table style="width: 100%; border-collapse: collapse; font-size: 14px; margin-bottom: 20px;">
                <tr>
                  <td style="padding: 8px 12px 8px 0; font-weight: 600; color: #475569; width: 120px;">Name</td>
                  <td style="padding: 8px 0; color: #0f172a;">${fullName}</td>
                </tr>
                <tr>
                  <td style="padding: 8px 12px 8px 0; font-weight: 600; color: #475569;">Email</td>
                  <td style="padding: 8px 0; color: #0f172a;"><a href="mailto:${message.email}" style="color: #0d6e6e; text-decoration: none;">${message.email}</a></td>
                </tr>
                ${message.organisation ? `
                <tr>
                  <td style="padding: 8px 12px 8px 0; font-weight: 600; color: #475569;">Organisation</td>
                  <td style="padding: 8px 0; color: #0f172a;">${message.organisation}</td>
                </tr>
                ` : ''}
                <tr>
                  <td style="padding: 8px 12px 8px 0; font-weight: 600; color: #475569;">Source Language</td>
                  <td style="padding: 8px 0; color: #0f172a;">${sourceLang}</td>
                </tr>
                <tr>
                  <td style="padding: 8px 12px 8px 0; font-weight: 600; color: #475569;">Target Language</td>
                  <td style="padding: 8px 0; color: #0f172a;">${targetLang}</td>
                </tr>
                <tr>
                  <td style="padding: 8px 12px 8px 0; font-weight: 600; color: #475569;">Received</td>
                  <td style="padding: 8px 0; color: #0f172a;">${new Date(message.createdAt).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' })}</td>
                </tr>
              </table>

              <div style="border-top: 1.5px solid #e2e8f0; padding-top: 16px;">
                <h3 style="font-size: 14px; font-weight: 700; margin: 0 0 8px; color: #0f172a;">Message</h3>
                <div style="background: #f1f5f9; padding: 16px; border-radius: 8px; font-size: 14px; line-height: 1.7; color: #334155; white-space: pre-wrap;">
                  ${message.message}
                </div>
              </div>

              ${message.attachments ? `
              <div style="border-top: 1.5px solid #e2e8f0; padding-top: 16px; margin-top: 16px;">
                <h3 style="font-size: 14px; font-weight: 700; margin: 0 0 8px; color: #0f172a;">Attachments</h3>
                <div style="background: #f1f5f9; padding: 12px 16px; border-radius: 8px; font-size: 13px; color: #334155;">
                  ${JSON.parse(message.attachments).join(', ')}
                </div>
              </div>
              ` : ''}

              <div style="margin-top: 24px; padding-top: 16px; border-top: 1.5px solid #e2e8f0;">
                <a href="${frontendUrl}/admin/contact-messages/${message.id}" style="display: inline-block; background: #0d6e6e; color: white; padding: 10px 24px; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 14px;">
                  View in Dashboard
                </a>
              </div>

              <hr style="border: none; border-top: 1.5px solid #e2e8f0; margin: 20px 0 12px;">
              <p style="font-size: 12px; color: #94a3b8; text-align: center; margin: 0;">
                EarthWide Translations Ltd<br>
                <a href="${frontendUrl}" style="color: #94a3b8; text-decoration: underline;">${frontendUrl}</a>
              </p>
            </div>
          </body>
          </html>
        `,
      });

      this.logger.log(`Admin notification email sent for contact message ${message.id}`);
    } catch (error) {
      this.logger.error(`Failed to send admin notification: ${error.message}`);
    }
  }
}
