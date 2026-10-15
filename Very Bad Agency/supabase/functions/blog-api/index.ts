import { createHandler } from './handler.mjs';

Deno.serve(createHandler({
  url: Deno.env.get('SUPABASE_URL'),
  key: Deno.env.get('SUPABASE_ANON_KEY'),
  projectRef: Deno.env.get('CMS_PROJECT_REF'),
}));
