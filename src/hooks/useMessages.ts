'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';

import { useSocket } from '@/hooks/useSocket';
import type { AgentProfile, AgentStatus, ChatMessage, RoomDetail, RoomSummary } from '@/lib/types';

interface RoomApiResponse {
  room?: RoomDetail;
  error?: string;
}

interface AgentsApiResponse {
  agents?: AgentProfile[];
}

export function useMessages(roomId: string) {
  const { emit, on, connected } = useSocket();
  const [room, setRoom] = useState<RoomSummary | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [agents, setAgents] = useState<AgentProfile[]>([]);
  const [allAgents, setAllAgents] = useState<AgentProfile[]>([]);
  const [agentStatuses, setAgentStatuses] = useState<Record<string, AgentStatus>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let ignore = false;

    const load = async () => {
      try {
        const [roomResponse, agentsResponse] = await Promise.all([
          fetch(`/api/rooms/${roomId}`, { cache: 'no-store' }),
          fetch('/api/agents', { cache: 'no-store' }),
        ]);

        const roomPayload = (await roomResponse.json()) as RoomApiResponse;
        const agentsPayload = (await agentsResponse.json()) as AgentsApiResponse;

        if (ignore) {
          return;
        }

        if (!roomResponse.ok || !roomPayload.room) {
          setError(roomPayload.error ?? 'Failed to load room');
          setLoading(false);
          return;
        }

        const detail = roomPayload.room;
        setRoom({
          id: detail.id,
          name: detail.name,
          description: detail.description,
          agentIds: detail.agentIds,
          messageCount: detail.messageCount,
          createdAt: detail.createdAt,
          updatedAt: detail.updatedAt,
        });
        setMessages(detail.messages);
        setAgents(detail.agents);
        setAllAgents(agentsPayload.agents ?? []);
        setLoading(false);
      } catch (loadError) {
        if (!ignore) {
          setError(loadError instanceof Error ? loadError.message : 'Failed to load room');
          setLoading(false);
        }
      }
    };

    void load();
    return () => {
      ignore = true;
    };
  }, [roomId]);

  useEffect(() => {
    if (!connected || !roomId) {
      return;
    }

    emit('room:join', { roomId });

    const cleanups = [
      on('room:state', (payload: { room: RoomSummary; messages: ChatMessage[]; agents: AgentProfile[] }) => {
        setRoom(payload.room);
        setMessages(payload.messages);
        setAgents(payload.agents);
        setLoading(false);
      }),
      on('message:new', (payload: { message: ChatMessage }) => {
        setMessages((previous) => {
          if (previous.some((message) => message.id === payload.message.id)) {
            return previous;
          }
          return [...previous, payload.message];
        });
      }),
      on('agent:status', (payload: { agentId: string; status: AgentStatus }) => {
        setAgentStatuses((previous) => ({ ...previous, [payload.agentId]: payload.status }));
      }),
      on('message:error', (payload: { error: string }) => {
        setError(payload.error);
      }),
    ];

    return () => {
      emit('room:leave', { roomId });
      cleanups.forEach((cleanup) => cleanup?.());
    };
  }, [connected, roomId, emit, on]);

  const availableAgents = useMemo(
    () => allAgents.filter((agent) => !room?.agentIds.includes(agent.id)),
    [allAgents, room?.agentIds]
  );

  const sendMessage = useCallback(
    (content: string) => emit('message:send', { roomId, content }),
    [emit, roomId]
  );
  const summonAgent = useCallback(
    (agentId: string, prompt?: string) => emit('agent:summon', { roomId, agentId, prompt }),
    [emit, roomId]
  );
  const interruptAgent = useCallback(
    (agentId: string) => emit('agent:interrupt', { roomId, agentId }),
    [emit, roomId]
  );
  const addAgent = useCallback(
    (agentId: string) => emit('room:add-agent', { roomId, agentId }),
    [emit, roomId]
  );
  const removeAgent = useCallback(
    (agentId: string) => emit('room:remove-agent', { roomId, agentId }),
    [emit, roomId]
  );

  return {
    room,
    messages,
    agents,
    availableAgents,
    agentStatuses,
    sendMessage,
    summonAgent,
    interruptAgent,
    addAgent,
    removeAgent,
    loading,
    error,
    connected,
  };
}
