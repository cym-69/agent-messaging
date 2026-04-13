import { eq, inArray, sql } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';

import { agentsTable, messagesTable, roomAgentsTable, roomsTable } from '@/lib/db/schema';
import { createSystemMessage, SEED_AGENTS, SEED_ROOMS } from '@/lib/seed';
import type {
  AgentProfile,
  ChatMessage,
  CreateRoomInput,
  RoomDetail,
  RoomSummary,
  UpdateAgentInput,
} from '@/lib/types';
import { slugify } from '@/lib/utils';
import type { AppStore } from '@/lib/storage/types';

export class PostgresStore implements AppStore {
  private readonly pool: Pool;
  private readonly db: ReturnType<typeof drizzle>;

  constructor(connectionString: string) {
    this.pool = new Pool({ connectionString });
    this.db = drizzle(this.pool);
  }

  async initialize(): Promise<void> {
    await this.pool.query(`
      create table if not exists agents (
        id text primary key,
        slug text not null unique,
        name text not null,
        emoji text not null,
        color text not null,
        description text not null,
        model_id text not null,
        system_prompt text not null,
        skills jsonb not null,
        created_at timestamptz not null,
        updated_at timestamptz not null
      );
    `);
    await this.pool.query(`
      create table if not exists rooms (
        id text primary key,
        name text not null,
        description text not null,
        created_at timestamptz not null,
        updated_at timestamptz not null
      );
    `);
    await this.pool.query(`
      create table if not exists room_agents (
        room_id text not null,
        agent_id text not null,
        created_at timestamptz not null,
        primary key (room_id, agent_id)
      );
    `);
    await this.pool.query(`
      create table if not exists messages (
        id text primary key,
        room_id text not null,
        sender_type text not null,
        sender_id text not null,
        sender_name text not null,
        content text not null,
        content_type text not null,
        metadata jsonb null,
        created_at timestamptz not null
      );
    `);
    await this.pool.query(`create index if not exists idx_messages_room_id on messages (room_id);`);
    await this.pool.query(`create index if not exists idx_room_agents_room_id on room_agents (room_id);`);
  }

  async seed(): Promise<void> {
    const existingAgents = await this.db.select({ id: agentsTable.id }).from(agentsTable).limit(1);
    if (existingAgents.length === 0) {
      await this.db.insert(agentsTable).values(
        SEED_AGENTS.map((agent) => ({
          ...agent,
          createdAt: new Date(agent.createdAt),
          updatedAt: new Date(agent.updatedAt),
        }))
      );
    }

    const existingRooms = await this.db.select({ id: roomsTable.id }).from(roomsTable).limit(1);
    if (existingRooms.length === 0) {
      for (const room of SEED_ROOMS) {
        await this.createRoom(room);
      }
    }
  }

  async listRooms(): Promise<RoomSummary[]> {
    const [rooms, memberships, counts] = await Promise.all([
      this.db.select().from(roomsTable),
      this.db.select().from(roomAgentsTable),
      this.db
        .select({
          roomId: messagesTable.roomId,
          count: sql<number>`count(*)`.mapWith(Number),
        })
        .from(messagesTable)
        .groupBy(messagesTable.roomId),
    ]);

    return rooms
      .map((room) => ({
        id: room.id,
        name: room.name,
        description: room.description,
        agentIds: memberships
          .filter((membership) => membership.roomId === room.id)
          .map((membership) => membership.agentId),
        messageCount: counts.find((count) => count.roomId === room.id)?.count ?? 0,
        createdAt: room.createdAt.toISOString(),
        updatedAt: room.updatedAt.toISOString(),
      }))
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  async getRoom(roomId: string): Promise<RoomDetail | null> {
    const room = await this.db.select().from(roomsTable).where(eq(roomsTable.id, roomId)).limit(1);
    if (room.length === 0) {
      return null;
    }

    const memberships = await this.db.select().from(roomAgentsTable).where(eq(roomAgentsTable.roomId, roomId));
    const agentIds = memberships.map((membership) => membership.agentId);
    const [agents, messages] = await Promise.all([
      agentIds.length
        ? this.db.select().from(agentsTable).where(inArray(agentsTable.id, agentIds))
        : Promise.resolve([]),
      this.db
        .select()
        .from(messagesTable)
        .where(eq(messagesTable.roomId, roomId))
        .orderBy(messagesTable.createdAt),
    ]);

    return {
      id: room[0].id,
      name: room[0].name,
      description: room[0].description,
      agentIds,
      messageCount: messages.length,
      createdAt: room[0].createdAt.toISOString(),
      updatedAt: room[0].updatedAt.toISOString(),
      agents: agents.map((agent) => ({
        ...agent,
        createdAt: agent.createdAt.toISOString(),
        updatedAt: agent.updatedAt.toISOString(),
      })),
      messages: messages.map((message) => ({
        id: message.id,
        roomId: message.roomId,
        senderType: message.senderType as ChatMessage['senderType'],
        senderId: message.senderId,
        senderName: message.senderName,
        content: message.content,
        contentType: message.contentType as ChatMessage['contentType'],
        metadata: message.metadata,
        createdAt: message.createdAt.toISOString(),
      })),
    };
  }

  async createRoom(input: CreateRoomInput): Promise<RoomDetail> {
    const now = new Date();
    const roomId = input.id ?? slugify(input.name);

    await this.db.insert(roomsTable).values({
      id: roomId,
      name: input.name,
      description: input.description,
      createdAt: now,
      updatedAt: now,
    });

    if (input.agentIds.length > 0) {
      await this.db.insert(roomAgentsTable).values(
        input.agentIds.map((agentId) => ({
          roomId,
          agentId,
          createdAt: now,
        }))
      );
    }

    await this.addMessage(createSystemMessage(roomId));
    return (await this.getRoom(roomId)) as RoomDetail;
  }

  async deleteRoom(roomId: string): Promise<boolean> {
    const room = await this.db.select({ id: roomsTable.id }).from(roomsTable).where(eq(roomsTable.id, roomId)).limit(1);
    if (room.length === 0) {
      return false;
    }

    await this.db.delete(messagesTable).where(eq(messagesTable.roomId, roomId));
    await this.db.delete(roomAgentsTable).where(eq(roomAgentsTable.roomId, roomId));
    await this.db.delete(roomsTable).where(eq(roomsTable.id, roomId));
    return true;
  }

  async addAgentToRoom(roomId: string, agentId: string): Promise<RoomDetail | null> {
    const room = await this.getRoom(roomId);
    if (!room) {
      return null;
    }

    if (!room.agentIds.includes(agentId)) {
      await this.db.insert(roomAgentsTable).values({
        roomId,
        agentId,
        createdAt: new Date(),
      });
      await this.db.update(roomsTable).set({ updatedAt: new Date() }).where(eq(roomsTable.id, roomId));
    }

    return this.getRoom(roomId);
  }

  async removeAgentFromRoom(roomId: string, agentId: string): Promise<RoomDetail | null> {
    const room = await this.getRoom(roomId);
    if (!room) {
      return null;
    }

    if (room.agentIds.includes(agentId)) {
      await this.db
        .delete(roomAgentsTable)
        .where(
          sql`${roomAgentsTable.roomId} = ${roomId} AND ${roomAgentsTable.agentId} = ${agentId}`
        );
      await this.db.update(roomsTable).set({ updatedAt: new Date() }).where(eq(roomsTable.id, roomId));
    }

    return this.getRoom(roomId);
  }

  async listAgents(): Promise<AgentProfile[]> {
    const agents = await this.db.select().from(agentsTable);
    return agents
      .map((agent) => ({
        ...agent,
        createdAt: agent.createdAt.toISOString(),
        updatedAt: agent.updatedAt.toISOString(),
      }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }

  async getAgent(agentId: string): Promise<AgentProfile | null> {
    const agents = await this.db.select().from(agentsTable).where(eq(agentsTable.id, agentId)).limit(1);
    if (agents.length === 0) {
      return null;
    }

    return {
      ...agents[0],
      createdAt: agents[0].createdAt.toISOString(),
      updatedAt: agents[0].updatedAt.toISOString(),
    };
  }

  async updateAgent(agentId: string, input: UpdateAgentInput): Promise<AgentProfile | null> {
    const existing = await this.getAgent(agentId);
    if (!existing) {
      return null;
    }

    await this.db
      .update(agentsTable)
      .set({
        name: input.name ?? existing.name,
        emoji: input.emoji ?? existing.emoji,
        color: input.color ?? existing.color,
        description: input.description ?? existing.description,
        modelId: input.modelId ?? existing.modelId,
        systemPrompt: input.systemPrompt ?? existing.systemPrompt,
        skills: input.skills ?? existing.skills,
        updatedAt: new Date(),
      })
      .where(eq(agentsTable.id, agentId));

    return this.getAgent(agentId);
  }

  async addMessage(message: ChatMessage): Promise<ChatMessage> {
    await this.db.insert(messagesTable).values({
      id: message.id,
      roomId: message.roomId,
      senderType: message.senderType,
      senderId: message.senderId,
      senderName: message.senderName,
      content: message.content,
      contentType: message.contentType,
      metadata: message.metadata ?? null,
      createdAt: new Date(message.createdAt),
    });
    await this.db
      .update(roomsTable)
      .set({ updatedAt: new Date(message.createdAt) })
      .where(eq(roomsTable.id, message.roomId));
    return message;
  }
}
