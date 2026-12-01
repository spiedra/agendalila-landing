// "La historia" — the founder story. First-person, in Estefanía's own voice;
// this is the section that earns trust by being honest about origin (built
// from inside one real salon, not from an office looking in).

export const founder = {
  eyebrow: "La historia",
  quote:
    "“Construí esto porque no encontraba nada que entendiera cómo trabajo.”",
  paragraphs: [
    "Soy Estefanía. Hace varios años abrí Amorelila Estética en Curridabat — un estudio chiquito, intencional, donde cada clienta tiene su tiempo. Pero la parte administrativa me ahogaba: WhatsApp lleno, un cuaderno gigante, dobles reservas.",
    "Probé las plataformas que existen. Unas estaban en inglés y en dólares; otras eran tan generales que no entendían cómo trabaja un salón como el mío. Así que empecé a construir lo que yo misma necesitaba.",
    "Hoy AgendaLila corre Amorelila todos los días. Si te resuena cómo lo planteo es porque está hecho desde adentro del problema — no desde una oficina mirándolo de afuera.",
  ],
  badge: "Hecho desde un estudio real",
  name: "Estefanía Sánchez",
  role: "Fundadora · Amorelila & AgendaLila",
  // Counted in the app's database on 2026-12-01: every appointment Amorelila
  // booked through AgendaLila, the ones later cancelled included. A
  // real count only (see content.md § Truth): recount before changing it.
  usage: {
    value: "343",
    label: "citas gestionadas en Amorelila con AgendaLila desde abril 2026",
  },
  // The studio's own site, so a visitor can check that it exists.
  studio: { label: "Conocé Amorelila", href: "https://amorelila.com" },
  photo: "/photos/estefania-profile.jpg",
  alt: "Estefanía Sánchez, fundadora de Amorelila Estética y AgendaLila",
} as const;
