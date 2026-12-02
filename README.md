# 生物雙人 PK Game v0.10.13

七大題庫、169 題；保留 v0.10.12 的炸彈、推掌與即時引信粒子動畫。

## 本版共用規範修正
- 共用浮動控制中心以 v2.0-b.4 為基準，補入 Bio-PK 專屬授權、深色背景文字及安全重設。正式版使用獨立 home-button.js，單檔驗收版內嵌同一份腳本。
- 正式版只在 https://pipipopo7410.github.io/Bio-PK/ 及 index.html 啟用重設，只清除 gg-bio-pk-coverage-v1。保留房屋位置、其他單元儲存與快取。未知鏡像不開放重設。本機驗收用獨立 preview 鍵。
- 首頁顯示版本，手動按「檢查更新」才請求 version.json，不輪詢；確認更新後才啟用已完整安裝的新 Service Worker，不清除練習紀錄。
- 獨立範圍離線快取：完整取得並檢查版本一致的 HTML、控制中心、版本檔、manifest、兩張圖示後才啟用。第一次連線完成後顯示離線就緒；不代表入口網或其他單元已離線。

## 部署
將 ZIP 內所有檔案放在 Bio-PK repository 根目錄（main），Pages 設定 main / (root)。正式網址 https://pipipopo7410.github.io/Bio-PK/ 。正式發布時須整批同步更新，不只 index.html；更新版本時同步 index.html 的 meta、控制中心 release 標記、version.json、manifest、sw.js 與 README。

單檔 HTML 用於遊戲與控制中心驗收，不能註冊 Service Worker；離線與版本檢查須使用完整 ZIP 經 HTTPS 或 localhost 測試。實體 iPad 與正式 GitHub Pages 部署尚待驗收；未修改入口網及其他 repository。
