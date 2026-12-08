import { readFile, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const search = require('chinese-bible-search');
const root = process.cwd();
const plan = JSON.parse(await readFile(path.join(root, 'src/constants/biblePlan.json'), 'utf8'));
const content = JSON.parse(await readFile(path.join(root, 'src/constants/readingContent.json'), 'utf8'));
const output = path.join(root, 'public', content.directory);
await mkdir(output, { recursive: true });
const chapters = new Map();
const aliases = { '哀歌': '耶利米哀歌', '腓立比書': '腓利比書', '約翰一書': '約翰壹書', '約翰二書': '約翰貳書', '約翰三書': '約翰參書' };
let totalBytes = 0;
for (let index = 0; index < plan.length; index++) {
    const passages = plan[index].passages.map(passage => {
        const key = `${passage.book}:${passage.chapter}`;
        let verses = chapters.get(key);
        if (!verses) {
            verses = [];
            search.setOptions({
                onError: (error, reference) => { throw new Error(`${reference}: ${error}`); },
                onTitle: () => {},
                onTextLine: (prefix, text) => verses.push({ verseNum: prefix.trim(), text: text.trim() }),
            });
            search.indexSearch(`${aliases[passage.book] ?? passage.book}${passage.chapter}`);
            if (!verses.length) throw new Error(`No verses for ${key}`);
            chapters.set(key, verses);
        }
        return { ...passage, verses };
    });
    const json = JSON.stringify({ version: content.version, day: index + 1, passages });
    totalBytes += Buffer.byteLength(json);
    await writeFile(path.join(output, `day-${String(index + 1).padStart(3, '0')}.json`), json, 'utf8');
}
console.log(`Prepared ${plan.length} small daily-reading files from ${chapters.size} chapters (${Math.round(totalBytes / 1024)} KB total).`);
