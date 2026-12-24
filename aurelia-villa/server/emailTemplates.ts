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
