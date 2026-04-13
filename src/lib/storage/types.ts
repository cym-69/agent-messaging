import type {
  AgentProfile,
  ChatMessage,
  CreateRoomInput,
  RoomDetail,
  RoomSummary,
  UpdateAgentInput,
} from '@/lib/types';

export interface AppStore {
  initialize(): Promise<void>;
  seed(): Promise<void>;
  listRooms(): Promise<RoomSummary[]>;
  getRoom(roomId: string): Promise<RoomDetail | null>;
  createRoom(input: CreateRoomInput): Promise<RoomDetail>;
  deleteRoom(roomId: string): Promise<boolean>;
  addAgentToRoom(roomId: string, agentId: string): Promise<RoomDetail | null>;
  removeAgentFromRoom(roomId: string, agentId: string): Promise<RoomDetail | null>;
  listAgents(): Promise<AgentProfile[]>;
  getAgent(agentId: string): Promise<AgentProfile | null>;
  updateAgent(agentId: string, input: UpdateAgentInput): Promise<AgentProfile | null>;
  addMessage(message: ChatMessage): Promise<ChatMessage>;
}
