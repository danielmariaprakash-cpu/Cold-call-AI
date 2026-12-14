import { RETELL_DEFAULT_FEMALE_VOICES } from '@/constants/tf-energy-kb';
import { listRetellFemaleVoices } from '@/server/retell';

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as { apiKey?: string };
    const apiKey = body.apiKey || process.env.RETELL_API_KEY || '';
    const voices = await listRetellFemaleVoices(apiKey);
    return Response.json({ ok: true, voices });
  } catch (error) {
    return Response.json(
      {
        ok: false,
        error: error instanceof Error ? error.message : 'Failed to list voices',
        voices: RETELL_DEFAULT_FEMALE_VOICES,
      },
      { status: 200 }
    );
  }
}
