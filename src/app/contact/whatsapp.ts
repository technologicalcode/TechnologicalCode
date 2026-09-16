/** WhatsApp de TechnologicalCode. Cambiar aquí si rota el número. */
export const WHATSAPP_E164 = '51983446294';

const DEFAULT_QUOTE = 'Hola, quiero cotizar un proyecto con TechnologicalCode.';

export function whatsappHref(message = DEFAULT_QUOTE): string {
  return `https://wa.me/${WHATSAPP_E164}?text=${encodeURIComponent(message)}`;
}
