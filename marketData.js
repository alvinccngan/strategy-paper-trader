/**
 * marketData.js
 * Global Stocks & ETFs Market Data Engine
 * - Yahoo Finance v8 live quotes (via resilient multi-proxy fallback)
 * - Optional Finnhub direct real-time quotes
 * - Live FX rates via open.er-api.com (CORS-enabled, no API key required)
 * - Ticker mapping & deep links for TradingView, Yahoo Finance, Google Finance, and Futu
 */

window.MarketData = (() => {
  // Default fallback FX rates (per 1 USD) in case offline
  const DEFAULT_FX_RATES = {
    USD: 1,
    HKD: 7.78,
    CNY: 7.26,
    TWD: 32.5,
    JPY: 154.5,
    GBP: 0.79,
    EUR: 0.94,
    SGD: 1.35,
    AUD: 1.56,
    CAD: 1.42,
  };

  let fxRates = { ...DEFAULT_FX_RATES };
  let fxLastUpdated = null;

  // Well-known US tickers for precise TradingView & Google Finance exchange mapping
  const US_EXCHANGE_MAP = {
    SPY: 'AMEX',
    IVV: 'AMEX',
    VOO: 'AMEX',
    VTI: 'AMEX',
    GLD: 'AMEX',
    SLV: 'AMEX',
    USO: 'AMEX',
    ARKK: 'AMEX',
    XLF: 'AMEX',
    XLK: 'AMEX',
    XLE: 'AMEX',
    IWM: 'AMEX',
    EEM: 'AMEX',
    FXI: 'AMEX',
    KWEB: 'AMEX',
    QQQ: 'NASDAQ',
    TQQQ: 'NASDAQ',
    SQQQ: 'NASDAQ',
    TLT: 'NASDAQ',
    IBIT: 'NASDAQ',
    NVDA: 'NASDAQ',
    AAPL: 'NASDAQ',
    MSFT: 'NASDAQ',
    AMZN: 'NASDAQ',
    GOOGL: 'NASDAQ',
    GOOG: 'NASDAQ',
    META: 'NASDAQ',
    TSLA: 'NASDAQ',
    AMD: 'NASDAQ',
    AVGO: 'NASDAQ',
    NFLX: 'NASDAQ',
    PLTR: 'NASDAQ',
    COIN: 'NASDAQ',
    BABA: 'NYSE',
    TSM: 'NYSE',
    JPM: 'NYSE',
    BRK: 'NYSE',
    'BRK-B': 'NYSE',
    DIS: 'NYSE',
    NKE: 'NYSE',
    KO: 'NYSE',
    V: 'NYSE',
    MA: 'NYSE',
  };

  /**
   * Normalize user-typed symbol into Yahoo Finance format.
   * Examples: "700.hk" -> "0700.HK", "nvda" -> "NVDA", "00700.hk" -> "0700.HK"
   */
  function normalizeSymbol(raw) {
    if (!raw) return '';
    let s = raw.trim().toUpperCase();
    // Handle Hong Kong numeric shorthand like 700.HK or 00700.HK -> 0700.HK
    if (s.endsWith('.HK')) {
      const code = s.slice(0, -3).replace(/^0+/, '') || '0';
      s = `${code.padStart(4, '0')}.HK`;
    }
    return s;
  }

  /**
   * Infer market label and default currency from Yahoo Finance ticker suffix
   */
  function getMarketInfo(symbol) {
    const s = normalizeSymbol(symbol);
    if (s.endsWith('.HK')) return { market: '港股', region: 'HK', currency: 'HKD' };
    if (s.endsWith('.T')) return { market: '日股', region: 'JP', currency: 'JPY' };
    if (s.endsWith('.TW') || s.endsWith('.TWO')) return { market: '台股', region: 'TW', currency: 'TWD' };
    if (s.endsWith('.SS') || s.endsWith('.SZ')) return { market: 'A股', region: 'CN', currency: 'CNY' };
    if (s.endsWith('.L')) return { market: '英股', region: 'UK', currency: 'GBP' };
    if (s.endsWith('.DE') || s.endsWith('.AS') || s.endsWith('.PA') || s.endsWith('.MI')) {
      return { market: '歐股', region: 'EU', currency: 'EUR' };
    }
    if (s.endsWith('.SI')) return { market: '星股', region: 'SG', currency: 'SGD' };
    if (s.endsWith('.AX')) return { market: '澳股', region: 'AU', currency: 'AUD' };
    if (s.endsWith('.TO')) return { market: '加股', region: 'CA', currency: 'CAD' };
    return { market: '美股', region: 'US', currency: 'USD' };
  }

  /**
   * Convert Yahoo Finance ticker to TradingView symbol
   */
  function toTradingViewSymbol(symbol) {
    const s = normalizeSymbol(symbol);
    if (s.endsWith('.HK')) {
      const num = parseInt(s.slice(0, -3), 10);
      return `HKEX:${isNaN(num) ? s.slice(0, -3) : num}`;
    }
    if (s.endsWith('.T')) return `TSE:${s.slice(0, -2)}`;
    if (s.endsWith('.TW')) return `TWSE:${s.slice(0, -3)}`;
    if (s.endsWith('.TWO')) return `TPEX:${s.slice(0, -4)}`;
    if (s.endsWith('.SS')) return `SSE:${s.slice(0, -3)}`;
    if (s.endsWith('.SZ')) return `SZSE:${s.slice(0, -3)}`;
    if (s.endsWith('.L')) return `LSE:${s.slice(0, -2)}`;
    if (s.endsWith('.DE')) return `XETR:${s.slice(0, -3)}`;
    if (s.endsWith('.AS')) return `EURONEXT:${s.slice(0, -3)}`;
    if (s.endsWith('.PA')) return `EURONEXT:${s.slice(0, -3)}`;
    if (s.endsWith('.SI')) return `SGX:${s.slice(0, -3)}`;
    if (s.endsWith('.AX')) return `ASX:${s.slice(0, -3)}`;
    if (s.endsWith('.TO')) return `TSX:${s.slice(0, -3)}`;

    const exch = US_EXCHANGE_MAP[s];
    if (exch) return `${exch}:${s.replace('-', '.')}`;
    return s.replace('-', '.');
  }

  /**
   * Build external quote URLs for TradingView, Yahoo Finance, Google Finance, and Futu
   */
  function getExternalLinks(symbol) {
    const s = normalizeSymbol(symbol);
    const tvSym = toTradingViewSymbol(s);

    // Yahoo Finance
    const yahooUrl = `https://finance.yahoo.com/quote/${encodeURIComponent(s)}`;

    // TradingView
    const tvUrl = `https://www.tradingview.com/chart/?symbol=${encodeURIComponent(tvSym)}`;

    // Google Finance
    let gfSym = s;
    if (s.endsWith('.HK')) gfSym = `${s.slice(0, -3)}:HKG`;
    else if (s.endsWith('.T')) gfSym = `${s.slice(0, -2)}:TYO`;
    else if (s.endsWith('.TW')) gfSym = `${s.slice(0, -3)}:TPE`;
    else if (s.endsWith('.SS')) gfSym = `${s.slice(0, -3)}:SHA`;
    else if (s.endsWith('.SZ')) gfSym = `${s.slice(0, -3)}:SHE`;
    else if (s.endsWith('.L')) gfSym = `${s.slice(0, -2)}:LON`;
    else if (s.endsWith('.DE')) gfSym = `${s.slice(0, -3)}:ETR`;
    else if (s.endsWith('.SI')) gfSym = `${s.slice(0, -3)}:SGX`;
    else if (US_EXCHANGE_MAP[s]) {
      const gfExch = US_EXCHANGE_MAP[s] === 'AMEX' ? 'NYSEARCA' : US_EXCHANGE_MAP[s];
      gfSym = `${s.replace('-', '.')}:${gfExch}`;
    }
    const googleUrl = `https://www.google.com/finance/quote/${encodeURIComponent(gfSym)}`;

    // Futu (富途牛牛)
    let futuCode = `${s}-US`;
    if (s.endsWith('.HK')) {
      const padded = s.slice(0, -3).padStart(5, '0');
      futuCode = `${padded}-HK`;
    } else if (s.endsWith('.SS')) {
      futuCode = `${s.slice(0, -3)}-SH`;
    } else if (s.endsWith('.SZ')) {
      futuCode = `${s.slice(0, -3)}-SZ`;
    } else if (s.endsWith('.T')) {
      futuCode = `${s.slice(0, -2)}-JP`;
    } else if (s.endsWith('.SI')) {
      futuCode = `${s.slice(0, -3)}-SG`;
    } else if (s.includes('.')) {
      futuCode = s;
    }
    const futuUrl = `https://www.futunn.com/stock/${encodeURIComponent(futuCode)}`;

    return {
      tradingView: tvUrl,
      yahoo: yahooUrl,
      google: googleUrl,
      futu: futuUrl,
      tvSymbol: tvSym,
    };
  }

  /**
   * Fetch JSON with timeout
   */
  async function fetchWithTimeout(url, timeoutMs = 7000) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, { signal: controller.signal });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } finally {
      clearTimeout(timer);
    }
  }

  /**
   * Fetch live FX rates (USD base) from open.er-api.com (CORS-friendly)
   */
  async function fetchFxRates() {
    try {
      const data = await fetchWithTimeout('https://open.er-api.com/v6/latest/USD', 6000);
      if (data && data.result === 'success' && data.rates) {
        fxRates = { ...DEFAULT_FX_RATES, ...data.rates };
        fxLastUpdated = new Date();
        return { ok: true, rates: fxRates };
      }
    } catch (err) {
      console.warn('FX fetch failed, using fallback rates:', err.message);
    }
    return { ok: false, rates: fxRates };
  }

  /**
   * Convert an amount from one currency to another using USD pivot
   */
  function convertCurrency(amount, fromCurrency, toCurrency) {
    if (!amount || isNaN(amount)) return 0;
    const from = (fromCurrency || 'USD').toUpperCase();
    const to = (toCurrency || 'USD').toUpperCase();
    if (from === to) return amount;
    const rateFrom = fxRates[from] || DEFAULT_FX_RATES[from] || 1;
    const rateTo = fxRates[to] || DEFAULT_FX_RATES[to] || 1;
    return (amount / rateFrom) * rateTo;
  }

  /**
   * Fetch live quote for a single symbol via Finnhub (if key provided & US stock) or Yahoo Finance v8
   */
  async function fetchQuote(rawSymbol, finnhubKey = '') {
    const symbol = normalizeSymbol(rawSymbol);
    if (!symbol) throw new Error('無效代碼');

    const marketInfo = getMarketInfo(symbol);

    // 1. Optional direct Finnhub API for US tickers (zero CORS proxy needed)
    if (finnhubKey && marketInfo.region === 'US') {
      try {
        const fhUrl = `https://finnhub.io/api/v1/quote?symbol=${encodeURIComponent(symbol)}&token=${encodeURIComponent(finnhubKey)}`;
        const q = await fetchWithTimeout(fhUrl, 5000);
        if (q && typeof q.c === 'number' && q.c > 0) {
          const prevClose = q.pc || q.c;
          const change = q.c - prevClose;
          const changePct = prevClose ? (change / prevClose) * 100 : 0;
          return {
            symbol,
            price: q.c,
            previousClose: prevClose,
            change,
            changePct,
            currency: 'USD',
            name: symbol,
            assetType: 'STOCK',
            source: 'Finnhub',
            timestamp: Date.now(),
          };
        }
      } catch (err) {
        console.warn(`Finnhub failed for ${symbol}, falling back to Yahoo Finance:`, err.message);
      }
    }

    // 2. Yahoo Finance v8 Chart API via resilient CORS proxies
    const yahooEndpoint1 = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?interval=1d&range=5d`;
    const yahooEndpoint2 = `https://query2.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?interval=1d&range=5d`;
    const proxyConfigs = [
      { url: `https://api.allorigins.win/get?url=${encodeURIComponent(yahooEndpoint1)}`, wrapped: true },
      { url: `https://api.allorigins.win/raw?url=${encodeURIComponent(yahooEndpoint2)}`, wrapped: false },
      { url: `https://corsproxy.io/?url=${encodeURIComponent(yahooEndpoint1)}`, wrapped: false },
    ];

    let lastError = null;
    for (const cfg of proxyConfigs) {
      try {
        const raw = await fetchWithTimeout(cfg.url, 7500);
        const json = cfg.wrapped && raw?.contents ? JSON.parse(raw.contents) : raw;
        const result = json?.chart?.result?.[0];
        if (!result || !result.meta) continue;

        const meta = result.meta;
        let price = meta.regularMarketPrice;
        let prevClose = meta.chartPreviousClose || meta.previousClose || price;
        let currency = (meta.currency || marketInfo.currency || 'USD').toUpperCase();

        // Handle London pence (GBp / GBX) -> GBP
        if (meta.currency === 'GBp' || meta.currency === 'GBX') {
          price = price / 100;
          prevClose = prevClose / 100;
          currency = 'GBP';
        }

        if (typeof price !== 'number' || isNaN(price) || price <= 0) continue;

        const change = price - prevClose;
        const changePct = prevClose ? (change / prevClose) * 100 : 0;
        const instrumentType = (meta.instrumentType || '').toUpperCase();

        return {
          symbol,
          price,
          previousClose: prevClose,
          change,
          changePct,
          currency,
          name: meta.shortName || meta.longName || symbol,
          assetType: instrumentType === 'ETF' ? 'ETF' : 'STOCK',
          source: 'Yahoo Finance',
          timestamp: Date.now(),
        };
      } catch (err) {
        lastError = err;
      }
    }

    throw new Error(lastError ? `無法獲取 ${symbol} 報價 (${lastError.message})` : `查無 ${symbol} 報價`);
  }

  /**
   * Render TradingView Advanced Chart Widget inside target container
   */
  function renderTradingViewWidget(containerEl, symbol, theme = 'light') {
    if (!containerEl) return;
    const tvSymbol = toTradingViewSymbol(symbol || 'NVDA');
    containerEl.innerHTML = '';

    const widgetWrapper = document.createElement('div');
    widgetWrapper.className = 'tradingview-widget-container';
    widgetWrapper.style.height = '100%';
    widgetWrapper.style.width = '100%';

    const chartDiv = document.createElement('div');
    chartDiv.className = 'tradingview-widget-container__widget';
    chartDiv.style.height = '100%';
    chartDiv.style.width = '100%';

    const script = document.createElement('script');
    script.type = 'text/javascript';
    script.src = 'https://s3.tradingview.com/external-embedding/embed-widget-advanced-chart.js';
    script.async = true;
    script.textContent = JSON.stringify({
      autosize: true,
      symbol: tvSymbol,
      interval: 'D',
      timezone: 'Asia/Hong_Kong',
      theme: theme === 'dark' ? 'dark' : 'light',
      style: '1',
      locale: 'zh_TW',
      allow_symbol_change: true,
      calendar: false,
      support_host: 'https://www.tradingview.com',
    });

    widgetWrapper.appendChild(chartDiv);
    widgetWrapper.appendChild(script);
    containerEl.appendChild(widgetWrapper);
  }

  function getFxRates() {
    return { ...fxRates };
  }

  function getFxLastUpdated() {
    return fxLastUpdated;
  }

  return {
    normalizeSymbol,
    getMarketInfo,
    toTradingViewSymbol,
    getExternalLinks,
    fetchFxRates,
    convertCurrency,
    fetchQuote,
    renderTradingViewWidget,
    getFxRates,
    getFxLastUpdated,
  };
})();
