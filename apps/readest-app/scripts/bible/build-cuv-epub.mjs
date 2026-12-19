#!/usr/bin/env node
// Builds the public-domain Chinese Union Version (和合本, 1919, Traditional)
// as an EPUB 3 plus a compact reading-plan template.
//
// Source: scrollmapper/bible_databases formats/json/ChiUn.json
// (SWORD module ChiUn, "License: Public Domain").
//
// Usage: node scripts/bible/build-cuv-epub.mjs <ChiUn.json> <out.epub> <plan.json> [cover.jpg]
import { readFileSync, writeFileSync } from 'node:fs';
import { zipSync, strToU8 } from 'fflate';

const [src, outEpub, outPlan, coverImage] = process.argv.slice(2);
if (!src || !outEpub || !outPlan) {
  console.error('usage: build-cuv-epub.mjs <ChiUn.json> <out.epub> <plan.json>');
  process.exit(1);
}

// Traditional Chinese names and OSIS codes, canonical Protestant order.
const BOOKS = [
  ['GEN', '創世記'], ['EXO', '出埃及記'], ['LEV', '利未記'], ['NUM', '民數記'], ['DEU', '申命記'],
  ['JOS', '約書亞記'], ['JDG', '士師記'], ['RUT', '路得記'], ['1SA', '撒母耳記上'], ['2SA', '撒母耳記下'],
  ['1KI', '列王紀上'], ['2KI', '列王紀下'], ['1CH', '歷代志上'], ['2CH', '歷代志下'], ['EZR', '以斯拉記'],
  ['NEH', '尼希米記'], ['EST', '以斯帖記'], ['JOB', '約伯記'], ['PSA', '詩篇'], ['PRO', '箴言'],
  ['ECC', '傳道書'], ['SNG', '雅歌'], ['ISA', '以賽亞書'], ['JER', '耶利米書'], ['LAM', '耶利米哀歌'],
  ['EZK', '以西結書'], ['DAN', '但以理書'], ['HOS', '何西阿書'], ['JOL', '約珥書'], ['AMO', '阿摩司書'],
  ['OBA', '俄巴底亞書'], ['JON', '約拿書'], ['MIC', '彌迦書'], ['NAM', '那鴻書'], ['HAB', '哈巴谷書'],
  ['ZEP', '西番雅書'], ['HAG', '哈該書'], ['ZEC', '撒迦利亞書'], ['MAL', '瑪拉基書'],
  ['MAT', '馬太福音'], ['MRK', '馬可福音'], ['LUK', '路加福音'], ['JHN', '約翰福音'], ['ACT', '使徒行傳'],
  ['ROM', '羅馬書'], ['1CO', '哥林多前書'], ['2CO', '哥林多後書'], ['GAL', '加拉太書'], ['EPH', '以弗所書'],
  ['PHP', '腓立比書'], ['COL', '歌羅西書'], ['1TH', '帖撒羅尼迦前書'], ['2TH', '帖撒羅尼迦後書'],
  ['1TI', '提摩太前書'], ['2TI', '提摩太後書'], ['TIT', '提多書'], ['PHM', '腓利門書'], ['HEB', '希伯來書'],
  ['JAS', '雅各書'], ['1PE', '彼得前書'], ['2PE', '彼得後書'], ['1JN', '約翰一書'], ['2JN', '約翰二書'],
  ['3JN', '約翰三書'], ['JUD', '猶大書'], ['REV', '啟示錄'],
];

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
// The source is word-segmented with spaces. Keep the traditional honorific
// space before 神 (as a full-width space) and drop the rest.
const clean = (t) => t.replace(/\s+(?=神)/g, '\u3000').replace(/[ \t]+/g, '').trim();

const data = JSON.parse(readFileSync(src, 'utf8'));
if (data.books.length !== 66) throw new Error(`expected 66 books, got ${data.books.length}`);

const files = {};
const manifest = [];
const spine = [];
const navItems = [];
const plan = { id: 'cuv-bible', title: '和合本聖經', version: 1, books: [] };
let chapterTotal = 0;

const xhtml = (title, body) => `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="zh-Hant" lang="zh-Hant">
<head><meta charset="UTF-8"/><title>${esc(title)}</title><link rel="stylesheet" type="text/css" href="../style.css"/></head>
<body>
${body}
</body>
</html>`;

data.books.forEach((book, bi) => {
  const [code, name] = BOOKS[bi];
  const file = `b${String(bi + 1).padStart(2, '0')}.xhtml`;
  const unit = code === 'PSA' ? '篇' : '章';
  const weights = [];
  const chapterNav = [];
  let body = `<section epub:type="chapter" id="top"><h1>${esc(name)}</h1>\n`;
  for (const ch of book.chapters) {
    const verses = ch.verses;
    let html = '';
    let chars = 0;
    for (let i = 0; i < verses.length; i++) {
      const v = verses[i];
      if (v.text.trim() === 'a') continue; // merged into the previous verse
      let last = v.verse;
      while (i + 1 + (last - v.verse) < verses.length && verses[i + 1 + (last - v.verse)].text.trim() === 'a') last++;
      const label = last > v.verse ? `${v.verse}-${last}` : `${v.verse}`;
      const text = clean(v.text);
      chars += text.length;
      html += `<p class="v"><sup>${label}</sup>${esc(text)}</p>\n`;
    }
    body += `<h2 id="c${ch.chapter}">${esc(name)} 第 ${ch.chapter} ${unit}</h2>\n${html}`;
    weights.push(chars);
    chapterNav.push(`<li><a href="text/${file}#c${ch.chapter}">${ch.chapter}</a></li>`);
    chapterTotal++;
  }
  body += '</section>';
  files[`OEBPS/text/${file}`] = strToU8(xhtml(name, body));
  manifest.push(`<item id="b${bi + 1}" href="text/${file}" media-type="application/xhtml+xml"/>`);
  spine.push(`<itemref idref="b${bi + 1}"/>`);
  navItems.push(`<li><a href="text/${file}">${esc(name)}</a><ol>${chapterNav.join('')}</ol></li>`);
  plan.books.push({ code, name, href: `text/${file}`, unit, weights });
});
if (chapterTotal !== 1189) throw new Error(`expected 1189 chapters, got ${chapterTotal}`);

const title = '和合本聖經';
files['mimetype'] = strToU8('application/epub+zip');
files['META-INF/container.xml'] = strToU8(`<?xml version="1.0" encoding="UTF-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
<rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles>
</container>`);
files['OEBPS/style.css'] = strToU8(`h1{text-align:center;margin:1.5em 0 1em}
h2{font-size:1.1em;margin:1.6em 0 .6em}
p.v{margin:0 0 .35em;text-indent:0}
sup{font-size:.65em;color:#888;margin-right:.25em}`);
files['OEBPS/nav.xhtml'] = strToU8(xhtml('目錄', `<nav epub:type="toc" id="toc"><h1>目錄</h1><ol>${navItems.join('\n')}</ol></nav>`).replace('../style.css', 'style.css'));
// Optional cover (public/bible/bible-cover.jpg, from scripts/brand/bible-cover.svg).
// It names no translation: every translation sits under one Bible shelf.
if (coverImage) files['OEBPS/cover.jpg'] = new Uint8Array(readFileSync(coverImage));
files['OEBPS/content.opf'] = strToU8(`<?xml version="1.0" encoding="UTF-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="uid" xml:lang="zh-Hant">
<metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
<dc:identifier id="uid">urn:ai-ebook-reader:cuv-bible-1919-zh-hant</dc:identifier>
<dc:title>${title}</dc:title>
<dc:creator>和合本翻譯委員會</dc:creator>
<dc:language>zh-Hant</dc:language>
<dc:rights>Public Domain (Chinese Union Version, 1919)</dc:rights>
<dc:source>scrollmapper/bible_databases ChiUn (SWORD)</dc:source>
<meta property="dcterms:modified">2026-12-18T00:00:00Z</meta>${coverImage ? '\n<meta name="cover" content="cover"/>' : ''}
</metadata>
<manifest>
<item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>
<item id="css" href="style.css" media-type="text/css"/>${coverImage ? '\n<item id="cover" href="cover.jpg" media-type="image/jpeg" properties="cover-image"/>' : ''}
${manifest.join('\n')}
</manifest>
<spine>
${spine.join('\n')}
</spine>
</package>`);

// mimetype must be the first entry and stored uncompressed.
const ordered = { mimetype: [files.mimetype, { level: 0 }] };
for (const [k, v] of Object.entries(files)) if (k !== 'mimetype') ordered[k] = [v, { level: 9 }];
writeFileSync(outEpub, zipSync(ordered, { mtime: new Date('2026-12-18T00:00:00Z') }));
writeFileSync(outPlan, JSON.stringify(plan));
console.log(`books=66 chapters=${chapterTotal} epub=${outEpub} plan=${outPlan}`);
