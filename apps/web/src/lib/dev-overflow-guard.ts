const TOLERANCE = 1;

const POPUP_SELECTOR =
  "[data-slot=drawer-popup],[data-slot=sheet-popup],[data-slot=dialog-popup],[data-slot=alert-dialog-popup]";

const FORM_CONTROLS = new Set(["INPUT", "TEXTAREA", "SELECT"]);

type Hit = { element: Element; why: string };

function describe(el: Element): string {
  const cls = typeof el.className === "string" ? el.className : "";
  const slot = el.getAttribute("data-slot");
  return [
    el.tagName.toLowerCase(),
    slot && `[data-slot=${slot}]`,
    cls && `.${cls.trim().split(/\s+/).slice(0, 6).join(".")}`,
  ]
    .filter(Boolean)
    .join("");
}

function findOverflow(root: Element, limit: number): Hit | null {
  for (const el of root.children) {
    const rect = el.getBoundingClientRect();
    if (rect.width <= 1 && rect.height <= 1) continue;

    if (rect.right > limit + TOLERANCE) {
      return { element: el, why: `right edge ${Math.round(rect.right)} > ${Math.round(limit)}` };
    }

    const style = getComputedStyle(el);
    if (style.overflowX === "visible") {
      const hit = findOverflow(el, limit);
      if (hit) return hit;
      continue;
    }

    if (
      el.hasAttribute("data-overflow-ok") ||
      FORM_CONTROLS.has(el.tagName) ||
      style.textOverflow === "ellipsis"
    ) {
      continue;
    }
    if (el.scrollWidth > el.clientWidth + TOLERANCE) {
      return {
        element: el,
        why: `scrolls horizontally: scrollWidth ${el.scrollWidth} > clientWidth ${el.clientWidth}`,
      };
    }
  }
  return null;
}

function report(route: string, scope: string, hit: Hit): void {
  console.error(
    `[overflow] ${route} — ${scope}: ${describe(hit.element)} (${hit.why})`,
    hit.element,
  );
}

function checkOverflow(route: string): void {
  const doc = document.documentElement;
  if (doc.scrollWidth > doc.clientWidth + TOLERANCE) {
    console.error(
      `[overflow] ${route} — document scrolls sideways: scrollWidth ${doc.scrollWidth} > clientWidth ${doc.clientWidth}`,
    );
  }

  for (const page of document.querySelectorAll("[data-overflow-guard]")) {
    const hit = findOverflow(page, window.innerWidth);
    if (hit) report(route, "page", hit);
  }

  for (const popup of document.querySelectorAll(POPUP_SELECTOR)) {
    const right = Math.min(popup.getBoundingClientRect().right, window.innerWidth);
    const hit = findOverflow(popup, right);
    if (hit) report(route, popup.getAttribute("data-slot") ?? "popup", hit);
  }
}

/** Dev-only guard: logs the first element reaching past the viewport, on route change and resize. */
export function startOverflowGuard(getRoute: () => string): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined;

  const schedule = (delay: number) => {
    clearTimeout(timer);
    timer = setTimeout(() => checkOverflow(getRoute()), delay);
  };

  schedule(400);
  const onResize = () => schedule(250);
  window.addEventListener("resize", onResize);

  const observer = new MutationObserver((records) => {
    const opened = records.some((record) =>
      [...record.addedNodes].some(
        (node) => node instanceof Element && node.querySelector(POPUP_SELECTOR) !== null,
      ),
    );
    if (opened) schedule(700);
  });
  observer.observe(document.body, { childList: true, subtree: true });

  return () => {
    clearTimeout(timer);
    window.removeEventListener("resize", onResize);
    observer.disconnect();
  };
}
