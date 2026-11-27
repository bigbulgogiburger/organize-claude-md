#!/usr/bin/env node
// CLAUDE.md 크기 측정 — 글자·바이트·줄 수, 가장 긴 줄 5개, 깨진 상대 링크.
// 사용:  node measure.mjs FILE [FILE ...]
//        node measure.mjs --before OLD_COPY FILE      (첫 FILE 과 전후 비교 + 원본에만 있던 링크 대상)
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
let before = null;
const files = [];
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--before') before = args[++i];
  else files.push(args[i]);
}
if (!files.length) {
  console.error('usage: node measure.mjs [--before OLD] FILE [FILE ...]');
  process.exit(2);
}

const LINK = /\]\(([^)\s]+)\)/g;

function stats(file) {
  const text = fs.readFileSync(file, 'utf8');
  const lines = text.split(/\r?\n/);
  const longest = lines
    .map((l, i) => ({ n: i + 1, len: [...l].length, head: [...l].slice(0, 60).join('') }))
    .sort((a, b) => b.len - a.len)
    .slice(0, 5);
  const links = new Set();
  // 코드 블록·인라인 코드 안의 [..](..) 는 링크가 아니다(예시 문법·경로 설명)
  const prose = text.replace(/```[\s\S]*?```/g, '').replace(/`[^`\n]*`/g, '');
  for (const m of prose.matchAll(LINK)) {
    const t = m[1];
    if (/^[a-z]+:/i.test(t) || t.startsWith('#') || t.startsWith('<')) continue; // URL·앵커·자리표시
    links.add(t.split('#')[0]);
  }
  const dir = path.dirname(file);
  const broken = [...links].filter((t) => t && !fs.existsSync(path.resolve(dir, decodeURI(t))));
  return { chars: [...text].length, bytes: Buffer.byteLength(text), lines: lines.length, longest, links, broken };
}

for (const f of files) {
  const s = stats(f);
  console.log(`\n== ${f}`);
  console.log(`chars ${s.chars} · bytes ${s.bytes} · lines ${s.lines} · max line ${s.longest[0]?.len ?? 0} chars`);
  console.log('longest lines:');
  for (const l of s.longest) console.log(`  L${l.n} ${l.len}자  ${l.head}…`);
  console.log(s.broken.length ? `broken links (${s.broken.length}): ${s.broken.join(', ')}` : 'broken links: 0');
  if (before && f === files[0]) {
    const b = stats(before);
    const d = (x, y) => (x - y >= 0 ? '+' : '') + (x - y);
    console.log(`vs before: chars ${b.chars} → ${s.chars} (${d(s.chars, b.chars)}) · max line ${b.longest[0]?.len ?? 0} → ${s.longest[0]?.len ?? 0}`);
    const gone = [...b.links].filter((t) => !s.links.has(t));
    console.log(gone.length ? `links only in before (${gone.length}) — 옮긴 곳에 있는지 확인: ${gone.join(', ')}` : 'links only in before: 0');
    // 식별 토큰(이슈 키 · ADR 번호 · 백틱 조각) — 규칙의 이유·재현 경로를 받치는 구체값
    const toks = (txt) => {
      const out = new Set(txt.match(/\b[A-Z][A-Z0-9]+-\d+\b/g) || []);
      for (const m of txt.matchAll(/`([^`\n]{3,80})`/g)) {
        const t = m[1];
        if (t === t.trim() && !t.includes('**')) out.add(t);
      }
      return out;
    };
    const after = fs.readFileSync(f, 'utf8');
    const lost = [...toks(fs.readFileSync(before, 'utf8'))].filter((t) => !after.includes(t));
    console.log(lost.length ? `tokens only in before (${lost.length}) — CHANGELOG 말고 다른 문서에 있는지 확인:\n  ${lost.join('\n  ')}` : 'tokens only in before: 0');
  }
}
