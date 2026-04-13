import { mkdir, readFile, writeFile } from 'fs/promises';
import path from 'path';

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

interface FileStoreRoom {
  id: string;
  name: string;
  description: string;
  agentIds: string[];
  createdAt: string;
  updatedAt: string;
}

interface FileStoreData {
  agents: AgentProfile[];
  rooms: FileStoreRoom[];
  messages: ChatMessage[];
}

const DEFAULT_DATA: FileStoreData = {
  agents: [],
  rooms: [],
  messages: [],
};

export class FileStore implements AppStore {
  private readonly filePath: string;

  constructor(filePath = path.join(process.cwd(), '.data', 'agent-messaging.json')) {
    this.filePath = filePath;
  }

  async initialize(): Promise<void> {
    await mkdir(path.dirname(this.filePath), { recursive: true });
    try {
      await readFile(this.filePath, 'utf8');
    } catch {
      await this.write(DEFAULT_DATA);
    }
  }

  async seed(): Promise<void> {
    const data = await this.read();

    if (data.agents.length === 0) {
      data.agents = [...SEED_AGENTS];
    }

    if (data.rooms.length === 0) {
      const now = new Date().toISOString();
      data.rooms = SEED_ROOMS.map((room) => ({
        id: room.id ?? slugify(room.name),
        name: room.name,
        description: room.description,
        agentIds: room.agentIds,
        createdAt: now,
        updatedAt: now,
      }));
      data.messages = data.rooms.map((room) => createSystemMessage(room.id));
    }

    await this.write(data);
  }

  async listRooms(): Promise<RoomSummary[]> {
    const data = await this.read();
    return data.rooms
      .map((room) => this.toRoomSummary(room, data.messages))
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  async getRoom(roomId: string): Promise<RoomDetail | null> {
    const data = await this.read();
    const room = data.rooms.find((entry) => entry.id === roomId);
    if (!room) {
      return null;
    }

    return {
      ...this.toRoomSummary(room, data.messages),
      agents: data.agents.filter((agent) => room.agentIds.includes(agent.id)),
      messages: data.messages
        .filter((message) => message.roomId === roomId)
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
    };
  }

  async createRoom(input: CreateRoomInput): Promise<RoomDetail> {
    const data = await this.read();
    const now = new Date().toISOString();
    const room: FileStoreRoom = {
      id: input.id ?? slugify(input.name),
      name: input.name,
      description: input.description,
      agentIds: input.agentIds,
      createdAt: now,
      updatedAt: now,
    };
    data.rooms.push(room);
    data.messages.push(createSystemMessage(room.id));
    await this.write(data);
    return (await this.getRoom(room.id)) as RoomDetail;
  }

  async deleteRoom(roomId: string): Promise<boolean> {
    const data = await this.read();
    const index = data.rooms.findIndex((entry) => entry.id === roomId);
    if (index === -1) {
      return false;
    }
    data.rooms.splice(index, 1);
    data.messages = data.messages.filter((message) => message.roomId !== roomId);
    await this.write(data);
    return true;
  }

  async addAgentToRoom(roomId: string, agentId: string): Promise<RoomDetail | null> {
    const data = await this.read();
    const room = data.rooms.find((entry) => entry.id === roomId);
    if (!room) {
      return null;
    }

    if (!room.agentIds.includes(agentId)) {
      room.agentIds.push(agentId);
      room.updatedAt = new Date().toISOString();
      await this.write(data);
    }

    return this.getRoom(roomId);
  }

  async removeAgentFromRoom(roomId: string, agentId: string): Promise<RoomDetail | null> {
    const data = await this.read();
    const room = data.rooms.find((entry) => entry.id === roomId);
    if (!room) {
      return null;
    }

    const index = room.agentIds.indexOf(agentId);
    if (index !== -1) {
      room.agentIds.splice(index, 1);
      room.updatedAt = new Date().toISOString();
      await this.write(data);
    }

    return this.getRoom(roomId);
  }

  async listAgents(): Promise<AgentProfile[]> {
    const data = await this.read();
    return data.agents.sort((a, b) => a.name.localeCompare(b.name));
  }

  async getAgent(agentId: string): Promise<AgentProfile | null> {
    const data = await this.read();
    return data.agents.find((agent) => agent.id === agentId) ?? null;
  }

  async updateAgent(agentId: string, input: UpdateAgentInput): Promise<AgentProfile | null> {
    const data = await this.read();
    const agent = data.agents.find((entry) => entry.id === agentId);
    if (!agent) {
      return null;
    }

    Object.assign(agent, {
      ...input,
      updatedAt: new Date().toISOString(),
    });
    await this.write(data);
    return agent;
  }

  async addMessage(message: ChatMessage): Promise<ChatMessage> {
    const data = await this.read();
    data.messages.push(message);
    const room = data.rooms.find((entry) => entry.id === message.roomId);
    if (room) {
      room.updatedAt = message.createdAt;
    }
    await this.write(data);
    return message;
  }

  private async read(): Promise<FileStoreData> {
    const raw = await readFile(this.filePath, 'utf8');
    return JSON.parse(raw) as FileStoreData;
  }

  private async write(data: FileStoreData): Promise<void> {
    await writeFile(this.filePath, JSON.stringify(data, null, 2));
  }

  private toRoomSummary(room: FileStoreRoom, messages: ChatMessage[]): RoomSummary {
    return {
      id: room.id,
      name: room.name,
      description: room.description,
      agentIds: room.agentIds,
      messageCount: messages.filter((message) => message.roomId === room.id).length,
      createdAt: room.createdAt,
      updatedAt: room.updatedAt,
    };
  }
}
