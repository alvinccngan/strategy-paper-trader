# 策略周報模擬盤 | Strategy Weekly Paper Trader

專為策略周報作者打造的 **全球股市及 ETF 模擬盤追蹤網頁**，純靜態架構，可直接部署於 **GitHub Pages**。

## 核心功能

- **全球股市及 ETF 覆蓋**：支援美股（`NVDA`, `SPY`, `QQQ`）、港股（`0700.HK`, `2800.HK`）、日股（`7203.T`）、台股（`2330.TW`）、A 股（`600519.SS`）、英股（`HSBA.L`）、歐股等，並自動依最新匯率折算為指定結算貨幣（USD / HKD / CNY / TWD）。
- **完整多空交易引擎（做多 & 做空）**：支援買入開多（Buy Long）、賣出平多（Sell Long）、沽空開倉（Sell Short）、買回平空（Buy to Cover），精準記錄每筆買入價、賣出價、手續費與已實現/未實現損益，並實時計算多空敞口與淨敞口。
- **多源行情整合**：
  - 自動接駁 **Yahoo Finance** 最新報價（並支援選填 **Finnhub API Key** 直連美股即時價）
  - 內嵌 **TradingView** 即時互動 K 線圖表
  - 每隻持倉一鍵直連 **TradingView / Yahoo Finance / Google Finance / 富途牛牛**
  - 支援點擊現價手動覆寫（方便以富途或特定收市價為準）
- **策略周報專區**：
  - 一鍵生成 Markdown 格式周報（總淨值、回報率、多空敞口、完整持倉表與近期買賣價）
  - 每周淨值快照紀錄與互動式淨值走勢圖
- **數據管理**：自動儲存於瀏覽器 `localStorage`，支援 JSON 備份/還原與 CSV 交易明細匯出；支援淺色/深色模式與「綠升紅跌 / 紅升綠跌」切換。

## 本地預覽

```bash
python3 -m http.server 8080
```
然後開啟 `http://localhost:8080`。
