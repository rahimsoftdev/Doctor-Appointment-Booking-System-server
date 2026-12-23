import {
  escapeHtml,
  getClientBaseUrl,
  sendMail,
} from "../emails/mailClient.js";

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
    const dashboardUrl = `${getClientBaseUrl()}/dashboard`;

    return await sendMail({
      to: email,
      subject: "Congratulations! Welcome to MediCare",
      text: `Congratulations ${name || ""}! You have successfully created your MediCare account. Visit your dashboard: ${dashboardUrl}`,
      html: buildWelcomeEmailHtml({ name, dashboardUrl }),
      logLabel: "Welcome email",
    });
  } catch (error) {
    console.error("Failed to send welcome email:", error.message);
    return null;
  }
}
