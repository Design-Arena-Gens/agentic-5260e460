import { NextResponse } from 'next/server';
import { uploadIdea } from '@/lib/social';

export async function POST(request: Request) {
  const payload = (await request.json()) as {
    ideaId: number;
    platform: string;
    script: string;
    videoUrl?: string | null;
  };

  if (!payload?.ideaId || !payload.platform || !payload.script) {
    return NextResponse.json({ error: 'Missing fields' }, { status: 400 });
  }

  await uploadIdea({
    ideaId: payload.ideaId,
    platform: payload.platform,
    script: payload.script,
    videoUrl: payload.videoUrl,
    scheduledAt: null,
  });

  return NextResponse.json({ ok: true });
}
