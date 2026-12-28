# 台灣時空圖鑑

這是純靜態網站，不需要建置或安裝套件。`index.html`、`monuments.json` 與 `assets/` 保持在 repository 根目錄即可。

## 發布到 GitHub Pages

1. 將專案推送到 GitHub repository 的 `main` 或 `master` 分支。
2. 在 repository 的 **Settings > Pages > Build and deployment**，將 **Source** 設為 **GitHub Actions**。
3. 等待 **Actions** 中的 `Deploy static site to GitHub Pages` 工作完成，從 **Settings > Pages** 開啟網站網址。

之後每次推送到 `main` 或 `master` 都會自動重新發布，也可以在 Actions 手動執行部署工作。

資料與縣市圖資使用相對路徑，支援 `https://<帳號>.github.io/<repository>/` 這類專案頁面網址。網站保留內建資料，可直接以瀏覽器開啟 `index.html`；古蹟照片由資料來源提供，需連線至外部圖片主機才能完整顯示。

## 本機預覽

若要模擬 GitHub Pages 的 HTTP 載入方式，可在專案根目錄啟動本機伺服器：

```sh
python3 -m http.server 8000
```

接著開啟 `http://localhost:8000/`。