import { NextResponse } from 'next/server';

import { getStore } from '@/lib/storage';

export async function GET() {
  const store = await getStore();
  const agents = await store.listAgents();
  return NextResponse.json({ agents });
}
