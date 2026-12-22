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

const money = (n) => Number(n).toLocaleString("en-US", {
  maximumFractionDigits: Number(n) < 1 ? 5 : 2,
});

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
        return `<tr>
          <td><div class="coin"><i>${item.symbol.slice(0, -4).slice(0, 3)}</i>${names[item.symbol]}</div></td>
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

$("refresh").addEventListener("click", refresh);
$("newsrefresh").addEventListener("click", loadNews);
$("year").textContent = new Date().getFullYear();
clock();
refresh();
setInterval(clock, 1000);
setInterval(loadCrypto, 60000);
setInterval(loadNews, 300000);

const loginModal = $("loginModal");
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
  if (loginModal.hidden) return;

  if (event.key === "Escape") {
    closeLogin();
    return;
  }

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
