import { NextResponse } from 'next/server';
import { listIdeas, createIdeas } from '@/lib/ideas';
import { getSettings } from '@/lib/settings';
import { generateIdeasAndScripts, buildScriptFromTemplate } from '@/lib/ai';

export async function GET() {
  const ideas = await listIdeas(100);
  return NextResponse.json({ ideas });
}

export async function POST(request: Request) {
  const payload = (await request.json()) as {
    niche?: string;
    prompt?: string;
    ideas?: Array<{
      title: string;
      description: string;
      scriptChunks: {
        hook: string;
        intro: string;
        body: string;
        cta: string;
      };
      platform?: string;
      scheduledAt?: string | null;
    }>;
  };

  const settings = await getSettings();

  let toCreate = payload.ideas;

  if (!toCreate || !toCreate.length) {
    const niche = payload.niche ?? payload.prompt ?? 'AI marketing for short-form video creators';
    const generated = await generateIdeasAndScripts({
      count: Math.max(2, Math.min(settings.ideasPerDay, 5)),
      niche,
      scriptTemplate: settings.scriptTemplate,
    });

    toCreate = generated.map((idea, index) => ({
      title: idea.title,
      description: idea.description,
      platform: index % 2 === 0 ? 'youtube' : 'tiktok',
      scriptChunks: idea.scriptChunks,
      scheduledAt: new Date(Date.now() + (index + 1) * 60 * 60 * 1000).toISOString(),
    }));
  }

  const records = await createIdeas(
    toCreate.map((idea) => ({
      title: idea.title,
      description: idea.description,
      platform: idea.platform ?? 'youtube',
      script: buildScriptFromTemplate(settings.scriptTemplate, idea.scriptChunks),
      scheduledAt: idea.scheduledAt ? new Date(idea.scheduledAt) : null,
      metadata: { scriptChunks: idea.scriptChunks },
    })),
  );

  return NextResponse.json({ ideas: records });
}
