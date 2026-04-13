import OpenAI from 'openai';

import type { AgentProfile, ChatMessage } from '@/lib/types';

interface AgentRuntimeCallbacks {
  onStatus: (status: 'thinking' | 'working' | 'idle' | 'error') => void;
  onTool: (tool: string, status: string, result?: string) => void;
}

const AGENT_TIMEOUT_MS = 15_000;

export async function generateAgentReply(
  agent: AgentProfile,
  roomMessages: ChatMessage[],
  callbacks: AgentRuntimeCallbacks
): Promise<{ content: string; metadata: Record<string, unknown> }> {
  const latestUserMessage = [...roomMessages].reverse().find((message) => message.senderType === 'user');
  const apiKey = process.env.OPENAI_API_KEY;

  callbacks.onStatus('thinking');

  if (!apiKey) {
    callbacks.onStatus('working');
    return {
      content: simulateReply(agent, latestUserMessage?.content ?? ''),
      metadata: {
        simulated: true,
        model: 'simulation',
      },
    };
  }

  const client = new OpenAI({
    apiKey,
    baseURL: process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1',
  });

  const history = roomMessages.slice(-12).map((message) => ({
    role: message.senderType === 'agent' && message.senderId === agent.id ? 'assistant' : 'user',
    content: `${message.senderName}: ${message.content}`,
  })) as OpenAI.Chat.Completions.ChatCompletionMessageParam[];

  const startedAt = Date.now();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), AGENT_TIMEOUT_MS);

  try {
    const response = await client.chat.completions.create(
      {
        model: agent.modelId,
        temperature: 0.4,
        max_tokens: 500,
        messages: [
          {
            role: 'system',
            content: agent.systemPrompt,
          },
          ...history,
        ],
      },
      { signal: controller.signal }
    );

    callbacks.onStatus('working');
    callbacks.onTool('llm', 'completed', `Model ${agent.modelId} responded.`);

    return {
      content: response.choices[0]?.message?.content?.trim() || `${agent.name} has no response.`,
      metadata: {
        model: agent.modelId,
        latencyMs: Date.now() - startedAt,
        simulated: false,
      },
    };
  } catch (error) {
    const isAbort = error instanceof Error && error.name === 'AbortError';
    const message = isAbort
      ? `${agent.name} timed out after ${AGENT_TIMEOUT_MS / 1000}s.`
      : error instanceof Error
        ? error.message
        : 'Unknown error during agent reply.';

    callbacks.onStatus('error');
    return {
      content: `⚠️ ${message}`,
      metadata: {
        model: agent.modelId,
        latencyMs: Date.now() - startedAt,
        simulated: false,
        error: message,
      },
    };
  } finally {
    clearTimeout(timeout);
  }
}

function simulateReply(agent: AgentProfile, latestMessage: string): string {
  const topic = latestMessage || 'share what you need help with.';

  const responses: Record<string, string> = {
    writer: `Writer Agent here. I'd turn this into a tighter draft: ${topic}`,
    coder: `Coder Agent here. I'd inspect the failing surface and propose the smallest safe fix for: ${topic}`,
    research: `Research Agent here. I'd break this into questions, gather evidence, and summarize: ${topic}`,
  };

  return responses[agent.id] ?? `${agent.name} would help with: ${topic}`;
}
