import type { AgentProfile, RoutingDecision } from '@/lib/types';

const ROUTING_RULES: Record<string, RegExp> = {
  coder: /\b(code|bug|debug|stack|error|typescript|react|api|build|deploy|schema|query|test)\b/i,
  writer: /\b(write|draft|rewrite|edit|copy|headline|post|publish|email|content|tone)\b/i,
  research: /\b(research|find|why|what|when|where|compare|summarize|explain|source|fact)\b/i,
};

export function decideRouting(content: string, agents: AgentProfile[]): RoutingDecision {
  const mentionedAgent = getMentionedAgent(content, agents);
  if (mentionedAgent) {
    return {
      kind: 'mention',
      targetAgentIds: [mentionedAgent.id],
      reason: `Explicit mention routed to ${mentionedAgent.name}.`,
    };
  }

  for (const [agentId, pattern] of Object.entries(ROUTING_RULES)) {
    if (pattern.test(content) && agents.some((agent) => agent.id === agentId)) {
      const agent = agents.find((entry) => entry.id === agentId) as AgentProfile;
      return {
        kind: 'rule',
        targetAgentIds: [agent.id],
        reason: `Rule-based router selected ${agent.name}.`,
      };
    }
  }

  const fallback = agents.find((agent) => agent.id === 'research') ?? agents[0];
  return {
    kind: 'rule',
    targetAgentIds: fallback ? [fallback.id] : [],
    reason: fallback
      ? `Fallback router selected ${fallback.name}.`
      : 'No agents are available in this room.',
  };
}

function getMentionedAgent(content: string, agents: AgentProfile[]): AgentProfile | undefined {
  const mentionedIds =
    content.match(/@([a-z0-9-_]+)/gi)?.map((entry) => entry.slice(1).toLowerCase()) ?? [];
  return agents.find((agent) => mentionedIds.includes(agent.id) || mentionedIds.includes(agent.slug));
}
