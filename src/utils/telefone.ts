export const telefoneLimpo = (t: string) => t.replace(/[^\d+]/g, "");

/** Número no formato do WhatsApp (com 55 do Brasil quando faltar) */
export function telefoneWhatsApp(t: string) {
  const d = t.replace(/\D/g, "");
  return d.length <= 11 ? `55${d}` : d;
}
