import { createServer } from 'http';
import { parse } from 'url';

import next from 'next';
import { Server as SocketServer } from 'socket.io';

import { generateAgentReply } from '@/lib/services/agent-runtime';
import { decideRouting } from '@/lib/services/routing';
import { getStore } from '@/lib/storage';
import type { AgentStatus, ChatMessage, RoomDetail, RoomStatePayload } from '@/lib/types';

const dev = process.env.NODE_ENV !== 'production';
const hostname = '0.0.0.0';
const port = parseInt(process.env.PORT || '3000', 10);

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();
const activeRuns = new Map<string, string>();

/* ── Rate Limiter ───────────────────────────────────────────────────── */
const RATE_LIMIT_WINDOW_MS = 5_000;
const RATE_LIMIT_MAX = 5;
const rateBuckets = new Map<string, number[]>();

function isRateLimited(socketId: string): boolean {
  const now = Date.now();
  const timestamps = rateBuckets.get(socketId) ?? [];
  const recent = timestamps.filter((t) => now - t < RATE_LIMIT_WINDOW_MS);
  recent.push(now);
  rateBuckets.set(socketId, recent);
  return recent.length > RATE_LIMIT_MAX;
}

app.prepare().then(async () => {
  await getStore();

  const server = createServer((req, res) => {
    const parsedUrl = parse(req.url!, true);
    handle(req, res, parsedUrl);
  });

  const io = new SocketServer(server, {
    cors: {
      origin: '*',
      methods: ['GET', 'POST'],
    },
  });

  io.on('connection', (socket) => {
    socket.on('room:join', async (data: { roomId: string }) => {
      socket.join(data.roomId);
      await emitRoomState(io, data.roomId, socket.id);
    });

    socket.on('room:leave', (data: { roomId: string }) => {
      socket.leave(data.roomId);
    });

    socket.on('message:send', async (data: { roomId: string; content: string }) => {
      const content = data.content.trim();
      if (!content) {
        return;
      }

      if (isRateLimited(socket.id)) {
        socket.emit('message:error', { error: 'Too many messages — slow down.' });
        return;
      }

      const store = await getStore();
      const room = await store.getRoom(data.roomId);
      if (!room) {
        socket.emit('message:error', { error: 'Room not found' });
        return;
      }

      const userMessage: ChatMessage = {
        id: crypto.randomUUID(),
        roomId: data.roomId,
        senderType: 'user',
        senderId: 'local-user',
        senderName: 'You',
        content,
        contentType: 'text',
        metadata: null,
        createdAt: new Date().toISOString(),
      };

      await store.addMessage(userMessage);
      io.to(data.roomId).emit('message:new', { message: userMessage });

      const nextRoom = await store.getRoom(data.roomId);
      if (!nextRoom) {
        return;
      }

      const decision = decideRouting(content, nextRoom.agents);
      for (const agentId of decision.targetAgentIds) {
        await triggerAgent(io, data.roomId, agentId);
      }
    });

    socket.on('agent:summon', async (data: { roomId: string; agentId: string; prompt?: string }) => {
      const store = await getStore();

      if (data.prompt?.trim()) {
        const userMessage: ChatMessage = {
          id: crypto.randomUUID(),
          roomId: data.roomId,
          senderType: 'user',
          senderId: 'local-user',
          senderName: 'You',
          content: data.prompt.trim(),
          contentType: 'text',
          metadata: null,
          createdAt: new Date().toISOString(),
        };
        await store.addMessage(userMessage);
        io.to(data.roomId).emit('message:new', { message: userMessage });
      }

      await triggerAgent(io, data.roomId, data.agentId);
    });

    socket.on('agent:interrupt', (data: { roomId: string; agentId: string }) => {
      activeRuns.delete(getRunKey(data.roomId, data.agentId));
      io.to(data.roomId).emit('agent:status', { agentId: data.agentId, status: 'idle' });
    });

    socket.on('room:add-agent', async (data: { roomId: string; agentId: string }) => {
      const store = await getStore();
      const room = await store.addAgentToRoom(data.roomId, data.agentId);
      if (!room) {
        socket.emit('message:error', { error: 'Room not found' });
        return;
      }
      io.to(data.roomId).emit('room:state', toRoomState(room));
    });

    socket.on('room:remove-agent', async (data: { roomId: string; agentId: string }) => {
      const store = await getStore();
      const room = await store.removeAgentFromRoom(data.roomId, data.agentId);
      if (!room) {
        socket.emit('message:error', { error: 'Room or agent not found' });
        return;
      }
      activeRuns.delete(getRunKey(data.roomId, data.agentId));
      io.to(data.roomId).emit('room:state', toRoomState(room));
    });

    socket.on('disconnect', () => {
      rateBuckets.delete(socket.id);
    });
  });

  server.listen(port, hostname, () => {
    console.log(`> Agent Messages ready on http://${hostname}:${port}`);
  });
});

async function emitRoomState(io: SocketServer, roomId: string, socketId?: string) {
  const store = await getStore();
  const room = await store.getRoom(roomId);
  if (!room) {
    if (socketId) {
      io.to(socketId).emit('message:error', { error: 'Room not found' });
    }
    return;
  }

  if (socketId) {
    io.to(socketId).emit('room:state', toRoomState(room));
    return;
  }

  io.to(roomId).emit('room:state', toRoomState(room));
}

async function triggerAgent(io: SocketServer, roomId: string, agentId: string) {
  const runKey = getRunKey(roomId, agentId);
  if (activeRuns.has(runKey)) {
    return;
  }

  const runId = crypto.randomUUID();
  activeRuns.set(runKey, runId);

  const store = await getStore();
  const room = await store.getRoom(roomId);
  const agent = await store.getAgent(agentId);

  if (!room || !agent) {
    activeRuns.delete(runKey);
    io.to(roomId).emit('agent:status', { agentId, status: 'error' });
    return;
  }

  const setStatus = (status: AgentStatus) => {
    if (activeRuns.get(runKey) !== runId) {
      return;
    }
    io.to(roomId).emit('agent:status', { agentId, status });
  };

  try {
    const reply = await generateAgentReply(agent, room.messages, {
      onStatus: (status) => setStatus(status),
      onTool: (tool, status, result) => {
        if (activeRuns.get(runKey) !== runId) {
          return;
        }
        io.to(roomId).emit('tool:call', { agentId, tool, status, result });
      },
    });

    if (activeRuns.get(runKey) !== runId) {
      return;
    }

    const agentMessage: ChatMessage = {
      id: crypto.randomUUID(),
      roomId,
      senderType: 'agent',
      senderId: agent.id,
      senderName: agent.name,
      content: reply.content,
      contentType: 'text',
      metadata: reply.metadata,
      createdAt: new Date().toISOString(),
    };

    await store.addMessage(agentMessage);
    io.to(roomId).emit('message:new', { message: agentMessage });
    setStatus('idle');
  } catch (error) {
    if (activeRuns.get(runKey) !== runId) {
      return;
    }
    const message = error instanceof Error ? error.message : 'Unknown error';
    io.to(roomId).emit('message:error', { error: message, agentId });
    setStatus('error');
  } finally {
    if (activeRuns.get(runKey) === runId) {
      activeRuns.delete(runKey);
    }
  }
}

function getRunKey(roomId: string, agentId: string): string {
  return `${roomId}:${agentId}`;
}

function toRoomState(room: RoomDetail): RoomStatePayload {
  return {
    room: {
      id: room.id,
      name: room.name,
      description: room.description,
      agentIds: room.agentIds,
      messageCount: room.messageCount,
      createdAt: room.createdAt,
      updatedAt: room.updatedAt,
    },
    messages: room.messages,
    agents: room.agents,
  };
}
