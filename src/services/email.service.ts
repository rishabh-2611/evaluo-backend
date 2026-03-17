import { env } from '../config/env';

interface SendInviteEmailParams {
  toEmail: string;
  toName: string;
  inviterName: string;
  organizationName: string;
  role: string;
  inviteToken: string;
}

export const sendInviteEmail = async (params: SendInviteEmailParams): Promise<void> => {
  const { toEmail, toName, inviterName, organizationName, role, inviteToken } = params;
  const acceptUrl = `${env.APP_URL}/register?code=${inviteToken}`;

  if (!env.BREVO_API_KEY) {
    // Graceful degradation in development
    console.log(`[Email] Invite to ${toEmail} | Role: ${role} | Org: ${organizationName}`);
    console.log(`[Email] Accept URL: ${acceptUrl}`);
    return;
  }

  const roleLabel = role.charAt(0) + role.slice(1).toLowerCase();

  const response = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {
      'api-key': env.BREVO_API_KEY,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      sender: { name: 'Evaluo', email: 'no-reply@evaluo.app' },
      to: [{ email: toEmail, name: toName }],
      subject: `You've been invited to join ${organizationName} on Evaluo`,
      htmlContent: `
        <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;padding:24px;border:1px solid #e5e7eb;border-radius:8px;">
          <h2 style="color:#1d4ed8;">You're invited to Evaluo!</h2>
          <p>Hi ${toName},</p>
          <p><strong>${inviterName}</strong> has invited you to join <strong>${organizationName}</strong> as a <strong>${roleLabel}</strong>.</p>
          <p>Click the button below to accept the invitation and create your account:</p>
          <a href="${acceptUrl}"
             style="display:inline-block;margin:16px 0;padding:12px 24px;background:#1d4ed8;color:#fff;text-decoration:none;border-radius:6px;font-weight:600;">
            Accept Invitation
          </a>
          <p style="color:#6b7280;font-size:14px;">This invitation link expires in 7 days. If you did not expect this invitation, you can safely ignore this email.</p>
        </div>
      `,
    }),
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Brevo API error ${response.status}: ${body}`);
  }
};
