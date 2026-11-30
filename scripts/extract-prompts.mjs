import fs from 'fs';

const html = fs.readFileSync(
  'd:/Riemann Systems/wasim/4 - Working prototype (open in Chrome).html',
  'utf8'
);

// Evaluate only the prompt definitions by stripping to a clean script
const lines = html.split('\n');
const kept = [];
let mode = 'skip';
for (const line of lines) {
  if (line.startsWith('const PROMPTS = [')) {
    mode = 'initial';
    kept.push(line);
    continue;
  }
  if (mode === 'initial') {
    kept.push(line);
    if (line.trim() === '];') {
      mode = 'skip';
    }
    continue;
  }
  if (line.startsWith('PROMPTS.push(') && !line.includes('own')) {
    mode = 'push';
    kept.push(line);
    continue;
  }
  if (mode === 'push') {
    kept.push(line);
    if (line.trim() === ');') {
      mode = 'skip';
    }
  }
}

const script = `
const PROMPTS = [];
${kept
  .join('\n')
  .replace('const PROMPTS = [', 'PROMPTS.push(...[')
  .replace(/^];$/m, ']);')}
const P = (id,q,cat,d,s,opener,hint,model) => ({id,q,cat,d,s,opener,hint,model});
`;

// Fix: rebuild more carefully
const initialMatch = html.match(/const PROMPTS = (\[[\s\S]*?\n\]);/);
if (!initialMatch) throw new Error('no initial prompts');

const pushBlocks = [];
const re = /\nPROMPTS\.push\(([\s\S]*?)\n\);/g;
let m;
while ((m = re.exec(html)) !== null) {
  // skip own-situation dynamic push
  if (m[1].includes('Your situation:')) continue;
  if (m[1].includes('S.ownPrompts')) continue;
  pushBlocks.push(m[1]);
}

const full = `
const P = (id,q,cat,d,s,opener,hint,model) => ({id,q,cat,d,s,opener,hint,model});
const PROMPTS = ${initialMatch[1]};
${pushBlocks.map((b) => `PROMPTS.push(${b});`).join('\n')}
PROMPTS;
`;

const prompts = eval(full);
fs.writeFileSync(
  new URL('./prompts-extracted.json', import.meta.url),
  JSON.stringify(prompts, null, 2)
);
console.log('Extracted', prompts.length, 'prompts');
