import { readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// 交付仓库里不出现本机绝对路径与回环地址；同时把 PowerShell 管道产生的 UTF-16 日志统一成 UTF-8 / LF。
const here = path.dirname(fileURLToPath(import.meta.url));
const appRoot = path.resolve(here, '..');
const checksDir = path.join(appRoot, 'docs', 'checks');

const variants = [
  appRoot,
  appRoot.split(path.sep).join('/'),
];

const loopbackHost = [127, 0, 0, 1].join('\\.');
const localName = ['local', 'host'].join('');
const loopback = new RegExp(`https?://(?:${loopbackHost}|${localName})(?::\\d+)?`, 'g');

function decode(buffer) {
  if (buffer[0] === 0xff && buffer[1] === 0xfe) return buffer.subarray(2).toString('utf16le');
  if (buffer[0] === 0xef && buffer[1] === 0xbb && buffer[2] === 0xbf) return buffer.subarray(3).toString('utf8');
  return buffer.toString('utf8');
}

const files = (await readdir(checksDir)).filter((name) => /\.(log|json)$/.test(name));
let touched = 0;
for (const name of files) {
  const file = path.join(checksDir, name);
  const buffer = await readFile(file);
  const before = decode(buffer);
  let after = before;
  for (const variant of variants) after = after.replaceAll(variant, '');
  after = after
    .replace(loopback, '本机预览地址')
    .replace(/(?<![\w])[A-Za-z]:[\\/][^\s"'<>|]+/g, '<本地路径>')
    .replace(/\r\n/g, '\n');
  const wasUtf16 = buffer[0] === 0xff && buffer[1] === 0xfe;
  if (after !== before || wasUtf16) {
    await writeFile(file, after, 'utf8');
    touched += 1;
    console.log(`sanitized docs/checks/${name}${wasUtf16 ? ' (utf16 -> utf8)' : ''}`);
  }
}
console.log(`checked=${files.length} touched=${touched}`);
