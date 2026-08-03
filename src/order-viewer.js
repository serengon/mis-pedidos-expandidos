(() => {
  "use strict";

  const DEFAULT_TIMEOUT_MS = 20_000;
  const TERMINAL_STATES = new Set(["loading", "loaded", "error"]);

  const normalize = (value) =>
    (value || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/\s+/g, " ")
      .trim()
      .toUpperCase();

  const delay = (milliseconds) =>
    new Promise((resolve) => window.setTimeout(resolve, milliseconds));

  const sanitizeClone = (source, extraRemoveSelector = "") => {
    const clone = source.cloneNode(true);
    const blocked = [
      "script",
      "style",
      "link",
      "iframe",
      "form",
      "input",
      "textarea",
      "select",
      "button",
      extraRemoveSelector,
    ]
      .filter(Boolean)
      .join(",");

    clone.querySelectorAll(blocked).forEach((element) => element.remove());

    clone.querySelectorAll("*").forEach((element) => {
      [...element.attributes].forEach((attribute) => {
        if (
          attribute.name.startsWith("on") ||
          attribute.name.startsWith("_ngcontent") ||
          attribute.name.startsWith("_nghost") ||
          attribute.name === "id"
        ) {
          element.removeAttribute(attribute.name);
        }
      });

      if (element.tagName === "IMG") {
        element.loading = "lazy";
        element.decoding = "async";
      }

      if (element.tagName === "A") {
        element.target = "_blank";
        element.rel = "noopener noreferrer";
      }
    });

    return clone;
  };

  const validateAdapter = (adapter) => {
    const required = [
      "id",
      "storeName",
      "accountPath",
      "cardSelector",
      "contentLabel",
      "excludedSummary",
      "isExcluded",
      "getDetailUrl",
      "getDetailSource",
    ];
    const missing = required.filter((key) => !adapter[key]);
    if (missing.length) {
      throw new Error(`Adaptador incompleto: ${missing.join(", ")}`);
    }
  };

  const start = (adapter) => {
    validateAdapter(adapter);

    let running = false;
    let scheduled = false;
    const statusId = `oe-status-${adapter.id}`;

    const isAccountView = () => adapter.accountPath.test(location.pathname);
    const getCards = () => [...document.querySelectorAll(adapter.cardSelector)];

    const createStatus = () => {
      let status = document.getElementById(statusId);
      if (status) return status;

      const firstCard = document.querySelector(adapter.cardSelector);
      const anchor = adapter.getStatusAnchor?.(firstCard) || firstCard;
      if (!anchor?.parentElement) return null;

      status = document.createElement("div");
      status.id = statusId;
      status.className = "oe-status";
      status.setAttribute("role", "status");
      status.setAttribute("aria-live", "polite");
      anchor.parentElement.insertBefore(status, anchor);
      return status;
    };

    const setStatus = (message, state = "ready") => {
      const status = createStatus();
      if (!status) return;
      status.dataset.state = state;
      status.textContent = message;
    };

    const waitForSource = async (frame) => {
      const deadline = Date.now() + (adapter.loadTimeoutMs || DEFAULT_TIMEOUT_MS);

      while (Date.now() < deadline) {
        const frameWindow = frame.contentWindow;
        const frameDocument = frame.contentDocument;

        if (frameWindow) {
          try {
            if (adapter.isLoggedOutPath?.(frameWindow.location.pathname)) {
              throw new Error(`La sesión de ${adapter.storeName} no está iniciada.`);
            }
          } catch (error) {
            if (error instanceof Error && error.message.includes("sesión")) throw error;
            throw new Error(
              `${adapter.storeName} redirigió el pedido fuera de la sesión actual.`,
            );
          }
        }

        const source = adapter.getDetailSource(frameDocument);
        if (source && normalize(source.innerText)) {
          await delay(adapter.settleTimeMs || 250);
          return adapter.getDetailSource(frameDocument);
        }

        await delay(150);
      }

      throw new Error(`${adapter.storeName} tardó demasiado en cargar el pedido.`);
    };

    const loadDetail = async (detailUrl) => {
      const frame = document.createElement("iframe");
      frame.className = "oe-loader";
      frame.title = "";
      frame.tabIndex = -1;
      frame.setAttribute("aria-hidden", "true");
      frame.src = detailUrl;
      document.body.appendChild(frame);

      try {
        const source = await waitForSource(frame);
        const clone = sanitizeClone(source, adapter.removeSelector);
        adapter.prepareClone?.(clone);
        return clone;
      } finally {
        frame.remove();
      }
    };

    const createPanel = () => {
      const panel = document.createElement("section");
      panel.className = "oe-panel";
      panel.dataset.state = "loading";
      panel.innerHTML = `
        <div class="oe-loading" aria-label="Cargando ${adapter.contentLabel}">
          <span class="oe-spinner" aria-hidden="true"></span>
          Cargando ${adapter.contentLabel}…
        </div>
      `;
      return panel;
    };

    const renderOrder = async (card) => {
      if (adapter.isExcluded(card) || card.dataset.orderViewerState === "loaded") {
        return false;
      }
      if (card.dataset.orderViewerState === "loading") return false;

      const detailUrl = adapter.getDetailUrl(card);
      if (!detailUrl) {
        card.dataset.orderViewerState = "error";
        return false;
      }

      card.dataset.orderViewerState = "loading";
      card.classList.add("oe-card", `oe-store-${adapter.id}`);

      const existingPanel =
        adapter.getPanel?.(card) || card.querySelector(":scope > .oe-panel");
      const panel = existingPanel || createPanel();
      if (!existingPanel) {
        if (adapter.mountPanel) adapter.mountPanel(card, panel);
        else card.appendChild(panel);
      }

      try {
        const detail = await loadDetail(detailUrl);
        const content = document.createElement("div");
        content.className = "oe-content";
        content.appendChild(detail);

        panel.replaceChildren(content);
        panel.dataset.state = "loaded";
        card.dataset.orderViewerState = "loaded";
        card.classList.add("oe-loaded");
        return true;
      } catch (error) {
        const message = document.createElement("p");
        message.className = "oe-error";
        message.textContent =
          error instanceof Error ? error.message : "No se pudo cargar el pedido.";
        panel.replaceChildren(message);
        panel.dataset.state = "error";
        card.dataset.orderViewerState = "error";
        return false;
      }
    };

    const processOrders = async () => {
      if (running || !isAccountView()) return;

      const cards = getCards();
      if (!cards.length) return;

      const pending = cards.filter(
        (card) =>
          !adapter.isExcluded(card) &&
          !TERMINAL_STATES.has(card.dataset.orderViewerState),
      );
      if (!pending.length) return;

      running = true;
      const excludedCount = cards.filter(adapter.isExcluded).length;
      let loadedCount = cards.filter(
        (card) => card.dataset.orderViewerState === "loaded",
      ).length;

      try {
        for (let index = 0; index < pending.length; index += 1) {
          setStatus(`Expandiendo pedido ${index + 1} de ${pending.length}…`, "loading");
          if (await renderOrder(pending[index])) loadedCount += 1;
        }

        const skipped = excludedCount
          ? ` ${adapter.excludedSummary(excludedCount)}`
          : "";
        const failedCount = cards.filter(
          (card) => card.dataset.orderViewerState === "error",
        ).length;
        const failures = failedCount
          ? ` ${failedCount} pedido${failedCount === 1 ? "" : "s"} no se pudo${failedCount === 1 ? "" : "ieron"} cargar.`
          : "";
        setStatus(
          `${loadedCount} pedido${loadedCount === 1 ? "" : "s"} expandido${loadedCount === 1 ? "" : "s"}.${skipped}${failures}`,
        );
      } finally {
        running = false;
      }
    };

    const scheduleProcess = () => {
      if (scheduled) return;
      scheduled = true;

      window.setTimeout(() => {
        scheduled = false;
        void processOrders();
      }, 120);
    };

    const observer = new MutationObserver(scheduleProcess);
    observer.observe(document.documentElement, { childList: true, subtree: true });
    scheduleProcess();

    return () => observer.disconnect();
  };

  globalThis.OrderViewerEngine = Object.freeze({ normalize, start });
})();
