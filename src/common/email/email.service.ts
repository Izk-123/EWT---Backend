import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SendMailClient } from 'zeptomail';
import { EmailOptions } from './email.interface';
import { verificationTemplate } from './templates/verification.template';
import { approvalTemplate } from './templates/approval.template';
import { rejectionTemplate } from './templates/rejection.template';
import { welcomeTemplate } from './templates/welcome.template';
import { resetPasswordTemplate } from './templates/reset-password.template';

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);
  private client: SendMailClient;

  constructor(private configService: ConfigService) {
    const url = this.configService.get<string>('ZEPTOMAIL_URL');
    const token = this.configService.get<string>('ZEPTOMAIL_TOKEN');
    this.client = new SendMailClient({ url, token });
  }

  private toRecipientArray(to: string | string[]) {
    const list = Array.isArray(to) ? to : [to];
    return list.map((email) => ({
      email_address: { address: email },
    }));
  }

  async sendEmail(options: EmailOptions): Promise<void> {
    try {
      const fromAddress =
        options.from || this.configService.get<string>('FROM_EMAIL') || 'noreply@earthwidemw.com';
      const fromName = this.configService.get<string>('FROM_NAME') || 'EarthWide Translations';

      const payload: any = {
        from: {
          address: fromAddress,
          name: fromName,
        },
        to: this.toRecipientArray(options.to),
        subject: options.subject,
        htmlbody: options.html,
      };

      if (options.cc) {
        payload.cc = this.toRecipientArray(options.cc);
      }
      if (options.bcc) {
        payload.bcc = this.toRecipientArray(options.bcc);
      }
      if (options.replyTo) {
        payload.reply_to = [{ address: options.replyTo }];
      }

      const resp = await this.client.sendMail(payload);

      this.logger.log(`Email sent to ${options.to} via ZeptoMail`);
    } catch (error: any) {
      const message = error?.message || JSON.stringify(error);
      this.logger.error(`Failed to send email: ${message}`);
      throw new BadRequestException('Failed to send email');
    }
  }

  async sendVerificationEmail(email: string, firstName: string, token: string): Promise<void> {
    const frontendUrl = this.configService.get<string>('FRONTEND_URL');
    const verificationUrl = `${frontendUrl}/verify-email?token=${token}&email=${email}`;

    await this.sendEmail({
      to: email,
      subject: verificationTemplate.subject,
      html: verificationTemplate.html({
        firstName,
        verificationUrl,
        frontendUrl,
      }),
    });
  }

  async sendApprovalEmail(email: string, firstName: string): Promise<void> {
    const frontendUrl = this.configService.get<string>('FRONTEND_URL');

    await this.sendEmail({
      to: email,
      subject: approvalTemplate.subject,
      html: approvalTemplate.html({ firstName, frontendUrl }),
    });
  }

  async sendRejectionEmail(email: string, firstName: string, reason: string): Promise<void> {
    const frontendUrl = this.configService.get<string>('FRONTEND_URL');

    await this.sendEmail({
      to: email,
      subject: rejectionTemplate.subject,
      html: rejectionTemplate.html({ firstName, reason, frontendUrl }),
    });
  }

  async sendWelcomeEmail(email: string, firstName: string): Promise<void> {
    const frontendUrl = this.configService.get<string>('FRONTEND_URL');

    await this.sendEmail({
      to: email,
      subject: welcomeTemplate.subject,
      html: welcomeTemplate.html({ firstName, frontendUrl }),
    });
  }

  async sendResetPasswordEmail(email: string, firstName: string, resetToken: string): Promise<void> {
    const frontendUrl = this.configService.get<string>('FRONTEND_URL');
    const resetUrl = `${frontendUrl}/reset-password?token=${resetToken}&email=${email}`;

    await this.sendEmail({
      to: email,
      subject: resetPasswordTemplate.subject,
      html: resetPasswordTemplate.html({ firstName, resetUrl, frontendUrl }),
    });
  }
  
  async sendOtpEmail(email: string, firstName: string, otp: string): Promise<void> {
  await this.sendEmail({
    to: email,
    subject: 'Your Verification Code - EarthWide Translations',
    html: `<h1>Hello ${firstName},</h1><p>Your code is:</p><h2 style="font-size:32px;letter-spacing:4px;">${otp}</h2><p>Expires in 15 minutes.</p>`,
  });
}
}