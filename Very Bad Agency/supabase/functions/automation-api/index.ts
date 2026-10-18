import { createHandler } from '../blog-api/handler.mjs';

// Separate server-to-server credential gate. Human blog-api keeps JWT verification.
Deno.serve(createHandler({
  url: Deno.env.get('SUPABASE_URL'),
  key: Deno.env.get('SUPABASE_ANON_KEY'),
  projectRef: Deno.env.get('CMS_PROJECT_REF'),
  mode: 'automation',
}));
