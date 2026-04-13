import { z } from 'zod';

export const createRoomSchema = z.object({
  id: z.string().trim().min(2).optional(),
  name: z.string().trim().min(2),
  description: z.string().trim().min(2),
  agentIds: z.array(z.string().trim().min(1)).min(1),
});

export const updateAgentSchema = z.object({
  name: z.string().trim().min(2).optional(),
  emoji: z.string().trim().min(1).max(4).optional(),
  color: z.string().trim().min(2).optional(),
  description: z.string().trim().min(2).optional(),
  modelId: z.string().trim().min(2).optional(),
  systemPrompt: z.string().trim().min(10).optional(),
  skills: z.array(z.string().trim().min(1)).optional(),
});
