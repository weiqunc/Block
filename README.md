# Block

直接開啟 `index.html` 即可瀏覽。也可以在這個資料夾執行 `python3 -m http.server 8761 --bind 127.0.0.1`，再開啟 [本機網站](http://127.0.0.1:8761)。網頁使用靜態 HTML，只有編輯內容時需要 Node.js。

## 更新網站

使用 Node.js 22，第一次安裝或更新相依套件時執行 `npm ci`。修改下列來源後，執行 `npm run build` 和 `npm run check`，將來源與產生的 HTML 一起提交。GitHub Actions 會檢查輸出是否同步、站內連結、相簿資源、分享圖片與頁面 ID。

- `index.html` 保存 HOME 個人介紹、導覽與 CONTACT。標記為 `BEGIN` / `END` 的內容由程式產生。
- `home.json` 的 `articleLimit` 設定近期文章數，`pinnedArticles` 填要置頂的文章 slug。`paper` 填論文 slug，留 `null` 會選取最新的 preprint。`project` 填 SIDE_PROJECT 的 ID。
- `posts-data.js` 的 `preview.date` 決定 POST 排序，格式如 `2026年7月5日`。`preview.lines` 控制列表，`article.homeExcerpt` 可單獨指定 HOME 摘要。圖文全文放在 `content`，長文放在 `articles/_source/<slug>.md`。
- SIDE_PROJECT 的 `project` 存放工具、連結、站內紀錄月份及製作過程入口。沿用既有貼文與專案 ID，保留舊分享連結。放入公開網站的資料都可下載，私人內容請留在專案外。
- `social/` 保存各頁分享圖片。新增文章、論文或修改標題後，在有 Playwright 和 Chromium 的環境執行 `npm run cards`，可用 `CHROME_BIN` 指定本機 Chrome。網站瀏覽和一般建置不需要 Playwright。

## RESEARCH

在 `research/papers.json` 維護公開書目、研究分類、含版本的 arXiv ID 及 talks。投影片放在 `research/files/`。每篇論文的 slug 同時決定網址和 `research/_source/<slug>.md`。

依序保留 `## Overview`、`## Mathematics`、`## Related Materials`。小節用 `###`，只有提示註解或空標題的段落會自動省略。用以下格式讓讀者點擊公式展開推導。

```markdown
::: derivation $\displaystyle (x+y)^2=x^2+2xy+y^2$
由分配律展開 $(x+y)(x+y)$，再合併同類項。
:::
```

執行 `npm run build:research` 可單獨更新論文和列表。若新增書目或變動日期，請用 `npm run build` 一併更新 HOME。列表的快捷連結依內容產生，BibTeX 放在論文內頁。Pansu sphere 及 left translation 的互動展示放在 `first-heisenberg-isoperimetry`。

### 本機草稿

將草稿保存在專案外，檔名沿用論文 slug，在 `## Overview` 下加上 `<!-- local-only -->`。一般建置會拒絕帶有此標記的原稿。可執行下列指令在獨立的暫存資料夾建置，直接開啟輸出的 HTML 路徑。第二個參數可省略，若標題與公開版不同可設定 `PREVIEW_TITLE`。

```sh
npm run preview:research -- "$HOME/Drafts/weak-imcf.md" "$HOME/Drafts/paper.pdf"
```

本機 PDF 從原位置讀取。暫存資料夾含草稿全文，請勿上傳或作為網站根目錄。草稿原檔應另行保存。

## 圖文與閱讀

POST 時間軸可以篩選年份和類型。照片牆只顯示相簿，沒有相符內容的年份會停用。圖文可分享 `#POST/postJ/2` 或 `#SIDE_PROJECT/spD/1`，最後一段從 1 開始。左右方向鍵或水平滑動切換媒體，上下鍵依篩選結果換篇。Escape 依序退出縮圖或全螢幕、關閉貼文。返回時恢復原列表位置。

封面可使用 `thumbnails/<檔名>.webp`。相簿優先使用 `media/album/` 中的 WebP 與輕量 MP4，副本記在 `media/album/variants.js`。請保留原始照片與影片。原始影片由 Git LFS 管理。

桌機可使用目錄，寬度達 1120px 且論文有解說時可用 Split view 對照 PDF。展開公式後可用 Copy link 分享該步。瀏覽器允許時會在本機記住明暗偏好、閱讀位置與展開的推導。

改版時請實測手機與桌機導覽、返回與前進、深色模式、相簿切換與影片停止、公式展開與分享、分欄與 PDF 載入。`npm run check` 只檢查本機輸出及資源，外部網站和瀏覽器內建 PDF 閱讀器需另行確認。
