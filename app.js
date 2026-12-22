const $ = (id) => document.getElementById(id);
const { escapeHtml, safeHttpUrl } = window.ContentSafety;

const symbols = [
  "BTCUSDT",
  "ETHUSDT",
  "BNBUSDT",
  "SOLUSDT",
  "XRPUSDT",
  "DOGEUSDT",
  "ADAUSDT",
  "AVAXUSDT",
  "LINKUSDT",
  "TRXUSDT",
];

const names = {
  BTCUSDT: "Bitcoin",
  ETHUSDT: "Ethereum",
  BNBUSDT: "BNB",
  SOLUSDT: "Solana",
  XRPUSDT: "XRP",
  DOGEUSDT: "Dogecoin",
  ADAUSDT: "Cardano",
  AVAXUSDT: "Avalanche",
  LINKUSDT: "Chainlink",
  TRXUSDT: "TRON",
};

const marketCatalog = [
  { category: "index", symbol: "SP:SPX", name: "S&P 500", region: "Amerika Serikat" },
  { category: "index", symbol: "NASDAQ:NDX", name: "Nasdaq 100", region: "Amerika Serikat" },
  { category: "index", symbol: "DJ:DJI", name: "Dow Jones", region: "Amerika Serikat" },
  { category: "index", symbol: "XETR:DAX", name: "DAX 40", region: "Jerman" },
  { category: "index", symbol: "TVC:NI225", name: "Nikkei 225", region: "Jepang" },
  { category: "index", symbol: "HSI:HSI", name: "Hang Seng", region: "Hong Kong" },
  { category: "forex", symbol: "FX:EURUSD", name: "EUR / USD", region: "Forex utama" },
  { category: "forex", symbol: "FX:GBPUSD", name: "GBP / USD", region: "Forex utama" },
  { category: "forex", symbol: "FX:USDJPY", name: "USD / JPY", region: "Forex utama" },
  { category: "forex", symbol: "FX:AUDUSD", name: "AUD / USD", region: "Forex utama" },
  { category: "forex", symbol: "FX_IDC:USDIDR", name: "USD / IDR", region: "Rupiah" },
  { category: "commodity", symbol: "TVC:GOLD", name: "Emas", region: "Logam mulia" },
  { category: "commodity", symbol: "TVC:SILVER", name: "Perak", region: "Logam mulia" },
  { category: "commodity", symbol: "TVC:USOIL", name: "Minyak WTI", region: "Energi" },
  { category: "commodity", symbol: "TVC:UKOIL", name: "Minyak Brent", region: "Energi" },
  { category: "stock", symbol: "NASDAQ:AAPL", name: "Apple", region: "Amerika Serikat" },
  { category: "stock", symbol: "NASDAQ:NVDA", name: "NVIDIA", region: "Amerika Serikat" },
  { category: "stock", symbol: "NASDAQ:MSFT", name: "Microsoft", region: "Amerika Serikat" },
  { category: "stock", symbol: "NASDAQ:TSLA", name: "Tesla", region: "Amerika Serikat" },
  { category: "stock", symbol: "IDX:BBCA", name: "Bank Central Asia", region: "Indonesia" },
  ...symbols.map((binanceSymbol) => ({
    category: "crypto",
    symbol: `BINANCE:${binanceSymbol}`,
    binanceSymbol,
    name: names[binanceSymbol],
    region: "Crypto · Binance",
  })),
];

const chartIntervals = {
  "1": { label: "1 menit", binance: "1m" },
  "5": { label: "5 menit", binance: "5m" },
  "60": { label: "1 jam", binance: "1h" },
  "240": { label: "4 jam", binance: "4h" },
  D: { label: "1 hari", binance: "1d" },
  W: { label: "1 minggu", binance: "1w" },
};

let activeMarketFilter = "all";
let selectedInterval = "D";
let currentChartMarket = null;
let chartRequestId = 0;
let lastChartTrigger = null;
let chartHistoryEntry = false;
let chartPreviousState = null;
let chartPreviousUrl = "";

const money = (n) => Number(n).toLocaleString("en-US", {
  maximumFractionDigits: Number(n) < 1 ? 5 : 2,
});

function renderMarketGrid() {
  const markets = marketCatalog.filter(
    (market) =>
      activeMarketFilter === "all" || market.category === activeMarketFilter,
  );
  $("globalMarketGrid").innerHTML = markets
    .map(
      (market) => `<button class="market-card" type="button"
        data-market-symbol="${escapeHtml(market.symbol)}"
        aria-label="Buka chart ${escapeHtml(market.name)}">
        <span class="market-card-top"><span class="market-category">${escapeHtml(market.category)}</span><span aria-hidden="true">↗</span></span>
        <strong>${escapeHtml(market.name)}</strong>
        <span class="market-card-region">${escapeHtml(market.region)}</span>
        <span class="market-card-symbol">${escapeHtml(market.symbol)}</span>
      </button>`,
    )
    .join("");
}

function setChartSource(market) {
  const chartUrl = new URL("https://www.tradingview.com/widgetembed/");
  chartUrl.search = new URLSearchParams({
    symbol: market.symbol,
    interval: selectedInterval,
    theme: "dark",
    style: "1",
    locale: "id",
    timezone: "Asia/Jakarta",
    withdateranges: "1",
    hide_side_toolbar: "0",
    allow_symbol_change: "0",
    save_image: "0",
    hide_volume: "0",
    hidesidetoolbar: "0",
    symboledit: "0",
    saveimage: "0",
    hideideas: "1",
    toolbarbg: "#0b1510",
    support_host: "https://www.tradingview.com",
  }).toString();
  $("chartFrame").src = chartUrl.toString();

  const providerUrl = new URL("https://www.tradingview.com/chart/");
  providerUrl.searchParams.set("symbol", market.symbol);
  $("chartProviderLink").href = providerUrl.toString();
}

function showAnalysisMessage(message) {
  $("analysisLoading").hidden = false;
  $("analysisLoading").textContent = message;
  $("analysisMetrics").hidden = true;
  $("analysisSummary").textContent =
    "Gunakan chart interaktif dan kalender ekonomi untuk melihat konteks pasar.";
}

function renderCryptoAnalysis(market, analysis) {
  if (!analysis) {
    showAnalysisMessage("Data candle belum cukup untuk membuat ringkasan.");
    return;
  }

  const direction =
    analysis.changePercent > 0
      ? "naik"
      : analysis.changePercent < 0
        ? "turun"
        : "bergerak datar";
  const trendDescription = {
    above: "di atas",
    below: "di bawah",
    near: "dekat dengan",
  }[analysis.trend];

  $("analysisLoading").hidden = true;
  $("analysisMetrics").hidden = false;
  $("analysisMetrics").innerHTML = [
    ["Harga terakhir", "$" + money(analysis.latestPrice)],
    [
      "Perubahan rentang",
      `${analysis.changePercent > 0 ? "+" : ""}${analysis.changePercent.toFixed(2)}%`,
    ],
    ["Rata-rata 20 candle", "$" + money(analysis.sma20)],
    ["RSI 14", analysis.rsi14 === null ? "Data kurang" : analysis.rsi14.toFixed(1)],
    ["Rentang 20 candle", `$${money(analysis.rangeLow)} – $${money(analysis.rangeHigh)}`],
  ]
    .map(
      ([label, value]) => `<div class="analysis-metric">
        <span>${escapeHtml(label)}</span><strong>${escapeHtml(value)}</strong>
      </div>`,
    )
    .join("");

  const rsiContext =
    analysis.rsi14 === null
      ? "RSI belum tersedia"
      : analysis.rsi14 >= 70
        ? "RSI berada di area tinggi"
        : analysis.rsi14 <= 30
          ? "RSI berada di area rendah"
          : "RSI berada di area tengah";
  $("analysisSummary").textContent =
    `${market.name} ${direction} ${Math.abs(analysis.changePercent).toFixed(2)}% ` +
    `dalam rentang ${analysis.candleCount} candle ${chartIntervals[selectedInterval].label}. ` +
    `Harga terakhir ${trendDescription} rata-rata 20 candle; ${rsiContext}.`;
}

async function loadCryptoAnalysis(market, requestId) {
  showAnalysisMessage("Memuat candle crypto untuk analisis…");
  try {
    const url = new URL("https://api.binance.com/api/v3/klines");
    url.searchParams.set("symbol", market.binanceSymbol);
    url.searchParams.set("interval", chartIntervals[selectedInterval].binance);
    url.searchParams.set("limit", "100");
    const response = await fetch(url, { signal: AbortSignal.timeout(10000) });
    if (!response.ok) throw Error("HTTP " + response.status);

    const rows = await response.json();
    if (!Array.isArray(rows)) throw Error("Invalid candle response");
    const candles = rows
      .filter((row) => Array.isArray(row) && row.length > 4)
      .map((row) => ({
        high: Number(row[2]),
        low: Number(row[3]),
        close: Number(row[4]),
      }));

    if (requestId !== chartRequestId) return;
    renderCryptoAnalysis(
      market,
      window.MarketAnalysis.analyzeCandles(candles),
    );
  } catch (error) {
    if (requestId !== chartRequestId) return;
    console.error("Crypto chart analysis failed:", error);
    showAnalysisMessage("Analisis crypto tidak tersedia. Coba muat ulang chart.");
  }
}

function openMarketChart(market, trigger) {
  chartPreviousState = window.history.state;
  chartPreviousUrl = window.location.href;
  const state =
    window.history.state && typeof window.history.state === "object"
      ? window.history.state
      : {};
  window.history.pushState(
    { ...state, ekoMarketChart: market.symbol },
    "",
    `${window.location.pathname}${window.location.search}#chart=${encodeURIComponent(market.symbol)}`,
  );
  chartHistoryEntry = true;
  currentChartMarket = market;
  lastChartTrigger = trigger;
  selectedInterval = "D";
  $("chartTitle").textContent = market.name;
  $("chartDescription").textContent =
    `${market.symbol} · ${market.region} · chart interaktif TradingView`;
  $("chartModal").hidden = false;
  document.body.style.overflow = "hidden";
  $("chartClose").focus();
  document.querySelectorAll(".timeframes [data-interval]").forEach((button) => {
    const active = button.dataset.interval === selectedInterval;
    button.classList.toggle("active", active);
    button.setAttribute("aria-pressed", String(active));
  });
  setChartSource(market);

  const requestId = ++chartRequestId;
  if (market.binanceSymbol) {
    loadCryptoAnalysis(market, requestId);
  } else {
    showAnalysisMessage(
      "Ringkasan otomatis tersedia untuk crypto. Chart instrumen global tetap interaktif; gunakan indikator bawaan untuk analisisnya.",
    );
  }
}

function closeMarketChart(skipHistory = false) {
  if (chartHistoryEntry && !skipHistory) {
    window.history.replaceState(chartPreviousState, "", chartPreviousUrl);
  }

  chartHistoryEntry = false;
  chartPreviousState = null;
  chartPreviousUrl = "";
  $("chartModal").hidden = true;
  $("chartFrame").src = "about:blank";
  document.body.style.overflow = "";
  currentChartMarket = null;
  chartRequestId += 1;
  if (lastChartTrigger?.isConnected) lastChartTrigger.focus();
}

async function loadCrypto() {
  try {
    const response = await fetch(
      "https://api.binance.com/api/v3/ticker/24hr?symbols=" +
        encodeURIComponent(JSON.stringify(symbols)),
      { signal: AbortSignal.timeout(10000) },
    );
    if (!response.ok) throw Error("HTTP " + response.status);

    const data = await response.json();
    if (!Array.isArray(data)) throw Error("Invalid market response");

    const rows = data
      .filter(
        (item) =>
          item &&
          typeof item.symbol === "string" &&
          symbols.includes(item.symbol) &&
          [item.lastPrice, item.priceChangePercent, item.quoteVolume].every(
            (value) => Number.isFinite(Number(value)),
          ),
      )
      .sort(
        (a, b) => symbols.indexOf(a.symbol) - symbols.indexOf(b.symbol),
      );
    if (
      !rows.some((item) => item.symbol === "BTCUSDT") ||
      !rows.some((item) => item.symbol === "ETHUSDT")
    ) {
      throw Error("Required market pairs are missing");
    }

    $("coins").innerHTML = rows
      .map((item) => {
        const change = Number(item.priceChangePercent);
        const positive = change >= 0;
        const name = names[item.symbol];
        return `<tr>
          <td><button class="coin table-chart-button" type="button"
            data-chart-symbol="BINANCE:${item.symbol}"
            data-binance-symbol="${item.symbol}"
            aria-label="Buka chart ${escapeHtml(name)}">
            <i>${item.symbol.slice(0, -4).slice(0, 3)}</i>${escapeHtml(name)}
          </button></td>
          <td>${item.symbol}</td>
          <td class="right">$${money(item.lastPrice)}</td>
          <td class="right ${positive ? "positive" : "negative"}">${positive ? "+" : ""}${change.toFixed(2)}%</td>
          <td class="right">$${money(item.quoteVolume)}</td>
        </tr>`;
      })
      .join("");

    for (const [symbol, id] of [["BTCUSDT", "btc"], ["ETHUSDT", "eth"]]) {
      const item = rows.find((row) => row.symbol === symbol);
      $(id).textContent = "$" + money(item.lastPrice);
      $(id + "change").textContent =
        (Number(item.priceChangePercent) >= 0 ? "+" : "") +
        Number(item.priceChangePercent).toFixed(2) +
        "% · 24H";
      $(id + "change").className =
        Number(item.priceChangePercent) >= 0 ? "positive" : "negative";
    }

    $("paircount").textContent = rows.length + " pairs";
    $("connection").textContent = "Market feed aktif";
    $("marketFeedStatus").textContent = "● LIVE FEED";
    $("marketFeedStatus").classList.remove("offline");
  } catch (error) {
    $("connection").textContent = "Feed tidak tersedia";
    $("marketFeedStatus").textContent = "● OFFLINE";
    $("marketFeedStatus").classList.add("offline");
    $("coins").innerHTML =
      '<tr><td colspan="5" class="loading">Data market gagal dimuat. Periksa koneksi atau coba refresh.</td></tr>';
    console.error(error);
  }
}

async function loadNews() {
  try {
    const query =
      "(geopolitics OR central bank OR inflation OR interest rates OR oil OR trade war OR financial markets)";
    const url =
      "https://api.gdeltproject.org/api/v2/doc/doc?query=" +
      encodeURIComponent(query) +
      "&mode=ArtList&format=json&sort=DateDesc&maxrecords=12";
    const response = await fetch(url, { signal: AbortSignal.timeout(10000) });
    if (!response.ok) throw Error("HTTP " + response.status);

    const data = await response.json();
    const articles = (Array.isArray(data.articles) ? data.articles : [])
      .filter((article) => article && typeof article === "object")
      .map((article) => ({
        ...article,
        safeUrl: safeHttpUrl(article.url),
      }))
      .filter(
        (article) =>
          typeof article.title === "string" &&
          article.title.trim() &&
          article.safeUrl,
      );

    $("newscount").textContent = articles.length;
    $("articles").innerHTML = articles.length
      ? articles
          .map(
            (article) =>
              `<article class="newsitem">
                <div class="newsmeta">${escapeHtml(article.domain || "Global source")} · ${escapeHtml(article.seendate || "Recent")}</div>
                <a href="${escapeHtml(article.safeUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(article.title)}</a>
              </article>`,
          )
          .join("")
      : '<p class="loading">Belum ada berita tersedia.</p>';
  } catch (error) {
    $("newscount").textContent = "—";
    $("articles").innerHTML =
      '<p class="loading">Feed berita sementara tidak tersedia. Coba lagi nanti.</p>';
    console.error(error);
  }
}

function clock() {
  $("clock").textContent =
    new Date().toLocaleTimeString("id-ID", {
      timeZone: "Asia/Jakarta",
      hour12: false,
    }) + " WIB";
}

async function refresh() {
  await Promise.allSettled([loadCrypto(), loadNews()]);
  $("updated").textContent =
    "Pembaruan " +
    new Date().toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
    });
}

function loadEconomicCalendar() {
  const container = $("economicCalendar");
  const fallback = $("calendarFallback");
  const widgetContent = document.createElement("div");
  widgetContent.className = "tradingview-widget-container__widget";
  container.prepend(widgetContent);

  const script = document.createElement("script");
  script.src =
    "https://s3.tradingview.com/external-embedding/embed-widget-events.js";
  script.async = true;
  script.textContent = JSON.stringify({
    colorTheme: "dark",
    isTransparent: false,
    width: "100%",
    height: "550",
    locale: "id",
    importanceFilter: "-1,0,1",
    countryFilter: "us,eu,gb,jp,cn,id",
  });
  script.addEventListener("load", () => {
    window.setTimeout(() => {
      if (container.querySelector("iframe")) fallback.hidden = true;
    }, 1200);
  });
  script.addEventListener("error", () => {
    fallback.hidden = false;
    fallback.querySelector("p").textContent =
      "Kalender tidak dapat dimuat. Gunakan tautan TradingView untuk melihat jadwal peristiwa ekonomi.";
  });
  container.append(script);
}

function onGlobalMarketFilter(event) {
  const button = event.target.closest("[data-market-filter]");
  if (!button) return;
  activeMarketFilter = button.dataset.marketFilter;
  document
    .querySelectorAll("[data-market-filter]")
    .forEach((filterButton) => {
      filterButton.setAttribute(
        "aria-pressed",
        String(filterButton === button),
      );
    });
  renderMarketGrid();
}

function onGlobalMarketClick(event) {
  const button = event.target.closest("[data-market-symbol]");
  if (!button) return;
  const market = marketCatalog.find(
    (item) => item.symbol === button.dataset.marketSymbol,
  );
  if (market) openMarketChart(market, button);
}

function onCryptoChartClick(event) {
  const button = event.target.closest("[data-chart-symbol]");
  if (!button) return;
  const market = marketCatalog.find(
    (item) => item.symbol === button.dataset.chartSymbol,
  );
  if (market) openMarketChart(market, button);
}

function onChartIntervalClick(event) {
  const button = event.target.closest("[data-interval]");
  if (!button || !currentChartMarket) return;
  selectedInterval = button.dataset.interval;
  document.querySelectorAll(".timeframes [data-interval]").forEach((item) => {
    const active = item === button;
    item.classList.toggle("active", active);
    item.setAttribute("aria-pressed", String(active));
  });
  setChartSource(currentChartMarket);
  const requestId = ++chartRequestId;
  if (currentChartMarket.binanceSymbol) {
    loadCryptoAnalysis(currentChartMarket, requestId);
  }
}

$("refresh").addEventListener("click", refresh);
$("newsrefresh").addEventListener("click", loadNews);
$("marketFilters").addEventListener("click", onGlobalMarketFilter);
$("globalMarketGrid").addEventListener("click", onGlobalMarketClick);
$("coins").addEventListener("click", onCryptoChartClick);
$("timeframes").addEventListener("click", onChartIntervalClick);
$("chartClose").addEventListener("click", () => closeMarketChart());
$("chartCloseBackdrop").addEventListener("click", () => closeMarketChart());
window.addEventListener("popstate", () => {
  if (!chartModal.hidden) closeMarketChart(true);
});
$("year").textContent = new Date().getFullYear();
renderMarketGrid();
loadEconomicCalendar();
clock();
refresh();
setInterval(clock, 1000);
setInterval(loadCrypto, 60000);
setInterval(loadNews, 300000);

const loginModal = $("loginModal");
const chartModal = $("chartModal");
const loginOpen = $("loginOpen");
const loginClose = $("loginClose");
const loginCloseBackdrop = $("loginCloseBackdrop");

function openLogin() {
  loginModal.hidden = false;
  document.body.style.overflow = "hidden";
  const firstAvailableControl = loginModal.querySelector(
    "button:not(:disabled):not(.modal-backdrop)",
  );
  (firstAvailableControl || loginClose).focus();
}

function closeLogin() {
  loginModal.hidden = true;
  document.body.style.overflow = "";
  loginOpen.focus();
}

loginOpen.addEventListener("click", openLogin);
loginClose.addEventListener("click", closeLogin);
loginCloseBackdrop.addEventListener("click", closeLogin);

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    if (!chartModal.hidden) closeMarketChart();
    else if (!loginModal.hidden) closeLogin();
    else return;
    return;
  }

  if (!chartModal.hidden && event.key === "Tab") {
    const focusable = [
      ...chartModal.querySelectorAll(
        "button:not(:disabled), a[href], iframe",
      ),
    ].filter((element) => !element.closest("[hidden]"));
    const first = focusable[0];
    const last = focusable[focusable.length - 1];

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
    return;
  }

  if (loginModal.hidden) return;

  if (event.key === "Tab") {
    const focusable = [
      ...loginModal.querySelectorAll(
        "button:not(.modal-backdrop):not(:disabled), input:not(:disabled)",
      ),
    ].filter((element) => !element.closest("[hidden]"));
    const first = focusable[0];
    const last = focusable[focusable.length - 1];

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }
});
