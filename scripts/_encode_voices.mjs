import { readFileSync, writeFileSync, mkdirSync } from 'fs';
const { Mp3Encoder } = await import('@breezystack/lamejs');
const corpus = JSON.parse(readFileSync('.shots/corpus.json', 'utf8'));
mkdirSync('voices', { recursive: true });
let total = 0, n = 0;
for (const it of corpus) {
  const wav = readFileSync('.shots/wav/' + it.key + '.wav');
  const dataStart = wav.indexOf(Buffer.from('data')) + 8;
  const pcm = new Int16Array(wav.buffer, wav.byteOffset + dataStart, (wav.length - dataStart) >> 1);
  const enc = new Mp3Encoder(1, 16000, 40);
  const chunks = [];
  for (let i = 0; i < pcm.length; i += 1152) {
    const buf = enc.encodeBuffer(pcm.subarray(i, i + 1152));
    if (buf.length) chunks.push(Buffer.from(buf));
  }
  const end = enc.flush();
  if (end.length) chunks.push(Buffer.from(end));
  const mp3 = Buffer.concat(chunks);
  writeFileSync('voices/' + it.key + '.mp3', mp3);
  total += mp3.length; n++;
}
const keys = corpus.map(c => c.key);
writeFileSync('voices/manifest.js', 'window.VOICE_ASSETS=' + JSON.stringify(keys.reduce((a, k) => (a[k] = 1, a), {})) + ';\n');
console.log('encoded', n, 'mp3 files,', (total / 1024 / 1024).toFixed(2), 'MB');