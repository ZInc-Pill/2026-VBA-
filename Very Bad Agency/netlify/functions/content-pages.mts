import { createContentHandler } from "../../content-pages/server";
// No privileged Supabase credentials. This function can read published snapshots only.
export default async (request: Request) =>
  createContentHandler({ env: process.env })(request);
