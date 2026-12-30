export interface EmailOptions {
  to: string | string[];
  subject: string;
  html: string;
  from?: string;
  replyTo?: string;
  cc?: string | string[];
  bcc?: string | string[];
}

export interface EmailTemplate {
  subject: string;
  html: (data: any) => string;
}

export interface VerificationEmailData {
  firstName: string;
  email: string;
  token: string;
  frontendUrl: string;
  verificationUrl: string;
}

export interface ApprovalEmailData {
  firstName: string;
  email: string;
  frontendUrl: string;
}

export interface RejectionEmailData {
  firstName: string;
  email: string;
  reason: string;
  frontendUrl: string;
}

export interface WelcomeEmailData {
  firstName: string;
  email: string;
  frontendUrl: string;
}

export interface ResetPasswordEmailData {
  firstName: string;
  email: string;
  resetUrl: string;
  frontendUrl: string;
}
