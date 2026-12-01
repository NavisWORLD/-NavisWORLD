import assert from 'node:assert/strict';
import { formatKnowledgeContext, knowledgeReceipt, retrieveKnowledge } from '../docs/zeref-brain/context.mjs';

const bank = {
  entries: [
    { id: 'ascii-001', domain: 'zeref-lessons', title: 'ASCII art drawing', text: 'Draw a moon cat using printable ASCII characters. Preserve spaces and line breaks so the picture stays aligned.', source: 'approved: ascii-art-lesson.jsonl', license: 'Apache-2.0', version: 1 },
    { id: 'math-001', domain: 'math', title: 'Fractions', text: 'A fraction represents part of a whole. The numerator is above the line and the denominator is below it.', source: 'authored: math.jsonl', license: 'Apache-2.0', version: 1 },
    { id: 'world-001', domain: 'world', title: 'Moon phases', text: 'The Moon appears to change shape as sunlight illuminates different portions of its orbit around Earth.', source: 'open: astronomy.jsonl', license: 'CC-BY-4.0', version: 1 },
    { id: 'english-001', domain: 'english', title: 'Sentence structure', text: 'A sentence has a subject and a verb and expresses a complete thought.', source: 'authored: english.jsonl', license: 'Apache-2.0', version: 1 },
  ],
};
const hits = retrieveKnowledge(bank, 'make ASCII art of a moon cat');
assert.equal(hits[0]?.id, 'ascii-001');
assert.match(formatKnowledgeContext(hits, 'make ASCII art of a moon cat'), /printable ASCII characters/);
assert.match(formatKnowledgeContext(hits, 'make ASCII art of a moon cat'), /ASCII art drawing/);
assert.match(formatKnowledgeContext([], 'explain something'), /answer the user's actual request directly/);
assert.equal(knowledgeReceipt(hits)[0], 'ASCII art drawing · ascii-001 · approved: ascii-art-lesson.jsonl · Apache-2.0');
process.stdout.write('ZEREF KNOWLEDGE CONTEXT TESTS PASSED\n');
