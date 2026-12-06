# Block

純 static 的個人網站。瀏覽與部署可直接使用已產生的 HTML。更新 Markdown 長文時才需要安裝 Node.js 的編譯工具。

## 本機預覽

在這個資料夾執行：

```sh
python3 -m http.server 8761 --bind 127.0.0.1
```

開啟 http://127.0.0.1:8761。Ctrl+C 停止服務。部署時保留相同的檔案結構。

## 維護內容

- `index.html`：HOME、POST、SIDE_PROJECT、CONTACT 的簡介與外連，也包含產生好的靜態貼文列表。所有 page IDs 必須唯一。
- `posts-data.js`：貼文 ID、媒體、列表預覽、圖文貼文全文與長文來源。用 `preview.lines` 控制列表換行，POST 依 `preview.date` 標示日期從新到舊排列。
- `articles/_source/`：Markdown 長文原稿。HTML 和公式字型由 `npm run build` 產生。
- `main.js`：頁面導覽、搜尋、分享與 modal。全文使用 DOM API 與 text nodes 渲染。
- `style.css`：responsive layout、focus 樣式、modal 與搜尋介面。
- `thumbnails/`：頁面縮圖。新增列表封面時可以放一個同檔名主體的 WebP，例如 `postK-1.jpg` 對應 `thumbnails/postK-1.webp`。
- `media/album/`：modal 的 WebP 尺寸與輕量 MP4。 `variants.js` 記錄可用副本，WebP 檔名使用原檔名主體加上實際像素寬度。
- `favicon.svg`：WC 圖示。

新增貼文時在 `posts-data.js` 加入唯一且固定的 `id`。有 `preview` 的貼文會出現在列表，僅供直連的貼文可省略 `preview`。執行 `node scripts/build-previews.js` 更新 HTML，以 `node scripts/build-previews.js --check` 確認兩者同步。既有 `postJ`～`postC`、`spD`、`spC`、`journal-20260214` IDs 用於分享連結，請保留原值。

更新 Markdown 長文時先執行 `npm ci`，再執行 `npm run build`。長文請保留在 `articles/_source/`，以上方 `posts-data.js` 的 `article.slug` 命名。`npm run check` 可檢查靜態預覽、長文和 RESEARCH 頁是否同步。

圖片先用瀏覽器選定的 WebP 尺寸，載入失敗或缺少副本時使用原始檔。影片先用輕量 MP4，失敗時依序使用既有 GitHub LFS URL 和同資料夾原檔。媒體右上角的連結會在新頁籤開啟原圖或原始影片。請保留素材原檔，新增媒體可先使用原檔，再補上輕量副本。

### RESEARCH 維護

- `research/papers.json` 保存已公開的書目、研究分類和 seminar 連結。論文使用有版本號的 arXiv ID。`slug` 同時決定站內網址和 Markdown 檔名。
- `research/_source/<slug>.md` 是各篇的寫作來源。依提示填寫 `Overview`、`Mathematics` 和 `Related Materials`，並保留這三個二級標題。段落內的小標用三級標題。只有填入文字的段落會出現在網頁上，HTML 註解內的提示會省略。
- 作者正式確認文字後，執行 `npm run build:research` 產生 RESEARCH 和各篇的 HTML。`npm run check:research` 可核對輸出。請將書目、Markdown 與相應產生的 HTML 一起提交。

## 使用方式

POST 與 SIDE_PROJECT 可用完整內文、日期、地點搜尋；使用 Unicode NFKC normalization 與大小寫忽略，多個關鍵字以空白分隔，需全部符合。清除搜尋恢復全部列表。搜尋只改變列表顯示，不更動原文。

點擊預覽圖或「閱讀全文」可開啟圖文 modal 或專屬 Markdown 長文頁。圖文分享連結格式為 `#POST/postJ/2` 或 `#SIDE_PROJECT/spD/1`，最後一段是從 1 開始的圖片編號。長文可直接分享 `articles/` 下的頁面網址。「複製連結」遇到 clipboard 被拒絕時會提供已選取的文字欄位，讓使用者手動複製。

開啟 modal 建立一個 history 項目；切換圖片或貼文更新同一個項目。返回關閉 modal，前進重開。從外部直接開啟分享連結後關閉 modal 會留在對應列表。

- 左右方向鍵或手機水平 swipe：切換圖片。
- 上下方向鍵或畫面外側箭頭：切換貼文，依完整 collection 順序。
- Escape、關閉按鈕或 backdrop：關閉 modal，返回原來的 focus。
- Tab：保持在 modal 的操作項目內；影片控制項可使用原生鍵盤操作。

沒有 JavaScript 時顯示所有 static sections 與導航；首頁外連與預覽可用。完整內文、modal、搜尋與分享需要 JavaScript。頁面不載入第三方 scripts，並以 Content-Security-Policy 禁止 inline script 與 object 嵌入。

## 修改後檢查

檢查 desktop、390px mobile、橫向視窗；四個 page 的導航、back/forward、modal、搜尋、無結果與清除、分享 clipboard failure、影片載入與關閉。確認 Console 無 script error、Network 無失敗素材。開啟每張 cover，核對內文與原圖；查驗 WebP/JPG fallback、deep links 和無 JavaScript 頁面。原始照片、影片與文字應保留。

完整內文中的 HTTP／HTTPS URL 可直接點開，新視窗使用 `noopener noreferrer`；仍以 DOM 與 text nodes 保留原文，不將內文當作 HTML 執行。modal 的 Tab navigation 包含這些外連。

手機選單開啟時會將 focus 移入導覽；Escape、外部點擊、focus 離開 header 或切回 desktop 均可關閉。切換頁面後 focus 會移至內容的 H1，Back／Forward 亦可使用；關閉貼文回到原列表時保留閱讀位置與原本的 focus。

modal 的上一篇／下一篇控制位於 dialog 內。Tab 僅在 dialog 首尾循環，不攔截中間項目的預設操作，因此 video controls 可以使用原生鍵盤導覽。圖片選擇按鈕保留原有視覺圓點並擴大可點擊範圍。

影片播放時，圖片選擇圓點位於原生 video controls 上方，避免在手機畫面遮住播放進度與播放按鈕。

關閉 modal 或切換貼文時，影片會 pause 並釋放目前的 media source；已關閉或移除的影片若稍後收到 error，不會啟動 fallback 播放。重新開啟時重新建立 media，原始素材仍完整保留。

切換圖片、貼文或關閉 modal 會重設分享狀態；較舊的 Clipboard request 完成時不會覆蓋新內容或重新鎖定按鈕。Back 關閉貼文後，待 browser 完成 fragment navigation 再恢復原列表的捲動位置與 focus。

四個 page 共用單一 main landmark；沒有 JavaScript 時也保留完整 sections 與可辨識的內容結構。各 page 的固定 ID 與原始文字維持不變。

media 載入超過 30 秒仍未 ready 時，顯示可繼續等待或手動重試的提示；不會自動反覆重載。切換 media、關閉 modal 或完成載入會清除等待計時，舊頁面不會產生新的提示。

從 desktop 縮成手機寬度時，若 focus 位於即將隱藏的導覽，會移到 menu button，避免 focus 消失。Dialog 的 accessible name 會使用目前貼文的標題或原文首行，讓不同貼文可被辨識。

關閉 modal 或切換貼文時，也會取消尚未完成的圖片與預先載入請求，避免使用者離開後繼續下載不需要的 media。

Modal history entries 會記錄列表位置；Forward 重新開啟後關閉會回到原本的列表 entry，不會留下重複的列表。重新整理貼文後仍可返回先前的閱讀位置；外部直接開啟的 deep link 則在關閉時留在對應列表。
