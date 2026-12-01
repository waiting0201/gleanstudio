# Gleanstudio

禾勤藝術官網 `gleanstudio.com.tw` 從 ASP.NET MVC 5（.NET Framework 4.8 + EF6 + Azure SQL）遷移到 Cloudflare Workers（Astro SSR + Hono + D1 + R2）。

舊系統原始碼在 [reference/old/](reference/old/)，唯讀參考用。

---

## 三條不能違反的規則

1. **[reference/old/](reference/old/) 唯讀，永遠不要 build 或 run。**
   .NET Framework 4.8 + IIS Express 無法在 macOS 執行。讀它，不要跑它。
   `.claude/settings.json` 已用 permissions deny 擋住寫入 —— 不要繞過。

2. **公開前台的 HTML 與 URL 已凍結。**
   任何 markup 變更都必須先更新 `tests/golden/` 並在 PR 說明理由。
   改前台任何一頁之前先讀 [docs/03-url-contract.md](docs/03-url-contract.md)。

3. **密鑰只能透過 `wrangler secret`，不得進 git。**
   舊程式碼裡有 4 組外洩憑證待處理，見 [docs/09-known-issues.md](docs/09-known-issues.md) §2。
   **這個 repo 是公開的** —— 文件描述舊系統的憑證時只指到 `reference/old/` 的檔案位置，
   **不轉錄實際的值**（帳號、主機名稱、密碼都算）。`reference/` 本身 gitignored 且從未進過版控。

---

## 後台 UI／設計任務：先做這兩件事

**只要任務會動到 `src/styles/admin.css`、`src/layouts/Admin.astro` 或 `src/components/admin/**`：**

1. **一定要啟動 `frontend-design` skill**，並先讀 [docs/06-admin-spec.md](docs/06-admin-spec.md)
   §10（視覺語彙）與 §10b（資訊架構照舊後台）。兩者衝突時以 §10b 為準 ——
   那是 2026-08-08 業主看過第一版說「對不上」之後定的。

2. **一定要截圖看。** 改完跑 `npm run shot:admin`，**用 Read 打開 PNG 實際看過**再說做完了。
   至少兩輪：改 → 截 → 看 → 再改。

   **沒有截圖就等於閉著眼睛寫 CSS。** 前台有 parity 擋著，後台什麼都沒有 ——
   「公開網址」那一欄印成「開啟 ↗」而不是網址本身（直接違反 §10 的簽名元素定義），
   就是這樣活了八個月沒被發現的。

前台**不適用**這一節 —— 前台 markup 凍結，見上面規則 2。

---

## 現在做到哪

**Phase 3 完成**（前台移植，2026-08-07）。10 個前台 action 全部移植完畢，
**Level B parity 31/31（gating 全綠）、Level A 29/31**。`/Upload/*` 的 R2 路由與大小寫 middleware 都好了。
剩下的 2 頁 Level A 差異是 Astro 序列化器的正規化行為，已審閱並接受（[docs/08](docs/08-verification.md) §7a）。

**Phase 4 完成**（聯絡表單 POST）。`npm run parity:contact` 4 個情境全綠。
收件人已改由 `CONTACT_TO` 決定，訪客的信箱放 `reply_to` —— 舊站那個把信寄給訪客本人的行為
**刻意不重現**（[docs/09](docs/09-known-issues.md) §3.1）。
`CONTACT_TO` 已於 2026-08-08 設成正式信箱 `glean1218@gmail.com`。
`RECAPTCHA_SECRET` 與 `SENDGRID_API_KEY` 沿用舊程式碼裡的原值 —— **決定不輪替**
（2026-08-08 業主決定），是明示接受的風險，不是待辦（[docs/09](docs/09-known-issues.md) §2）。

**Phase 6 完成**（CI/CD，2026-08-07）。GitHub Actions 上 `guard` + `verify` 兩個 job 全綠 ——
parity 31/31、聯絡表單 4/4、後台端到端 47/47、權限註冊表 30/30，**都是在 Linux 上驗的**。
**已經部署上線**：<https://gleanstudio.waiting0201.workers.dev>，遠端 D1 / R2 / KV 都建好也灌好了，
打這個網址跑 parity 一樣是 Level B 31/31。刻意不做 preview 環境（[docs/07](docs/07-deployment.md) §2）。

**deploy workflow 已第一次全綠**（run `31231827474`，2026-08-08）。在此之前那一次是紅的
（`wrangler-action` 不吐 stdout，解析不到部署網址），由 `8bb641c` 改成直接跑 wrangler 修掉，
但一直沒再跑過。這次 `deploy` + `smoke` 兩個 job 都成功，parity 打的是**這一次剛部署出來的**
網址，Level B 31/31。線上跑的版本現在是 `28f6515`。

**Phase 5 程式完成**（後台）。設計系統、登入、KV session、權限、CSRF、上傳、
富文本（擋 base64），以及 **7 個實體的完整 CRUD** —— `npm run smoke:admin` 48 項全綠。
ArticleTypes / Services / Teams / Abouts 走共用的宣告式實體層；
Articles / Projects / Admins 各有自己的形狀（[docs/06](docs/06-admin-spec.md) §10a）。
[docs/06](docs/06-admin-spec.md) §12 的 8 條完成條件全部達成；視覺語彙見同文件 §10，
**選單名稱／清單欄位／表單欄位一律逐字照舊後台，見 §10b**。

**Phase 8 切換完成**（2026-08-08）。`gleanstudio.com.tw` 與 `www` **都已由 Worker 提供服務**，
`x-aspnetmvc-version` 已從回應中消失。切換後在正式網域上驗過：
apex 與 www 各 parity Level B 31/31、`parity:contact` 4/4、`verify:url-case` 42/42、
`/Upload/*` 抽驗全 200、gtag 仍觸發。
→ 操作單與驗證結果 [docs/13-cutover-worksheet.md](docs/13-cutover-worksheet.md)

🔴 **route 是在 Cloudflare Dashboard 上加的，不在 `wrangler.jsonc` 裡** ——
從程式碼看不出這個站已經上線。**回退要去 Dashboard 刪 route**，不是改設定檔。

⚠️ **D1 → Azure SQL 的反向腳本決定不寫**（Azure SQL 會刪）。代價：編輯者一在新後台寫入
就沒有回頭路，而且 **Azure SQL 一刪、連「回舊站」都不可能**（舊站靠它跑）。
「App Service 留 30 天」那句話必須同樣套用在 Azure SQL 上。

→ [docs/11-roadmap.md](docs/11-roadmap.md)

---

## 文件索引

| 我要… | 讀 |
|---|---|
| 了解整體背景與範圍 | [docs/00-overview.md](docs/00-overview.md) |
| 查舊系統某個 controller / view 的行為 | [docs/01-legacy-inventory.md](docs/01-legacy-inventory.md) |
| 知道系統怎麼組起來、為何選這個 stack | [docs/02-architecture.md](docs/02-architecture.md) |
| **改前台任何一頁** | [docs/03-url-contract.md](docs/03-url-contract.md) ← **必讀** |
| 動資料表 / 寫 query | [docs/04-data-model.md](docs/04-data-model.md) |
| 搬資料或圖片 | [docs/05-migration-runbook.md](docs/05-migration-runbook.md) |
| 做後台 / 權限 / 登入 | [docs/06-admin-spec.md](docs/06-admin-spec.md) |
| 部署、CI、環境變數 | [docs/07-deployment.md](docs/07-deployment.md) |
| 驗證前台是否與舊站一致 | [docs/08-verification.md](docs/08-verification.md) |
| 看已知 bug 與待辦 | [docs/09-known-issues.md](docs/09-known-issues.md) |
| 查某個技術決策為什麼這樣定 | [docs/10-decisions.md](docs/10-decisions.md) |
| 看階段規劃與完成條件 | [docs/11-roadmap.md](docs/11-roadmap.md) |
| 把 DNS 從 HiNet 換到 Cloudflare | [docs/12-dns-cutover.md](docs/12-dns-cutover.md) ← **已完成，歷史紀錄** |
| **把流量從舊站切到新站** | [docs/13-cutover-worksheet.md](docs/13-cutover-worksheet.md) ← **操作當下照著打** |

---

## 常用指令


```bash
# 資料（已可用）
npm run export             # 本機 SQL Server → data/export/
npm run hash               # 明碼密碼 → PBKDF2 雜湊
npm run order:derive       # 從 tests/golden/ 重建顯示順序資料（不打正式站）
npm run seed:build         # → db/seed/0001-data.sql（純 INSERT，只能灌空的庫）
npm run seed:order         # → db/seed/0002-order-backfill.sql（只有 UPDATE，冪等）
npm run db:migrate         # wrangler d1 migrations apply --local（加 :remote 走遠端）
npm run db:seed            # 灌資料（加 :remote 走遠端）
npm run media:upload       # 圖片 → R2（加 :remote）

# 驗證（已可用，都支援 --remote）
npm run golden             # 從正式站擷取 golden 基準 → tests/golden/
npm run verify:d1
npm run verify:media
npm run verify:permissions # 權限註冊表 ↔ Lims 資料一致（30 個路由）
npm run verify:url-case    # 網址大小寫不敏感（42 項，要有跑著的伺服器）
npm run smoke:admin        # 後台端到端（會真的建一筆文章再刪掉，跑完資料回原狀）
npm run smoke:live         # 部署後檢查：200＋版型完整（不比 golden —— 線上內容會變，docs/08 §7d）

# 後台設計（唯讀，不碰資料庫）—— 動 admin.css / Admin.astro / components/admin 之前後都要跑
npm run shot:admin                          # 13 個畫面 → tmp/shots/1440/（先 npm run preview）
npm run shot:admin -- --width 375,768,1440  # 三個寬度
npm run shot:admin -- /backend/WebMs/Articles   # 只截一頁

# 部署（Phase 6）
CLOUDFLARE_ENV=preview npm run build          # ⚠️ 環境在 build 時決定，不是部署時
node scripts/check-deploy-config.mjs --expect preview   # 部署前守門
node scripts/bootstrap-admin.mjs --username <帳號> --super  # 建管理者，密碼走 stdin

# 前台（已可用）
npm run dev                # astro dev
npm run build
npm run preview            # build → 重啟 wrangler dev → 跑 parity（一律用這個驗證）
npm run parity             # 只跑比對；npm run parity -- /Home/About 指定單頁
                           # 加 --level a 看 byte 差異細節
npm run parity:contact     # POST /Home/Contact —— 比 tests/derived/（推導值，不是量到的）
```

舊資料庫在本機 Docker 容器 `sqlserver`（`localhost:1433`，資料庫 `gleanstudio`）。
sa 密碼在 `docker inspect sqlserver` 的環境變數，**不是** `Web.config` 裡那組。

---

## 目錄地圖

```
CLAUDE.md          這個檔
docs/              14 篇架構文件（繁體中文）
reference/old/     舊 ASP.NET 系統 —— 唯讀，gitignored
.claude/           settings.json + 2 個 skill

scripts/           匯出 / seed / 上傳 / golden / 驗證（已有）
db/migrations/     D1 migration（已有）
db/seed/           產生物，gitignored
tests/golden/      從正式站抓的 HTML 基準（進版控，35 頁）—— 量到的
tests/derived/     POST /Home/Contact 的期望輸出（進版控）—— **推導的，可信度較低**
data/              資料庫匯出 —— gitignored，只有 manifest / anomalies / 兩個順序檔進版控
wrangler.jsonc     D1 / R2 binding

src/pages/         Astro 路由，檔名逐字對應舊網址（Home/About.astro → /Home/About）
src/middleware.ts  大小寫 rewrite
src/components/    版型元件；pages/ 子目錄放整頁元件
src/db/            Drizzle schema + 查詢
src/lib/           format / query / contact / media；auth/ 與 admin/ 是後台
src/api/app.ts     Hono —— 後台所有變更操作（session → CSRF → 權限 一條鏈）
src/layouts/       Site.astro（前台，空白是契約）+ Admin.astro（後台）
src/styles/        admin.css —— **只能被 Admin.astro import**
scripts/lib/       parity 與順序推導共用的解析邏輯
public/Content/    從 reference/ 逐字複製的 CSS 與圖
```

---

## 專案慣例

- **GUID 一律小寫**（正式站輸出的就是小寫）
- **日期用 en-US 格式化**，輸出如 `20 July 2026`（不是 zh-TW —— 這是最容易靜默破壞 parity 的細節）
- D1 的 datetime 存 ISO8601 UTC 字串，渲染時用 UTC，不做時區轉換
- R2 key 用 `Upload/{Entity}/{ID}/{Photo}`，與舊路徑逐字相同
- 文件與 UI 文案寫繁體中文
- `astro.config.mjs` 必須設 `compressHTML: false`
- `Articles` 排序一律 `ORDER BY CreateDate DESC, LegacyOrder` —— 有兩組日期並列
  （**依分類篩選時要換成 `LegacyTypeOrder`**，舊站兩種查詢的並列順序不同，見 [ADR-017](docs/10-decisions.md)）
- **`wrangler dev` 不會可靠地重載新 build 的 chunk** —— 改完一定要重啟，用 `npm run preview`
- **網址一律不分大小寫**（舊站跑 IIS）。四類路徑壞掉的原因不一樣，修法也不一樣，見 [docs/03](docs/03-url-contract.md) §3.3。改 `src/middleware.ts` 之後跑 `npm run verify:url-case`。**macOS 驗不出大小寫問題**，一定要看 CI 在 Linux 上的結果
- **`ctx.rewrite()` 會把 `Set-Cookie` 丟掉** —— 所以後台那一支用 `next(url)`。用 rewrite 的話，從 `/backend/main/login` 登入會**成功但彈回登入頁**（`regenerate()` 換的新 session id 傳不出去）。`verify:url-case` 全是 GET，抓不到這種事，回歸測試在 `smoke:admin`（[docs/03](docs/03-url-contract.md) §3.3）
- **不要用 `LENGTH()` 比對內容完整性** —— 它數 code point，JS `.length` 數 UTF-16 單位，內文有 🔗 就會差 1。要比就比整串或雜湊
- **版型與頁面的空白是契約的一部分** —— `<Site>` 開標籤後換不換行逐頁不同，改之前先跑 `npm run parity -- <path> --level a`
- **Razor 的 `@x` 不等於 Astro 的 `{x}`** —— 前者把 160–255 的字元編成 `&#nnn;`。要 byte parity 就用 `set:html={htmlEncode(x)}`（`src/lib/format.ts`）
- **Tailwind 只透過 Vite plugin 掛，不要加 Astro integration** —— integration 會注入全域樣式，前台每頁多一個 `<link>`，parity 立刻掉。`src/styles/admin.css` 只能被 `src/layouts/Admin.astro` import（[docs/06](docs/06-admin-spec.md) §11）
- **後台的等寬「儀表層」只放拉丁字母與數字** —— 中文小標籤用 `.eyebrow`
- **部署環境是在 `astro build` 時用 `CLOUDFLARE_ENV` 決定的** —— adapter 攤平設定時不保留 `env` 區塊，部署指令加 `--env preview` 不會報錯，只會安靜地綁上**正式**資源（[docs/07](docs/07-deployment.md) §2）
- **`session.set()` 不能寫在元件裡** —— 回應 header 已送出，寫入會被靜默丟掉。CSRF token 與 flash 都在 `src/middleware.ts` 處理，元件只從 `Astro.locals` 讀（[docs/06](docs/06-admin-spec.md) §11）

---

## 已知問題

舊程式碼有 4 組外洩憑證 —— reCAPTCHA 與 SendGrid 這兩把**決定不輪替**，是明示接受的風險；
聯絡表單很可能從未成功送達過禾勤；前台有多個因 markup 凍結而刻意保留的 bug。

→ [docs/09-known-issues.md](docs/09-known-issues.md)
