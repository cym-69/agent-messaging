import { NextResponse } from 'next/server';

import { getStore } from '@/lib/storage';
import { updateAgentSchema } from '@/lib/validators';

export async function GET(_: Request, { params }: { params: { id: string } }) {
  const store = await getStore();
  const agent = await store.getAgent(params.id);

  if (!agent) {
    return NextResponse.json({ error: 'Agent not found' }, { status: 404 });
  }

  return NextResponse.json({ agent });
}

export async function PATCH(request: Request, { params }: { params: { id: string } }) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Malformed JSON body' }, { status: 400 });
  }

  const parsed = updateAgentSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid agent payload', details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const store = await getStore();
  const agent = await store.updateAgent(params.id, parsed.data);

  if (!agent) {
    return NextResponse.json({ error: 'Agent not found' }, { status: 404 });
  }

  return NextResponse.json({ agent });
}
