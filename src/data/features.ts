/**
 * "Producto": the five features, in the order an owner discovers them, as the
 * product story in `Features.astro` tells them. Copy lives here; each
 * feature's phone screen is a dedicated component under
 * `components/feature-mocks/`, keyed by `mock`. Inline code in a description
 * is written between `backticks`.
 */

/** One feature of the product story. */
export interface Feature {
  /** The label above the feature's title. */
  eyebrow: string;
  /** The feature's one-word name on the story's tab, where the eyebrow is too
   * long to fit. */
  tab: string;
  title: string;
  description: string;
  /** Plain text, or `{ text, soon: true }` for a capability that is not live
   * yet, which the page marks with a "Próximamente" pill. */
  bullets: readonly (string | { text: string; soon?: boolean })[];
  mock: "agenda" | "crm" | "reminders" | "booking" | "metrics";
}

export const featuresHead = {
  eyebrow: "Producto",
  title: "Todo lo que tu negocio necesita para funcionar.",
  description:
    "Agenda, clientes, recordatorios, tu página de reservas y métricas: todo en una sola plataforma.",
};

/** The pill on anything marked `soon`: it is not live yet (`content.md` § Truth). */
export const soonLabel = "Próximamente";

export const features: readonly Feature[] = [
  {
    eyebrow: "Agenda",
    tab: "Agenda",
    title: "Una vista de tu día que se entiende al toque.",
    description:
      "Citas codificadas por categoría, vista por día / semana / mes, huecos detectados automáticamente. Sin doble reserva, nunca.",
    bullets: [
      "Detecta dobles reservas antes que las hagas vos.",
      "Cada profesional ve solo su agenda.",
      "Buffer entre citas configurable por servicio.",
    ],
    mock: "agenda",
  },
  {
    eyebrow: "Ficha de cliente · CRM",
    tab: "Clientes",
    title: "Te acordás de cada cliente. El sistema se acuerda por vos.",
    description:
      "El historial, las preferencias, las alergias, el cumpleaños — todo guardado y disponible la próxima vez que esa persona se sienta en tu silla.",
    bullets: [
      "Historial completo de servicios, notas y fotos.",
      "Tags personalizables (VIP, alergias, color favorito).",
      "Búsqueda instantánea por nombre, teléfono o servicio.",
    ],
    mock: "crm",
  },
  {
    eyebrow: "Recordatorios",
    tab: "Recordatorios",
    title: "Que no se te pase recordarle a nadie.",
    description:
      "El recordatorio por email se manda solo: confirmación al reservar y aviso el día antes. Y pronto, también por WhatsApp.",
    bullets: [
      "Email automático: confirmación, recordatorio 24h antes y saludo de cumpleaños.",
      { text: "Recordatorios automáticos por WhatsApp", soon: true },
      "Plantillas editables — el tono lo ponés vos.",
    ],
    mock: "reminders",
  },
  {
    eyebrow: "Tu página de reservas",
    tab: "Reservas",
    title: "Tu propia página de reservas — con tu marca, no la nuestra.",
    description:
      "Tu página tiene su propia dirección, `tu-salon.agendalila.com`, con tus colores, tu logo y solo tus servicios. La compartís donde quieras: Instagram, el bio de WhatsApp o una tarjeta.",
    bullets: [
      "Color y logo de tu negocio — no una marca genérica.",
      "Reserva en 4 pasos, optimizada para móvil.",
      "Funciona 24/7 — incluso cuando estás durmiendo.",
    ],
    mock: "booking",
  },
  {
    eyebrow: "Métricas",
    tab: "Métricas",
    title: "Sabés cómo te fue el mes sin abrir Excel.",
    description:
      "Ingresos, reservas, ocupación, retención, servicio más vendido — al toque, sin que tengas que sumar nada a mano. Si algo bajó, te enterás antes de que sea tarde.",
    bullets: [
      "Resumen diario · comparativa mes vs mes.",
      "Tasa de retención y clientes en riesgo.",
      "Export a CSV cuando lo necesités.",
    ],
    mock: "metrics",
  },
];
