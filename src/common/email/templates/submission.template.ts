import { EmailTemplate } from '../email.interface';

export const submissionTemplate: EmailTemplate = {
  subject: 'New Translator Profile Submitted for Review',
  html: (data: { 
    adminName: string; 
    translatorName: string; 
    translatorEmail: string; 
    translatorId: number; 
    country: string; 
    languagePair: string; 
    frontendUrl: string;
    submittedAt: string;
  }) => `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>New Translator Submission</title>
  <style>
    body {
      font-family: Arial, sans-serif;
      line-height: 1.6;
      color: #333;
      max-width: 600px;
      margin: 0 auto;
      padding: 20px;
      background-color: #f4f6f9;
    }
    .container {
      background: #ffffff;
      border-radius: 12px;
      overflow: hidden;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
    }
    .header {
      background: linear-gradient(135deg, #059669, #047857);
      padding: 30px;
      text-align: center;
      color: white;
    }
    .header h1 {
      margin: 0;
      font-size: 28px;
      font-weight: 700;
    }
    .header p {
      margin: 8px 0 0;
      opacity: 0.9;
      font-size: 16px;
    }
    .body {
      padding: 30px;
    }
    .body h2 {
      color: #1e293b;
      font-size: 20px;
      margin-top: 0;
    }
    .body p {
      color: #475569;
      font-size: 15px;
      margin: 12px 0;
    }
    .info-card {
      background: #f8fafc;
      padding: 20px;
      border-radius: 8px;
      border: 1px solid #e2e8f0;
      margin: 20px 0;
    }
    .info-card p {
      margin: 8px 0;
      font-size: 14px;
    }
    .info-card strong {
      color: #1e293b;
    }
    .badge {
      display: inline-block;
      background: #dbeafe;
      color: #1e40af;
      padding: 4px 12px;
      border-radius: 20px;
      font-size: 12px;
      font-weight: 600;
    }
    .button {
      display: inline-block;
      padding: 14px 32px;
      background-color: #059669;
      color: white;
      text-decoration: none;
      border-radius: 8px;
      font-weight: 600;
      font-size: 16px;
      margin: 10px 0;
      transition: background-color 0.2s;
    }
    .button:hover {
      background-color: #047857;
    }
    .button-secondary {
      display: inline-block;
      padding: 12px 28px;
      background-color: transparent;
      color: #059669;
      text-decoration: none;
      border-radius: 8px;
      font-weight: 600;
      font-size: 14px;
      border: 2px solid #059669;
      margin: 10px 0 10px 10px;
      transition: all 0.2s;
    }
    .button-secondary:hover {
      background-color: #f0fdf4;
    }
    .footer {
      padding: 20px 30px;
      border-top: 1px solid #e2e8f0;
      text-align: center;
      font-size: 12px;
      color: #94a3b8;
    }
    .footer a {
      color: #059669;
      text-decoration: none;
    }
    .divider {
      border: none;
      border-top: 1px solid #e2e8f0;
      margin: 20px 0;
    }
    .text-center {
      text-align: center;
    }
    .mt-20 {
      margin-top: 20px;
    }
    .mb-10 {
      margin-bottom: 10px;
    }
    @media (max-width: 480px) {
      .header h1 { font-size: 22px; }
      .body { padding: 20px; }
      .button { display: block; text-align: center; }
      .button-secondary { display: block; text-align: center; margin: 10px 0; }
    }
  </style>
</head>
<body>
  <div class="container">
    <!-- Header -->
    <div class="header">
      <h1>New Translator Profile</h1>
      <p>Ready for Your Review</p>
    </div>

    <!-- Body -->
    <div class="body">
      <h2>Hello ${data.adminName},</h2>
      <p>A new translator profile has been submitted for review. Please review the details below at your earliest convenience.</p>

      <!-- Info Card -->
      <div class="info-card">
        <p><strong>Name:</strong> ${data.translatorName}</p>
        <p><strong>Email:</strong> <a href="mailto:${data.translatorEmail}">${data.translatorEmail}</a></p>
        <p><strong>Country:</strong> ${data.country}</p>
        <p><strong>Language Pair:</strong> ${data.languagePair}</p>
        <p><strong>Submitted:</strong> ${data.submittedAt}</p>
        <p style="margin-top: 12px;">
          <span class="badge">Pending Review</span>
        </p>
      </div>

      <p><strong>What to do next:</strong></p>
      <ul style="color: #475569; padding-left: 20px;">
        <li>Review the translator's profile and documents</li>
        <li>Verify their qualifications and experience</li>
        <li>Approve or reject the application</li>
      </ul>

      <!-- Action Buttons -->
      <div class="text-center mt-20">
        <a href="${data.frontendUrl}/dashboard/translators/${data.translatorId}" class="button">
          Review Profile
        </a>
        <br>
        <a href="${data.frontendUrl}/dashboard/translators" class="button-secondary">
          View All Pending
        </a>
      </div>

      <hr class="divider">
      <p style="font-size: 13px; color: #64748b; text-align: center;">
        You are receiving this email because you are an administrator at EarthWide Translations.
      </p>
    </div>

    <!-- Footer -->
    <div class="footer">
      <p style="margin: 0;">
        EarthWide Translations &bull; 
        <a href="${data.frontendUrl}">${data.frontendUrl.replace(/^https?:\/\//, '')}</a>
      </p>
      <p style="margin: 5px 0 0; color: #94a3b8;">
        &copy; ${new Date().getFullYear()} EarthWide Translations Ltd. All rights reserved.
      </p>
    </div>
  </div>
</body>
</html>
  `,
};