// Run from this folder: node --test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { cpSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { findSpecDirs, lintSpec } from './lint-spec.mjs';

const dir = fileURLToPath(new URL('.', import.meta.url));
const root = join(dir, 'fixtures');
const goodPath = join(root, 'specs', 'SPEC-01-order-fee.md');
const good = readFileSync(goodPath, 'utf8');
const lint = (text, file = goodPath) => lintSpec(text, { file, root });
const errors = (text, file) => lint(text, file).filter((r) => r.level === 'error').map((r) => `${r.where}: ${r.msg}`);

test('the reference spec has no errors and no warnings', () => {
  assert.deepEqual(lint(good), []);
});

test('flags a missing section and wrong order', () => {
  const noGlossary = good.replace(/## Glossary\n[\s\S]*?\n## User stories/, '## User stories');
  assert.ok(errors(noGlossary).some((e) => e.includes('missing section "## Glossary"')));
  const swapped = good.replace('## Decisions', '## TMP').replace('## Traceability', '## Decisions').replace('## TMP', '## Traceability');
  assert.ok(errors(swapped).some((e) => e.includes('out of order')));
});

test('checks EARS keyword against the tag, one shall, the system part, and the Verify line', () => {
  const bad = good.replace(
    '- AC-1 [event] (US1) WHEN a payment succeeds, the API shall store',
    '- AC-1 [state] (US1) WHEN a payment succeeds, the system shall store and shall log',
  );
  const e = errors(bad);
  assert.ok(e.some((x) => x.includes('tag [state] but no WHILE')));
  assert.ok(e.some((x) => x.includes('not tagged [event]')));
  assert.ok(e.some((x) => x.includes('exactly one "shall"')));
  assert.ok(e.some((x) => x.includes('must name the system part')));
  const noVerify = good.replace('  Verify: test · unit — the cell text is "—"\n', '');
  assert.ok(errors(noVerify).some((x) => x.startsWith('AC-2: missing "Verify:')));
  const badLevel = good.replace('Verify: test · unit', 'Verify: test · manual');
  assert.ok(errors(badLevel).some((x) => x.includes('does not fit method "test"')));
});

test('enforces clause order WHERE → WHILE → WHEN', () => {
  const bad = good.replace(
    '- AC-1 [event] (US1) WHEN a payment succeeds, the API',
    '- AC-1 [state+event] (US1) WHEN a payment succeeds, WHILE the shop is open, the API',
  );
  assert.ok(errors(bad).some((x) => x.includes('clause order')));
});

test('flags forbidden words as errors and vague terms as warnings', () => {
  const bad = good.replace('shall show "—" in the Fee column', 'should quickly show "—" in the Fee column etc.');
  const res = lint(bad);
  assert.ok(res.some((r) => r.level === 'error' && r.msg.includes('"should"')));
  assert.ok(res.some((r) => r.level === 'error' && r.msg.includes('"etc."')));
  assert.ok(res.some((r) => r.level === 'warn' && r.msg.includes('"quickly"')));
});

test('checks traceability: story coverage, table rows, edge-case targets', () => {
  const orphanStory = good.replace(
    '- US1 As a shop owner',
    '- US2 As a lead, I want a weekly cost total, so that I can plan the budget.\n- US1 As a shop owner',
  );
  const e = errors(orphanStory);
  assert.ok(e.includes('US2: no acceptance criterion traces to this user story'));
  assert.ok(e.includes('Traceability: no row for US2'));
  const missingInRow = good.replace('| US1 | AC-1, AC-2 |', '| US1 | AC-1 |');
  assert.ok(errors(missingInRow).includes('Traceability: row US1 does not list AC-2'));
  const badEc = good.replace('→ AC-2', '→ AC-3');
  assert.ok(errors(badEc).includes('EC-1: maps to unknown or withdrawn AC-3'));
});

test('requires a handling bullet for every untrusted input', () => {
  const bad = good.replace(/## Untrusted inputs\n- Payment result[^\n]*\n/, '## Untrusted inputs\nNone\n');
  assert.ok(errors(bad).includes('Untrusted inputs: untrusted input "Payment result" has no handling bullet'));
});

test('checks the file name, header, approval date and global ID uniqueness', () => {
  assert.ok(errors(good, join(root, 'specs', 'order-fee.md')).some((x) => x.includes('SPEC-NN-<kebab-slug>.md')));
  const approved = good.replace('Status: draft', 'Status: approved');
  assert.ok(errors(approved).includes('header: Status is approved but "Approved:" is empty'));
  const clash = lintSpec(good, { file: join(root, 'client', 'specs', 'SPEC-01-other.md'), root });
  assert.ok(clash.some((r) => r.msg.includes('Spec ID SPEC-01 is also used by specs/SPEC-01-order-fee.md')));
});

test('a fixed list of system parts replaces the default rule', () => {
  const run = (systemParts) => lintSpec(good, { file: goodPath, root, systemParts });
  assert.deepEqual(run(['the API', 'the web app']), []);
  assert.ok(run(['the API']).some((r) => r.where === 'AC-2' && r.msg.includes('must name the system part')));
});

test('finds the specs folders and honours an explicit one', () => {
  assert.deepEqual(findSpecDirs(root), ['specs']);
  const other = { file: join(root, 'web', 'specs', 'SPEC-01-other.md'), root };
  assert.ok(lintSpec(good, other).some((r) => r.msg.includes('is also used by')));
  assert.ok(!lintSpec(good, { ...other, specDirs: ['web/specs'] }).some((r) => r.msg.includes('is also used by')));
});

test('the CLI runs from a path with spaces', () => {
  const tmp = mkdtempSync(join(tmpdir(), 'lint spec '));
  try {
    cpSync(join(dir, 'lint-spec.mjs'), join(tmp, 'lint-spec.mjs'));
    const out = execFileSync(process.execPath, [join(tmp, 'lint-spec.mjs'), goodPath, '--root', root], { encoding: 'utf8' });
    assert.match(out, /0 error\(s\), 0 warning\(s\)/);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});
