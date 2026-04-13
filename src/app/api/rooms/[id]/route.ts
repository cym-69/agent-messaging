import { NextResponse } from 'next/server';

import { getStore } from '@/lib/storage';

export async function GET(_: Request, { params }: { params: { id: string } }) {
  const store = await getStore();
  const room = await store.getRoom(params.id);

  if (!room) {
    return NextResponse.json({ error: 'Room not found' }, { status: 404 });
  }

  return NextResponse.json({ room });
}

export async function DELETE(_: Request, { params }: { params: { id: string } }) {
  const store = await getStore();
  const deleted = await store.deleteRoom(params.id);

  if (!deleted) {
    return NextResponse.json({ error: 'Room not found' }, { status: 404 });
  }

  return NextResponse.json({ success: true });
}
