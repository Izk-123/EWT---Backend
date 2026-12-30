import { EmailTemplate } from '../email.interface';

export const rejectionTemplate: EmailTemplate = {
  subject: 'Update on Your Translator Application',
  html: (data: { firstName: string; reason: string; frontendUrl: string }) => `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Application Update</title>
</head>
<body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
  <div style="background: linear-gradient(135deg, #dc2626, #991b1b); padding: 30px; border-radius: 10px; text-align: center; color: white;">
    <h1 style="margin: 0; font-size: 28px;">Application Update</h1>
  </div>
  
  <div style="background: #f8fafc; padding: 30px; border-radius: 0 0 10px 10px; border: 1px solid #e2e8f0; border-top: none;">
    <h2 style="color: #1e293b;">Dear ${data.firstName},</h2>
    <p>Thank you for your interest in joining <strong>EarthWide Translations</strong> as a translator.</p>
    <p>After careful review, we regret to inform you that your application has <strong style="color: #dc2626;">not been approved</strong> at this time.</p>
    
    <div style="background: #fef2f2; padding: 15px; border-radius: 8px; border-left: 4px solid #dc2626; margin: 20px 0;">
      <p style="margin: 0; font-weight: bold; color: #991b1b;">Reason for rejection:</p>
      <p style="margin: 5px 0 0; color: #7f1d1d;">${data.reason}</p>
    </div>
    
    <p>You are welcome to <strong>reapply</strong> in the future once you have addressed the above concerns.</p>
    <p>If you believe this decision was made in error, please contact our support team.</p>
    
    <br>
    <p style="font-size: 14px; color: #475569;">Best regards,<br><strong>EarthWide Translations Team</strong></p>
  </div>
</body>
</html>
  `,
};
