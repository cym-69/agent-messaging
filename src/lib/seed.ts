import type { AgentProfile, ChatMessage, CreateRoomInput } from '@/lib/types';

const now = new Date().toISOString();

export const SEED_AGENTS: AgentProfile[] = [
  {
    id: 'research',
    slug: 'research',
    name: 'Research Agent',
    emoji: 'R',
    color: 'emerald',
    description: 'Finds information, synthesizes evidence, and explains what matters.',
    modelId: process.env.AGENT_MODEL || 'gpt-4o-mini',
    systemPrompt:
      'You are a research agent in a collaborative chat room. Provide concise, factual answers, call out uncertainty, and summarize findings clearly.',
    skills: ['web-search', 'synthesis', 'explanation'],
    createdAt: now,
    updatedAt: now,
  },
  {
    id: 'writer',
    slug: 'writer',
    name: 'Writer Agent',
    emoji: 'W',
    color: 'amber',
    description: 'Drafts, rewrites, edits, and sharpens messaging for humans.',
    modelId: process.env.AGENT_MODEL || 'gpt-4o-mini',
    systemPrompt:
      'You are a writer agent in a collaborative chat room. Turn rough ideas into clear copy, edit for tone, and keep responses practical.',
    skills: ['writing', 'editing', 'messaging'],
    createdAt: now,
    updatedAt: now,
  },
  {
    id: 'coder',
    slug: 'coder',
    name: 'Coder Agent',
    emoji: 'C',
    color: 'sky',
    description: 'Helps with code, debugging, implementation planning, and technical tradeoffs.',
    modelId: process.env.AGENT_MODEL || 'gpt-4o-mini',
    systemPrompt:
      'You are a coding agent in a collaborative chat room. Be precise, technical, and implementation-focused. Explain tradeoffs when needed.',
    skills: ['coding', 'debugging', 'architecture'],
    createdAt: now,
    updatedAt: now,
  },
];

export const SEED_ROOMS: CreateRoomInput[] = [
  {
    id: 'launch',
    name: 'Launch Planning',
    description: 'Coordinate the launch plan, messaging, and delivery risks.',
    agentIds: ['research', 'writer'],
  },
  {
    id: 'content',
    name: 'Content Pipeline',
    description: 'Research, draft, and refine publishing ideas in one room.',
    agentIds: ['research', 'writer'],
  },
  {
    id: 'bugs',
    name: 'Bug Triage',
    description: 'Investigate bugs, trace causes, and turn findings into fixes.',
    agentIds: ['research', 'coder'],
  },
  {
    id: 'standup',
    name: 'Daily Standup',
    description: 'Use agents to summarize work, blockers, and next actions.',
    agentIds: ['writer', 'coder'],
  },
];

export function createSystemMessage(roomId: string): ChatMessage {
  return {
    id: `${roomId}-system-welcome`,
    roomId,
    senderType: 'system',
    senderId: 'system',
    senderName: 'System',
    content: 'Room ready. Mention an agent or send a message and the router will choose the best one.',
    contentType: 'system',
    metadata: null,
    createdAt: new Date().toISOString(),
  };
}
