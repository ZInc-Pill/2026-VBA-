import type { Content, Locale } from '../../supabase/functions/_shared/content-contract.mjs';
export const AI_CONTRACT_VERSION: 1;
export const AI_OPERATIONS: readonly string[];
export type SourceRevision = { entry_id: string; locale: Locale; revision_id: string; version: number };
export type AiRequest = {
  contract_version: 1; request_id: string; operation: 'outline'|'draft'|'rewrite'|'translate'|'seo';
  source: SourceRevision; target_locale: Locale; target_version: number; target_slug: string;
  topic: string; brief: string; audience: string;
  sources: { id: string; label: string; url: string; excerpt: string }[]; section_index?: number;
};
export type AiOutput = {
  content?: Content; section?: Content['body']; seo?: Pick<Content['seo'],'title'|'description'>; outline?: string[];
  source_ids: string[]; verification_notes: string[];
};
export type AiProposal = {
  contract_version: 1; id: string; operation: AiRequest['operation']; source: SourceRevision;
  target: {entry_id:string;locale:Locale;expected_version:number;slug:string};
  content?: Content; outline?: string[];
  evidence: {source_ids:string[];verification_notes:string[];human_review_required:true}; status:'proposed';
};
export function validateAiRequest(request: unknown): AiRequest;
export function makeProposal(request: AiRequest, sourceContent: Content, output: AiOutput): AiProposal;
export type JobStore = {
  claim(actor: string, request: AiRequest, limits: {maxAttempts:3;maxConcurrent:1;maxDailyJobs:20}): Promise<{id:string;state:'new'|'retry'|'cached';proposal?:AiProposal}>;
  source(actor:string, source:SourceRevision, targetLocale:Locale, targetVersion:number):Promise<Content>;
  finish(id:string, result:{state:'proposed';proposal:AiProposal}|{state:'failed';code:string;retryable:boolean}):Promise<void>;
};
export function createAiBoundary(options: {
  enabled?:boolean;timeoutMs?:number;
  authorize:(principal:unknown)=>Promise<{id:string;canPropose:boolean}>;
  jobs?:JobStore;
  provider?:{propose(input:{request:AiRequest;source:Content;signal:AbortSignal}):Promise<AiOutput>};
}): (principal: unknown, request: AiRequest) => Promise<AiProposal>;
