// Edit the shortcut artwork as ordinary files without a runtime build step.
import {mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

const action = process.argv[2];
if (!['pack', 'unpack'].includes(action)) {
  throw new Error('Run node tools/shortcut-icons.mjs unpack or pack');
}
const dir = fileURLToPath(new URL('../.work/icons/', import.meta.url));
const catalog = new URL('../assets/brands/icons.json', import.meta.url);
const icons = JSON.parse(readFileSync(catalog, 'utf8'));
if (action === 'unpack') mkdirSync(dir, {recursive: true});

for (const [name, url] of Object.entries(icons)) {
  const match = /^data:image\/(svg\+xml|png);base64,/.exec(url);
  if (!match || !/^[a-z0-9-]+$/.test(name)) throw new Error('Invalid shortcut entry');
  const filename = join(dir, name + (match[1] === 'png' ? '.png' : '.svg'));
  if (action === 'unpack') {
    // Avoid overwriting edits if the working folder is already populated.
    writeFileSync(filename, Buffer.from(url.slice(match[0].length), 'base64'), {flag: 'wx'});
  } else {
    icons[name] = match[0] + readFileSync(filename).toString('base64');
  }
}
if (action === 'pack') writeFileSync(catalog, JSON.stringify(icons, null, 2) + '\n');
console.log(action, Object.keys(icons).length, 'icons');
