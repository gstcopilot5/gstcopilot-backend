import { Resend } from "resend";
import { saveFailedEmail, logError } from "./errorLogger";

const resend = new Resend(process.env["RESEND_API_KEY"]);

const DOWNLOAD_URL =
  "https://e9f50ea2-67f8-4006-918f-298d631402dd-00-1ea9okmgynliq.kirk.replit.dev/gst-copilot-extension.zip";

export async function sendLicenseEmail(email: string, licenseKey: string): Promise<void> {
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Your GSTCopilot License Key</title>
</head>
<body style="margin:0;padding:0;background:#f0f7f0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f0f7f0;padding:40px 0;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">

          <!-- Header -->
          <tr>
            <td style="background:#1a7a3c;border-radius:12px 12px 0 0;padding:36px 40px;text-align:center;">
              <p style="margin:0 0 8px 0;font-size:32px;">📊</p>
              <h1 style="margin:0;color:#ffffff;font-size:26px;font-weight:700;letter-spacing:-0.5px;">GSTCopilot</h1>
              <p style="margin:8px 0 0 0;color:#a8d5b5;font-size:14px;">Your AI-powered GST assistant for Chrome</p>
            </td>
          </tr>

          <!-- Welcome body -->
          <tr>
            <td style="background:#ffffff;padding:36px 40px 28px 40px;">
              <h2 style="margin:0 0 12px 0;color:#1a7a3c;font-size:20px;font-weight:700;">Welcome to GSTCopilot! 🎉</h2>
              <p style="margin:0 0 20px 0;color:#374151;font-size:15px;line-height:1.6;">
                Thank you for your purchase. Your license key is ready. Follow the steps below to install the extension and activate your account in under 2 minutes.
              </p>

              <!-- License key box -->
              <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:28px;">
                <tr>
                  <td style="background:#f0f7f0;border:2px solid #1a7a3c;border-radius:10px;padding:20px 24px;text-align:center;">
                    <p style="margin:0 0 8px 0;color:#6b7280;font-size:11px;text-transform:uppercase;letter-spacing:0.08em;font-weight:600;">Your License Key</p>
                    <p style="margin:0;color:#1a7a3c;font-size:20px;font-weight:800;letter-spacing:2px;font-family:'Courier New',Courier,monospace;word-break:break-all;">${licenseKey}</p>
                    <p style="margin:10px 0 0 0;color:#9ca3af;font-size:12px;">Keep this key safe — you'll need it to activate GSTCopilot</p>
                  </td>
                </tr>
              </table>

              <!-- Download button -->
              <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:32px;">
                <tr>
                  <td align="center">
                    <a href="${DOWNLOAD_URL}" style="display:inline-block;background:#1a7a3c;color:#ffffff;text-decoration:none;font-size:16px;font-weight:700;padding:14px 36px;border-radius:8px;">
                      ⬇&nbsp;&nbsp;Download GSTCopilot Extension
                    </a>
                  </td>
                </tr>
              </table>

              <!-- Divider -->
              <hr style="border:none;border-top:1px solid #e5e7eb;margin:0 0 28px 0;" />

              <!-- Installation steps -->
              <h3 style="margin:0 0 20px 0;color:#111827;font-size:16px;font-weight:700;">Installation Instructions</h3>

              <table width="100%" cellpadding="0" cellspacing="0">
                ${[
                  ["1", "Download and extract the ZIP file", "Save the downloaded ZIP to your computer and extract (unzip) it to a folder."],
                  ["2", "Open Chrome and go to <strong style='color:#1a7a3c;'>chrome://extensions</strong>", "Type <code style='background:#f3f4f6;padding:2px 6px;border-radius:4px;font-size:13px;'>chrome://extensions</code> in your Chrome address bar and press Enter."],
                  ["3", "Turn on Developer Mode", "Toggle the <strong>Developer Mode</strong> switch in the top-right corner of the Extensions page."],
                  ["4", "Click <strong>Load unpacked</strong>", "Click the <strong>Load unpacked</strong> button that appears after enabling Developer Mode, then select the extracted folder."],
                  ["5", "Click the GSTCopilot icon", "Find the GSTCopilot icon in your Chrome toolbar (you may need to pin it from the puzzle-piece extensions menu)."],
                  ["6", "Enter your license key and click Activate", `Paste your license key: <br/><strong style="color:#1a7a3c;font-family:'Courier New',Courier,monospace;font-size:13px;">${licenseKey}</strong>`],
                  ["7", "Done! Start using GSTCopilot", "You're all set. Open any GST portal page and GSTCopilot will be ready to assist you. 🚀"],
                ]
                  .map(
                    ([num, title, desc]) => `
                <tr>
                  <td style="padding:0 0 18px 0;">
                    <table width="100%" cellpadding="0" cellspacing="0">
                      <tr>
                        <td width="36" valign="top" style="padding-top:2px;">
                          <div style="width:28px;height:28px;background:#1a7a3c;border-radius:50%;text-align:center;line-height:28px;color:#ffffff;font-size:13px;font-weight:700;">${num}</div>
                        </td>
                        <td style="padding-left:12px;">
                          <p style="margin:0 0 3px 0;color:#111827;font-size:14px;font-weight:600;">${title}</p>
                          <p style="margin:0;color:#6b7280;font-size:13px;line-height:1.5;">${desc}</p>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>`
                  )
                  .join("")}
              </table>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background:#f9fafb;border-radius:0 0 12px 12px;padding:24px 40px;text-align:center;border-top:1px solid #e5e7eb;">
              <p style="margin:0 0 6px 0;color:#6b7280;font-size:13px;">Need help? Reply to this email and we'll get back to you.</p>
              <p style="margin:0;color:#9ca3af;font-size:12px;">© ${new Date().getFullYear()} GSTCopilot · All rights reserved</p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  try {
    const result = await resend.emails.send({
      from: "onboarding@resend.dev",
      to: email,
      subject: "Your GSTCopilot License Key + Installation Guide",
      html,
    });

    if (result.error) {
      throw new Error(result.error.message ?? "Resend returned an error");
    }
  } catch (err) {
    logError("mailer", `Failed to send license email to ${email}`, err);
    saveFailedEmail(email, licenseKey, err);
    throw err; // re-throw so webhook handler knows email failed
  }
}

export async function checkEmailService(): Promise<{ ok: boolean; message: string }> {
  if (!process.env["RESEND_API_KEY"]) {
    return { ok: false, message: "RESEND_API_KEY not configured" };
  }
  return { ok: true, message: "Resend API key configured" };
}
