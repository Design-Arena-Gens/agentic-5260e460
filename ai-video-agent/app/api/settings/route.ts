import { NextResponse } from 'next/server';
import { getSettings, updateSettings } from '@/lib/settings';
import { ensureQStashSchedules } from '@/lib/scheduler';

export async function GET() {
  const settings = await getSettings();
  return NextResponse.json(settings);
}

export async function PUT(request: Request) {
  const payload = (await request.json()) as {
    scriptTemplate?: string;
    ideasPerDay?: number;
  };

  if (typeof payload.scriptTemplate !== 'string' || !payload.scriptTemplate.trim()) {
    return NextResponse.json({ error: 'Invalid script template' }, { status: 400 });
  }

  const ideasPerDay = Number(payload.ideasPerDay);
  if (Number.isNaN(ideasPerDay) || ideasPerDay < 2 || ideasPerDay > 5) {
    return NextResponse.json({ error: 'ideasPerDay must be between 2 and 5' }, { status: 400 });
  }

  await updateSettings({
    scriptTemplate: payload.scriptTemplate.trim(),
    ideasPerDay,
  });

  await ensureQStashSchedules();

  return NextResponse.json({ ok: true });
}
