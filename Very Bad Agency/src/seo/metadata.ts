import { faqSchema } from './faq';
import { validateSeo } from '../../supabase/functions/_shared/content-contract.mjs';

export const PRODUCTION_ORIGIN = 'https://verybad.agency';

export const existingPageKeys: Record<string, string> = {
  '/': 'site-seo:home', '/about': 'site-seo:about', '/services': 'site-seo:services',
  '/works': 'site-seo:works', '/contact': 'site-seo:contact',
};
export type PublishedSiteSeo = {
  path: string; title: string; description: string; noindex: boolean; revisionId: string;
  social?: { src: string; alt: string; width: number; height: number };
};

export const pages: Record<string, { title: string; description: string }> = {
  '/': {
    title: 'Very Bad Agency | Digital Pharmacy & Design Studio',
    description: 'We are a Digital Pharmacy. We cure bad design. Top-tier UX/UI, Motion Design, and Web Development agency in Tbilisi.',
  },
  '/about': {
    title: 'About Us | Very Bad Agency - Digital Pharmacy',
    description: 'Meet Very Bad Agency, an independent digital studio in Tbilisi combining strategy, design, and development to build clear, purposeful digital experiences.',
  },
  '/services': {
    title: 'Services | Very Bad Agency - UX/UI, Motion Design, Web Development',
    description: 'Explore UX/UI design, brand identity, motion design, 3D design, and web development services from Very Bad Agency.',
  },
  '/works': {
    title: 'Our Work | Very Bad Agency - Portfolio & Case Studies',
    description: 'Explore projects by Very Bad Agency, including brand experiences, motion design, and websites built around strategic design and technical excellence.',
  },
  '/contact': {
    title: "Contact Us | Very Bad Agency - Let's Work Together",
    description: 'Contact Very Bad Agency to discuss your brand, website, or digital experience. Schedule a meeting or reach our independent studio at lab@verybad.agency.',
  },
};

export const organization = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  '@id': `${PRODUCTION_ORIGIN}/#organization`,
  name: 'Very Bad Agency',
  alternateName: 'Digital Pharmacy',
  url: `${PRODUCTION_ORIGIN}/`,
  description: 'Creative UX/UI, motion design, branding, and web development studio in Tbilisi.',
  logo: {
    '@type': 'ImageObject',
    url: `${PRODUCTION_ORIGIN}/icons/logo-180.png`,
    width: 180,
    height: 180,
  },
  sameAs: [
    'https://www.instagram.com/verybad.agency/',
    'https://x.com/VeryBadAgency',
    'https://www.linkedin.com/company/verybadagency',
    'https://dribbble.com/Verybadagency',
  ],
};

export function normalizePath(pathname: string) {
  return pathname.replace(/\/+$/, '') || '/';
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[char]!);
}

export function renderSeoHead(pathname: string, indexable: boolean, published?: PublishedSiteSeo | null) {
  const path = normalizePath(pathname);
  const page = pages[path];
  // Undefined is only the build-time shell; null is an explicit unavailable CMS state.
  const title = published?.title ?? (published === null && page ? 'Page metadata unavailable | Very Bad Agency' : page?.title ?? '404 - Page Not Found | Very Bad Agency');
  const description = published?.description ?? (published === null && page ? 'Page metadata is temporarily unavailable.' : page?.description ?? 'The requested page could not be found on Very Bad Agency.');
  const canonical = page ? `${PRODUCTION_ORIGIN}${path}` : null;
  const social = published?.social ?? { src: '/icons/logo-180.png', alt: 'Very Bad Agency logo', width: 180, height: 180 };
  const meta = (attribute: string, name: string, content: string) =>
    `<meta data-vba-seo ${attribute}="${name}" content="${escapeHtml(content)}" />`;
  return [
    `<title data-vba-seo>${escapeHtml(title)}</title>`,
    meta('name', 'description', description),
    meta('name', 'robots', page && indexable && published !== null && !published?.noindex ? 'index, follow' : 'noindex, nofollow'),
    ...(canonical ? [`<link data-vba-seo rel="canonical" href="${canonical}" />`] : []),
    meta('property', 'og:title', title),
    meta('property', 'og:description', description),
    meta('property', 'og:type', 'website'),
    meta('property', 'og:site_name', 'Very Bad Agency'),
    meta('property', 'og:locale', 'en_US'),
    ...(canonical ? [meta('property', 'og:url', canonical)] : []),
    meta('property', 'og:image', `${PRODUCTION_ORIGIN}${social.src}`),
    meta('property', 'og:image:width', String(social.width)),
    meta('property', 'og:image:height', String(social.height)),
    meta('property', 'og:image:alt', social.alt),
    meta('name', 'twitter:card', published?.social ? 'summary_large_image' : 'summary'),
    meta('name', 'twitter:title', title),
    meta('name', 'twitter:description', description),
    meta('name', 'twitter:image', `${PRODUCTION_ORIGIN}${social.src}`),
    meta('name', 'twitter:image:alt', social.alt),
    ...(page ? [`<script data-vba-seo id="vba-organization" type="application/ld+json">${JSON.stringify(organization).replace(/</g, '\\u003c')}</script>`] : []),
    ...(path === '/' ? [`<script data-vba-seo id="vba-faq" type="application/ld+json">${JSON.stringify(faqSchema).replace(/</g, '\\u003c')}</script>`] : []),
    ...(published ? [`<script data-vba-seo id="vba-published-seo" type="application/json">${JSON.stringify(published).replace(/</g, '\\u003c')}</script>`] : []),
  ].join('\n      ');
}

let currentRequest = 0;
let pending: AbortController | undefined;
export async function applyPageSeo(pathname: string) {
  const path = normalizePath(pathname);
  const request = ++currentRequest;
  pending?.abort();
  const indexable = document.documentElement.dataset.seoIndexable === 'true'
    && window.location.origin === PRODUCTION_ORIGIN;
  const replace = (published?: PublishedSiteSeo | null) => {
    if (request !== currentRequest) return;
    document.head.querySelectorAll('[data-vba-seo]').forEach(element => element.remove());
    document.head.insertAdjacentHTML('beforeend', renderSeoHead(path, indexable, published));
  };
  if (!existingPageKeys[path]) { replace(); return; }
  // The initial document already carries the fresh request-time snapshot. Reuse it only on this route.
  const initial = document.getElementById('vba-published-seo');
  if (initial) {
    try { if (validSiteSeo(JSON.parse(initial.textContent || '{}'), path)) return; } catch { /* Replace malformed state. */ }
  }
  replace(null);
  const controller = pending = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);
  try {
    const response = await fetch(`/api/site-seo?path=${encodeURIComponent(path)}`, { cache: 'no-store', signal: controller.signal });
    if (!response.ok) return;
    const value = await response.json();
    if (validSiteSeo(value, path)) replace(value);
  } catch { /* The explicit unavailable/noindex state remains; never reuse another page's head. */ }
  finally { clearTimeout(timeout); }
}

export function validSiteSeo(value: unknown, path: string): value is PublishedSiteSeo {
  const v = value as PublishedSiteSeo;
  return !!v && v.path === path && !!existingPageKeys[path]
    && validateSeo({ title: v.title, description: v.description, noindex: v.noindex }, { publishing: true }).length === 0
    && /^[0-9a-f-]{36}$/.test(v.revisionId)
    && (!v.social || (/^\/cms-media\/[0-9a-f-]{36}$/.test(v.social.src) && typeof v.social.alt === 'string'
      && !!v.social.alt.trim() && Number.isInteger(v.social.width) && Number.isInteger(v.social.height)
      && v.social.width > 0 && v.social.height > 0 && v.social.width <= 16000 && v.social.height <= 16000));
}
