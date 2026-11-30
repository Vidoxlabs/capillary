import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  MEMORY_KINDS,
  ORIGIN_CLASSES,
  PacketError,
  buildContextPacket,
  buildEpochGuardedPacket,
  recordSource,
  recordUnknownSource,
} from '../src/index.mjs';

const digest = 'b'.repeat(64);

test('ORIGIN_CLASSES includes memory and recordSource / recordUnknownSource accept it', () => {
  assert.equal(ORIGIN_CLASSES.has('memory'), true);
  const src = recordSource({
    id: 'src-mem-1',
    title: 'Memory mem-1',
    digest,
    origin: 'memory',
    originRef: 'memory/workspace:notes/mem-1',
    evidenceClass: 'operator-intent',
    confidence: 'direct-operator',
  });
  assert.equal(src.origin, 'memory');
  assert.equal(src.status, 'recorded');

  const unknown = recordUnknownSource({
    id: 'src-mem-unknown',
    title: null,
    origin: 'memory',
    originRef: 'memory/workspace:notes/missing',
    reason: 'not-found',
  });
  assert.equal(unknown.origin, 'memory');
  assert.equal(unknown.status, 'unknown');
});

test('MEMORY_KINDS holds the closed set of four memory classes', () => {
  assert.deepEqual([...MEMORY_KINDS], [
    'organizational',
    'personal-consented',
    'active-thread',
    'unconfirmed',
  ]);
});

test('buildEpochGuardedPacket preserves valid memoryKind alongside provenance and deletionEpoch', async () => {
  const epoch = 3;
  const items = MEMORY_KINDS.map((kind, index) => ({
    id: `item-${index}`,
    sourceId: `src-${index}`,
    sourceDigest: digest,
    text: `Memory item ${index} (${kind})`,
    relevance: 0.9 - index * 0.1,
    recency: 1_700_000_000_000 + index,
    memoryKind: kind,
  }));

  const packet = await buildEpochGuardedPacket({
    readEpoch: () => epoch,
    read: () => ({ items }),
  });

  assert.equal(packet.deletionEpoch, 3);
  assert.equal(packet.items.length, 4);
  for (const [index, kind] of MEMORY_KINDS.entries()) {
    assert.equal(packet.items[index].memoryKind, kind);
    assert.equal(packet.items[index].sourceDigest, digest);
  }
});

test('buildContextPacket omits memoryKind when not supplied and rejects unknown memoryKind', () => {
  const plain = buildContextPacket({
    items: [{ id: 'plain-1', sourceId: 'src-1', sourceDigest: digest, text: 'Plain source excerpt.' }],
  });
  assert.equal(Object.hasOwn(plain.items[0], 'memoryKind'), false);

  for (const bad of ['inferred', '', null, 42]) {
    assert.throws(
      () => buildContextPacket({
        items: [{ id: 'bad-1', sourceId: 'src-1', sourceDigest: digest, text: 'Bad kind.', memoryKind: bad }],
      }),
      PacketError,
    );
  }
});

test('buildEpochGuardedPacket refuses mid-read forget when memory-kinded items are read', async () => {
  let epoch = 4;
  const result = await buildEpochGuardedPacket({
    readEpoch: () => epoch,
    read: () => {
      epoch = 5;
      return {
        items: [{
          id: 'item-1',
          sourceId: 'src-1',
          sourceDigest: digest,
          text: 'Personal note read before forget.',
          memoryKind: 'personal-consented',
        }],
      };
    },
  });
  assert.equal(result.refused, true);
  assert.equal(result.code, 'deletion-epoch-changed');
  assert.equal(result.epochStart, 4);
  assert.equal(result.epochEnd, 5);
  assert.equal('items' in result, false);
});
