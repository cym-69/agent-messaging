export type SenderType = 'user' | 'agent' | 'system';
export type MessageContentType = 'text' | 'system' | 'status' | 'tool';
export type AgentStatus = 'idle' | 'thinking' | 'working' | 'error';

export interface AgentProfile {
  id: string;
  slug: string;
  name: string;
  emoji: string;
  color: string;
  description: string;
  modelId: string;
  systemPrompt: string;
  skills: string[];
  createdAt: string;
  updatedAt: string;
}

export interface ChatMessage {
  id: string;
  roomId: string;
  senderType: SenderType;
  senderId: string;
  senderName: string;
  content: string;
  contentType: MessageContentType;
  metadata?: Record<string, unknown> | null;
  createdAt: string;
}

export interface RoomSummary {
  id: string;
  name: string;
  description: string;
  agentIds: string[];
  messageCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface RoomDetail extends RoomSummary {
  agents: AgentProfile[];
  messages: ChatMessage[];
}

export interface RoomStatePayload {
  room: RoomSummary;
  messages: ChatMessage[];
  agents: AgentProfile[];
}

export interface CreateRoomInput {
  id?: string;
  name: string;
  description: string;
  agentIds: string[];
}

export interface UpdateAgentInput {
  name?: string;
  emoji?: string;
  color?: string;
  description?: string;
  modelId?: string;
  systemPrompt?: string;
  skills?: string[];
}

export interface RoutingDecision {
  kind: 'mention' | 'rule';
  targetAgentIds: string[];
  reason: string;
}
