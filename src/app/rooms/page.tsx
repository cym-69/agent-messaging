import Link from 'next/link';

import { getStore } from '@/lib/storage';

export default async function RoomsPage() {
  const store = await getStore();
  const rooms = await store.listRooms();

  return (
    <main className="mx-auto max-w-6xl p-6 md:p-10">
      <div className="mb-8 flex items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-sky-300/70">Rooms</p>
          <h1 className="mt-2 text-3xl font-semibold text-white">Persistent collaboration rooms</h1>
          <p className="mt-2 text-sm text-slate-400">
            Each room loads durable history and routes messages to the best agent in its roster.
          </p>
        </div>
        <Link href="/" className="text-sm text-slate-400 transition hover:text-slate-200">
          Back home
        </Link>
      </div>

      <div className="grid gap-4">
        {rooms.map((room) => (
          <Link
            key={room.id}
            href={`/rooms/${room.id}`}
            className="glass rounded-[1.5rem] p-5 transition hover:-translate-y-0.5 hover:border-sky-300/30"
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2 className="text-xl font-semibold text-white">{room.name}</h2>
                <p className="mt-2 text-sm leading-6 text-slate-300">{room.description}</p>
              </div>
              <div className="text-right text-xs text-slate-400">
                <div>{room.agentIds.length} agents</div>
                <div>{room.messageCount} messages</div>
              </div>
            </div>
            <div className="mt-5 flex flex-wrap gap-2">
              {room.agentIds.map((agentId) => (
                <span
                  key={agentId}
                  className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-xs text-slate-300"
                >
                  @{agentId}
                </span>
              ))}
            </div>
          </Link>
        ))}
      </div>
    </main>
  );
}
