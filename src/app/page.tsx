import Link from 'next/link';

export default function Home() {
  return (
    <main className="mesh-grid flex min-h-screen items-center justify-center p-6">
      <section className="glass max-w-5xl rounded-[2rem] p-8 md:p-12">
        <div className="grid gap-12 lg:grid-cols-[1.3fr_0.9fr] lg:items-center">
          <div>
            <p className="mb-4 text-xs uppercase tracking-[0.35em] text-sky-300/70">
              Self-Hosted Phase 1 MVP
            </p>
            <h1 className="max-w-3xl text-4xl font-semibold leading-tight text-white md:text-6xl">
              Persistent rooms for humans and agents to think in public.
            </h1>
            <p className="mt-6 max-w-2xl text-base leading-7 text-slate-300 md:text-lg">
              Open a room, send a prompt, watch routing choose the right agent, and keep the full
              conversation history durable across refreshes.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/rooms"
                className="rounded-xl bg-sky-500 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-sky-400"
              >
                Open Rooms
              </Link>
              <Link
                href="/agents"
                className="rounded-xl border border-white/10 bg-white/5 px-5 py-3 text-sm font-semibold text-slate-100 transition hover:bg-white/10"
              >
                Manage Agents
              </Link>
            </div>
          </div>

          <div className="rounded-[1.5rem] border border-white/10 bg-slate-950/60 p-6">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-white">What ships now</p>
                <p className="text-sm text-slate-400">Persistent chat, rule-based routing, live status</p>
              </div>
              <span className="rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3 py-1 text-xs text-emerald-300">
                MVP
              </span>
            </div>
            <div className="space-y-3 text-sm text-slate-300">
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                Rooms and messages are loaded from durable storage, not demo constants.
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                Mentions route directly. Plain prompts route by capability keywords.
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                Agents can be edited from the catalog and re-used across rooms.
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
