import fs from 'fs';

const prompts = JSON.parse(
  fs.readFileSync(new URL('./prompts-extracted.json', import.meta.url), 'utf8')
);

const body = JSON.stringify(prompts, null, 2);
const ts = `import type { Prompt } from '@/types';

export const PROMPTS: Prompt[] = ${body} as Prompt[];

export function getPrompt(id: string, own: Prompt[] = []): Prompt | undefined {
  return own.find((p) => p.id === id) || PROMPTS.find((p) => p.id === id);
}

export function allPrompts(own: Prompt[] = []): Prompt[] {
  return [...PROMPTS, ...own];
}
`;

fs.mkdirSync(new URL('../src/content', import.meta.url), { recursive: true });
fs.writeFileSync(new URL('../src/content/prompts.ts', import.meta.url), ts);
console.log('wrote prompts.ts', prompts.length);
