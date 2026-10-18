import type { Content, Locale } from '../supabase/functions/_shared/content-contract.mjs';
import type { WorkProject } from '../src/utils/fetchWorksData';

// Future migration contracts only. No existing public component imports or activates this source.
export type ExistingPage = 'home' | 'about' | 'services' | 'works' | 'contact';
export type ExistingSection = 'home.hero' | 'home.services' | 'home.team' | 'home.faq'
  | 'about.introduction' | 'about.team' | 'services.list' | 'contact.details';
export type PublishedSection<T> = {
  entryId: string; revisionId: string; locale: Locale; section: ExistingSection;
  content: T; // No CSS, geometry, fonts, animation controls, or formulas.
};
export type ServiceContent = Pick<Content, 'title' | 'summary' | 'body' | 'media'> & { destinationUrl?: string };
export type TeamContent = Pick<Content, 'title' | 'summary' | 'body' | 'media'> & { role: string; profileUrl?: string };
export type FaqContent = { question: string; answer: Content['body'] };
export type ContactContent = { email?: string; phone?: string; address?: string; destinationUrl?: string };
export interface FuturePublishedContentSource {
  readService(section: ExistingSection, locale: Locale): Promise<PublishedSection<ServiceContent>[]>;
  readTeam(section: ExistingSection, locale: Locale): Promise<PublishedSection<TeamContent>[]>;
  readFaqs(section: ExistingSection, locale: Locale): Promise<PublishedSection<FaqContent>[]>;
  readContact(section: ExistingSection, locale: Locale): Promise<PublishedSection<ContactContent> | null>;
}
export type CurrentWorksSource = {
  source: 'google-sheets';
  readFresh(): Promise<WorkProject[]>;
  homepageLimit: 3;
};
export const currentContentSources = {
  existingVisiblePages: 'application-code',
  existingPageSeo: 'published-cms-page-records',
  works: 'google-sheets',
  blog: 'published-cms-snapshots',
  aiVideo: 'published-cms-snapshots',
} as const;
