import { NextResponse } from 'next/server';
import { findDueIdeas } from '@/lib/ideas';
import { uploadIdea } from '@/lib/social';

export async function GET() {
  try {
    const dueIdeas = await findDueIdeas(new Date());

    for (const idea of dueIdeas) {
      await uploadIdea({
        ideaId: idea.id,
        platform: idea.platform,
        script: idea.script,
        videoUrl: idea.videoUrl,
        scheduledAt: idea.scheduledAt,
      });
    }

    return NextResponse.json({ ok: true, processed: dueIdeas.length });
  } catch (error) {
    console.error('Uploader cron failed', error);
    return NextResponse.json({ ok: false, error: (error as Error).message }, { status: 500 });
  }
}
