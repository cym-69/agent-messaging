'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'next/navigation';

import type { AgentProfile } from '@/lib/types';

type AgentFormState = Pick<AgentProfile, 'name' | 'description' | 'modelId' | 'systemPrompt'> & {
  skillsText: string;
};

export default function AgentDetailPage() {
  const params = useParams<{ id: string }>();
  const agentId = params.id;
  const [agent, setAgent] = useState<AgentProfile | null>(null);
  const [form, setForm] = useState<AgentFormState | null>(null);
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let ignore = false;

    const load = async () => {
      setError(null);
      const response = await fetch(`/api/agents/${agentId}`, { cache: 'no-store' });
      const payload = (await response.json()) as { agent?: AgentProfile; error?: string };

      if (ignore) {
        return;
      }

      if (!response.ok || !payload.agent) {
        setError(payload.error ?? 'Failed to load agent');
        return;
      }

      setAgent(payload.agent);
      setForm({
        name: payload.agent.name,
        description: payload.agent.description,
        modelId: payload.agent.modelId,
        systemPrompt: payload.agent.systemPrompt,
        skillsText: payload.agent.skills.join(', '),
      });
    };

    void load();
    return () => {
      ignore = true;
    };
  }, [agentId]);

  const skillsPreview = useMemo(
    () =>
      form?.skillsText
        .split(',')
        .map((skill) => skill.trim())
        .filter(Boolean) ?? [],
    [form?.skillsText]
  );

  if (error) {
    return (
      <main className="mx-auto max-w-4xl p-6 md:p-10">
        <Link href="/agents" className="text-sm text-slate-400 transition hover:text-slate-200">
          Back to agents
        </Link>
        <div className="glass mt-6 rounded-[1.5rem] p-8 text-sm text-rose-300">{error}</div>
      </main>
    );
  }

  if (!agent || !form) {
    return (
      <main className="mx-auto max-w-4xl p-6 md:p-10">
        <div className="glass rounded-[1.5rem] p-8 text-sm text-slate-400">Loading agent…</div>
      </main>
    );
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!form) {
      return;
    }
    setStatus('saving');
    setError(null);

    const response = await fetch(`/api/agents/${agentId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: form.name,
        description: form.description,
        modelId: form.modelId,
        systemPrompt: form.systemPrompt,
        skills: skillsPreview,
      }),
    });

    const payload = (await response.json()) as { agent?: AgentProfile; error?: string };
    if (!response.ok || !payload.agent) {
      setStatus('error');
      setError(payload.error ?? 'Failed to save agent');
      return;
    }

    setAgent(payload.agent);
    setForm({
      name: payload.agent.name,
      description: payload.agent.description,
      modelId: payload.agent.modelId,
      systemPrompt: payload.agent.systemPrompt,
      skillsText: payload.agent.skills.join(', '),
    });
    setStatus('saved');
  }

  return (
    <main className="mx-auto max-w-4xl p-6 md:p-10">
      <div className="mb-8 flex items-end justify-between gap-4">
        <div>
          <Link href="/agents" className="text-sm text-slate-400 transition hover:text-slate-200">
            Back to agents
          </Link>
          <h1 className="mt-3 text-3xl font-semibold text-white">{agent.name}</h1>
          <p className="mt-2 text-sm text-slate-400">
            Update prompt, model, and skills metadata used by the chat runtime.
          </p>
        </div>
        <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-slate-300">
          {agent.id}
        </span>
      </div>

      <form onSubmit={handleSubmit} className="glass rounded-[1.75rem] p-6 md:p-8">
        <div className="grid gap-5 md:grid-cols-2">
          <label className="block">
            <span className="mb-2 block text-sm text-slate-300">Name</span>
            <input
              value={form.name}
              onChange={(event) => setForm((prev) => prev && { ...prev, name: event.target.value })}
              className="w-full rounded-xl border border-white/10 bg-slate-950/60 px-4 py-3 text-sm text-white outline-none transition focus:border-sky-400/40"
            />
          </label>

          <label className="block">
            <span className="mb-2 block text-sm text-slate-300">Model</span>
            <input
              value={form.modelId}
              onChange={(event) => setForm((prev) => prev && { ...prev, modelId: event.target.value })}
              className="w-full rounded-xl border border-white/10 bg-slate-950/60 px-4 py-3 text-sm text-white outline-none transition focus:border-sky-400/40"
            />
          </label>
        </div>

        <label className="mt-5 block">
          <span className="mb-2 block text-sm text-slate-300">Description</span>
          <textarea
            value={form.description}
            onChange={(event) => setForm((prev) => prev && { ...prev, description: event.target.value })}
            rows={3}
            className="w-full rounded-xl border border-white/10 bg-slate-950/60 px-4 py-3 text-sm text-white outline-none transition focus:border-sky-400/40"
          />
        </label>

        <label className="mt-5 block">
          <span className="mb-2 block text-sm text-slate-300">System prompt</span>
          <textarea
            value={form.systemPrompt}
            onChange={(event) => setForm((prev) => prev && { ...prev, systemPrompt: event.target.value })}
            rows={8}
            className="w-full rounded-xl border border-white/10 bg-slate-950/60 px-4 py-3 text-sm text-white outline-none transition focus:border-sky-400/40"
          />
        </label>

        <label className="mt-5 block">
          <span className="mb-2 block text-sm text-slate-300">Skills</span>
          <input
            value={form.skillsText}
            onChange={(event) => setForm((prev) => prev && { ...prev, skillsText: event.target.value })}
            className="w-full rounded-xl border border-white/10 bg-slate-950/60 px-4 py-3 text-sm text-white outline-none transition focus:border-sky-400/40"
          />
        </label>

        <div className="mt-4 flex flex-wrap gap-2">
          {skillsPreview.map((skill) => (
            <span
              key={skill}
              className="rounded-full border border-sky-400/20 bg-sky-400/10 px-2.5 py-1 text-xs text-sky-200"
            >
              {skill}
            </span>
          ))}
        </div>

        <div className="mt-8 flex items-center justify-between gap-4">
          <div className="text-sm text-slate-400">
            {status === 'saved' ? 'Saved.' : status === 'saving' ? 'Saving…' : 'Changes apply to future turns.'}
          </div>
          <button
            type="submit"
            disabled={status === 'saving'}
            className="rounded-xl bg-sky-500 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-sky-400 disabled:cursor-not-allowed disabled:opacity-60"
          >
            Save Agent
          </button>
        </div>
      </form>
    </main>
  );
}
