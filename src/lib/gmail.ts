import { formatMoney, MONTH_NAMES_ES } from './billing';
import { clearCachedGmailToken } from './firebase';
import type { Subscription } from '../types';

export interface AlertEmailDraft {
  to: string[];
  subject: string;
  bodyText: string;
  htmlBody?: string;
}

export interface SendAlertResult {
  email: string;
  ok: boolean;
  status?: number;
  error?: string;
}

function utf8ToBase64(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function utf8ToBase64Url(str: string): string {
  return utf8ToBase64(str).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function encodeMimeHeader(value: string): string {
  // Strip CR/LF to prevent email header injection
  const safe = value.replace(/[\r\n]+/g, ' ').trim();
  return `=?UTF-8?B?${utf8ToBase64(safe)}?=`;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sanitizeHeaderEmail(raw: string): string {
  return raw.replace(/[\r\n<>"']+/g, '').trim().toLowerCase();
}

export function buildSubscriptionAlertDraft(params: {
  subscription: Subscription;
  recipients: string[];
  senderName: string;
  monthIndex0: number;
  year: number;
  customNote?: string;
  appUrl?: string;
}): AlertEmailDraft {
  const { subscription, recipients, senderName, monthIndex0, year, customNote, appUrl } = params;
  const totalMembers = Math.max(1, 1 + (subscription.sharedWithEmails?.length || 0));
  const perPerson = subscription.splitCost
    ? subscription.price / totalMembers
    : subscription.price;
  const monthLabel = `${MONTH_NAMES_ES[monthIndex0]} ${year}`;
  const formattedTotal = formatMoney(subscription.price, subscription.currency);
  const formattedShare = formatMoney(perPerson, subscription.currency);
  const safeUrl = (appUrl || window.location.origin).replace(/\/$/, '');

  const subject = `Recordatorio de pago: ${subscription.name} (${monthLabel})`;

  const lines = [
    `Hola,`,
    ``,
    `${senderName} compartió un recordatorio sobre la suscripción "${subscription.name}".`,
    ``,
    `• Fecha de cobro: Día ${subscription.billingDay} de ${monthLabel}`,
    `• Monto total: ${formattedTotal}`,
    ...(subscription.splitCost && totalMembers > 1
      ? [`• Tu parte (${totalMembers} personas): ${formattedShare}`]
      : []),
    ...(customNote?.trim() ? [``, `Mensaje: ${customNote.trim()}`] : []),
    ``,
    `Si usas Cuota con tu cuenta de Google, puedes ver y compartir este calendario aquí:`,
    safeUrl,
    ``,
    `— Enviado desde Cuota`,
  ];

  const htmlBody = `
  <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #0f172a; max-width: 520px; margin: 0 auto; padding: 24px; background: #f8fafc; border-radius: 16px;">
    <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 16px; padding: 24px;">
      <p style="font-size: 12px; font-weight: 600; color: #64748b; margin: 0 0 8px 0; text-transform: uppercase; letter-spacing: 0.04em;">Recordatorio de suscripción</p>
      <h2 style="font-size: 22px; margin: 0 0 6px 0; color: #0f172a;">${escapeHtml(subscription.name)}</h2>
      <p style="font-size: 14px; color: #475569; margin: 0 0 18px 0;">
        ${escapeHtml(senderName)} te envía una alerta de cobro para <strong>${escapeHtml(monthLabel)}</strong>.
      </p>
      <div style="background: #f1f5f9; border-radius: 12px; padding: 14px 16px; margin-bottom: 18px;">
        <p style="margin: 0 0 6px 0; font-size: 13px; color: #334155;"><strong>Día de cobro:</strong> ${subscription.billingDay} de ${escapeHtml(monthLabel)}</p>
        <p style="margin: 0 0 ${subscription.splitCost && totalMembers > 1 ? '6px' : '0'} 0; font-size: 13px; color: #334155;"><strong>Monto total:</strong> ${escapeHtml(formattedTotal)}</p>
        ${
          subscription.splitCost && totalMembers > 1
            ? `<p style="margin: 0; font-size: 14px; color: #0f172a;"><strong>Tu parte (${totalMembers} personas):</strong> ${escapeHtml(formattedShare)}</p>`
            : ''
        }
      </div>
      ${
        customNote?.trim()
          ? `<p style="font-size: 14px; color: #334155; background: #eff6ff; border-radius: 10px; padding: 12px 14px; margin: 0 0 18px 0;">${escapeHtml(customNote.trim())}</p>`
          : ''
      }
      <a href="${escapeHtml(safeUrl)}" style="display: inline-block; background: #0f172a; color: #ffffff; text-decoration: none; font-size: 13px; font-weight: 600; padding: 10px 18px; border-radius: 10px;">
        Abrir calendario compartido
      </a>
    </div>
    <p style="font-size: 11px; color: #94a3b8; text-align: center; margin: 14px 0 0 0;">
      Enviado con tu permiso desde Cuota
    </p>
  </div>`.trim();

  return {
    to: recipients,
    subject,
    bodyText: lines.join('\n'),
    htmlBody,
  };
}

export function buildMailtoHref(draft: AlertEmailDraft): string {
  const bcc = draft.to.map(sanitizeHeaderEmail).filter(Boolean).join(',');
  const params = new URLSearchParams();
  params.set('subject', draft.subject);
  params.set('body', draft.bodyText);
  return `mailto:${encodeURIComponent(bcc)}?${params.toString()}`;
}

export async function sendAlertEmailsViaGmail(
  accessToken: string,
  draft: AlertEmailDraft
): Promise<SendAlertResult[]> {
  const results: SendAlertResult[] = [];

  for (const rawEmail of draft.to) {
    const email = sanitizeHeaderEmail(rawEmail);
    if (!email) continue;

    const boundary = `cuota_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const parts = [
      `To: ${email}`,
      `Subject: ${encodeMimeHeader(draft.subject)}`,
      `MIME-Version: 1.0`,
      `Content-Type: multipart/alternative; boundary="${boundary}"`,
      ``,
      `--${boundary}`,
      `Content-Type: text/plain; charset="UTF-8"`,
      `Content-Transfer-Encoding: base64`,
      ``,
      utf8ToBase64(draft.bodyText),
      ``,
      `--${boundary}`,
      `Content-Type: text/html; charset="UTF-8"`,
      `Content-Transfer-Encoding: base64`,
      ``,
      utf8ToBase64(draft.htmlBody || `<p>${escapeHtml(draft.bodyText).replace(/\n/g, '<br/>')}</p>`),
      ``,
      `--${boundary}--`,
    ];

    const rawMessage = utf8ToBase64Url(parts.join('\r\n'));

    try {
      const res = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ raw: rawMessage }),
      });

      if (res.status === 401) {
        clearCachedGmailToken();
        results.push({
          email,
          ok: false,
          status: 401,
          error: 'Tu sesión de Gmail expiró. Vuelve a conectar para enviar.',
        });
        // Stop remaining sends since token is invalid
        break;
      }

      if (!res.ok) {
        const errPayload = await res.json().catch(() => null);
        const message =
          errPayload?.error?.message || `Error al enviar (HTTP ${res.status}).`;
        results.push({ email, ok: false, status: res.status, error: message });
      } else {
        results.push({ email, ok: true, status: res.status });
      }
    } catch (err) {
      results.push({
        email,
        ok: false,
        error: err instanceof Error ? err.message : 'Error de red al enviar correo.',
      });
    }
  }

  return results;
}
