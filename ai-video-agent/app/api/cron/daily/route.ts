import { NextResponse } from 'next/server';
import { generateDailyIdeas } from '@/lib/generator';

const DEFAULT_NICHE =
  'AI-powered marketing, creator economy, and short-form video growth strategies';

export async function GET() {
  try {
    const ideas = await generateDailyIdeas(DEFAULT_NICHE);
    return NextResponse.json({ ok: true, ideasGenerated: ideas.length });
  } catch (error) {
    console.error('Daily cron failed', error);
    return NextResponse.json({ ok: false, error: (error as Error).message }, { status: 500 });
  }
}
