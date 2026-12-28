# 全台古蹟資料來源

- 資料集：文化部文化資產局「文資局古蹟」（政府資料開放平臺 dataset 6246）
- 官方資源：https://data.boch.gov.tw/opendata/v2/assetsCase/1.1.json
- 授權：政府資料開放授權條款－第 1 版
- 本專案快照日期：2026-12-28
- 收錄筆數：1,071 筆；包含國定、直轄市定與縣（市）定古蹟

`monuments.json` 保留官方 JSON 原始欄位。`index.html` 與 `script.js` 會在瀏覽器端映射名稱、縣市、地址、級別、類型、歷史資料與官方代表圖像／附圖；總覽與縣市側欄採分批渲染。

更新資料時，在專案根目錄執行：

```sh
curl -fL 'https://data.boch.gov.tw/opendata/v2/assetsCase/1.1.json' -o monuments.json
```

資料筆數會隨文化資產局更新而變動；來源資料目前沒有臺東縣古蹟紀錄，因此臺東縣地圖點位顯示 0。