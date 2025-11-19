"use client";

import { useCallback, useMemo, useState } from "react";
import { formatScheduleStatus, toInputValue } from "@/lib/time";

type ClientIdea = {
  id: number;
  title: string;
  description: string;
  script: string;
  platform: string;
  status: string;
  scheduledAt: string | null;
  videoUrl: string | null;
  metadata?: Record<string, unknown>;
};

type Settings = {
  scriptTemplate: string;
  ideasPerDay: number;
};

type Props = {
  initialIdeas: ClientIdea[];
  initialSettings: Settings;
};

type IdeaUpdateState = Record<
  number,
  {
    script: string;
    platform: string;
    scheduledAt: string;
  }
>;

const platforms = [
  { label: "YouTube Shorts", value: "youtube" },
  { label: "TikTok", value: "tiktok" },
  { label: "Instagram Reels", value: "instagram" },
];

export default function Dashboard({ initialIdeas, initialSettings }: Props) {
  const [ideas, setIdeas] = useState<ClientIdea[]>(initialIdeas ?? []);
  const [settings, setSettings] = useState<Settings>(initialSettings);
  const [savingSettings, setSavingSettings] = useState(false);
  const [generationLoading, setGenerationLoading] = useState(false);
  const [nichePrompt, setNichePrompt] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [ideaState, setIdeaState] = useState<IdeaUpdateState>(() => {
    const lookup: IdeaUpdateState = {};
    for (const idea of initialIdeas) {
      lookup[idea.id] = {
        script: idea.script,
        platform: idea.platform,
        scheduledAt: toInputValue(idea.scheduledAt),
      };
    }
    return lookup;
  });

  const refreshIdeas = useCallback(async () => {
    const response = await fetch("/api/ideas", { cache: "no-store" });
    const data = await response.json();
    const fetched = (data?.ideas ?? []) as ClientIdea[];
    setIdeas(fetched);
    setIdeaState((prev) => {
      const next: IdeaUpdateState = {};
      for (const idea of fetched) {
        next[idea.id] = {
          script: prev[idea.id]?.script ?? idea.script,
          platform: prev[idea.id]?.platform ?? idea.platform,
          scheduledAt: prev[idea.id]?.scheduledAt ?? toInputValue(idea.scheduledAt),
        };
      }
      return next;
    });
  }, []);

  const handleSaveSettings = useCallback(async () => {
    try {
      setSavingSettings(true);
      const response = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error ?? "Failed to save settings");
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSavingSettings(false);
    }
  }, [settings]);

  const handleGenerate = useCallback(async () => {
    try {
      setGenerationLoading(true);
      const response = await fetch("/api/ideas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ niche: nichePrompt }),
      });
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error ?? "Failed to generate ideas");
      }
      setNichePrompt("");
      await refreshIdeas();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setGenerationLoading(false);
    }
  }, [nichePrompt, refreshIdeas]);

  const handleIdeaUpdate = useCallback(
    (id: number, patch: Partial<{ script: string; platform: string; scheduledAt: string }>) => {
      setIdeaState((prev) => ({
        ...prev,
        [id]: {
          script: patch.script ?? prev[id]?.script ?? "",
          platform: patch.platform ?? prev[id]?.platform ?? "youtube",
          scheduledAt: patch.scheduledAt ?? prev[id]?.scheduledAt ?? "",
        },
      }));
    },
    []
  );

  const persistIdea = useCallback(
    async (idea: ClientIdea) => {
      const state = ideaState[idea.id];
      if (!state) return;

      try {
        const response = await fetch(`/api/ideas/${idea.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            script: state.script,
            platform: state.platform,
            scheduledAt: state.scheduledAt ? new Date(state.scheduledAt).toISOString() : null,
          }),
        });
        if (!response.ok) {
          const data = await response.json();
          throw new Error(data.error ?? "Failed to update idea");
        }
        await refreshIdeas();
      } catch (err) {
        setError((err as Error).message);
      }
    },
    [ideaState, refreshIdeas]
  );

  const triggerUpload = useCallback(
    async (idea: ClientIdea) => {
      const state = ideaState[idea.id];
      if (!state) return;
      try {
        const response = await fetch("/api/upload", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ideaId: idea.id,
            platform: state.platform,
            script: state.script,
            videoUrl: idea.videoUrl,
          }),
        });
        if (!response.ok) {
          const data = await response.json();
          throw new Error(data.error ?? "Upload failed");
        }
        await refreshIdeas();
      } catch (err) {
        setError((err as Error).message);
      }
    },
    [ideaState, refreshIdeas]
  );

  const sortedIdeas = useMemo(() => {
    return [...ideas].sort((a, b) => {
      const aDate = a.scheduledAt ? new Date(a.scheduledAt).getTime() : Number.MAX_SAFE_INTEGER;
      const bDate = b.scheduledAt ? new Date(b.scheduledAt).getTime() : Number.MAX_SAFE_INTEGER;
      return aDate - bDate;
    });
  }, [ideas]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-50">
      <div className="mx-auto max-w-6xl px-6 py-12">
        <header className="mb-12 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight">Agentic Viral Video Ops</h1>
            <p className="text-sm text-slate-300">
              Generates 2-5 viral-ready video ideas daily, drafts scripts, and auto uploads on time.
            </p>
          </div>
          <button
            onClick={refreshIdeas}
            className="rounded-md border border-slate-700 px-4 py-2 text-sm font-medium text-slate-200 transition hover:border-slate-500 hover:text-white"
          >
            Refresh
          </button>
        </header>

        {error && (
          <div className="mb-6 rounded-md border border-red-500 bg-red-500/20 px-4 py-3 text-sm text-red-200">
            {error}
          </div>
        )}

        <section className="mb-12 grid gap-6 md:grid-cols-[2fr,3fr]">
          <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-6">
            <h2 className="text-lg font-medium text-white">Generation Settings</h2>
            <p className="mt-1 text-xs text-slate-400">
              Control the script template tokens and how many ideas you want crafted daily.
            </p>

            <div className="mt-6 space-y-4">
              <label className="flex flex-col gap-2 text-sm text-slate-200">
                Script template
                <textarea
                  className="min-h-[160px] rounded-md border border-slate-700 bg-slate-950/60 px-3 py-2 text-sm text-slate-100 outline-none ring-offset-1 focus:border-slate-500 focus:ring-2 focus:ring-slate-500/40"
                  value={settings.scriptTemplate}
                  onChange={(event) =>
                    setSettings((prev) => ({ ...prev, scriptTemplate: event.target.value }))
                  }
                />
                <span className="text-xs text-slate-500">
                  Use tokens: {"{hook}"}, {"{intro}"}, {"{body}"}, {"{cta}"}.
                </span>
              </label>

              <label className="flex flex-col gap-2 text-sm text-slate-200">
                Ideas per day
                <input
                  type="number"
                  min={2}
                  max={5}
                  className="w-24 rounded-md border border-slate-700 bg-slate-950/60 px-3 py-2 text-sm text-slate-100 outline-none focus:border-slate-500 focus:ring-2 focus:ring-slate-500/40"
                  value={settings.ideasPerDay}
                  onChange={(event) =>
                    setSettings((prev) => ({
                      ...prev,
                      ideasPerDay: Number(event.target.value),
                    }))
                  }
                />
              </label>

              <button
                onClick={handleSaveSettings}
                disabled={savingSettings}
                className="w-full rounded-md bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-white/90 disabled:opacity-50"
              >
                {savingSettings ? "Saving..." : "Save Settings"}
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-6">
            <h2 className="text-lg font-medium text-white">On-demand Idea Batch</h2>
            <p className="mt-1 text-xs text-slate-400">
              Queue an immediate batch aligned with today’s campaigns.
            </p>
            <div className="mt-6 space-y-4">
              <label className="flex flex-col gap-2 text-sm text-slate-200">
                Audience or offer prompt
                <textarea
                  className="min-h-[120px] rounded-md border border-slate-700 bg-slate-950/60 px-3 py-2 text-sm text-slate-100 outline-none focus:border-slate-500 focus:ring-2 focus:ring-slate-500/40"
                  value={nichePrompt}
                  onChange={(event) => setNichePrompt(event.target.value)}
                  placeholder="e.g. Launching an AI-powered idea generator for beginner creators"
                />
              </label>

              <button
                onClick={handleGenerate}
                disabled={generationLoading}
                className="w-full rounded-md bg-indigo-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-400 disabled:opacity-50"
              >
                {generationLoading ? "Generating..." : "Generate Video Ideas"}
              </button>
            </div>
          </div>
        </section>

        <section>
          <header className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-medium text-white">Pipeline</h2>
            <span className="text-xs text-slate-400">{ideas.length} ideas tracked</span>
          </header>

          <div className="space-y-4">
            {sortedIdeas.map((idea) => {
              const state = ideaState[idea.id];
              return (
                <article
                  key={idea.id}
                  className="rounded-xl border border-slate-800 bg-slate-900/60 p-6 shadow-lg shadow-black/40"
                >
                  <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                    <div>
                      <h3 className="text-xl font-semibold text-white">{idea.title}</h3>
                      <p className="mt-1 text-sm text-slate-300">{idea.description}</p>
                    </div>
                    <div className="flex flex-col items-start gap-1 text-xs text-slate-400 md:items-end">
                      <span className="inline-flex items-center gap-2 rounded-full border border-slate-700 px-3 py-1 text-xs uppercase tracking-wide text-slate-200">
                        {idea.status}
                      </span>
                      <span>{formatScheduleStatus(idea.scheduledAt)}</span>
                    </div>
                  </div>

                  <div className="mt-4 grid gap-4 md:grid-cols-[2fr,1fr]">
                    <label className="flex flex-col gap-2 text-sm text-slate-200">
                      Script
                      <textarea
                        className="min-h-[200px] rounded-md border border-slate-700 bg-slate-950/60 px-3 py-2 text-sm text-slate-100 outline-none focus:border-slate-500 focus:ring-2 focus:ring-slate-500/40"
                        value={state?.script ?? ""}
                        onChange={(event) =>
                          handleIdeaUpdate(idea.id, { script: event.target.value })
                        }
                      />
                    </label>

                    <div className="flex flex-col gap-3 text-sm text-slate-200">
                      <label className="flex flex-col gap-2">
                        Platform
                        <select
                          className="rounded-md border border-slate-700 bg-slate-950/60 px-3 py-2 text-sm text-slate-100 outline-none focus:border-slate-500 focus:ring-2 focus:ring-slate-500/40"
                          value={state?.platform ?? "youtube"}
                          onChange={(event) =>
                            handleIdeaUpdate(idea.id, { platform: event.target.value })
                          }
                        >
                          {platforms.map((item) => (
                            <option key={item.value} value={item.value}>
                              {item.label}
                            </option>
                          ))}
                        </select>
                      </label>

                      <label className="flex flex-col gap-2">
                        Schedule
                        <input
                          type="datetime-local"
                          className="rounded-md border border-slate-700 bg-slate-950/60 px-3 py-2 text-sm text-slate-100 outline-none focus:border-slate-500 focus:ring-2 focus:ring-slate-500/40"
                          value={state?.scheduledAt ?? ""}
                          onChange={(event) =>
                            handleIdeaUpdate(idea.id, { scheduledAt: event.target.value })
                          }
                        />
                      </label>

                      <button
                        onClick={() => persistIdea(idea)}
                        className="rounded-md bg-slate-200 px-4 py-2 text-xs font-semibold text-slate-950 transition hover:bg-white/90"
                      >
                        Save Changes
                      </button>

                      <button
                        onClick={() => triggerUpload(idea)}
                        className="rounded-md bg-emerald-500 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-400"
                      >
                        Upload Now
                      </button>

                      {idea.videoUrl && (
                        <a
                          href={idea.videoUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-xs text-sky-400 underline"
                        >
                          View published video
                        </a>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}

            {!sortedIdeas.length && (
              <div className="rounded-xl border border-dashed border-slate-800 bg-slate-900/30 px-6 py-12 text-center text-sm text-slate-400">
                No ideas yet. Start by generating today’s batch.
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
