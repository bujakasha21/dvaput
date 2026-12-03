import nodemailer from "nodemailer";

/** Za umetanje korisničkog teksta (ime, URL) u HTML mail */
export function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

type Mail = { to: string; subject: string; html: string; text: string };

/**
 * Da li mail stvarno stiže do korisnika: SMTP, ili MAIL_TRANSPORT=console za lokalni razvoj/testove
 * (kod se ispiše u terminal). Bez toga kod za potvrdu ne bi stigao, pa se potvrda preskače.
 */
export function mailConfigured() {
  return Boolean(process.env.SMTP_HOST) || process.env.MAIL_TRANSPORT === "console";
}

export async function sendMail(mail: Mail) {
  if (!process.env.SMTP_HOST) {
    // Dev fallback: bez SMTP-a mail ide u terminal
    console.log(`\n📧 [mail] To: ${mail.to}\nSubject: ${mail.subject}\n${mail.text}\n`);
    return;
  }

  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT ?? 587),
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });

  await transporter.sendMail({ from: process.env.MAIL_FROM, ...mail });
}
