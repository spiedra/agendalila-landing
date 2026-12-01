/**
 * Copy for the "page not found" screen, served with a 404 status for any URL the
 * site doesn't have. Voseo, addressed to the business owner; the call to action
 * is still the site's one CTA (`site.cta`), beside a way back home.
 */
export const notFound = {
  eyebrow: "Error 404",
  title: "Esta página no existe.",
  lede: "Puede que el enlace esté viejo o mal escrito. Lo que buscás seguramente está en el inicio.",
  home: { label: "Volver al inicio", href: "/" },
  pageTitle: "Página no encontrada — AgendaLila",
} as const;
