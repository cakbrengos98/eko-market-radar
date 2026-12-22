(function (root, createHelpers) {
  const helpers = createHelpers();
  if (typeof module !== "undefined" && module.exports) {
    module.exports = helpers;
  } else {
    root.MarketAnalysis = helpers;
  }
})(globalThis, function () {
  function analyzeCandles(candles) {
    const validCandles = candles.filter(
      (candle) =>
        candle &&
        [candle.high, candle.low, candle.close].every(
          (value) => Number.isFinite(value) && value > 0,
        ),
    );
    if (validCandles.length < 2) return null;

    const closes = validCandles.map((candle) => candle.close);
    const windowCandles = validCandles.slice(-20);
    const windowCloses = windowCandles.map((candle) => candle.close);
    const sma20 =
      windowCloses.reduce((total, close) => total + close, 0) /
      windowCloses.length;
    const recentCloses = closes.slice(-15);
    const deltas = recentCloses
      .slice(1)
      .map((close, index) => close - recentCloses[index]);
    const gains =
      deltas.reduce((total, delta) => total + Math.max(delta, 0), 0) /
      Math.max(deltas.length, 1);
    const losses =
      deltas.reduce((total, delta) => total + Math.max(-delta, 0), 0) /
      Math.max(deltas.length, 1);
    const rsi14 =
      deltas.length < 14
        ? null
        : losses === 0
          ? gains === 0
            ? 50
            : 100
          : 100 - 100 / (1 + gains / losses);
    const firstClose = closes[0];
    const lastClose = closes[closes.length - 1];

    return {
      latestPrice: lastClose,
      changePercent: ((lastClose - firstClose) / firstClose) * 100,
      sma20,
      rsi14,
      rangeLow: Math.min(...windowCandles.map((candle) => candle.low)),
      rangeHigh: Math.max(...windowCandles.map((candle) => candle.high)),
      trend: lastClose > sma20 ? "above" : lastClose < sma20 ? "below" : "near",
      candleCount: validCandles.length,
    };
  }

  return { analyzeCandles };
});
