// Run: node --test session-stats.test.mjs
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('./session-stats.mjs', import.meta.url));
const call = (id, second, model, usage) => JSON.stringify({
  type: 'assistant', timestamp: `2026-01-01T00:00:${second}.000Z`, message: { id, model, usage, content: [] },
});

test('--summary prints one row per agent and a total, and respects --since', () => {
  const dir = mkdtempSync(join(tmpdir(), 'stats-'));
  try {
    mkdirSync(join(dir, 's1', 'subagents'), { recursive: true });
    writeFileSync(join(dir, 's1.jsonl'), [
      call('old', '01', 'claude-a', { input_tokens: 999, output_tokens: 999 }),
      call('m1', '10', 'claude-a', { input_tokens: 5, cache_creation_input_tokens: 10, cache_read_input_tokens: 20, output_tokens: 3 }),
      call('m1', '12', 'claude-a', { input_tokens: 5, cache_creation_input_tokens: 10, cache_read_input_tokens: 20, output_tokens: 3 }),
    ].join('\n'));
    writeFileSync(join(dir, 's1', 'subagents', 'agent-1.jsonl'), call('s1', '11', 'claude-b', { input_tokens: 1, output_tokens: 2 }));
    writeFileSync(join(dir, 's1', 'subagents', 'agent-1.meta.json'), JSON.stringify({ agentType: 'x:worker', description: 'Work' }));
    const out = execFileSync('node', [script, '--session', 's1', '--project-dir', dir, '--since', '2026-01-01T00:00:05Z', '--summary'], { encoding: 'utf8' });
    // Expected: the call before --since is left out, and a message that is streamed twice counts once.
    assert.match(out, /^\| main session \| claude-a \| 1 \| 15 \| 20 \| 3 \| 2s \|$/m);
    assert.match(out, /^\| x:worker \| claude-b \| 1 \| 1 \| 0 \| 2 \| 0s \|$/m);
    assert.match(out, /^\| \*\*Total\*\* \|  \| 2 \| 16 \| 20 \| 5 \| 2s \|$/m);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
