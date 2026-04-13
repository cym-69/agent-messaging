import Link from 'next/link';

import { getStore } from '@/lib/storage';

export default async function AgentsPage() {
  const store = await getStore();
  const agents = await store.listAgents();

  return (
    <main className="mx-auto max-w-6xl p-6 md:p-10">
      <div className="mb-8 flex items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-sky-300/70">Agent Catalog</p>
          <h1 className="mt-2 text-3xl font-semibold text-white">Agents</h1>
          <p className="mt-2 text-sm text-slate-400">
            Edit prompts, models, and skills metadata for the shared room roster.
          </p>
        </div>
        <Link href="/" className="text-sm text-slate-400 transition hover:text-slate-200">
          Back home
        </Link>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {agents.map((agent) => (
          <Link
            key={agent.id}
            href={`/agents/${agent.id}`}
            className="glass rounded-[1.5rem] p-5 transition hover:-translate-y-0.5 hover:border-sky-300/30"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs uppercase tracking-[0.25em] text-slate-500">{agent.id}</p>
                <h2 className="mt-2 text-xl font-semibold text-white">{agent.name}</h2>
              </div>
              <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-slate-300">
                {agent.modelId}
              </span>
            </div>
            <p className="mt-4 text-sm leading-6 text-slate-300">{agent.description}</p>
            <div className="mt-5 flex flex-wrap gap-2">
              {agent.skills.map((skill) => (
                <span
                  key={skill}
                  className="rounded-full border border-sky-400/20 bg-sky-400/10 px-2.5 py-1 text-xs text-sky-200"
                >
                  {skill}
                </span>
              ))}
            </div>
          </Link>
        ))}
      </div>
    </main>
  );
}
