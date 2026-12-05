import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type',
};

const STORAGE_BUCKETS = ['avatars', 'take-audio', 'report-attachments'] as const;

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

async function listAllPaths(
  admin: ReturnType<typeof createClient>,
  bucket: string,
  prefix: string
): Promise<string[]> {
  const paths: string[] = [];
  const queue: string[] = [prefix];
  const seen = new Set<string>();

  while (queue.length > 0) {
    const folder = queue.pop()!;
    if (seen.has(folder)) continue;
    seen.add(folder);

    const { data, error } = await admin.storage.from(bucket).list(folder, {
      limit: 1000,
    });
    if (error) {
      // Missing bucket / empty prefix — nothing to delete.
      if (/not.?found|NoSuchBucket|404/i.test(error.message)) return paths;
      throw new Error(`${bucket}: ${error.message}`);
    }
    if (!data?.length) continue;

    for (const entry of data) {
      // Storage may return this sentinel for empty folders.
      if (!entry.name || entry.name === '.emptyFolderPlaceholder') continue;
      const path = folder ? `${folder}/${entry.name}` : entry.name;
      // Folders have id === null in Storage list responses.
      if (entry.id === null) {
        queue.push(path);
      } else {
        paths.push(path);
      }
    }
  }

  return paths;
}

async function deleteUserStorage(
  admin: ReturnType<typeof createClient>,
  userId: string
) {
  for (const bucket of STORAGE_BUCKETS) {
    const paths = await listAllPaths(admin, bucket, userId);
    for (let i = 0; i < paths.length; i += 100) {
      const chunk = paths.slice(i, i + 100);
      const { error } = await admin.storage.from(bucket).remove(chunk);
      if (error) throw new Error(`${bucket}: ${error.message}`);
    }
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    if (req.method !== 'POST') {
      return json({ error: 'Method not allowed' }, 405);
    }

    const authHeader = req.headers.get('Authorization');
    if (!authHeader) return json({ error: 'Unauthorized' }, 401);

    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
    if (!supabaseUrl || !serviceKey || !anonKey) {
      return json({ error: 'Auth is not configured' }, 500);
    }

    const anon = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const {
      data: { user },
      error: userError,
    } = await anon.auth.getUser();
    if (userError || !user) {
      return json({ error: 'Unauthorized' }, 401);
    }

    const admin = createClient(supabaseUrl, serviceKey);

    // Storage ownership blocks auth.users deletion — clear files first.
    await deleteUserStorage(admin, user.id);

    const { error: deleteError } = await admin.auth.admin.deleteUser(user.id);
    if (deleteError) {
      return json({ error: deleteError.message || 'Could not delete account' }, 500);
    }

    return json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Delete account failed';
    return json({ error: message }, 500);
  }
});
