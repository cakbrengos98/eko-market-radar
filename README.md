from pathlib import Path
import zipfile

root = Path("/mnt/data/eko-market-radar")
root.mkdir(parents=True, exist_ok=True)

files = {
"index.html": r'''<!doctype html>
<html lang="id">
<head>
  <meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="theme-color" content="#090e1b">
  <meta name="description" content="Eko Market Radar — pantau crypto dan berita pasar global.">
  <title>Eko Market Radar</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Space+Grotesk:wght@500;600;700&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="styles.css"><script src="app.js" defer></script>
</head>
<body>
<header class="topbar">
  <a class="brand" href="#"><span class="mark">E</span><span>EKO <b>MARKET RADAR</b><small>GLOBAL MARKET INTELLIGENCE</small></span></a>
  <nav><a href="#markets">Markets</a><a href="#news">World News</a><a href="#macro">Central Banks</a></nav>
  <div class="status"><i></i><span id="connection">Menghubungkan…</span><button id="refresh">↻ Refresh</button></div>
</header>
<main>
  <section class="hero">
    <div><div class="eyebrow">GLOBAL FINANCIAL PULSE</div><h1>See what moves<br><em>the markets.</em></h1><p>Pantau aset, ekonomi, geopolitik, dan berita global dalam satu layar.</p></div>
    <div class="clockbox"><small>WAKTU INDONESIA BARAT</small><strong id="clock">--:--:-- WIB</strong><small id="updated">Memuat data…</small></div>
  </section>
  <section class="stats">
    <article><small>BITCOIN</small><strong id="btc">$—</strong><span id="btcchange">BTC / USDT</span></article>
    <article><small>ETHEREUM</small><strong id="eth">$—</strong><span id="ethchange">ETH / USDT</span></article>
    <article><small>CRYPTO PAIRS</small><strong id="paircount">—</strong><span>Dipantau</span></article>
    <article><small>GLOBAL HEADLINES</small><strong id="newscount">—</strong><span>Artikel ditemukan</span></article>
  </section>
  <section id="markets" class="section">
    <div class="heading"><div><small>01 / ASSET MONITOR</small><h2>Market watch</h2></div><span>Crypto · Binance public data</span></div>
    <div class="panel"><div class="panelhead"><b>Crypto assets</b><span class="live">● LIVE FEED</span></div>
      <div class="scroll"><table><thead><tr><th>ASSET</th><th>PAIR</th><th class="right">LAST PRICE</th><th class="right">24H CHANGE</th><th class="right">24H VOLUME</th></tr></thead><tbody id="coins"><tr><td colspan="5" class="loading">Mengambil data market…</td></tr></tbody></table></div>
    </div><p class="hint">Harga indikatif dalam USDT. Harga dapat berbeda antar-exchange dan bukan harga eksekusi transaksi.</p>
  </section>
  <section class="columns">
    <div id="news"><div class="heading"><div><small>02 / WORLD MONITOR</small><h2>Global headlines</h2></div><button class="linkbutton" id="newsrefresh">Update ↻</button></div>
      <div class="panel"><div class="panelhead"><b>Berita pasar dunia</b><span>Geopolitik · ekonomi · kebijakan</span></div><div id="articles"><p class="loading">Memuat berita…</p></div></div>
    </div>
    <div id="macro"><div class="heading"><div><small>03 / MACRO MONITOR</small><h2>Central banks</h2></div></div>
      <div class="panel banks">
        <a href="https://www.federalreserve.gov/monetarypolicy.htm" target="_blank" rel="noreferrer"><b>Federal Reserve</b><small>Amerika Serikat · FOMC ↗</small></a>
        <a href="https://www.ecb.europa.eu/press/govcdec/mopo/html/index.en.html" target="_blank" rel="noreferrer"><b>European Central Bank</b><small>Zona Euro · ECB ↗</small></a>
        <a href="https://www.boj.or.jp/en/mopo/index.htm" target="_blank" rel="noreferrer"><b>Bank of Japan</b><small>Jepang · BOJ ↗</small></a>
        <a href="https://www.bankofengland.co.uk/monetary-policy" target="_blank" rel="noreferrer"><b>Bank of England</b><small>Inggris · BOE ↗</small></a>
        <a href="https://www.bi.go.id/en/moneter/Default.aspx" target="_blank" rel="noreferrer"><b>Bank Indonesia</b><small>Indonesia · BI ↗</small></a>
      </div>
    </div>
  </section>
  <section class="section"><div class="heading"><div><small>04 / MARKET CONTEXT</small><h2>What moves the market?</h2></div></div>
    <div class="insights">
      <article><small>01</small><h3>Geopolitical risk</h3><p>Konflik, sanksi, pemilu, dan ketegangan dagang dapat memengaruhi energi, mata uang, emas, serta sentimen risiko.</p></article>
      <article><small>02</small><h3>Monetary policy</h3><p>Suku bunga dan komunikasi bank sentral dapat mengubah ekspektasi imbal hasil, likuiditas, dan valuasi aset.</p></article>
      <article><small>03</small><h3>Cross-market signals</h3><p>Amati hubungan dolar AS, obligasi, komoditas, saham, dan crypto sebelum menarik kesimpulan.</p></article>
    </div>
  </section>
  <footer><span>© <span id="year"></span> Eko Market Radar</span><span>Informasi pemantauan · Bukan rekomendasi investasi</span></footer>
</main>
</body></html>''',
"styles.css": r''':root{color-scheme:dark;--bg:#090e1b;--panel:#101a2b;--line:#223149;--text:#edf3fc;--muted:#8997ad;--cyan:#59d7d0;--green:#39d49a;--red:#ff7185}*{box-sizing:border-box}html{scroll-behavior:smooth}body{margin:0;background:radial-gradient(ellipse at 70% -20%,#1a2c48,transparent 42%),var(--bg);color:var(--text);font:14px "DM Sans",sans-serif}.topbar{height:72px;padding:0 clamp(18px,5vw,72px);display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid var(--line);position:sticky;top:0;background:#090e1bea;backdrop-filter:blur(14px);z-index:3}.brand{display:flex;align-items:center;gap:10px;text-decoration:none;color:var(--text);font:700 13px "Space Grotesk";letter-spacing:1px}.brand b{color:var(--cyan)}.brand small{display:block;color:var(--muted);font:9px "DM Sans";letter-spacing:1.5px;margin-top:4px}.mark{display:grid;place-items:center;width:35px;height:35px;border:1px solid #3b8587;border-radius:9px;color:var(--cyan);font-size:20px}nav{display:flex;gap:25px}nav a{color:var(--muted);text-decoration:none;font-size:12px}nav a:hover{color:var(--cyan)}.status{display:flex;align-items:center;gap:8px;color:var(--muted);font-size:10px}.status i{width:7px;height:7px;background:var(--green);border-radius:50%}button{cursor:pointer}.status button{margin-left:8px;padding:8px 11px;background:#15253a;color:var(--text);border:1px solid var(--line);border-radius:6px}main{max-width:1260px;margin:auto;padding:0 clamp(18px,5vw,72px)}.hero{padding:62px 0 40px;display:flex;justify-content:space-between;align-items:end}.eyebrow,.heading>div>small{font-size:9px;letter-spacing:2px;color:var(--cyan);font-weight:700}h1{font:600 clamp(40px,6vw,66px)/1.05 "Space Grotesk";letter-spacing:-3px;margin:16px 0}h1 em{font-style:normal;color:var(--cyan)}.hero p{color:var(--muted)}.clockbox{border-right:2px solid var(--cyan);padding:8px 15px;text-align:right}.clockbox small{display:block;color:var(--muted);font-size:9px}.clockbox strong{display:block;font:600 23px "Space Grotesk";margin:8px 0}.stats{display:grid;grid-template-columns:repeat(4,1fr);gap:12px}.stats article,.panel,.insights article{background:linear-gradient(145deg,#121e31,#0e1727);border:1px solid var(--line);border-radius:9px}.stats article{padding:18px}.stats small{font-size:9px;letter-spacing:1px;color:var(--muted)}.stats strong{display:block;font:600 23px "Space Grotesk";margin:9px 0 4px}.stats span{font-size:10px;color:var(--muted)}.section{margin-top:50px}.heading{display:flex;justify-content:space-between;align-items:end;margin-bottom:15px}.heading h2{font:600 24px "Space Grotesk";margin:7px 0 0}.heading>span{font-size:10px;color:var(--muted)}.panel{overflow:hidden}.panelhead{display:flex;justify-content:space-between;align-items:center;padding:16px 18px;border-bottom:1px solid var(--line)}.panelhead b{font-size:12px}.panelhead span{font-size:10px;color:var(--muted)}.panelhead .live{color:var(--green);font-size:9px;letter-spacing:1px}.scroll{overflow-x:auto}table{width:100%;border-collapse:collapse;white-space:nowrap}th{text-align:left;color:var(--muted);font-size:9px;letter-spacing:1px;font-weight:500;padding:13px 18px}td{padding:13px 18px;border-top:1px solid #1b293d;font-size:12px}.right{text-align:right}.coin{display:flex;align-items:center;gap:9px;font-weight:600}.coin i{font-style:normal;display:grid;place-items:center;width:26px;height:26px;border-radius:50%;background:#1c2d43;color:var(--cyan);font-size:9px}.positive{color:var(--green)}.negative{color:var(--red)}.loading{padding:22px;color:var(--muted);text-align:center}.hint{font-size:10px;color:var(--muted)}.columns{display:grid;grid-template-columns:1.15fr .85fr;gap:24px;margin-top:50px}.columns .heading{margin-top:0}.linkbutton{border:0;background:none;color:var(--cyan);font-size:10px}.newsitem{padding:14px 17px;border-bottom:1px solid var(--line)}.newsitem:last-child{border:0}.newsmeta{font-size:9px;color:var(--muted);margin-bottom:7px}.newsitem a{color:var(--text);text-decoration:none;font-size:12px;line-height:1.5;font-weight:600}.newsitem a:hover{color:var(--cyan)}.banks a{display:block;padding:14px 17px;border-bottom:1px solid var(--line);color:var(--text);text-decoration:none}.banks a:last-child{border:0}.banks a:hover{background:#17243a}.banks b,.banks small{display:block}.banks b{font-size:11px}.banks small{font-size:9px;color:var(--muted);margin-top:5px}.insights{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}.insights article{padding:19px}.insights article>small{color:var(--cyan)}.insights h3{font:600 16px "Space Grotesk";margin:12px 0 7px}.insights p{color:var(--muted);font-size:11px;line-height:1.7;margin:0}footer{display:flex;justify-content:space-between;border-top:1px solid var(--line);padding:22px 0;margin-top:50px;color:var(--muted);font-size:9px}@media(max-width:800px){nav{display:none}.columns{grid-template-columns:1fr}.stats{grid-template-columns:repeat(2,1fr)}}@media(max-width:520px){.hero{display:block;padding-top:42px}.clockbox{text-align:left;border-right:0;border-left:2px solid var(--cyan);margin-top:25px;padding-left:12px}.stats{gap:8px}.stats article{padding:13px}.stats strong{font-size:19px}.heading{align-items:start;gap:8px;flex-direction:column}.insights{grid-template-columns:1fr}footer{flex-direction:column;gap:8px}.status{font-size:0}.status button{font-size:10px}}''',
"app.js": r'''const $=id=>document.getElementById(id);
const symbols=["BTCUSDT","ETHUSDT","BNBUSDT","SOLUSDT","XRPUSDT","DOGEUSDT","ADAUSDT","AVAXUSDT","LINKUSDT","TRXUSDT"];
const names={BTCUSDT:"Bitcoin",ETHUSDT:"Ethereum",BNBUSDT:"BNB",SOLUSDT:"Solana",XRPUSDT:"XRP",DOGEUSDT:"Dogecoin",ADAUSDT:"Cardano",AVAXUSDT:"Avalanche",LINKUSDT:"Chainlink",TRXUSDT:"TRON"};
const money=n=>Number(n).toLocaleString("en-US",{maximumFractionDigits:Number(n)<1?5:2});
async function loadCrypto(){
 try{
  const r=await fetch("https://api.binance.com/api/v3/ticker/24hr?symbols="+encodeURIComponent(JSON.stringify(symbols)));
  if(!r.ok)throw Error("HTTP "+r.status);
  const rows=(await r.json()).sort((a,b)=>symbols.indexOf(a.symbol)-symbols.indexOf(b.symbol));
  $("coins").innerHTML=rows.map(x=>{const p=Number(x.priceChangePercent),up=p>=0;return `<tr><td><div class="coin"><i>${x.symbol.slice(0,-4).slice(0,3)}</i>${names[x.symbol]}</div></td><td>${x.symbol}</td><td class="right">$${money(x.lastPrice)}</td><td class="right ${up?"positive":"negative"}">${up?"+":""}${p.toFixed(2)}%</td><td class="right">$${money(x.quoteVolume)}</td></tr>`}).join("");
  for(const [s,id] of [["BTCUSDT","btc"],["ETHUSDT","eth"]]){const x=rows.find(v=>v.symbol===s);$(id).textContent="$"+money(x.lastPrice);$(id+"change").textContent=(Number(x.priceChangePercent)>=0?"+":"")+Number(x.priceChangePercent).toFixed(2)+"% · 24H";$(id+"change").className=Number(x.priceChangePercent)>=0?"positive":"negative"}
  $("paircount").textContent=rows.length+" pairs";$("connection").textContent="Market feed aktif";
 }catch(e){$("connection").textContent="Feed tidak tersedia";$("coins").innerHTML='<tr><td colspan="5" class="loading">Data market gagal dimuat. Periksa koneksi atau coba refresh.</td></tr>';console.error(e)}
}
async function loadNews(){
 try{
  const q="(geopolitics OR central bank OR inflation OR interest rates OR oil OR trade war OR financial markets)";
  const url="https://api.gdeltproject.org/api/v2/doc/doc?query="+encodeURIComponent(q)+"&mode=ArtList&format=json&sort=DateDesc&maxrecords=12";
  const r=await fetch(url);if(!r.ok)throw Error("HTTP "+r.status);const d=await r.json();
  const a=(d.articles||[]).filter(x=>x.title&&x.url);$("newscount").textContent=a.length;
  $("articles").innerHTML=a.length?a.map(x=>`<article class="newsitem"><div class="newsmeta">${x.domain||"Global source"} · ${x.seendate||"Recent"}</div><a href="${x.url}" target="_blank" rel="noopener noreferrer">${String(x.title).replace(/[<>]/g,"")}</a></article>`).join(""):'<p class="loading">Belum ada berita tersedia.</p>';
 }catch(e){$("newscount").textContent="—";$("articles").innerHTML='<p class="loading">Feed berita sementara tidak tersedia. Coba lagi nanti.</p>';console.error(e)}
}
function clock(){$("clock").textContent=new Date().toLocaleTimeString("id-ID",{timeZone:"Asia/Jakarta",hour12:false})+" WIB"}
async function refresh(){await Promise.allSettled([loadCrypto(),loadNews()]);$("updated").textContent="Pembaruan "+new Date().toLocaleTimeString("id-ID",{hour:"2-digit",minute:"2-digit"})}
$("refresh").addEventListener("click",refresh);$("newsrefresh").addEventListener("click",loadNews);
$("year").textContent=new Date().getFullYear();clock();refresh();setInterval(clock,1000);setInterval(loadCrypto,60000);setInterval(loadNews,300000);''',
"README.md": r'''# Eko Market Radar

Dashboard web statis untuk memantau aset crypto dan berita global.

## Menjalankan
Buka `index.html` di browser atau deploy ke GitHub Pages.

## Fitur MVP
- Harga 10 pair crypto dari Binance public market data.
- Perubahan harga dan volume 24 jam.
- Headline global dari GDELT.
- Tautan resmi Federal Reserve, ECB, BOJ, BOE, dan Bank Indonesia.
- Tampilan responsif untuk ponsel dan desktop.
- Refresh crypto setiap 60 detik dan berita setiap 5 menit.

## Batasan
MVP ini belum menyediakan feed live untuk saham, forex, komoditas, kalender ekonomi, maupun klasifikasi dampak berita. Data publik dapat terlambat atau gagal dimuat. API pihak ketiga dapat membatasi akses browser/CORS. Untuk produksi, pertimbangkan backend/cache dan penyedia data berlisensi. Bukan rekomendasi investasi.
'''
}
for name, content in files.items():
    (root/name).write_text(content, encoding="utf-8")
zip_path=Path("/mnt/data/eko-market-radar.zip")
with zipfile.ZipFile(zip_path,"w",zipfile.ZIP_DEFLATED) as z:
    for name in files:
        z.write(root/name, f"eko-market-radar/{name}")
print(f"Created {zip_path} with {len(files)} files")
