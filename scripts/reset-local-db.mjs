import fs from 'node:fs';
import path from 'node:path';

const configured = process.env.SKILLSWAP_DB_PATH || './data/skillswap.sqlite';
const file = path.resolve(configured);
for (const suffix of ['', '-shm', '-wal']) {
  const candidate = `${file}${suffix}`;
  if (fs.existsSync(candidate)) fs.rmSync(candidate, { force: true });
}
console.log(`Removed local SkillSwap database: ${file}`);
console.log('Start the app again to create a fresh demo workspace and sample data.');
