/**
 * app.js
 * Strategy Weekly Paper Trader — Core Application Logic
 * - Prime-brokerage Long & Short accounting (Buy Long, Sell Long, Sell Short, Buy to Cover)
 * - Multi-currency portfolio valuation & return tracking
 * - Live Yahoo Finance / Finnhub quote refresh + TradingView live chart integration
 * - Strategy Weekly Report Markdown generator & weekly NAV snapshots
 * - LocalStorage persistence + JSON/CSV backup & restore
 */

(() => {
  const STORAGE_KEY = 'strategy_paper_trader_v1';

  const CURRENCY_SYMBOLS = {
    USD: '$',
    HKD: 'HK$',
    CNY: '¥',
    TWD: 'NT$',
    JPY: '¥',
    GBP: '£',
    EUR: '€',
    SGD: 'S$',
    AUD: 'A$',
    CAD: 'C$',
  };

  const ACTION_LABELS = {
    BUY_LONG: { text: '買入開多', badge: 'badge-long' },
    SELL_LONG: { text: '賣出平多', badge: 'badge-market' },
    SELL_SHORT: { text: '沽空開倉', badge: 'badge-short' },
    BUY_COVER: { text: '買回平空', badge: 'badge-market' },
  };

  // =========================================================================
  // Default Sample Portfolio (Global Stocks & ETFs, Long & Short)
  // =========================================================================
  function createDemoState() {
    return {
      isDemo: true,
      bannerDismissed: false,
      portfolioName: '策略周報模擬盤',
      baseCurrency: 'USD',
      initialCapital: 100000,
      initialCapitalCurrency: 'USD',
      theme: 'light',
      colorMode: 'us', // 'us' (green up) or 'hk' (red up)
      finnhubKey: '',
      activeTvSymbol: 'NVDA',
      positionFilter: 'ALL',
      quotes: {
        NVDA: { symbol: 'NVDA', name: 'NVIDIA Corp.', price: 138.5, previousClose: 135.2, change: 3.3, changePct: 2.44, currency: 'USD', assetType: 'STOCK', source: '範例參考價', timestamp: Date.now() },
        SPY: { symbol: 'SPY', name: 'SPDR S&P 500 ETF', price: 598.4, previousClose: 595.1, change: 3.3, changePct: 0.55, currency: 'USD', assetType: 'ETF', source: '範例參考價', timestamp: Date.now() },
        '2800.HK': { symbol: '2800.HK', name: '盈富基金 Tracker Fund', price: 20.6, previousClose: 20.3, change: 0.3, changePct: 1.48, currency: 'HKD', assetType: 'ETF', source: '範例參考價', timestamp: Date.now() },
        '0700.HK': { symbol: '0700.HK', name: '騰訊控股 Tencent', price: 422.0, previousClose: 416.8, change: 5.2, changePct: 1.25, currency: 'HKD', assetType: 'STOCK', source: '範例參考價', timestamp: Date.now() },
        ARKK: { symbol: 'ARKK', name: 'ARK Innovation ETF', price: 54.2, previousClose: 55.6, change: -1.4, changePct: -2.52, currency: 'USD', assetType: 'ETF', source: '範例參考價', timestamp: Date.now() },
        GLD: { symbol: 'GLD', name: 'SPDR Gold Shares', price: 244.8, previousClose: 243.5, change: 1.3, changePct: 0.53, currency: 'USD', assetType: 'ETF', source: '範例參考價', timestamp: Date.now() },
      },
      trades: [
        {
          id: 'demo-1',
          date: '2026-11-03T09:35',
          action: 'BUY_LONG',
          symbol: 'SPY',
          name: 'SPDR S&P 500 ETF',
          assetType: 'ETF',
          currency: 'USD',
          price: 572.0,
          qty: 50,
          fee: 1.5,
          tag: '核心底倉',
          note: '第45期周報：建立美股大盤ETF核心底倉',
        },
        {
          id: 'demo-2',
          date: '2026-11-10T10:15',
          action: 'BUY_LONG',
          symbol: 'NVDA',
          name: 'NVIDIA Corp.',
          assetType: 'STOCK',
          currency: 'USD',
          price: 126.4,
          qty: 150,
          fee: 2.0,
          tag: 'AI算力主線',
          note: '第46期周報：財報前佈局AI伺服器需求主線',
        },
        {
          id: 'demo-3',
          date: '2026-11-18T10:00',
          action: 'BUY_LONG',
          symbol: '2800.HK',
          name: '盈富基金 Tracker Fund',
          assetType: 'ETF',
          currency: 'HKD',
          price: 19.45,
          qty: 4000,
          fee: 35.0,
          tag: '港股估值修復',
          note: '第47期周報：配置恒指ETF分散估值風險',
        },
        {
          id: 'demo-4',
          date: '2026-11-24T14:20',
          action: 'SELL_SHORT',
          symbol: 'ARKK',
          name: 'ARK Innovation ETF',
          assetType: 'ETF',
          currency: 'USD',
          price: 58.8,
          qty: 200,
          fee: 2.5,
          tag: '高估值對沖',
          note: '第48期周報：做空高Beta無盈利科技ETF對沖回撤',
        },
        {
          id: 'demo-5',
          date: '2026-12-02T11:05',
          action: 'BUY_LONG',
          symbol: 'GLD',
          name: 'SPDR Gold Shares',
          assetType: 'ETF',
          currency: 'USD',
          price: 236.5,
          qty: 60,
          fee: 1.5,
          tag: '避險配置',
          note: '第49期周報：增配黃金ETF應對利率波動',
        },
        {
          id: 'demo-6',
          date: '2026-12-12T15:30',
          action: 'SELL_LONG',
          symbol: 'NVDA',
          name: 'NVIDIA Corp.',
          assetType: 'STOCK',
          currency: 'USD',
          price: 136.8,
          qty: 50,
          fee: 1.5,
          tag: 'AI算力主線',
          note: '第50期周報：上漲後減倉三分之一鎖定部分利潤',
        },
        {
          id: 'demo-7',
          date: '2026-12-18T10:30',
          action: 'BUY_LONG',
          symbol: '0700.HK',
          name: '騰訊控股 Tencent',
          assetType: 'STOCK',
          currency: 'HKD',
          price: 405.0,
          qty: 200,
          fee: 48.0,
          tag: '港股核心龍頭',
          note: '第51期周報：回購支撐與遊戲流水穩健',
        },
      ],
      snapshots: [
        { id: 'snap-1', date: '2026-11-08', label: '第45期周報', nav: 100420, baseCurrency: 'USD', note: '建倉初期，保持較高現金比例' },
        { id: 'snap-2', date: '2026-11-15', label: '第46期周報', nav: 101850, baseCurrency: 'USD', note: 'AI主線帶動組合跑贏基準' },
        { id: 'snap-3', date: '2026-11-22', label: '第47期周報', nav: 101120, baseCurrency: 'USD', note: '市場震盪，小幅回調' },
        { id: 'snap-4', date: '2026-11-29', label: '第48期周報', nav: 102680, baseCurrency: 'USD', note: '加入ARKK空單對沖後波動顯著下降' },
        { id: 'snap-5', date: '2026-12-06', label: '第49期周報', nav: 103450, baseCurrency: 'USD', note: '黃金與美股大盤同步貢獻正回報' },
        { id: 'snap-6', date: '2026-12-13', label: '第50期周報', nav: 104390, baseCurrency: 'USD', note: '減倉NVDA兌現利潤，風險敞口更均衡' },
        { id: 'snap-7', date: '2026-12-20', label: '第51期周報', nav: 105120, baseCurrency: 'USD', note: '增配騰訊控股，多空雙邊均錄得正收益' },
      ],
    };
  }

  function createEmptyState(initialCapital = 100000, baseCurrency = 'USD', portfolioName = '策略周報模擬盤') {
    const today = new Date().toISOString().slice(0, 10);
    return {
      isDemo: false,
      bannerDismissed: true,
      portfolioName,
      baseCurrency,
      initialCapital,
      initialCapitalCurrency: baseCurrency,
      theme: state?.theme || 'light',
      colorMode: state?.colorMode || 'us',
      finnhubKey: state?.finnhubKey || '',
      activeTvSymbol: 'NVDA',
      positionFilter: 'ALL',
      quotes: {},
      trades: [],
      snapshots: [
        { id: `snap-${Date.now()}`, date: today, label: '初始建倉', nav: initialCapital, baseCurrency, note: '策略模擬盤啟動' },
      ],
    };
  }

  // =========================================================================
  // State Persistence
  // =========================================================================
  let state = loadState();
  let equityChart = null;
  let allocationChart = null;
  let manualPriceSymbol = null;

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.trades)) {
          return parsed;
        }
      }
    } catch (e) {
      console.warn('Failed to parse saved state:', e);
    }
    return createDemoState();
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.warn('Failed to save state:', e);
    }
  }

  // =========================================================================
  // Portfolio Accounting Engine (Prime Brokerage Long & Short)
  // =========================================================================
  function computePortfolio() {
    const baseCcy = state.baseCurrency;
    const initCapBase = MarketData.convertCurrency(
      state.initialCapital,
      state.initialCapitalCurrency || baseCcy,
      baseCcy
    );

    let totalCashBase = initCapBase;
    let totalRealizedPnlBase = 0;

    // Positions keyed by `${symbol}::${side}` so Long and Short are cleanly tracked
    const posMap = new Map();
    const enrichedTrades = [];

    // Replay trades chronologically
    const sortedTrades = [...state.trades].sort((a, b) => {
      const da = new Date(a.date).getTime() || 0;
      const db = new Date(b.date).getTime() || 0;
      return da !== db ? da - db : String(a.id).localeCompare(String(b.id));
    });

    for (const t of sortedTrades) {
      const sym = MarketData.normalizeSymbol(t.symbol);
      const ccy = (t.currency || MarketData.getMarketInfo(sym).currency).toUpperCase();
      const qty = Number(t.qty) || 0;
      const price = Number(t.price) || 0;
      const fee = Number(t.fee) || 0;

      const grossNative = qty * price;
      const grossBase = MarketData.convertCurrency(grossNative, ccy, baseCcy);
      const feeBase = MarketData.convertCurrency(fee, ccy, baseCcy);

      let realizedNative = null;
      let realizedBase = null;

      if (t.action === 'BUY_LONG') {
        totalCashBase -= (grossBase + feeBase);
        const key = `${sym}::LONG`;
        const cur = posMap.get(key) || {
          symbol: sym,
          side: 'LONG',
          name: t.name || sym,
          assetType: t.assetType || 'STOCK',
          currency: ccy,
          qty: 0,
          totalCostNative: 0,
          avgPrice: 0,
          tag: t.tag || '',
        };
        cur.totalCostNative += grossNative + fee;
        cur.qty += qty;
        cur.avgPrice = cur.qty > 0 ? cur.totalCostNative / cur.qty : 0;
        if (t.name) cur.name = t.name;
        if (t.tag) cur.tag = t.tag;
        posMap.set(key, cur);
      } else if (t.action === 'SELL_LONG') {
        totalCashBase += (grossBase - feeBase);
        const key = `${sym}::LONG`;
        const cur = posMap.get(key);
        if (cur && cur.qty > 0) {
          const closeQty = Math.min(qty, cur.qty);
          realizedNative = (price - cur.avgPrice) * closeQty - fee;
          realizedBase = MarketData.convertCurrency(realizedNative, ccy, baseCcy);
          totalRealizedPnlBase += realizedBase;
          cur.qty -= closeQty;
          cur.totalCostNative = cur.qty * cur.avgPrice;
          if (cur.qty <= 1e-8) posMap.delete(key);
        }
      } else if (t.action === 'SELL_SHORT') {
        // Short proceeds enter cash; short market value is subtracted as liability in NAV
        totalCashBase += (grossBase - feeBase);
        const key = `${sym}::SHORT`;
        const cur = posMap.get(key) || {
          symbol: sym,
          side: 'SHORT',
          name: t.name || sym,
          assetType: t.assetType || 'STOCK',
          currency: ccy,
          qty: 0,
          totalProceedsNative: 0,
          avgPrice: 0,
          tag: t.tag || '',
        };
        cur.totalProceedsNative += grossNative - fee;
        cur.qty += qty;
        cur.avgPrice = cur.qty > 0 ? cur.totalProceedsNative / cur.qty : 0;
        if (t.name) cur.name = t.name;
        if (t.tag) cur.tag = t.tag;
        posMap.set(key, cur);
      } else if (t.action === 'BUY_COVER') {
        totalCashBase -= (grossBase + feeBase);
        const key = `${sym}::SHORT`;
        const cur = posMap.get(key);
        if (cur && cur.qty > 0) {
          const closeQty = Math.min(qty, cur.qty);
          realizedNative = (cur.avgPrice - price) * closeQty - fee;
          realizedBase = MarketData.convertCurrency(realizedNative, ccy, baseCcy);
          totalRealizedPnlBase += realizedBase;
          cur.qty -= closeQty;
          cur.totalProceedsNative = cur.qty * cur.avgPrice;
          if (cur.qty <= 1e-8) posMap.delete(key);
        }
      }

      enrichedTrades.push({
        ...t,
        symbol: sym,
        currency: ccy,
        grossNative,
        realizedNative,
        realizedBase,
      });
    }

    // Evaluate open positions against latest quotes
    let longMarketValueBase = 0;
    let shortMarketValueBase = 0;
    let shortCollateralBase = 0;
    let totalUnrealizedPnlBase = 0;

    const positions = [];
    for (const pos of posMap.values()) {
      const quote = state.quotes[pos.symbol];
      const marketInfo = MarketData.getMarketInfo(pos.symbol);
      const currentPrice = quote?.price || pos.avgPrice;
      const changePct = typeof quote?.changePct === 'number' ? quote.changePct : null;
      const marketValueNative = pos.qty * currentPrice;
      const marketValueBase = MarketData.convertCurrency(marketValueNative, pos.currency, baseCcy);

      let unrealizedNative = 0;
      let costBasisNative = pos.qty * pos.avgPrice;
      if (pos.side === 'LONG') {
        unrealizedNative = (currentPrice - pos.avgPrice) * pos.qty;
        longMarketValueBase += marketValueBase;
      } else {
        unrealizedNative = (pos.avgPrice - currentPrice) * pos.qty;
        shortMarketValueBase += marketValueBase;
        shortCollateralBase += MarketData.convertCurrency(costBasisNative, pos.currency, baseCcy);
      }

      const unrealizedBase = MarketData.convertCurrency(unrealizedNative, pos.currency, baseCcy);
      const returnPct = costBasisNative > 0 ? (unrealizedNative / costBasisNative) * 100 : 0;
      totalUnrealizedPnlBase += unrealizedBase;

      positions.push({
        ...pos,
        name: quote?.name || pos.name || pos.symbol,
        market: marketInfo.market,
        region: marketInfo.region,
        currentPrice,
        changePct,
        quoteSource: quote?.source || '開倉價',
        marketValueNative,
        marketValueBase,
        unrealizedNative,
        unrealizedBase,
        returnPct,
      });
    }

    // Sort positions: Long first, then by absolute market value descending
    positions.sort((a, b) => {
      if (a.side !== b.side) return a.side === 'LONG' ? -1 : 1;
      return b.marketValueBase - a.marketValueBase;
    });

    const nav = totalCashBase + longMarketValueBase - shortMarketValueBase;
    const totalReturnAmt = nav - initCapBase;
    const totalReturnPct = initCapBase > 0 ? (totalReturnAmt / initCapBase) * 100 : 0;
    const longExposurePct = nav > 0 ? (longMarketValueBase / nav) * 100 : 0;
    const shortExposurePct = nav > 0 ? (shortMarketValueBase / nav) * 100 : 0;
    const netExposurePct = longExposurePct - shortExposurePct;
    const availableCashBase = totalCashBase - shortCollateralBase;
    const cashPct = nav > 0 ? (availableCashBase / nav) * 100 : 0;

    return {
      baseCurrency: baseCcy,
      initialCapitalBase: initCapBase,
      nav,
      totalReturnAmt,
      totalReturnPct,
      totalUnrealizedPnlBase,
      totalRealizedPnlBase,
      totalCashBase,
      availableCashBase,
      cashPct,
      longMarketValueBase,
      shortMarketValueBase,
      longExposurePct,
      shortExposurePct,
      netExposurePct,
      positions,
      trades: enrichedTrades.reverse(), // newest first for display
    };
  }

  // =========================================================================
  // Formatting Helpers
  // =========================================================================
  function formatMoney(amount, currency = state.baseCurrency, showSign = false) {
    const sym = CURRENCY_SYMBOLS[currency] || `${currency} `;
    const num = Number(amount) || 0;
    const sign = showSign ? (num > 0 ? '+' : num < 0 ? '-' : '') : num < 0 ? '-' : '';
    const abs = Math.abs(num);
    const decimals = currency === 'JPY' ? 0 : 2;
    return `${sign}${sym}${abs.toLocaleString('en-US', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    })}`;
  }

  function formatPrice(price, currency = 'USD') {
    const num = Number(price) || 0;
    const decimals = currency === 'JPY' ? 1 : num < 10 ? 3 : 2;
    return num.toLocaleString('en-US', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });
  }

  function formatPct(pct, showSign = true) {
    if (pct === null || pct === undefined || isNaN(pct)) return '--';
    const sign = showSign && pct > 0 ? '+' : '';
    return `${sign}${pct.toFixed(2)}%`;
  }

  function pnlClass(val) {
    if (val > 0.0001) return 'text-up';
    if (val < -0.0001) return 'text-down';
    return '';
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function showToast(msg) {
    const container = document.getElementById('toast-container');
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    container.appendChild(el);
    setTimeout(() => el.remove(), 3200);
  }

  // =========================================================================
  // UI Rendering
  // =========================================================================
  function renderAll() {
    applyThemeAndColorMode();
    const portfolio = computePortfolio();

    // Brand & Demo Banner
    document.querySelector('.brand-title').textContent = state.portfolioName || '策略周報模擬盤';
    document.getElementById('base-currency-select').value = state.baseCurrency;
    const demoBanner = document.getElementById('demo-banner');
    demoBanner.style.display = state.isDemo && !state.bannerDismissed ? 'block' : 'none';

    renderKpis(portfolio);
    renderPositionsTable(portfolio);
    renderExposureAndCharts(portfolio);
    renderLedger(portfolio);
    renderWeeklyReport(portfolio);
    renderSnapshots(portfolio);
    updateOrderSummary(portfolio);
    updateFxFooter();
  }

  function applyThemeAndColorMode() {
    document.documentElement.setAttribute('data-theme', state.theme || 'light');
    document.documentElement.setAttribute('data-color-mode', state.colorMode || 'us');
    document.getElementById('icon-sun').style.display = state.theme === 'dark' ? 'block' : 'none';
    document.getElementById('icon-moon').style.display = state.theme === 'dark' ? 'none' : 'block';
    document.getElementById('color-mode-label').textContent = state.colorMode === 'hk' ? '紅升' : '綠升';
  }

  function renderKpis(p) {
    document.getElementById('kpi-nav').textContent = formatMoney(p.nav, p.baseCurrency);
    document.getElementById('kpi-initial-capital').textContent = `初始本金: ${formatMoney(p.initialCapitalBase, p.baseCurrency)}`;

    const retPctEl = document.getElementById('kpi-total-return-pct');
    retPctEl.textContent = formatPct(p.totalReturnPct);
    retPctEl.className = `kpi-value mono ${pnlClass(p.totalReturnPct)}`;

    const retAmtEl = document.getElementById('kpi-total-return-amt');
    retAmtEl.textContent = `總損益: ${formatMoney(p.totalReturnAmt, p.baseCurrency, true)}`;
    retAmtEl.className = `kpi-sub mono ${pnlClass(p.totalReturnAmt)}`;

    const unrealEl = document.getElementById('kpi-unrealized-pnl');
    unrealEl.textContent = formatMoney(p.totalUnrealizedPnlBase, p.baseCurrency, true);
    unrealEl.className = `kpi-value mono ${pnlClass(p.totalUnrealizedPnlBase)}`;

    const realEl = document.getElementById('kpi-realized-pnl');
    realEl.textContent = `已實現: ${formatMoney(p.totalRealizedPnlBase, p.baseCurrency, true)}`;
    realEl.className = `kpi-sub mono ${pnlClass(p.totalRealizedPnlBase)}`;

    document.getElementById('kpi-net-exposure').textContent = `淨敞口 ${p.netExposurePct.toFixed(1)}%`;
    document.getElementById('kpi-gross-exposure').textContent = `多 ${p.longExposurePct.toFixed(1)}% · 空 ${p.shortExposurePct.toFixed(1)}%`;

    document.getElementById('kpi-cash').textContent = formatMoney(p.availableCashBase, p.baseCurrency);
    document.getElementById('kpi-cash-pct').textContent = `可用現金比例 ${p.cashPct.toFixed(1)}%`;
  }

  function renderPositionsTable(p) {
    const tbody = document.getElementById('positions-tbody');
    const emptyEl = document.getElementById('positions-empty');
    const filtered = p.positions.filter((pos) =>
      state.positionFilter === 'ALL' ? true : pos.side === state.positionFilter
    );

    document.getElementById('positions-count').textContent = p.positions.length;

    if (filtered.length === 0) {
      tbody.innerHTML = '';
      emptyEl.style.display = 'block';
      return;
    }

    emptyEl.style.display = 'none';
    tbody.innerHTML = filtered
      .map((pos) => {
        const links = MarketData.getExternalLinks(pos.symbol);
        const dirBadge = pos.side === 'LONG'
          ? '<span class="badge-dir badge-long">做多</span>'
          : '<span class="badge-dir badge-short">做空</span>';

        const dayChangeHtml = pos.changePct !== null
          ? `<span class="mono ${pnlClass(pos.changePct)}">${formatPct(pos.changePct)}</span>`
          : '<span class="mono text-muted">--</span>';

        const ccySym = CURRENCY_SYMBOLS[pos.currency] || pos.currency;

        return `
          <tr>
            <td>${dirBadge}</td>
            <td>
              <div class="symbol-cell">
                <button type="button" class="symbol-link" data-open-chart="${escapeHtml(pos.symbol)}">${escapeHtml(pos.symbol)}</button>
                <span class="symbol-name" title="${escapeHtml(pos.name)}">${escapeHtml(pos.name)}</span>
              </div>
            </td>
            <td><span class="badge-market">${escapeHtml(pos.market)}</span></td>
            <td class="num mono">${pos.qty.toLocaleString('en-US')}</td>
            <td class="num mono">${ccySym}${formatPrice(pos.avgPrice, pos.currency)}</td>
            <td class="num">
              <button type="button" class="price-editable" data-edit-price="${escapeHtml(pos.symbol)}" title="點擊手動更新市價 (來源: ${escapeHtml(pos.quoteSource)})">
                ${ccySym}${formatPrice(pos.currentPrice, pos.currency)}
              </button>
            </td>
            <td class="num">${dayChangeHtml}</td>
            <td class="num mono">${pos.side === 'SHORT' ? '-' : ''}${formatMoney(pos.marketValueBase, p.baseCurrency)}</td>
            <td class="num mono ${pnlClass(pos.unrealizedBase)}">${formatMoney(pos.unrealizedBase, p.baseCurrency, true)}</td>
            <td class="num mono ${pnlClass(pos.returnPct)}">${formatPct(pos.returnPct)}</td>
            <td>
              <div class="ext-link-group">
                <a class="ext-chip" href="${links.tradingView}" target="_blank" rel="noopener">TV</a>
                <a class="ext-chip" href="${links.yahoo}" target="_blank" rel="noopener">YF</a>
                <a class="ext-chip" href="${links.google}" target="_blank" rel="noopener">GF</a>
                <a class="ext-chip" href="${links.futu}" target="_blank" rel="noopener">富途</a>
              </div>
            </td>
            <td class="actions-col">
              <div class="row-actions">
                <button type="button" class="btn btn-secondary btn-xs" data-quick-action="ADD" data-symbol="${escapeHtml(pos.symbol)}" data-side="${pos.side}">加倉</button>
                <button type="button" class="btn btn-primary btn-xs" data-quick-action="CLOSE" data-symbol="${escapeHtml(pos.symbol)}" data-side="${pos.side}" data-qty="${pos.qty}">平倉</button>
              </div>
            </td>
          </tr>
        `;
      })
      .join('');
  }

  function renderExposureAndCharts(p) {
    // Exposure bars
    const barsEl = document.getElementById('exposure-bars');
    const clamp = (v) => Math.max(0, Math.min(100, v));
    barsEl.innerHTML = `
      <div class="exp-row">
        <div class="exp-row-head">
          <span>做多倉位 (Long)</span>
          <span class="mono">${formatMoney(p.longMarketValueBase, p.baseCurrency)} (${p.longExposurePct.toFixed(1)}%)</span>
        </div>
        <div class="exp-track"><div class="exp-fill long" style="width:${clamp(p.longExposurePct)}%"></div></div>
      </div>
      <div class="exp-row">
        <div class="exp-row-head">
          <span>做空倉位 (Short)</span>
          <span class="mono">${formatMoney(p.shortMarketValueBase, p.baseCurrency)} (${p.shortExposurePct.toFixed(1)}%)</span>
        </div>
        <div class="exp-track"><div class="exp-fill short" style="width:${clamp(p.shortExposurePct)}%"></div></div>
      </div>
      <div class="exp-row">
        <div class="exp-row-head">
          <span>可用現金 (Cash)</span>
          <span class="mono">${formatMoney(p.availableCashBase, p.baseCurrency)} (${p.cashPct.toFixed(1)}%)</span>
        </div>
        <div class="exp-track"><div class="exp-fill cash" style="width:${clamp(p.cashPct)}%"></div></div>
      </div>
    `;

    if (typeof Chart === 'undefined') return;

    const isDark = state.theme === 'dark';
    const gridColor = isDark ? 'rgba(148,163,184,0.12)' : 'rgba(15,23,42,0.07)';
    const textColor = isDark ? '#94a3b8' : '#64748b';
    const lineColor = isDark ? '#38bdf8' : '#0f172a';
    const fillColor = isDark ? 'rgba(56,189,248,0.12)' : 'rgba(15,23,42,0.06)';

    // 1. Equity Curve Chart
    const snapPoints = state.snapshots.map((s) => ({
      label: s.label || s.date,
      nav: MarketData.convertCurrency(s.nav, s.baseCurrency || p.baseCurrency, p.baseCurrency),
    }));
    snapPoints.push({ label: '即時最新', nav: p.nav });

    const eqCtx = document.getElementById('equity-chart').getContext('2d');
    if (equityChart) equityChart.destroy();
    equityChart = new Chart(eqCtx, {
      type: 'line',
      data: {
        labels: snapPoints.map((pt) => pt.label),
        datasets: [
          {
            label: `組合淨值 (${p.baseCurrency})`,
            data: snapPoints.map((pt) => Number(pt.nav.toFixed(2))),
            borderColor: lineColor,
            backgroundColor: fillColor,
            borderWidth: 2.2,
            fill: true,
            tension: 0.25,
            pointRadius: 3.5,
            pointHoverRadius: 5.5,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (ctx) => {
                const v = ctx.parsed.y;
                const ret = p.initialCapitalBase > 0 ? ((v - p.initialCapitalBase) / p.initialCapitalBase) * 100 : 0;
                return `${formatMoney(v, p.baseCurrency)} (${formatPct(ret)})`;
              },
            },
          },
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { color: textColor, font: { size: 11 } },
          },
          y: {
            grid: { color: gridColor },
            ticks: {
              color: textColor,
              font: { family: 'JetBrains Mono', size: 11 },
              callback: (v) => formatMoney(v, p.baseCurrency),
            },
          },
        },
      },
    });

    // 2. Market / Region Allocation Donut Chart
    const regionTotals = {};
    for (const pos of p.positions) {
      const lbl = `${pos.market}${pos.side === 'SHORT' ? '(空)' : ''}`;
      regionTotals[lbl] = (regionTotals[lbl] || 0) + pos.marketValueBase;
    }
    if (p.availableCashBase > 0) {
      regionTotals['現金'] = p.availableCashBase;
    }

    const allocLabels = Object.keys(regionTotals);
    const allocValues = Object.values(regionTotals);
    const palette = ['#0f172a', '#0369a1', '#059669', '#d97706', '#64748b', '#0284c7', '#475569'];

    const alCtx = document.getElementById('allocation-chart').getContext('2d');
    if (allocationChart) allocationChart.destroy();
    allocationChart = new Chart(alCtx, {
      type: 'doughnut',
      data: {
        labels: allocLabels.length ? allocLabels : ['現金'],
        datasets: [
          {
            data: allocValues.length ? allocValues : [1],
            backgroundColor: palette,
            borderWidth: 0,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '64%',
        plugins: {
          legend: {
            position: 'right',
            labels: {
              color: textColor,
              boxWidth: 10,
              padding: 10,
              font: { size: 11.5 },
            },
          },
        },
      },
    });
  }

  function renderLedger(p) {
    const query = (document.getElementById('ledger-search').value || '').trim().toLowerCase();
    const tbody = document.getElementById('ledger-tbody');
    const emptyEl = document.getElementById('ledger-empty');

    const filtered = p.trades.filter((t) => {
      if (!query) return true;
      return (
        t.symbol.toLowerCase().includes(query) ||
        (t.name || '').toLowerCase().includes(query) ||
        (t.tag || '').toLowerCase().includes(query) ||
        (t.note || '').toLowerCase().includes(query)
      );
    });

    document.getElementById('ledger-count').textContent = p.trades.length;

    if (filtered.length === 0) {
      tbody.innerHTML = '';
      emptyEl.style.display = 'block';
      return;
    }

    emptyEl.style.display = 'none';
    tbody.innerHTML = filtered
      .map((t) => {
        const meta = ACTION_LABELS[t.action] || { text: t.action, badge: 'badge-market' };
        const ccySym = CURRENCY_SYMBOLS[t.currency] || t.currency;
        const realizedHtml = t.realizedBase !== null
          ? `<span class="mono ${pnlClass(t.realizedBase)}">${formatMoney(t.realizedBase, p.baseCurrency, true)}</span>`
          : '<span class="mono text-muted">--</span>';

        const dateFmt = (t.date || '').replace('T', ' ');
        const tagHtml = t.tag ? `<span class="badge-market">${escapeHtml(t.tag)}</span> ` : '';
        const noteHtml = t.note ? `<span class="text-muted">${escapeHtml(t.note)}</span>` : '';

        return `
          <tr>
            <td class="mono">${escapeHtml(dateFmt)}</td>
            <td><span class="badge-dir ${meta.badge}">${meta.text}</span></td>
            <td>
              <div class="symbol-cell">
                <strong class="mono">${escapeHtml(t.symbol)}</strong>
                <span class="symbol-name">${escapeHtml(t.name || '')}</span>
              </div>
            </td>
            <td class="num mono">${ccySym}${formatPrice(t.price, t.currency)}</td>
            <td class="num mono">${Number(t.qty).toLocaleString('en-US')}</td>
            <td class="num mono">${ccySym}${formatPrice(t.grossNative, t.currency)}</td>
            <td class="num mono">${ccySym}${formatPrice(t.fee || 0, t.currency)}</td>
            <td class="num">${realizedHtml}</td>
            <td style="white-space:normal; max-width:260px;">${tagHtml}${noteHtml}</td>
            <td class="actions-col">
              <button type="button" class="btn btn-ghost btn-xs" data-delete-trade="${escapeHtml(t.id)}" title="刪除此筆交易">✕</button>
            </td>
          </tr>
        `;
      })
      .join('');
  }

  function renderWeeklyReport(p) {
    const titleInput = document.getElementById('report-title-input');
    const commentary = (document.getElementById('report-commentary').value || '').trim();
    const today = new Date().toISOString().slice(0, 10);
    const title = (titleInput.value || '').trim() || `${today} 策略周報模擬盤更新`;

    const lines = [
      `# ${title}`,
      `更新日期：${today} | 結算貨幣：${p.baseCurrency}`,
      '',
      '## 一、組合核心表現',
      `- **總資產淨值 (NAV)**：${formatMoney(p.nav, p.baseCurrency)}（初始本金 ${formatMoney(p.initialCapitalBase, p.baseCurrency)}）`,
      `- **累計總回報**：${formatPct(p.totalReturnPct)}（${formatMoney(p.totalReturnAmt, p.baseCurrency, true)}）`,
      `- **未實現損益**：${formatMoney(p.totalUnrealizedPnlBase, p.baseCurrency, true)} ｜ **已實現損益**：${formatMoney(p.totalRealizedPnlBase, p.baseCurrency, true)}`,
      `- **倉位敞口**：做多 ${p.longExposurePct.toFixed(1)}% ｜ 做空 ${p.shortExposurePct.toFixed(1)}% ｜ 淨敞口 ${p.netExposurePct.toFixed(1)}% ｜ 可用現金 ${p.cashPct.toFixed(1)}%`,
      '',
    ];

    if (commentary) {
      lines.push('## 二、本周策略點評', commentary, '');
    }

    lines.push('## 目前多空持倉明細');
    if (p.positions.length === 0) {
      lines.push('_目前空倉觀望。_');
    } else {
      lines.push('| 方向 | 代碼 | 名稱 | 市場 | 股數 | 開倉均價 | 最新市價 | 回報率 | 未實現損益 |');
      lines.push('| :--- | :--- | :--- | :--- | ---: | ---: | ---: | ---: | ---: |');
      for (const pos of p.positions) {
        const dir = pos.side === 'LONG' ? '做多' : '做空';
        const ccy = CURRENCY_SYMBOLS[pos.currency] || pos.currency;
        lines.push(
          `| ${dir} | ${pos.symbol} | ${pos.name} | ${pos.market} | ${pos.qty} | ${ccy}${formatPrice(pos.avgPrice, pos.currency)} | ${ccy}${formatPrice(pos.currentPrice, pos.currency)} | ${formatPct(pos.returnPct)} | ${formatMoney(pos.unrealizedBase, p.baseCurrency, true)} |`
        );
      }
    }

    const recentTrades = p.trades.slice(0, 6);
    if (recentTrades.length > 0) {
      lines.push('', '## 近期買賣操作紀錄');
      for (const t of recentTrades) {
        const act = ACTION_LABELS[t.action]?.text || t.action;
        const ccy = CURRENCY_SYMBOLS[t.currency] || t.currency;
        const pnlStr = t.realizedBase !== null ? `（已實現 ${formatMoney(t.realizedBase, p.baseCurrency, true)}）` : '';
        const noteStr = t.note ? ` — ${t.note}` : '';
        lines.push(`- \`${(t.date || '').slice(0, 10)}\` **${act}** ${t.symbol} × ${t.qty} 股 @ ${ccy}${formatPrice(t.price, t.currency)}${pnlStr}${noteStr}`);
      }
    }

    document.getElementById('weekly-report-output').textContent = lines.join('\n');
  }

  function renderSnapshots(p) {
    const tbody = document.getElementById('snapshots-tbody');
    const snaps = state.snapshots || [];

    tbody.innerHTML = snaps
      .map((s, idx) => {
        const navBase = MarketData.convertCurrency(s.nav, s.baseCurrency || p.baseCurrency, p.baseCurrency);
        const cumRet = p.initialCapitalBase > 0 ? ((navBase - p.initialCapitalBase) / p.initialCapitalBase) * 100 : 0;
        let wowPct = null;
        if (idx > 0) {
          const prevBase = MarketData.convertCurrency(snaps[idx - 1].nav, snaps[idx - 1].baseCurrency || p.baseCurrency, p.baseCurrency);
          if (prevBase > 0) wowPct = ((navBase - prevBase) / prevBase) * 100;
        }
        return `
          <tr>
            <td>
              <strong>${escapeHtml(s.label || s.date)}</strong>
              <div class="symbol-name mono">${escapeHtml(s.date)}</div>
            </td>
            <td class="num mono">${formatMoney(navBase, p.baseCurrency)}</td>
            <td class="num mono ${pnlClass(cumRet)}">${formatPct(cumRet)}</td>
            <td class="num mono ${wowPct !== null ? pnlClass(wowPct) : 'text-muted'}">${wowPct !== null ? formatPct(wowPct) : '--'}</td>
            <td style="white-space:normal; max-width:180px;" class="text-muted">${escapeHtml(s.note || '')}</td>
            <td class="actions-col">
              <button type="button" class="btn btn-ghost btn-xs" data-delete-snap="${escapeHtml(s.id)}">✕</button>
            </td>
          </tr>
        `;
      })
      .reverse()
      .join('');
  }

  function updateFxFooter() {
    const rates = MarketData.getFxRates();
    document.getElementById('fx-rate-footer').textContent =
      `FX (1 USD): HKD ${rates.HKD?.toFixed(2)} · CNY ${rates.CNY?.toFixed(2)} · JPY ${rates.JPY?.toFixed(1)} · TWD ${rates.TWD?.toFixed(2)}`;
  }

  // =========================================================================
  // TradingView Chart & External Links
  // =========================================================================
  function loadTradingViewForSymbol(rawSymbol) {
    const sym = MarketData.normalizeSymbol(rawSymbol || state.activeTvSymbol || 'NVDA');
    state.activeTvSymbol = sym;
    const links = MarketData.getExternalLinks(sym);

    document.getElementById('tv-current-label').textContent = `目前顯示：${links.tvSymbol} (${sym})`;
    document.getElementById('tv-external-links').innerHTML = `
      <a class="ext-chip" href="${links.tradingView}" target="_blank" rel="noopener">TradingView ↗</a>
      <a class="ext-chip" href="${links.yahoo}" target="_blank" rel="noopener">Yahoo Finance ↗</a>
      <a class="ext-chip" href="${links.google}" target="_blank" rel="noopener">Google Finance ↗</a>
      <a class="ext-chip" href="${links.futu}" target="_blank" rel="noopener">富途牛牛 ↗</a>
    `;

    const container = document.getElementById('tv-widget-container');
    MarketData.renderTradingViewWidget(container, sym, state.theme);
  }

  // =========================================================================
  // Live Quote Fetching
  // =========================================================================
  async function refreshAllQuotes(silent = false) {
    const portfolio = computePortfolio();
    const symbols = [...new Set(portfolio.positions.map((p) => p.symbol))];

    const dot = document.getElementById('quote-status-dot');
    const text = document.getElementById('quote-status-text');
    const spinIcon = document.querySelector('#btn-refresh-quotes .icon-spin-target');

    dot.className = 'status-dot loading';
    text.textContent = '更新報價中...';
    spinIcon?.classList.add('spinning');

    await MarketData.fetchFxRates();

    if (symbols.length === 0) {
      dot.className = 'status-dot live';
      text.textContent = '匯率已更新';
      spinIcon?.classList.remove('spinning');
      renderAll();
      return;
    }

    let okCount = 0;
    await Promise.all(
      symbols.map(async (sym) => {
        try {
          const quote = await MarketData.fetchQuote(sym, state.finnhubKey);
          state.quotes[sym] = quote;
          okCount++;
        } catch (err) {
          console.warn(`Quote refresh failed for ${sym}:`, err.message);
        }
      })
    );

    spinIcon?.classList.remove('spinning');
    saveState();
    renderAll();

    const timeStr = new Date().toLocaleTimeString('zh-HK', { hour: '2-digit', minute: '2-digit' });
    if (okCount === symbols.length) {
      dot.className = 'status-dot live';
      text.textContent = `即時報價 ${timeStr}`;
      if (!silent) showToast(`已成功更新 ${okCount} 隻標的最新報價`);
    } else if (okCount > 0) {
      dot.className = 'status-dot warn';
      text.textContent = `部分更新 (${okCount}/${symbols.length}) ${timeStr}`;
      if (!silent) showToast(`已更新 ${okCount}/${symbols.length} 隻報價，其餘保留上次價格`);
    } else {
      dot.className = 'status-dot warn';
      text.textContent = '使用快取報價';
      if (!silent) showToast('免費報價源暫時繁忙，可點擊持倉現價手動修正或稍後再試');
    }
  }

  async function lookupSingleSymbol(rawSymbol) {
    const sym = MarketData.normalizeSymbol(rawSymbol);
    if (!sym) return;

    document.getElementById('input-symbol').value = sym;
    const marketInfo = MarketData.getMarketInfo(sym);
    document.getElementById('input-currency').value = marketInfo.currency;

    const previewName = document.getElementById('preview-name');
    const previewMeta = document.getElementById('preview-meta');
    const previewPrice = document.getElementById('preview-price');
    const previewChange = document.getElementById('preview-change');

    previewName.textContent = `正在查詢 ${sym} 最新報價...`;
    previewMeta.textContent = `${marketInfo.market} · 連線 Yahoo Finance`;
    previewPrice.textContent = '...';
    previewChange.textContent = '';

    loadTradingViewForSymbol(sym);

    try {
      const q = await MarketData.fetchQuote(sym, state.finnhubKey);
      state.quotes[sym] = q;
      saveState();

      document.getElementById('input-name').value = q.name;
      document.getElementById('input-currency').value = q.currency;
      document.getElementById('input-price').value = q.price;
      document.getElementById('input-asset-type').value = q.assetType;

      const ccySym = CURRENCY_SYMBOLS[q.currency] || q.currency;
      previewName.textContent = `${q.symbol} · ${q.name}`;
      previewMeta.textContent = `${marketInfo.market} · 來源: ${q.source} (${q.currency})`;
      previewPrice.textContent = `${ccySym}${formatPrice(q.price, q.currency)}`;
      previewChange.textContent = formatPct(q.changePct);
      previewChange.className = `quote-change mono ${pnlClass(q.changePct)}`;

      updateOrderSummary();
    } catch (err) {
      previewName.textContent = `${sym} 查價失敗，請手動輸入成交價`;
      previewMeta.textContent = '你仍可直接參考右側 TradingView 圖表價格並手動輸入下單';
      previewPrice.textContent = '--';
      previewChange.textContent = '';
      showToast(`未能自動抓取 ${sym}，請參考右側 TradingView 圖表手動輸入價格`);
    }
  }

  function updateOrderSummary(portfolioObj = null) {
    const p = portfolioObj || computePortfolio();
    const sym = MarketData.normalizeSymbol(document.getElementById('input-symbol').value);
    const price = parseFloat(document.getElementById('input-price').value) || 0;
    const qty = parseFloat(document.getElementById('input-qty').value) || 0;
    const ccy = document.getElementById('input-currency').value || 'USD';
    const grossNative = price * qty;
    const grossBase = MarketData.convertCurrency(grossNative, ccy, p.baseCurrency);

    document.getElementById('summary-gross-native').textContent =
      grossNative > 0 ? formatMoney(grossNative, ccy) : '--';
    document.getElementById('summary-gross-base').textContent =
      grossBase > 0 ? formatMoney(grossBase, p.baseCurrency) : '--';

    const hintRow = document.getElementById('summary-position-hint-row');
    const hintEl = document.getElementById('summary-position-hint');
    if (sym) {
      const existing = p.positions.filter((pos) => pos.symbol === sym);
      if (existing.length > 0) {
        hintRow.style.display = 'flex';
        hintEl.textContent = existing
          .map((e) => `${e.side === 'LONG' ? '做多' : '做空'} ${e.qty} 股 @ ${formatPrice(e.avgPrice, e.currency)}`)
          .join(' / ');
        return;
      }
    }
    hintRow.style.display = 'none';
  }

  // =========================================================================
  // Tab Navigation & Actions
  // =========================================================================
  function switchTab(tabName) {
    document.querySelectorAll('.nav-tab').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tab === tabName);
    });
    document.querySelectorAll('.tab-panel').forEach((panel) => {
      panel.classList.toggle('active', panel.id === `panel-${tabName}`);
    });
    if (tabName === 'trade') {
      loadTradingViewForSymbol(state.activeTvSymbol);
    }
  }

  function setDefaultDateTime() {
    const now = new Date();
    const localIso = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    document.getElementById('input-date').value = localIso;
  }

  function saveWeeklySnapshot() {
    const p = computePortfolio();
    const today = new Date().toISOString().slice(0, 10);
    const defaultLabel = `周報快照 (${today})`;
    const label = prompt('輸入本期周報名稱（例如：第52期周報）：', defaultLabel);
    if (label === null) return;
    const note = prompt('備註（選填）：', '') || '';

    state.snapshots.push({
      id: `snap-${Date.now()}`,
      date: today,
      label: label.trim() || defaultLabel,
      nav: Number(p.nav.toFixed(2)),
      baseCurrency: p.baseCurrency,
      note: note.trim(),
    });
    saveState();
    renderAll();
    showToast('已記錄本周組合淨值快照');
  }

  // =========================================================================
  // Event Listeners
  // =========================================================================
  function bindEvents() {
    // Nav tabs
    document.querySelectorAll('.nav-tab').forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });

    document.getElementById('btn-goto-trade').addEventListener('click', () => switchTab('trade'));
    document.getElementById('btn-empty-trade').addEventListener('click', () => switchTab('trade'));

    // Refresh quotes
    document.getElementById('btn-refresh-quotes').addEventListener('click', () => refreshAllQuotes(false));

    // Base currency switch
    document.getElementById('base-currency-select').addEventListener('change', (e) => {
      state.baseCurrency = e.target.value;
      saveState();
      renderAll();
      showToast(`已切換結算貨幣為 ${state.baseCurrency}`);
    });

    // Color mode toggle (US green-up vs HK red-up)
    document.getElementById('btn-color-mode').addEventListener('click', () => {
      state.colorMode = state.colorMode === 'us' ? 'hk' : 'us';
      saveState();
      renderAll();
      showToast(state.colorMode === 'hk' ? '已切換為港股配色（紅升綠跌）' : '已切換為美股配色（綠升紅跌）');
    });

    // Theme toggle
    document.getElementById('btn-theme-toggle').addEventListener('click', () => {
      state.theme = state.theme === 'dark' ? 'light' : 'dark';
      saveState();
      renderAll();
      if (document.getElementById('panel-trade').classList.contains('active')) {
        loadTradingViewForSymbol(state.activeTvSymbol);
      }
    });

    // Demo banner actions
    document.getElementById('btn-start-fresh-banner').addEventListener('click', () => {
      const capStr = prompt(`請輸入你的模擬盤初始本金 (${state.baseCurrency})：`, '100000');
      if (capStr === null) return;
      const cap = parseFloat(capStr);
      if (isNaN(cap) || cap <= 0) {
        showToast('請輸入有效的初始本金');
        return;
      }
      state = createEmptyState(cap, state.baseCurrency, state.portfolioName);
      saveState();
      renderAll();
      showToast('已建立全新的空白模擬盤組合！');
    });

    document.getElementById('btn-dismiss-banner').addEventListener('click', () => {
      state.bannerDismissed = true;
      saveState();
      renderAll();
    });

    // Position filter pills
    document.querySelectorAll('#position-filter-pills .pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.positionFilter = btn.dataset.filter;
        document.querySelectorAll('#position-filter-pills .pill').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        renderAll();
      });
    });

    // Positions table delegated clicks (open chart, manual price edit, quick add/close)
    document.getElementById('positions-tbody').addEventListener('click', (e) => {
      const chartBtn = e.target.closest('[data-open-chart]');
      if (chartBtn) {
        const sym = chartBtn.dataset.openChart;
        switchTab('trade');
        lookupSingleSymbol(sym);
        return;
      }

      const editPriceBtn = e.target.closest('[data-edit-price]');
      if (editPriceBtn) {
        const sym = editPriceBtn.dataset.editPrice;
        const pos = computePortfolio().positions.find((p) => p.symbol === sym);
        if (!pos) return;
        manualPriceSymbol = sym;
        document.getElementById('price-modal-title').textContent = `手動更新 ${sym} 最新市價`;
        document.getElementById('manual-price-currency').textContent = pos.currency;
        document.getElementById('manual-price-input').value = pos.currentPrice;
        document.getElementById('price-modal').classList.add('open');
        return;
      }

      const quickBtn = e.target.closest('[data-quick-action]');
      if (quickBtn) {
        const act = quickBtn.dataset.quickAction;
        const sym = quickBtn.dataset.symbol;
        const side = quickBtn.dataset.side;
        const qty = quickBtn.dataset.qty;

        let targetAction = 'BUY_LONG';
        if (act === 'ADD') targetAction = side === 'LONG' ? 'BUY_LONG' : 'SELL_SHORT';
        if (act === 'CLOSE') targetAction = side === 'LONG' ? 'SELL_LONG' : 'BUY_COVER';

        document.querySelector(`input[name="tradeAction"][value="${targetAction}"]`).checked = true;
        document.getElementById('input-qty').value = act === 'CLOSE' ? qty : '';
        setDefaultDateTime();
        switchTab('trade');
        lookupSingleSymbol(sym);
      }
    });

    // Quick ticker chips
    document.getElementById('quick-tickers').addEventListener('click', (e) => {
      const chip = e.target.closest('.ticker-chip');
      if (chip) lookupSingleSymbol(chip.dataset.symbol);
    });

    // Single symbol lookup
    document.getElementById('btn-fetch-single').addEventListener('click', () => {
      lookupSingleSymbol(document.getElementById('input-symbol').value);
    });

    document.getElementById('input-symbol').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        lookupSingleSymbol(e.target.value);
      }
    });

    // Live order summary updates
    ['input-symbol', 'input-price', 'input-qty', 'input-currency'].forEach((id) => {
      document.getElementById(id).addEventListener('input', () => updateOrderSummary());
      document.getElementById(id).addEventListener('change', () => updateOrderSummary());
    });

    // Trade form submission
    document.getElementById('trade-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const action = document.querySelector('input[name="tradeAction"]:checked').value;
      const symbol = MarketData.normalizeSymbol(document.getElementById('input-symbol').value);
      const name = document.getElementById('input-name').value.trim() || state.quotes[symbol]?.name || symbol;
      const currency = document.getElementById('input-currency').value;
      const price = parseFloat(document.getElementById('input-price').value);
      const qty = parseFloat(document.getElementById('input-qty').value);
      const fee = parseFloat(document.getElementById('input-fee').value) || 0;
      const date = document.getElementById('input-date').value;
      const tag = document.getElementById('input-tag').value.trim();
      const assetType = document.getElementById('input-asset-type').value;
      const note = document.getElementById('input-note').value.trim();

      if (!symbol || isNaN(price) || price <= 0 || isNaN(qty) || qty <= 0) {
        showToast('請填寫有效的股票代碼、成交價與股數');
        return;
      }

      // Validate closing qty does not exceed open position
      const p = computePortfolio();
      if (action === 'SELL_LONG') {
        const longPos = p.positions.find((pos) => pos.symbol === symbol && pos.side === 'LONG');
        if (!longPos || qty > longPos.qty + 1e-8) {
          showToast(`無法賣出平多：目前僅持有 ${longPos ? longPos.qty : 0} 股 ${symbol} 多單`);
          return;
        }
      }
      if (action === 'BUY_COVER') {
        const shortPos = p.positions.find((pos) => pos.symbol === symbol && pos.side === 'SHORT');
        if (!shortPos || qty > shortPos.qty + 1e-8) {
          showToast(`無法買回平空：目前僅持有 ${shortPos ? shortPos.qty : 0} 股 ${symbol} 空單`);
          return;
        }
      }

      state.trades.push({
        id: `tr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        date,
        action,
        symbol,
        name,
        assetType,
        currency,
        price,
        qty,
        fee,
        tag,
        note,
      });

      // Seed quote cache if not present
      if (!state.quotes[symbol]) {
        state.quotes[symbol] = {
          symbol,
          name,
          price,
          previousClose: price,
          change: 0,
          changePct: 0,
          currency,
          assetType,
          source: '成交價',
          timestamp: Date.now(),
        };
      }

      state.isDemo = false;
      saveState();
      renderAll();

      // Clear qty & note for next entry
      document.getElementById('input-qty').value = '';
      document.getElementById('input-note').value = '';
      setDefaultDateTime();

      showToast(`已記錄：${ACTION_LABELS[action].text} ${symbol} × ${qty} 股 @ ${price}`);
      switchTab('overview');
    });

    // Ledger search & delete
    document.getElementById('ledger-search').addEventListener('input', () => renderLedger(computePortfolio()));
    document.getElementById('ledger-tbody').addEventListener('click', (e) => {
      const delBtn = e.target.closest('[data-delete-trade]');
      if (!delBtn) return;
      if (!confirm('確定要刪除此筆交易紀錄？刪除後會重新計算組合持倉與回報。')) return;
      state.trades = state.trades.filter((t) => t.id !== delBtn.dataset.deleteTrade);
      saveState();
      renderAll();
      showToast('已刪除該筆交易紀錄');
    });

    // Export CSV
    document.getElementById('btn-export-csv').addEventListener('click', () => {
      const p = computePortfolio();
      const header = ['日期時間', '動作', '代碼', '名稱', '類別', '貨幣', '成交價', '股數', '成交額', '手續費', '已實現損益(結算幣)', '策略標籤', '備註'];
      const rows = p.trades.map((t) => [
        t.date,
        ACTION_LABELS[t.action]?.text || t.action,
        t.symbol,
        t.name,
        t.assetType,
        t.currency,
        t.price,
        t.qty,
        t.grossNative.toFixed(2),
        t.fee || 0,
        t.realizedBase !== null ? t.realizedBase.toFixed(2) : '',
        t.tag || '',
        t.note || '',
      ]);
      const csv = '\uFEFF' + [header, ...rows].map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `strategy-trades-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('已匯出交易紀錄 CSV');
    });

    // Weekly report controls
    document.getElementById('report-title-input').addEventListener('input', () => renderWeeklyReport(computePortfolio()));
    document.getElementById('report-commentary').addEventListener('input', () => renderWeeklyReport(computePortfolio()));
    document.getElementById('btn-copy-report').addEventListener('click', async () => {
      const txt = document.getElementById('weekly-report-output').textContent;
      try {
        await navigator.clipboard.writeText(txt);
        showToast('已複製策略周報 Markdown，可直接貼上發佈！');
      } catch {
        showToast('複製失敗，請手動選取內容複製');
      }
    });

    document.getElementById('btn-quick-snapshot').addEventListener('click', saveWeeklySnapshot);
    document.getElementById('btn-save-snapshot-tab').addEventListener('click', saveWeeklySnapshot);
    document.getElementById('snapshots-tbody').addEventListener('click', (e) => {
      const delBtn = e.target.closest('[data-delete-snap]');
      if (!delBtn) return;
      state.snapshots = state.snapshots.filter((s) => s.id !== delBtn.dataset.deleteSnap);
      saveState();
      renderAll();
      showToast('已刪除快照');
    });

    // Settings Modal
    const settingsModal = document.getElementById('settings-modal');
    document.getElementById('btn-open-settings').addEventListener('click', () => {
      document.getElementById('setting-portfolio-name').value = state.portfolioName || '策略周報模擬盤';
      const capInBase = MarketData.convertCurrency(
        state.initialCapital,
        state.initialCapitalCurrency || state.baseCurrency,
        state.baseCurrency
      );
      document.getElementById('setting-initial-capital').value = Math.round(capInBase);
      document.getElementById('setting-finnhub-key').value = state.finnhubKey || '';
      settingsModal.classList.add('open');
    });

    const closeSettings = () => settingsModal.classList.remove('open');
    document.getElementById('btn-close-settings').addEventListener('click', closeSettings);
    document.getElementById('btn-cancel-settings').addEventListener('click', closeSettings);

    document.getElementById('btn-save-settings').addEventListener('click', () => {
      const newName = document.getElementById('setting-portfolio-name').value.trim() || '策略周報模擬盤';
      const newCap = parseFloat(document.getElementById('setting-initial-capital').value);
      const newKey = document.getElementById('setting-finnhub-key').value.trim();

      state.portfolioName = newName;
      if (!isNaN(newCap) && newCap > 0) {
        state.initialCapital = newCap;
        state.initialCapitalCurrency = state.baseCurrency;
      }
      state.finnhubKey = newKey;
      saveState();
      renderAll();
      closeSettings();
      showToast('設定已儲存');
    });

    // JSON Export / Import
    document.getElementById('btn-export-json').addEventListener('click', () => {
      const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `strategy-portfolio-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('已匯出 JSON 備份檔');
    });

    document.getElementById('input-import-json').addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const imported = JSON.parse(reader.result);
          if (!imported || !Array.isArray(imported.trades)) throw new Error('格式無效');
          state = imported;
          saveState();
          renderAll();
          closeSettings();
          showToast('已成功匯入模擬盤備份！');
        } catch {
          showToast('匯入失敗：請確認選擇了正確的 JSON 備份檔');
        }
      };
      reader.readAsText(file);
      e.target.value = '';
    });

    // Reset actions
    document.getElementById('btn-reset-empty').addEventListener('click', () => {
      if (!confirm('確定要清空所有交易紀錄並重新開始嗎？建議先匯出 JSON 備份。')) return;
      const cap = parseFloat(document.getElementById('setting-initial-capital').value) || 100000;
      state = createEmptyState(cap, state.baseCurrency, state.portfolioName);
      saveState();
      renderAll();
      closeSettings();
      showToast('已清空並建立新組合');
    });

    document.getElementById('btn-reset-demo').addEventListener('click', () => {
      state = createDemoState();
      saveState();
      renderAll();
      closeSettings();
      refreshAllQuotes(true);
      showToast('已重新載入範例組合');
    });

    // Manual Price Override Modal
    const priceModal = document.getElementById('price-modal');
    const closePriceModal = () => priceModal.classList.remove('open');
    document.getElementById('btn-close-price-modal').addEventListener('click', closePriceModal);
    document.getElementById('btn-cancel-price-modal').addEventListener('click', closePriceModal);
    document.getElementById('btn-save-manual-price').addEventListener('click', () => {
      const val = parseFloat(document.getElementById('manual-price-input').value);
      if (!manualPriceSymbol || isNaN(val) || val <= 0) {
        showToast('請輸入有效價格');
        return;
      }
      const prev = state.quotes[manualPriceSymbol] || {};
      const prevClose = prev.previousClose || val;
      const change = val - prevClose;
      const changePct = prevClose > 0 ? (change / prevClose) * 100 : 0;
      state.quotes[manualPriceSymbol] = {
        ...prev,
        symbol: manualPriceSymbol,
        price: val,
        previousClose: prevClose,
        change,
        changePct,
        source: '手動輸入',
        timestamp: Date.now(),
      };
      saveState();
      renderAll();
      closePriceModal();
      showToast(`已手動更新 ${manualPriceSymbol} 最新市價為 ${val}`);
    });
  }

  // =========================================================================
  // Init
  // =========================================================================
  function init() {
    setDefaultDateTime();
    bindEvents();
    renderAll();
    // Auto-fetch live FX & quotes on startup
    refreshAllQuotes(true);
  }

  document.addEventListener('DOMContentLoaded', init);
})();
