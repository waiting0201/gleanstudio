#!/usr/bin/env node
/**
 * 部署後的線上煙霧測試：每頁都回 200，而且整個版型都在。
 *
 *   npm run smoke:live -- --base https://gleanstudio.waiting0201.workers.dev
 *
 * 為什麼不拿 golden 比線上（2026-12-01 起）：
 *   golden 是 2026-08 從舊站抓的。切換之後業主在新後台改了內容（9/15 加了文章、
 *   刪了兩篇、改了關於頁），所以「golden ↔ 線上」從此**每次都紅**，而且紅的原因
 *   跟這次部署的程式碼無關 —— 一個永遠紅的檢查等於沒有檢查。
 *   markup 的回歸由 CI 擋：同一份 build 用本機 seed 跑 parity Level B 31/31。
 *   這裡只回答 CI 回答不了的問題：**部署出來的這一份在正式資源上活著嗎？**
 *   見 docs/08-verification.md §7d。
 *
 * 文章詳細頁與圖片不寫死 id —— 從列表頁現抓第一篇，被刪掉也不會誤報。
 */
const BASE = (process.argv.includes('--base')
  ? process.argv[process.argv.indexOf('--base') + 1]
  : 'http://localhost:8787').replace(/\/$/, '');

/** 每一頁前台都該有的東西：頁首、頁尾、GA。少一個代表版型壞了，不是內容變了。 */
const LAYOUT = [
  ['頁首導覽', /id="navbarNavDropdown"/],
  ['頁尾', /<footer>/],
  ['gtag', /googletagmanager\.com\/gtag\/js\?id=G-G2CBNFFB3Q/],
  ['結尾 </html>', /<\/html>\s*$/i],
];

const PAGES = [
  '/', '/Home/Index', '/Home/About', '/Home/Team', '/Home/Project',
  '/Home/Services', '/Home/Service', '/Home/Articles', '/Home/Articles?p=2',
  '/Home/Gallery', '/Home/Contact',
  '/home/about', // 大小寫不敏感（舊站跑 IIS）
];

let pass = 0, fail = 0;
const check = (label, ok, detail = '') => {
  console.log(`${ok ? '  ✓' : '  ❌'} ${label.padEnd(48)} ${detail}`);
  ok ? pass++ : fail++;
};

async function page(path) {
  let r;
  try {
    r = await fetch(BASE + path, { redirect: 'manual', signal: AbortSignal.timeout(15000) });
  } catch (e) {
    check(path, false, `連不上：${e.cause?.code ?? e.message}`);
    return '';
  }
  const html = await r.text();
  const missing = LAYOUT.filter(([, re]) => !re.test(html)).map(([n]) => n);
  const leaked = r.headers.get('x-aspnetmvc-version');
  check(path,
    r.status === 200 && missing.length === 0 && !leaked,
    r.status !== 200 ? `實得 ${r.status}`
      : leaked ? '← 還有 x-aspnetmvc-version，打到舊站了？'
      : missing.length ? `少了：${missing.join('、')}` : '');
  return html;
}

console.log(`線上煙霧測試 → ${BASE}\n`);

let articles = '';
for (const p of PAGES) {
  const html = await page(p);
  if (p === '/Home/Articles') articles = html;
}

// 文章詳細頁：從列表現抓
const detail = articles.match(/\/Home\/ArticleDetail\?ArticleID=[0-9a-f-]{36}/)?.[0];
check('列表頁有文章連結', !!detail);
if (detail) await page(detail);

// R2：列表頁第一張 /Upload/ 圖
const img = articles.match(/src="(\/Upload\/[^"]+)"/)?.[1];
check('列表頁有 /Upload/ 圖', !!img);
if (img) {
  const r = await fetch(BASE + img, { signal: AbortSignal.timeout(15000) });
  await r.arrayBuffer();
  check(img.slice(0, 48), r.status === 200 && /^image\//.test(r.headers.get('content-type') ?? ''),
    `${r.status} ${r.headers.get('content-type') ?? ''}`);
}

// 後台入口活著（不登入）
{
  const r = await fetch(BASE + '/backend/Main/Login', { signal: AbortSignal.timeout(15000) });
  const html = await r.text();
  const ok = r.status === 200 && /name="__csrf"/.test(html);
  check('/backend/Main/Login', ok, ok ? '' : `實得 ${r.status}`);
}

console.log(fail ? `\n❌ ${fail} 項未通過（${pass} 項通過）` : `\n✅ ${pass} 項全部通過`);
process.exit(fail ? 1 : 0);
