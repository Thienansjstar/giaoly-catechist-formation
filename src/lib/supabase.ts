import { createClient } from '@supabase/supabase-js';
import type { Database } from '../types/database.ts';

/**
 * The Supabase client, typed against the live schema.
 *
 * The old single-file app loaded the SDK from a CDN and had to cope with that
 * script being blocked — `supabaseClient` could be null, and there was a
 * banner for it. Bundling the SDK removes that failure mode entirely: if this
 * module runs at all, the SDK is present.
 *
 * What replaces it is the `<div id="root">` fallback in index.html. If the
 * bundle itself never loads, React never mounts, the fallback is never
 * replaced, and the visitor reads that message instead of a blank page.
 *
 * Config problems are caught here rather than surfacing as confusing 401s.
 */
const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

if (!url || !key) {
  throw new Error(
    'Supabase is not configured: VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY ' +
      'must be set at build time. See .env.',
  );
}

export const supabase = createClient<Database>(url, key);
