// Hero content. The heading is data in parts: `headingLead` is the lines the
// headline breaks into on wide screens (each rises in turn when motion runs),
// and `headingAccent` is the closing phrase, set in lime.
//
// A rubro is a kind of beauty business AgendaLila is for (salón, barbería…);
// `rubros` names them for the strip below the hero.

export const hero = {
  eyebrow: "Software de citas y CRM · Costa Rica",
  headingLead: ["Tu agenda, tu equipo", "y tus clientes"],
  headingAccent: "en un solo lugar",
  lede: "AgendaLila es la plataforma que reemplaza tu cuaderno y los chats de WhatsApp. Hecha por una esteticista que sabe lo que es manejar un estudio de verdad.",
  rubros: ["Salones", "Barberías", "Manicuristas", "Spas", "Estética"],
  // The rubros list's accessible name, read by assistive tech only.
  rubrosLabel: "Para qué negocios",
  ctaPrimary: { label: "Solicitá tu invitación", href: "#solicitar" },
  ctaGhost: { label: "Mirá cómo funciona", href: "#producto" },
  meta: "Acceso por invitación. Onboarding 1-a-1 con el equipo.",
  // The scalloped badge beside the phone. A claim the Agenda feature already
  // makes (features.ts), never an invented one.
  badge: "Sin doble reserva",
} as const;

/** The shape of the hero's copy, for components that take part of it. */
export type Hero = typeof hero;
