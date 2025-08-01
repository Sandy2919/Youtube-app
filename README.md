<<<<<<< HEAD
# YouTube 影片搜尋器

一個功能完整的靜態網站，用於搜尋和篩選 YouTube 影片，支援匯出結果至 Excel 檔案。可部署至 GitHub Pages。

## 🚀 功能特色

- **🔍 影片搜尋**: 使用關鍵字搜尋 YouTube 影片
- **📅 時間篩選**: 依上傳時間篩選（12小時內到7天內）
- **👀 觀看次數篩選**: 依觀看次數篩選（1,000到50,000次以上）
- **📊 Excel匯出**: 將搜尋結果匯出為格式化的 Excel 檔案
- **📱 響應式設計**: 完美支援手機和桌面裝置
- **⚡ 靜態部署**: 可直接部署至 GitHub Pages

## 📋 系統需求

- 現代瀏覽器（Chrome, Firefox, Safari, Edge）
- YouTube Data API v3 金鑰
- 網路連線

## 🛠️ 安裝與設置

### 1. 下載專案

```bash
git clone https://github.com/your-username/youtube-search-app.git
cd youtube-search-app
```

### 2. 取得 YouTube API 金鑰

1. 前往 [Google Cloud Console](https://console.developers.google.com/)
2. 建立新專案或選擇現有專案
3. 啟用 YouTube Data API v3
4. 建立憑證（API 金鑰）
5. 複製 API 金鑰

### 3. 本地測試

由於瀏覽器安全政策，建議使用本地伺服器：

```bash
# 使用 Python (推薦)
python -m http.server 8000

# 或使用 Node.js
npx http-server

# 或使用 PHP
php -S localhost:8000
```

然後開啟 `http://localhost:8000`

## 🌐 部署至 GitHub Pages

### 方法一：透過 GitHub 網頁介面

1. **建立 GitHub 儲存庫**
   - 登入 GitHub
   - 點選 "New repository"
   - 填入儲存庫名稱（例如：`youtube-search-app`）
   - 設定為 Public（GitHub Pages 免費版需要）
   - 點選 "Create repository"

2. **上傳檔案**
   - 在新建的儲存庫頁面點選 "uploading an existing file"
   - 將所有專案檔案拖拽上傳
   - 填寫 commit 訊息，點選 "Commit changes"

3. **啟用 GitHub Pages**
   - 進入儲存庫的 "Settings" 頁籤
   - 滾動至 "Pages" 部分
   - 在 "Source" 選擇 "Deploy from a branch"
   - 選擇 "main" 分支和 "/ (root)" 資料夾
   - 點選 "Save"

4. **存取網站**
   - 等待幾分鐘讓 GitHub Pages 建置完成
   - 前往 `https://your-username.github.io/youtube-search-app`

### 方法二：使用 Git 命令列

```bash
# 初始化 Git 儲存庫
git init

# 加入所有檔案
git add .

# 建立初始 commit
git commit -m "Initial commit: YouTube search app"

# 連接到 GitHub 儲存庫
git remote add origin https://github.com/your-username/youtube-search-app.git

# 推送至 GitHub
git push -u origin main
```

然後按照方法一的步驟 3-4 啟用 GitHub Pages。

## 📖 使用說明

### 1. 設定 API 金鑰
- 在網站上方的 "YouTube API 金鑰" 欄位輸入您的 API 金鑰
- 點選 "儲存" 按鈕
- API 金鑰會自動儲存在瀏覽器本地存儲中

### 2. 搜尋影片
- 在搜尋框中輸入關鍵字
- 選擇篩選條件（可選）：
  - **上傳時間**: 12小時內、24小時內、3天內、5天內、7天內
  - **觀看次數**: 大於 1,000、5,000、10,000、50,000 次
- 點選 "搜尋" 按鈕

### 3. 瀏覽結果
- 結果以卡片形式顯示
- 每張卡片包含：影片縮圖、標題、頻道名稱、觀看次數、上傳時間、影片時長
- 點選影片標題可直接前往 YouTube 觀看
- 支援分頁瀏覽（每頁20個結果）

### 4. 匯出資料
- 點選 "匯出至 Excel" 按鈕
- 自動下載包含所有搜尋結果的 Excel 檔案
- Excel 檔案包含：標題、頻道、網址、上傳時間、觀看次數、時長、描述等完整資訊

## 📁 專案結構

```
youtube-search-app/
├── index.html          # 主頁面
├── css/
│   └── style.css       # 樣式檔案
├── js/
│   ├── app.js          # 主應用程式邏輯
│   ├── youtube-api.js  # YouTube API 整合
│   └── excel-export.js # Excel 匯出功能
├── README.md           # 說明文件
└── .gitignore         # Git 忽略檔案
```

## 🔧 技術規格

- **前端框架**: 純 HTML5/CSS3/JavaScript（ES6+）
- **API 整合**: YouTube Data API v3
- **Excel 匯出**: SheetJS (xlsx.js)
- **圖示**: Font Awesome 6
- **樣式**: CSS Grid + Flexbox
- **響應式**: Mobile-first 設計

## ⚡ API 配額管理

YouTube Data API v3 有每日配額限制：

- **免費配額**: 每日 10,000 單位
- **搜尋成本**: 每次搜尋約 100 單位
- **影片詳情**: 每 50 個影片 1 單位

建議：
- 合理使用搜尋功能
- 避免過於頻繁的搜尋
- 如需大量使用，可申請提高配額

## 🛡️ 安全注意事項

- **API 金鑰安全**: 
  - 本專案將 API 金鑰儲存在瀏覽器本地
  - 不要在公共電腦上儲存 API 金鑰
  - 定期更換 API 金鑰
  
- **網域限制**:
  - 建議在 Google Cloud Console 中設定 HTTP referrer 限制
  - 限制 API 金鑰只能從您的網域使用

## 🔄 更新與維護

### 更新程式碼
```bash
# 拉取最新變更
git pull origin main

# 修改檔案後提交
git add .
git commit -m "Update: description of changes"
git push origin main
```

### 版本記錄
- **v1.0.0**: 初始版本，包含基本搜尋和匯出功能
- 後續版本將在此更新

## 🐛 故障排除

### 常見問題

**Q: 搜尋沒有結果？**
A: 檢查 API 金鑰是否正確、網路連線是否正常、搜尋關鍵字是否適當

**Q: 匯出 Excel 失敗？**
A: 確保瀏覽器支援檔案下載、沒有阻擋彈出視窗

**Q: API 配額用完？**
A: 等待隔日重置，或申請提高配額限制

**Q: GitHub Pages 部署失敗？**
A: 檢查儲存庫是否為 Public、檔案路徑是否正確

### 開發者工具
按 F12 開啟瀏覽器開發者工具查看詳細錯誤訊息。

## 📞 支援與貢獻

如有問題或建議，歡迎：
- 建立 GitHub Issue
- Fork 專案並提交 Pull Request
- 發送電子郵件

## 📄 授權

本專案採用 MIT 授權條款。詳見 LICENSE 文件。

---

**製作者**: [您的名字]  
**最後更新**: 2024年  
**版本**: 1.0.0
=======
# youtube-hit
>>>>>>> c0bb7e244b195db668bab9f7bdb8cf156f7e0c47
