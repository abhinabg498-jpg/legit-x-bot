// language: TypeScript, tests — language detection (Nepali, English, Hinglish, mixed)
import { test } from 'node:test';
import assert from 'node:assert';

const { detectLanguage, talksSystemPrompt } = await import('../packages/shared/src/ai/language.ts');

test('detectLanguage: english', () => {
  assert.equal(detectLanguage('What are you doing today?'), 'en');
  assert.equal(detectLanguage('Hello, how is it going?'), 'en');
});

test('detectLanguage: romanized nepali', () => {
  assert.equal(detectLanguage('k xa bro?'), 'ne-roman');
  assert.equal(detectLanguage('timro din kasto xa?'), 'ne-roman');
  assert.equal(detectLanguage('malai khana parayo'), 'ne-roman');
});

test('detectLanguage: devanagari nepali', () => {
  assert.equal(detectLanguage('आज के गर्दैछौ?'), 'ne-deva');
  assert.equal(detectLanguage('नमस्ते, कस्तो हुनुहुन्छ?'), 'ne-deva');
});

test('detectLanguage: hinglish', () => {
  assert.equal(detectLanguage('kya haal hai bhai?'), 'hi');
  assert.equal(detectLanguage('aaj kya karega?'), 'hi');
});

test('detectLanguage: mixed nepali english', () => {
  const r = detectLanguage('k xa bro, doing homework?');
  assert.ok(['ne-roman', 'mixed', 'en'].includes(r));
});

test('talksSystemPrompt: includes romanized instruction', () => {
  const p = talksSystemPrompt('ne-roman');
  assert.ok(p.includes('Romanized Nepali'));
  assert.ok(p.includes('NOT Devanagari'));
});

test('talksSystemPrompt: includes personality + safety', () => {
  const p = talksSystemPrompt('en');
  assert.ok(p.includes('sarcastic'));
  assert.ok(p.includes('harassment'));
});

test('talksSystemPrompt: custom prompt prepended', () => {
  const p = talksSystemPrompt('en', 'You love cats.');
  assert.ok(p.includes('You love cats.'));
});
