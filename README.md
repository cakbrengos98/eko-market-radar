# Eko Market Radar

Dashboard publik berbahasa Indonesia untuk memantau pasar global dengan antarmuka ringkas dan responsif.

## Fitur

- Harga, perubahan 24 jam, dan volume 10 pasangan crypto dari Binance.
- Watchlist instrumen global untuk indeks, forex, komoditas, saham, dan crypto.
- Klik instrumen atau aset crypto untuk membuka chart interaktif TradingView.
- Pilihan timeframe dan ringkasan analisis crypto: perubahan rentang, SMA 20, RSI 14, serta rentang harga 20 candle.
- Berita global terbaru dari GDELT.
- Kalender ekonomi TradingView dan tautan kebijakan bank sentral.
- Login Google, Facebook, TikTok, dan SMS OTP melalui Firebase Auth setelah konfigurasi provider.

## Menjalankan lokal

Jalankan server statis dari folder repo, lalu buka `http://localhost:8000`:

```sh
python3 -m http.server 8000
```

## Sumber data dan batasan

Harga crypto dan candle analisis berasal dari Binance public market data. Chart instrumen global dan kalender ekonomi disematkan dari TradingView. Berita diambil dari GDELT. Ketersediaan, waktu pembaruan, dan cakupan data mengikuti masing-masing penyedia serta koneksi pengguna.

Ringkasan teknikal hanya dihitung untuk instrumen crypto yang memiliki data candle Binance. Instrumen lain menyediakan chart interaktif dan indikator TradingView. Informasi di situs ini untuk pemantauan, bukan rekomendasi investasi atau sinyal transaksi.

Login eksternal membutuhkan konfigurasi Firebase dan provider. Ikuti [panduan autentikasi](AUTHENTICATION.md). Domain publik gratis: <https://cakbrengos98.github.io/eko-market-radar/>.
