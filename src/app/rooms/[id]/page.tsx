'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';

import { useMessages } from '@/hooks/useMessages';

const COLOR_STYLES: Record<string, string> = {
  emerald: 'border-emerald-400/20 bg-emerald-400/10 text-emerald-200',
  amber: 'border-amber-400/20 bg-amber-400/10 text-amber-200',
  sky: 'border-sky-400/20 bg-sky-400/10 text-sky-200',
};

export default function RoomPage() {
  const params = useParams<{ id: string }>();
  const roomId = params.id;
  const {
    room,
    messages,
    agents,
    availableAgents,
    agentStatuses,
    sendMessage,
    summonAgent,
    interruptAgent,
    addAgent,
    loading,
    error,
    connected,
  } = useMessages(roomId);
  const [text, setText] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = () => {
    const trimmed = text.trim();
    if (!trimmed) {
      return;
    }
    sendMessage(trimmed);
    setText('');
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <aside className="glass m-4 rounded-[1.5rem] p-4 md:sticky md:top-4 md:h-[calc(100vh-2rem)] md:w-80">
        <div className="mb-6 flex items-start justify-between gap-4">
          <div>
            <Link
              href="/rooms"
              className="text-xs uppercase tracking-[0.28em] text-slate-500 transition hover:text-slate-300"
            >
              Back to rooms
            </Link>
            <h1 className="mt-3 text-2xl font-semibold text-white">{room?.name ?? roomId}</h1>
            <p className="mt-2 text-sm leading-6 text-slate-400">
              {room?.description ?? 'Loading room…'}
            </p>
          </div>
          <span
            className={`rounded-full border px-3 py-1 text-xs ${
              connected
                ? 'border-emerald-400/20 bg-emerald-400/10 text-emerald-300'
                : 'border-amber-400/20 bg-amber-400/10 text-amber-300'
            }`}
          >
            {connected ? 'Live' : 'Offline'}
          </span>
        </div>

        <div className="rounded-2xl border border-white/10 bg-slate-950/50 p-4">
          <p className="text-xs uppercase tracking-[0.25em] text-slate-500">Agents in room</p>
          <div className="mt-4 space-y-2">
            {agents.map((agent) => {
              const status = agentStatuses[agent.id] ?? 'idle';
              const badgeClass = COLOR_STYLES[agent.color] ?? 'border-white/10 bg-white/5 text-white';

              return (
                <div
                  key={agent.id}
                  className="rounded-2xl border border-white/10 bg-white/[0.03] p-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-white">{agent.name}</p>
                      <p className="mt-1 text-xs uppercase tracking-[0.22em] text-slate-500">
                        {agent.id}
                      </p>
                    </div>
                    <span className={`rounded-full border px-2 py-1 text-[11px] ${badgeClass}`}>
                      {status}
                    </span>
                  </div>
                  <div className="mt-3 flex gap-2">
                    <button
                      onClick={() =>
                        status === 'idle' ? summonAgent(agent.id) : interruptAgent(agent.id)
                      }
                      className="rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-xs text-slate-200 transition hover:bg-white/10"
                    >
                      {status === 'idle' ? 'Summon' : 'Interrupt'}
                    </button>
                    <Link
                      href={`/agents/${agent.id}`}
                      className="rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-xs text-slate-200 transition hover:bg-white/10"
                    >
                      Edit
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="mt-5 rounded-2xl border border-white/10 bg-slate-950/50 p-4">
          <p className="text-xs uppercase tracking-[0.25em] text-slate-500">Available to add</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {availableAgents.length === 0 ? (
              <span className="text-sm text-slate-500">All current agents are already in this room.</span>
            ) : (
              availableAgents.map((agent) => (
                <button
                  key={agent.id}
                  onClick={() => addAgent(agent.id)}
                  className="rounded-full border border-sky-400/20 bg-sky-400/10 px-3 py-2 text-xs text-sky-200 transition hover:bg-sky-400/20"
                >
                  Add @{agent.id}
                </button>
              ))
            )}
          </div>
        </div>
      </aside>

      <main className="flex min-h-[calc(100vh-2rem)] flex-1 flex-col px-4 pb-4 md:pl-0">
        <section className="glass mt-4 flex min-h-[calc(100vh-2rem)] flex-1 flex-col rounded-[1.75rem]">
          <header className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-4">
            <div>
              <p className="text-xs uppercase tracking-[0.28em] text-slate-500">Room feed</p>
              <p className="mt-1 text-sm text-slate-400">
                Mention @research, @writer, or @coder to route directly.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {agents.map((agent) => (
                <span
                  key={agent.id}
                  className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-slate-300"
                >
                  @{agent.id}
                </span>
              ))}
            </div>
          </header>

          <div className="flex-1 space-y-4 overflow-y-auto px-5 py-5">
            {loading ? <div className="text-sm text-slate-400">Loading room…</div> : null}
            {error ? (
              <div className="rounded-2xl border border-rose-400/20 bg-rose-400/10 p-4 text-sm text-rose-200">
                {error}
              </div>
            ) : null}
            {messages.map((message) => {
              const isUser = message.senderType === 'user';
              const isSystem = message.senderType === 'system';
              const agent = agents.find((entry) => entry.id === message.senderId);
              const bubbleTone = isUser
                ? 'border-sky-400/20 bg-sky-400/10'
                : isSystem
                  ? 'border-white/10 bg-white/5'
                  : 'border-emerald-400/20 bg-emerald-400/10';

              return (
                <div
                  key={message.id}
                  className={`message-enter flex gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}
                >
                  {!isUser ? (
                    <div className="mt-1 flex h-9 w-9 items-center justify-center rounded-2xl border border-white/10 bg-slate-950/80 text-xs font-semibold text-slate-100">
                      {agent?.emoji ?? 'SYS'}
                    </div>
                  ) : null}
                  <div className={`max-w-[82%] ${isUser ? 'text-right' : ''}`}>
                    <div
                      className={`mb-1 flex items-center gap-2 text-xs text-slate-500 ${isUser ? 'justify-end' : ''}`}
                    >
                      <span>{message.senderName}</span>
                      <span>
                        {new Date(message.createdAt).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                    <div
                      className={`rounded-[1.35rem] border px-4 py-3 text-sm leading-6 text-slate-100 ${bubbleTone}`}
                    >
                      {message.content}
                    </div>
                  </div>
                  {isUser ? (
                    <div className="mt-1 flex h-9 w-9 items-center justify-center rounded-2xl border border-sky-400/20 bg-sky-400/10 text-xs font-semibold text-sky-100">
                      YOU
                    </div>
                  ) : null}
                </div>
              );
            })}
            <div ref={bottomRef} />
          </div>

          <div className="border-t border-white/10 px-5 py-4">
            <div className="rounded-[1.25rem] border border-white/10 bg-slate-950/50 p-3">
              <textarea
                value={text}
                onChange={(event) => setText(event.target.value)}
                onKeyDown={handleKeyDown}
                rows={3}
                placeholder="Message the room. Use @mentions to route directly."
                className="w-full resize-none bg-transparent text-sm text-white outline-none placeholder:text-slate-500"
              />
              <div className="mt-3 flex items-center justify-between gap-3">
                <p className="text-xs text-slate-500">Enter sends. Shift+Enter adds a line break.</p>
                <button
                  onClick={handleSend}
                  disabled={!text.trim()}
                  className="rounded-xl bg-sky-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-sky-400 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Send
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
