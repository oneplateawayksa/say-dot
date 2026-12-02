import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type',
};

const TRANSCRIBE_MODEL = Deno.env.get('OPENAI_TRANSCRIBE_MODEL') || 'gpt-transcribe';
const GRAMMAR_MODEL = Deno.env.get('OPENAI_GRAMMAR_MODEL') || 'gpt-4o-mini';

type JsonBody = {
  audioBase64?: string;
  mimeType?: string;
  fileName?: string;
};

function json(status: number, body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

function decodeBase64(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function openaiFailureMessage(
  data: { error?: { message?: string; code?: string; type?: string } } | null,
  status: number,
  fallback: string
): string {
  const code = data?.error?.code || data?.error?.type || '';
  const message = String(data?.error?.message || '').trim();
  if (
    status === 429 ||
    code.includes('insufficient_quota') ||
    code.includes('credit_balance_exhausted') ||
    /quota|credits? remaining|billing/i.test(message)
  ) {
    return 'OpenAI has no API credits left. Add billing credits, then try again.';
  }
  return message || fallback;
}

async function readAudioFromRequest(req: Request): Promise<{
  bytes: Uint8Array;
  mimeType: string;
  fileName: string;
}> {
  const contentType = req.headers.get('content-type') || '';

  if (contentType.includes('multipart/form-data')) {
    const form = await req.formData();
    const file = form.get('audio') ?? form.get('file');
    if (!(file instanceof File)) {
      throw new Error('Missing audio file');
    }
    return {
      bytes: new Uint8Array(await file.arrayBuffer()),
      mimeType: file.type || 'audio/mp4',
      fileName: file.name || 'take.m4a',
    };
  }

  const body = (await req.json()) as JsonBody;
  if (!body.audioBase64) {
    throw new Error('Missing audioBase64');
  }
  return {
    bytes: decodeBase64(body.audioBase64),
    mimeType: body.mimeType || 'audio/mp4',
    fileName: body.fileName || 'take.m4a',
  };
}

async function transcribeAudio(
  openaiKey: string,
  bytes: Uint8Array,
  mimeType: string,
  fileName: string
): Promise<string> {
  const form = new FormData();
  form.append(
    'file',
    new Blob([bytes], { type: mimeType }),
    fileName
  );
  form.append('model', TRANSCRIBE_MODEL);
  // gpt-transcribe expects languages[] in multipart; older models use singular `language`.
  if (TRANSCRIBE_MODEL.includes('gpt-transcribe')) {
    form.append('languages[]', 'en');
  } else {
    form.append('language', 'en');
  }
  form.append(
    'prompt',
    'British English practice answer. Keep filler words such as um, uh, er, erm.'
  );

  const res = await fetch('https://api.openai.com/v1/audio/transcriptions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${openaiKey}` },
    body: form,
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(openaiFailureMessage(data, res.status, 'Transcription failed'));
  }
  const text = String(data?.text || '').trim();
  if (!text) throw new Error('Empty transcript');
  return text;
}

async function correctGrammar(openaiKey: string, transcript: string): Promise<string> {
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${openaiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: GRAMMAR_MODEL,
      temperature: 0.2,
      messages: [
        {
          role: 'system',
          content:
            'You correct British English grammar and punctuation in spoken transcripts for Say It Well. Keep the speaker meaning and wording as close as possible. Keep filler words (um, uh, er, erm) and hedges exactly as spoken. Fix only clear grammar, spelling, and punctuation. Return only the corrected transcript text.',
        },
        { role: 'user', content: transcript },
      ],
    }),
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(openaiFailureMessage(data, res.status, 'Grammar correction failed'));
  }
  const text = String(data?.choices?.[0]?.message?.content || '').trim();
  return text || transcript;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const openaiKey = Deno.env.get('OPENAI_API_KEY');
    if (!openaiKey) {
      return json(500, { error: 'OpenAI is not configured' });
    }

    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return json(401, { error: 'Unauthorized' });
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const anon = createClient(supabaseUrl, Deno.env.get('SUPABASE_ANON_KEY')!, {
      global: { headers: { Authorization: authHeader } },
    });

    const {
      data: { user },
      error: userErr,
    } = await anon.auth.getUser();
    if (userErr || !user) {
      return json(401, { error: 'Unauthorized' });
    }

    const audio = await readAudioFromRequest(req);
    if (audio.bytes.byteLength < 1000) {
      return json(400, { error: 'Audio too short or empty' });
    }

    const raw = await transcribeAudio(
      openaiKey,
      audio.bytes,
      audio.mimeType,
      audio.fileName
    );
    const corrected = await correctGrammar(openaiKey, raw);

    return json(200, {
      raw,
      corrected,
      text: corrected,
      model: TRANSCRIBE_MODEL,
      grammarModel: GRAMMAR_MODEL,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Transcription failed';
    console.error('transcribe-audio error', message);
    return json(500, { error: message });
  }
});
