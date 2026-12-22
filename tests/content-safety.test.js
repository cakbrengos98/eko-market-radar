"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { escapeHtml, safeHttpUrl } = require("../content-safety");

test("HTML text is escaped before rendering API content", () => {
  assert.equal(
    escapeHtml(`<img src=x onerror="alert('x')">&`),
    "&lt;img src=x onerror=&quot;alert(&#39;x&#39;)&quot;&gt;&amp;",
  );
});

test("news links allow only HTTP and HTTPS URLs", () => {
  assert.equal(safeHttpUrl("https://example.com/news"), "https://example.com/news");
  assert.equal(safeHttpUrl("http://example.com/news"), "http://example.com/news");
  assert.equal(safeHttpUrl("javascript:alert(1)"), null);
  assert.equal(safeHttpUrl("data:text/html,hello"), null);
  assert.equal(safeHttpUrl("not a URL"), null);
});
