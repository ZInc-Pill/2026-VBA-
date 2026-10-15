import { faqSchema } from './faq';

export const PRODUCTION_ORIGIN = 'https://verybad.agency';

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

export function renderSeoHead(pathname: string, indexable: boolean) {
  const path = normalizePath(pathname);
  const page = pages[path];
  const title = page?.title ?? '404 - Page Not Found | Very Bad Agency';
  const description = page?.description ?? 'The requested page could not be found on Very Bad Agency.';
  const canonical = page ? `${PRODUCTION_ORIGIN}${path}` : null;
  const meta = (attribute: string, name: string, content: string) =>
    `<meta data-vba-seo ${attribute}="${name}" content="${escapeHtml(content)}" />`;
  return [
    `<title data-vba-seo>${escapeHtml(title)}</title>`,
    meta('name', 'description', description),
    meta('name', 'robots', page && indexable ? 'index, follow' : 'noindex, nofollow'),
    ...(canonical ? [`<link data-vba-seo rel="canonical" href="${canonical}" />`] : []),
    meta('property', 'og:title', title),
    meta('property', 'og:description', description),
    meta('property', 'og:type', 'website'),
    meta('property', 'og:site_name', 'Very Bad Agency'),
    meta('property', 'og:locale', 'en_US'),
    ...(canonical ? [meta('property', 'og:url', canonical)] : []),
    meta('property', 'og:image', `${PRODUCTION_ORIGIN}/icons/logo-180.png`),
    meta('property', 'og:image:width', '180'),
    meta('property', 'og:image:height', '180'),
    meta('property', 'og:image:alt', 'Very Bad Agency logo'),
    meta('name', 'twitter:card', 'summary'),
    meta('name', 'twitter:title', title),
    meta('name', 'twitter:description', description),
    meta('name', 'twitter:image', `${PRODUCTION_ORIGIN}/icons/logo-180.png`),
    meta('name', 'twitter:image:alt', 'Very Bad Agency logo'),
    ...(page ? [`<script data-vba-seo id="vba-organization" type="application/ld+json">${JSON.stringify(organization).replace(/</g, '\\u003c')}</script>`] : []),
    ...(path === '/' ? [`<script data-vba-seo id="vba-faq" type="application/ld+json">${JSON.stringify(faqSchema).replace(/</g, '\\u003c')}</script>`] : []),
  ].join('\n      ');
}

export function applyPageSeo(pathname: string) {
  const indexable = document.documentElement.dataset.seoIndexable === 'true'
    && window.location.origin === PRODUCTION_ORIGIN;
  document.head.querySelectorAll('[data-vba-seo]').forEach(element => element.remove());
  document.head.insertAdjacentHTML('beforeend', renderSeoHead(pathname, indexable));
}
