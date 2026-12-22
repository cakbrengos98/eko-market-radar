(function (root, createHelpers) {
  const helpers = createHelpers();
  if (typeof module !== "undefined" && module.exports) {
    module.exports = helpers;
  } else {
    root.ContentSafety = helpers;
  }
})(globalThis, function () {
  const htmlEntities = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  };

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (character) => htmlEntities[character]);
  }

  function safeHttpUrl(value) {
    try {
      const url = new URL(String(value).trim());
      return url.protocol === "https:" || url.protocol === "http:"
        ? url.href
        : null;
    } catch {
      return null;
    }
  }

  return { escapeHtml, safeHttpUrl };
});
