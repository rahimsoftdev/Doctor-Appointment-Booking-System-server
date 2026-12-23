import { escapeHtml, getClientBaseUrl, sendMail } from "./mailClient.js";

// Shared MediCare HTML shell for doctor application emails
function buildEmailLayout({ title, badgeText, badgeBg, badgeColor, bodyHtml }) {
  return `
    <!DOCTYPE html>
    <html lang="en">
      <head>
        <meta charset="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <title>${escapeHtml(title)}</title>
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
                    <span style="display:inline-block;padding:6px 12px;border-radius:999px;background-color:${badgeBg};color:${badgeColor};font-size:12px;font-weight:700;">
                      ${escapeHtml(badgeText)}
                    </span>
                    ${bodyHtml}
                  </td>
                </tr>

                <tr>
                  <td style="padding:18px 32px;background-color:#f1f5f9;border-top:1px solid #e2e8f0;text-align:center;">
                    <p style="margin:0;font-size:12px;color:#64748b;">
                      MediCare Portal • Automated Notification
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

// Notify all active admin accounts when a patient submits a Become a Doctor application
export async function sendNewDoctorApplicationAdminEmail({
  adminEmails = [],
  application,
}) {
  if (!Array.isArray(adminEmails) || adminEmails.length === 0 || !application) {
    return null;
  }

  try {
    const reviewUrl = `${getClientBaseUrl()}/dashboard/admin/applications?status=Pending`;
    const safeName = escapeHtml(application.name);
    const safeEmail = escapeHtml(application.email);
    const safeSpecialty = escapeHtml(application.specialization);
    const safeQualification = escapeHtml(application.qualification);
    const safeLicense = escapeHtml(application.licenseNumber);
    const safeChamber = escapeHtml(application.chamberAddress);
    const safeFee = escapeHtml(application.consultationFee);
    const safeReviewUrl = escapeHtml(reviewUrl);

    const bodyHtml = `
      <h2 style="margin:18px 0 10px;font-size:21px;font-weight:700;color:#0f172a;">
        New Doctor Application Received
      </h2>
      <p style="margin:0 0 18px;font-size:14px;line-height:1.6;color:#475569;">
        <strong>${safeName}</strong> has applied to join <strong>MediCare</strong> as a doctor. Please review their credentials and approve or reject the request.
      </p>

      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:0 0 24px;border:1px solid #e2e8f0;border-radius:12px;background-color:#f8fafc;">
        <tr>
          <td style="padding:14px 16px;font-size:13px;line-height:1.7;color:#334155;">
            <div><strong>Applicant:</strong> ${safeName} (${safeEmail})</div>
            <div><strong>Specialization:</strong> ${safeSpecialty}</div>
            <div><strong>Qualification:</strong> ${safeQualification}</div>
            <div><strong>BMDC License:</strong> ${safeLicense}</div>
            <div><strong>Consultation Fee:</strong> BDT ${safeFee}</div>
            <div><strong>Chamber:</strong> ${safeChamber}</div>
          </td>
        </tr>
      </table>

      <table role="presentation" cellspacing="0" cellpadding="0">
        <tr>
          <td style="border-radius:10px;background-color:#0284c7;">
            <a href="${safeReviewUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:12px 24px;font-size:14px;font-weight:700;color:#ffffff;text-decoration:none;">
              Review Applications
            </a>
          </td>
        </tr>
      </table>
    `;

    return await sendMail({
      to: adminEmails,
      subject: `New Doctor Application: ${application.name} (${application.specialization})`,
      text: `New doctor application from ${application.name} (${application.email}) for ${application.specialization}, BMDC: ${application.licenseNumber}. Review here: ${reviewUrl}`,
      html: buildEmailLayout({
        title: "New Doctor Application",
        badgeText: "Pending Admin Review",
        badgeBg: "#fef3c7",
        badgeColor: "#b45309",
        bodyHtml,
      }),
      logLabel: "Doctor application admin alert email",
    });
  } catch (error) {
    console.error("Failed to send admin application alert email:", error.message);
    return null;
  }
}

// Send congratulations email to the applicant once Admin approves their doctor application
export async function sendDoctorApplicationApprovedEmail({ application }) {
  if (!application?.email) return null;

  try {
    const doctorDashboardUrl = `${getClientBaseUrl()}/dashboard/doctor`;
    const safeName = escapeHtml(application.name);
    const safeSpecialty = escapeHtml(application.specialization);
    const safeLicense = escapeHtml(application.licenseNumber);
    const safeDashboardUrl = escapeHtml(doctorDashboardUrl);

    const bodyHtml = `
      <h2 style="margin:18px 0 10px;font-size:22px;font-weight:700;color:#0f172a;">
        Congratulations, ${safeName}!
      </h2>
      <p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#475569;">
        Great news! Your application to join <strong>MediCare</strong> as a <strong>${safeSpecialty}</strong> specialist (BMDC: <strong>${safeLicense}</strong>) has been <strong>approved</strong> by our admin team.
      </p>
      <p style="margin:0 0 24px;font-size:14px;line-height:1.6;color:#64748b;">
        Your account has been upgraded to <strong>Doctor</strong>. You can now open your Doctor Dashboard to configure your weekly consultation days, time slots, and start receiving patient appointments.
      </p>

      <table role="presentation" cellspacing="0" cellpadding="0">
        <tr>
          <td style="border-radius:10px;background-color:#0284c7;">
            <a href="${safeDashboardUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:12px 24px;font-size:14px;font-weight:700;color:#ffffff;text-decoration:none;">
              Open Doctor Dashboard
            </a>
          </td>
        </tr>
      </table>
    `;

    return await sendMail({
      to: application.email,
      subject: "Congratulations! Your Doctor Application is Approved",
      text: `Congratulations ${application.name}! Your doctor application for ${application.specialization} (BMDC: ${application.licenseNumber}) has been approved. Open your Doctor Dashboard: ${doctorDashboardUrl}`,
      html: buildEmailLayout({
        title: "Doctor Application Approved",
        badgeText: "Application Approved",
        badgeBg: "#ccfbf1",
        badgeColor: "#0f766e",
        bodyHtml,
      }),
      logLabel: "Doctor approval congratulations email",
    });
  } catch (error) {
    console.error("Failed to send doctor approval email:", error.message);
    return null;
  }
}
