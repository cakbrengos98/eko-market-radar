"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { analyzeCandles } = require("../market-analysis");

function candlesFromCloses(closes) {
  return closes.map((close) => ({
    close,
    low: close - 1,
    high: close + 1,
  }));
}

test("market analysis summarizes trend, window change, range, and RSI", () => {
  const result = analyzeCandles(candlesFromCloses(Array.from(
    { length: 20 },
    (_, index) => 100 + index,
  )));

  assert.equal(result.latestPrice, 119);
  assert.equal(result.changePercent, 19);
  assert.equal(result.sma20, 109.5);
  assert.equal(result.rsi14, 100);
  assert.equal(result.trend, "above");
  assert.equal(result.rangeLow, 99);
  assert.equal(result.rangeHigh, 120);
});

test("market analysis rejects insufficient candles and handles a flat market", () => {
  assert.equal(analyzeCandles([{ close: 100, low: 99, high: 101 }]), null);
  const result = analyzeCandles(candlesFromCloses(Array(15).fill(100)));
  assert.equal(result.rsi14, 50);
  assert.equal(result.trend, "near");
});
