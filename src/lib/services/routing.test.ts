import test from 'node:test';
import assert from 'node:assert/strict';

import { SEED_AGENTS } from '@/lib/seed';
import { decideRouting } from '@/lib/services/routing';

test('routes explicit mentions to the mentioned agent', () => {
  const decision = decideRouting('@writer rewrite this launch note', SEED_AGENTS);
  assert.equal(decision.kind, 'mention');
  assert.deepEqual(decision.targetAgentIds, ['writer']);
});

test('routes coding keywords to coder', () => {
  const decision = decideRouting('debug this build failure in the API', SEED_AGENTS);
  assert.equal(decision.kind, 'rule');
  assert.deepEqual(decision.targetAgentIds, ['coder']);
});

test('falls back to research when no rule matches', () => {
  const decision = decideRouting('help me think this through', SEED_AGENTS);
  assert.equal(decision.kind, 'rule');
  assert.deepEqual(decision.targetAgentIds, ['research']);
});
