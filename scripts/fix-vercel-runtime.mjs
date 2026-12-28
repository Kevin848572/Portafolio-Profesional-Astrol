import fs from 'node:fs';
import path from 'node:path';

const targetRuntime = 'nodejs24.x';
const deprecatedRuntimes = new Set(['nodejs18.x', 'nodejs20.x', 'nodejs22.x']);
const configPath = path.resolve('.vercel/output/functions/_render.func/.vc-config.json');

if (fs.existsSync(configPath)) {
  const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
  if (deprecatedRuntimes.has(config.runtime)) {
    const previous = config.runtime;
    config.runtime = targetRuntime;
    fs.writeFileSync(configPath, JSON.stringify(config, null, 2));
    console.log(`[fix-vercel-runtime] Successfully corrected runtime from ${previous} to ${targetRuntime}`);
  }
}
