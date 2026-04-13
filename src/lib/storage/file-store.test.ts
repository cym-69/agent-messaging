import test from 'node:test';
import assert from 'node:assert/strict';
import os from 'os';
import path from 'path';
import { mkdtemp, rm } from 'fs/promises';

import { FileStore } from '@/lib/storage/file-store';

test('file store seeds, persists messages, and updates room membership', async () => {
  const tempDir = await mkdtemp(path.join(os.tmpdir(), 'agent-messages-'));
  const store = new FileStore(path.join(tempDir, 'store.json'));

  try {
    await store.initialize();
    await store.seed();

    const rooms = await store.listRooms();
    assert.ok(rooms.length >= 1);

    const firstRoom = rooms[0];
    const initialDetail = await store.getRoom(firstRoom.id);
    assert.ok(initialDetail);
    const initialMessageCount = initialDetail.messages.length;

    await store.addMessage({
      id: 'test-message-1',
      roomId: firstRoom.id,
      senderType: 'user',
      senderId: 'tester',
      senderName: 'Tester',
      content: 'hello room',
      contentType: 'text',
      metadata: null,
      createdAt: new Date().toISOString(),
    });

    await store.addAgentToRoom(firstRoom.id, 'coder');

    const updatedDetail = await store.getRoom(firstRoom.id);
    assert.ok(updatedDetail);
    assert.equal(updatedDetail.messages.length, initialMessageCount + 1);
    assert.ok(updatedDetail.agentIds.includes('coder'));

    const updatedAgent = await store.updateAgent('research', {
      description: 'Updated description for tests',
    });
    assert.equal(updatedAgent?.description, 'Updated description for tests');
  } finally {
    await rm(tempDir, { recursive: true, force: true });
  }
});
