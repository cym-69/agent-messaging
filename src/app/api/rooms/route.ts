import { NextResponse } from 'next/server';

import { getStore } from '@/lib/storage';
import { createRoomSchema } from '@/lib/validators';

export async function GET() {
  const store = await getStore();
  const rooms = await store.listRooms();
  return NextResponse.json({ rooms });
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Malformed JSON body' }, { status: 400 });
  }

  const parsed = createRoomSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid room payload', details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const store = await getStore();
  const room = await store.createRoom(parsed.data);
  return NextResponse.json({ room }, { status: 201 });
}
