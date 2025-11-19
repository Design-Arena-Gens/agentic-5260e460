import Dashboard from '@/components/Dashboard';
import { listIdeas } from '@/lib/ideas';
import { getSettings } from '@/lib/settings';

export default async function Home() {
  const [ideas, settings] = await Promise.all([listIdeas(100), getSettings()]);

  const serializedIdeas = ideas.map((idea) => ({
    id: idea.id,
    title: idea.title,
    description: idea.description,
    script: idea.script,
    platform: idea.platform,
    status: idea.status,
    scheduledAt: idea.scheduledAt ? idea.scheduledAt.toISOString() : null,
    videoUrl: idea.videoUrl,
    metadata: idea.metadata,
  }));

  return <Dashboard initialIdeas={serializedIdeas} initialSettings={settings} />;
}
