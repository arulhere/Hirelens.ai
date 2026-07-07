const EMAILJS_ENDPOINT = "https://api.emailjs.com/api/v1.0/email/send";

type EmailParams = Record<string, string>;

function getEmailJsConfig() {
  const serviceId = process.env.EMAILJS_SERVICE_ID;
  const publicKey = process.env.EMAILJS_PUBLIC_KEY;
  const privateKey = process.env.EMAILJS_PRIVATE_KEY;

  if (!serviceId || !publicKey || !privateKey) {
    throw new Error("EmailJS environment variables are not configured.");
  }

  if (privateKey === "PASTE_THE_NEW_ROTATED_PRIVATE_KEY_HERE") {
    throw new Error("EmailJS private key placeholder must be replaced before sending email.");
  }

  return { serviceId, publicKey, privateKey };
}

export async function sendEmailJsTemplate(templateId: string, params: EmailParams) {
  const { serviceId, publicKey, privateKey } = getEmailJsConfig();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15_000);

  try {
    const response = await fetch(EMAILJS_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: controller.signal,
      body: JSON.stringify({
        service_id: serviceId,
        template_id: templateId,
        user_id: publicKey,
        accessToken: privateKey,
        template_params: params,
      }),
    });

    if (!response.ok) {
      const retryable =
        response.status === 408 || response.status === 429 || response.status >= 500;
      const message = await response.text().catch(() => "");
      const error = new Error(
        `Email provider rejected the request with status ${response.status}.`,
      ) as Error & { retryable?: boolean; providerStatus?: number; providerMessage?: string };
      error.retryable = retryable;
      error.providerStatus = response.status;
      error.providerMessage = message.slice(0, 160);
      throw error;
    }

    return {
      provider: "emailjs",
      providerMessageId: response.headers.get("x-request-id") ?? null,
      status: response.status,
    };
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      const timeoutError = new Error("Email provider request timed out.") as Error & {
        retryable?: boolean;
      };
      timeoutError.retryable = true;
      throw timeoutError;
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

export function getWelcomeTemplateId() {
  const templateId = process.env.EMAILJS_WELCOME_TEMPLATE_ID;
  if (!templateId) throw new Error("EMAILJS_WELCOME_TEMPLATE_ID is not configured.");
  return templateId;
}

export function getInviteTemplateId() {
  const templateId = process.env.EMAILJS_INVITE_TEMPLATE_ID;
  if (!templateId) throw new Error("EMAILJS_INVITE_TEMPLATE_ID is not configured.");
  return templateId;
}

export function getAppUrl() {
  return process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
}
