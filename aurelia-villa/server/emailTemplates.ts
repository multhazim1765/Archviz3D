export function buildOtpEmailHtml(otp: string, type: string): string {
  const heading =
    type === 'email-verification'
      ? 'Verify Your Email Address'
      : type === 'forget-password'
        ? 'Reset Your Access Code'
        : 'Your VMAKITEC ArchViz Sign-In Code';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${heading}</title>
</head>
<body style="margin:0;padding:0;background:#0d1117;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;color:#e2e8f0;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#0d1117;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" style="max-width:520px;background:#131922;border:1px solid #263042;border-radius:16px;overflow:hidden;">
          <tr>
            <td style="padding:24px 28px;border-bottom:1px solid #1f2937;">
              <table role="presentation" cellspacing="0" cellpadding="0">
                <tr>
                  <td style="width:36px;height:36px;background:#f2b84b;color:#0d1117;border-radius:10px;text-align:center;font-weight:900;font-size:18px;line-height:36px;">V</td>
                  <td style="padding-left:12px;">
                    <div style="font-size:15px;font-weight:700;color:#ffffff;line-height:1.2;">VMAKITEC ArchViz 3D</div>
                    <div style="font-size:11px;color:#94a3b8;">VMAKITEC Services and Tech Solutions</div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:28px;">
              <h1 style="margin:0 0 12px;font-size:20px;color:#ffffff;font-weight:700;">${heading}</h1>
              <p style="margin:0 0 20px;font-size:14px;color:#cbd5e1;line-height:1.6;">
                Enter the 6-digit verification code below to securely sign in to the VMAKITEC ArchViz platform.
              </p>
              <div style="background:#0d1117;border:1px solid #f2b84b;border-radius:12px;padding:18px;text-align:center;margin:0 0 20px;">
                <span style="font-family:'Courier New',monospace;font-size:32px;font-weight:800;letter-spacing:10px;color:#f2b84b;">${otp}</span>
              </div>
              <p style="margin:0 0 10px;font-size:13px;color:#cbd5e1;">
                This code expires in <strong>5 minutes</strong> and can only be used once.
              </p>
              <p style="margin:0;font-size:12px;color:#94a3b8;line-height:1.5;">
                <strong>Security notice:</strong> Never share this code with anyone. If you did not request this sign-in code, you can safely ignore this email.
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding:18px 28px;background:#0f141c;border-top:1px solid #1f2937;font-size:11px;color:#64748b;text-align:center;">
              &copy; ${new Date().getFullYear()} VMAKITEC Services and Tech Solutions &middot;
              <a href="https://archviz.vmakitec.tech" style="color:#f2b84b;text-decoration:none;">archviz.vmakitec.tech</a>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export function buildOtpEmailText(otp: string): string {
  return [
    'VMAKITEC ArchViz 3D — Verification Code',
    '',
    `Your 6-digit verification code is: ${otp}`,
    '',
    'This code expires in 5 minutes and can only be used once.',
    'If you did not request this code, please ignore this email.',
    '',
    'https://archviz.vmakitec.tech',
  ].join('\n');
}

export function buildAdminRequestNotifyHtml(params: {
  requesterName: string;
  requesterEmail: string;
  projectName: string;
  projectId: string;
  reason: string;
  adminUrl: string;
}): string {
  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8" /><title>New Project Access Request</title></head>
<body style="margin:0;padding:0;background:#0d1117;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;color:#e2e8f0;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#0d1117;padding:32px 16px;">
    <tr><td align="center">
      <table role="presentation" width="100%" style="max-width:540px;background:#131922;border:1px solid #263042;border-radius:16px;overflow:hidden;">
        <tr><td style="padding:22px 28px;border-bottom:1px solid #1f2937;">
          <div style="font-size:15px;font-weight:700;color:#ffffff;">VMAKITEC ArchViz 3D — Admin Alert</div>
          <div style="font-size:11px;color:#f2b84b;">New Restricted Project Access Request</div>
        </td></tr>
        <tr><td style="padding:26px 28px;">
          <p style="margin:0 0 14px;font-size:14px;color:#cbd5e1;line-height:1.6;">
            A user has requested access to <strong style="color:#ffffff;">${params.projectName} (${params.projectId})</strong>.
          </p>
          <div style="background:#0d1117;border:1px solid #263042;border-radius:12px;padding:16px;margin:0 0 20px;font-size:13px;line-height:1.7;">
            <div><strong style="color:#94a3b8;">Name:</strong> <span style="color:#ffffff;">${params.requesterName}</span></div>
            <div><strong style="color:#94a3b8;">Email:</strong> <span style="color:#f2b84b;">${params.requesterEmail}</span></div>
            <div><strong style="color:#94a3b8;">Reason:</strong> <span style="color:#e2e8f0;">${params.reason}</span></div>
          </div>
          <a href="${params.adminUrl}" style="display:inline-block;padding:12px 22px;background:#f2b84b;color:#0d1117;font-weight:700;font-size:13px;border-radius:10px;text-decoration:none;">
            Review &amp; Approve in Admin Console
          </a>
        </td></tr>
        <tr><td style="padding:16px 28px;background:#0f141c;border-top:1px solid #1f2937;font-size:11px;color:#64748b;text-align:center;">
          &copy; ${new Date().getFullYear()} VMAKITEC Services and Tech Solutions &middot; archviz.vmakitec.tech
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

export function buildActivationEmailHtml(params: {
  userName: string;
  projectName: string;
  activationUrl: string;
  isAdminSetup?: boolean;
}): string {
  const title = params.isAdminSetup
    ? 'Set Your Administrator Password'
    : `Access Approved — ${params.projectName}`;
  const intro = params.isAdminSetup
    ? 'Use the secure button below to set your VMAKITEC ArchViz administrator password.'
    : `Your request to access <strong style="color:#ffffff;">${params.projectName}</strong> has been approved by the VMAKITEC administrator. Click below to set your password and activate your account.`;

  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8" /><title>${title}</title></head>
<body style="margin:0;padding:0;background:#0d1117;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;color:#e2e8f0;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#0d1117;padding:32px 16px;">
    <tr><td align="center">
      <table role="presentation" width="100%" style="max-width:540px;background:#131922;border:1px solid #263042;border-radius:16px;overflow:hidden;">
        <tr><td style="padding:22px 28px;border-bottom:1px solid #1f2937;">
          <div style="font-size:15px;font-weight:700;color:#ffffff;">VMAKITEC ArchViz 3D</div>
          <div style="font-size:11px;color:#94a3b8;">VMAKITEC Services and Tech Solutions</div>
        </td></tr>
        <tr><td style="padding:26px 28px;">
          <h1 style="margin:0 0 12px;font-size:20px;color:#ffffff;font-weight:700;">${title}</h1>
          <p style="margin:0 0 16px;font-size:14px;color:#cbd5e1;line-height:1.6;">Hi ${params.userName || 'there'},</p>
          <p style="margin:0 0 22px;font-size:14px;color:#cbd5e1;line-height:1.6;">${intro}</p>
          <a href="${params.activationUrl}" style="display:inline-block;padding:12px 24px;background:#f2b84b;color:#0d1117;font-weight:700;font-size:14px;border-radius:10px;text-decoration:none;">
            Set Password &amp; Activate Account
          </a>
          <p style="margin:20px 0 0;font-size:12px;color:#94a3b8;line-height:1.5;">
            This single-use link expires in <strong>24 hours</strong>. If you did not expect this email, you can safely ignore it.
          </p>
        </td></tr>
        <tr><td style="padding:16px 28px;background:#0f141c;border-top:1px solid #1f2937;font-size:11px;color:#64748b;text-align:center;">
          &copy; ${new Date().getFullYear()} VMAKITEC Services and Tech Solutions &middot;
          <a href="https://archviz.vmakitec.tech" style="color:#f2b84b;text-decoration:none;">archviz.vmakitec.tech</a>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}
