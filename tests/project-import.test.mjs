import test from 'node:test';
import assert from 'node:assert/strict';
import { PROJECT_TEMPLATE, parseProjectMarkdown } from '../src/lib/project-import.ts';

test('imports the template, preserves checkbox state and phase order', () => {
  const project = parseProjectMarkdown(PROJECT_TEMPLATE);
  assert.equal(project.name, 'Example Project');
  assert.equal(project.phases.length, 2);
  assert.deepEqual(project.phases.flatMap(p => p.milestones.map(m => [m.id,m.done])), [['M1.1',false],['M1.2',true],['M2.1',false]]);
  assert.ok(project.phases.every(p => p.exitCriteria));
});
test('supports omitted repository and Windows line endings', () => {
  const project = parseProjectMarkdown(PROJECT_TEMPLATE.replace(/^\*\*Repository:\*\*.*\n/m,'').replace(/\n/g,'\r\n'));
  assert.equal(project.repository, undefined);
});
test('rejects duplicate IDs, phase gaps, missing exit criteria, and unsafe URLs', () => {
  for (const bad of [
    PROJECT_TEMPLATE.replace('M1.2','M1.1'),
    PROJECT_TEMPLATE.replace('## Phase 2','## Phase 3'),
    PROJECT_TEMPLATE.replace(/^\*\*Exit criteria:\*\*.*\n/m,''),
    PROJECT_TEMPLATE.replace('https://github.com/owner/repo','javascript:alert(1)'),
    PROJECT_TEMPLATE+'\nUnexpected text',
  ]) assert.throws(() => parseProjectMarkdown(bad));
});
