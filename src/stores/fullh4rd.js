(() => {
  "use strict";

  const engine = globalThis.OrderViewerEngine;

  engine.start({
    id: "fullh4rd",
    storeName: "FullH4rd",
    accountPath: /^\/account\/?$/,
    cardSelector: ".order-container",
    contentLabel: "productos del pedido",

    isExcluded(card) {
      const status = engine.normalize(card.querySelector(".status")?.innerText);
      return status.includes("ANULADO") || status.includes("CANCELADO");
    },

    getDetailUrl(card) {
      const href = card.querySelector('a[href*="/vieworder/"]')?.getAttribute("href");
      if (!href) return null;

      const url = new URL(href, location.origin);
      return url.origin === location.origin && /^\/vieworder\/\d+\/?$/.test(url.pathname)
        ? url.href
        : null;
    },

    getDetailSource(document) {
      return document?.querySelector("article.item")?.closest("div.cart.air") || null;
    },

    isLoggedOutPath(pathname) {
      return /\/(?:login|account\/login)\/?$/.test(pathname);
    },

    excludedSummary(count) {
      return `${count} pedido${count === 1 ? "" : "s"} anulado${count === 1 ? "" : "s"} sin modificar.`;
    },
  });
})();
