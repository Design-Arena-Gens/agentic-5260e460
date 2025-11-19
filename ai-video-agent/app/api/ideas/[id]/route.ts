import { NextResponse } from 'next/server';
import { updateIdea } from '@/lib/ideas';

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const params = await context.params;
  const id = Number(params.id);
  if (Number.isNaN(id)) {
    return NextResponse.json({ error: 'Invalid id' }, { status: 400 });
  }

  const payload = (await request.json()) as Partial<{
    title: string;
    description: string;
    script: string;
    platform: string;
    status: string;
    scheduledAt: string | null;
    videoUrl: string | null;
  }>;

  const patch: Record<string, unknown> = {};
  if (payload.title) patch.title = payload.title;
  if (payload.description) patch.description = payload.description;
  if (payload.script) patch.script = payload.script;
  if (payload.platform) patch.platform = payload.platform;
  if (payload.status) patch.status = payload.status;
  if ('scheduledAt' in payload) {
    patch.scheduledAt = payload.scheduledAt ? new Date(payload.scheduledAt) : null;
  }
  if ('videoUrl' in payload) {
    patch.videoUrl = payload.videoUrl;
  }

  await updateIdea(id, patch);
  return NextResponse.json({ ok: true });
}
