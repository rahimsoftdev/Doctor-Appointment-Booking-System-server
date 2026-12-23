import nodemailer from "nodemailer";

let cachedTransporter = null;
let cachedTransporterKey = "";

// Escape dynamic user values before inserting into HTML template
function escapeHtml(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// Create or reuse SMTP transporter (falls back to Ethereal in dev if SMTP creds are unset)
async function getMailTransporter() {
  const host = process.env.SMTP_HOST || "smtp.gmail.com";
  const port = Number(process.env.SMTP_PORT || 465);
  const user = process.env.SMTP_USER?.trim() || "";
  const pass = (process.env.SMTP_PASS || "").replace(/\s+/g, "");

  if (user && pass) {
    const configKey = `${host}:${port}:${user}`;
    if (cachedTransporter && cachedTransporterKey === configKey) {
      return { transporter: cachedTransporter, isTestAccount: false };
    }

    cachedTransporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: { user, pass },
    });
    cachedTransporterKey = configKey;
    return { transporter: cachedTransporter, isTestAccount: false };
  }

  // Dev-only fallback so signup flow can still preview emails before SMTP credentials are added
  if (process.env.NODE_ENV !== "production") {
    if (!cachedTransporter || cachedTransporterKey !== "ethereal") {
      const testAccount = await nodemailer.createTestAccount();
      cachedTransporter = nodemailer.createTransport({
        host: testAccount.smtp.host,
        port: testAccount.smtp.port,
        secure: testAccount.smtp.secure,
        auth: {
          user: testAccount.user,
          pass: testAccount.pass,
        },
      });
      cachedTransporterKey = "ethereal";
    }
    return { transporter: cachedTransporter, isTestAccount: true };
  }

  return null;
}

// Build responsive HTML congratulations email for newly registered users
function buildWelcomeEmailHtml({ name, dashboardUrl }) {
  const safeName = escapeHtml(name || "there");
  const safeUrl = escapeHtml(dashboardUrl);

  return `
    <!DOCTYPE html>
    <html lang="en">
      <head>
        <meta charset="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <title>Welcome to MediCare</title>
      </head>
      <body style="margin:0;padding:0;background-color:#f8fafc;font-family:Arial,Helvetica,sans-serif;color:#0f172a;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:32px 16px;">
          <tr>
            <td align="center">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background-color:#ffffff;border:1px solid #e2e8f0;border-radius:16px;overflow:hidden;">
                <tr>
                  <td style="background-color:#0284c7;padding:28px 32px;text-align:center;">
                    <h1 style="margin:0;font-size:24px;font-weight:700;color:#ffffff;letter-spacing:-0.3px;">
                      MediCare
                    </h1>
                    <p style="margin:6px 0 0;font-size:13px;color:#e0f2fe;">
                      Doctor Appointment Booking System
                    </p>
                  </td>
                </tr>

                <tr>
                  <td style="padding:32px;">
                    <span style="display:inline-block;padding:6px 12px;border-radius:999px;background-color:#ccfbf1;color:#0f766e;font-size:12px;font-weight:700;">
                      Account Verified &amp; Active
                    </span>

                    <h2 style="margin:18px 0 10px;font-size:22px;font-weight:700;color:#0f172a;">
                      Congratulations, ${safeName}!
                    </h2>

                    <p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#475569;">
                      You have successfully created your <strong>MediCare</strong> account. We are glad to have you with us!
                    </p>

                    <p style="margin:0 0 24px;font-size:14px;line-height:1.6;color:#64748b;">
                      You can now browse trusted medical specialists, choose convenient appointment slots, and manage your bookings securely from your dashboard.
                    </p>

                    <table role="presentation" cellspacing="0" cellpadding="0">
                      <tr>
                        <td style="border-radius:10px;background-color:#0284c7;">
                          <a href="${safeUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:12px 24px;font-size:14px;font-weight:700;color:#ffffff;text-decoration:none;">
                            Go to Your Dashboard
                          </a>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>

                <tr>
                  <td style="padding:18px 32px;background-color:#f1f5f9;border-top:1px solid #e2e8f0;text-align:center;">
                    <p style="margin:0;font-size:12px;color:#64748b;">
                      Need help? Reply to this email or visit MediCare Support.
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
    </html>
  `;
}

// Send congratulations email when a new user account is created (Email or Google signup)
export async function sendWelcomeEmail({ name, email }) {
  if (!email) return null;

  try {
    const resolved = await getMailTransporter();
    if (!resolved) {
      console.warn("Skipping welcome email: SMTP credentials not configured.");
      return null;
    }

    const { transporter, isTestAccount } = resolved;
    const fromName = process.env.MAIL_FROM_NAME || "MediCare";
    const fromAddress =
      process.env.SMTP_USER?.trim() || "no-reply@medicare.local";
    const clientUrl = process.env.CLIENT_URL || "http://localhost:3000";
    const dashboardUrl = `${clientUrl}/dashboard`;

    const info = await transporter.sendMail({
      from: `"${fromName}" <${fromAddress}>`,
      to: email,
      subject: "Congratulations! Welcome to MediCare",
      text: `Congratulations ${name || ""}! You have successfully created your MediCare account. Visit your dashboard: ${dashboardUrl}`,
      html: buildWelcomeEmailHtml({ name, dashboardUrl }),
    });

    if (isTestAccount) {
      const previewUrl = nodemailer.getTestMessageUrl(info);
      console.log(`Welcome email preview (Ethereal): ${previewUrl}`);
    } else {
      console.log(`Welcome email sent to ${email} (${info.messageId})`);
    }

    return info;
  } catch (error) {
    console.error("Failed to send welcome email:", error.message);
    return null;
  }
}
