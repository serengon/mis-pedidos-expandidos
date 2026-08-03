(() => {
  "use strict";

  const engine = globalThis.OrderViewerEngine;

  engine.start({
    id: "compragamer",
    storeName: "CompraGamer",
    accountPath: /^\/cuenta\/?$/,
    cardSelector: "mat-card.reserva, .mat-mdc-card.reserva",
    contentLabel: "contenido del pedido",
    removeSelector: "cgw-action-button",

    isExcluded(card) {
      return (
        card.classList.contains("back-card-vencida") ||
        engine.normalize(card.innerText).includes("RESERVA VENCIDA")
      );
    },

    getDetailUrl(card) {
      const textMatch = (card.innerText || "").match(
        /N[uú]mero\s+de\s+reserva\s*:\s*(\d+)/i,
      );
      const linkedId = card
        .querySelector('a[href*="/cuenta/reservas/"]')
        ?.getAttribute("href")
        ?.match(/\/cuenta\/reservas\/(\d+)/)?.[1];
      const orderId = textMatch?.[1] || linkedId;
      return orderId
        ? new URL(`/cuenta/reservas/${encodeURIComponent(orderId)}`, location.origin).href
        : null;
    },

    getDetailSource(document) {
      return document?.querySelector("cgw-detail-section") || null;
    },

    getStatusAnchor() {
      return document.querySelector("cgw-order-list");
    },

    isLoggedOutPath(pathname) {
      return /\/login\/?$/.test(pathname);
    },

    excludedSummary(count) {
      return `${count} reserva${count === 1 ? "" : "s"} vencida${count === 1 ? "" : "s"} sin modificar.`;
    },
  });
})();
