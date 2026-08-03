(() => {
  "use strict";

  const engine = globalThis.OrderViewerEngine;

  engine.start({
    id: "deffo",
    storeName: "Deffo",
    accountPath: /^\/mi-cuenta\/orders\/?$/,
    cardSelector: "tr.woocommerce-orders-table__row",
    contentLabel: "productos del pedido",

    isExcluded(row) {
      return ["cancelled", "failed", "refunded"].some((status) =>
        row.classList.contains(`woocommerce-orders-table__row--status-${status}`),
      );
    },

    getDetailUrl(row) {
      const href = row.querySelector('a[href*="/mi-cuenta/view-order/"]')?.getAttribute("href");
      if (!href) return null;

      const url = new URL(href, location.origin);
      return (
        url.origin === location.origin &&
        /^\/mi-cuenta\/view-order\/\d+\/?$/.test(url.pathname)
      )
        ? url.href
        : null;
    },

    getDetailSource(document) {
      return document?.querySelector(".woocommerce-order-details") || null;
    },

    getStatusAnchor() {
      return document.querySelector("table.woocommerce-orders-table");
    },

    getPanel(row) {
      return row.nextElementSibling?.classList.contains("oe-detail-row")
        ? row.nextElementSibling.querySelector(":scope > td > .oe-panel")
        : null;
    },

    mountPanel(row, panel) {
      const detailRow = document.createElement("tr");
      detailRow.className = "oe-detail-row oe-store-deffo";

      const cell = document.createElement("td");
      cell.colSpan = Math.max(row.children.length, 1);
      cell.appendChild(panel);
      detailRow.appendChild(cell);
      row.insertAdjacentElement("afterend", detailRow);
    },

    isLoggedOutPath(pathname) {
      return /^\/mi-cuenta\/?$/.test(pathname);
    },

    excludedSummary(count) {
      return `${count} pedido${count === 1 ? "" : "s"} cancelado${count === 1 ? "" : "s"} sin modificar.`;
    },
  });
})();
