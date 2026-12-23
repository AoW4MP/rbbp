const tooltipTouchLayout = window.matchMedia("(max-width: 800px), (hover: none)");
const tooltipHoverInput = window.matchMedia("(any-hover: hover)");

function closeTooltips() {
    clearTimeout(tooltipSettleTimer);
    cancelTooltipHover();
    pendingNestedTooltip = undefined;
    closeNestedTooltips();
    document.getElementById("hoverDiv")?.close();
    document.getElementById("hoverDiv2")?.close();
}

document.addEventListener("pointerdown", event => {
    cancelTooltipHover();
    if (tooltipTouchLayout.matches && !event.target.closest("dialog.tooltiptextnew")) closeTooltips();
});

document.addEventListener("keydown", event => {
    if (event.key === "Escape") closeTooltips();
});

function positionTouchTooltip(dialog) {
    const viewport = window.visualViewport;
    if (!viewport) return;
    dialog.style.left = `${viewport.offsetLeft}px`;
    dialog.style.width = `${viewport.width}px`;
    dialog.style.maxHeight = `${viewport.height * 0.45}px`;
    dialog.style.top = "auto";
    dialog.style.bottom = `${Math.max(0, window.innerHeight - viewport.offsetTop - viewport.height)}px`;
}

for (const event of ["resize", "scroll"]) {
    window.visualViewport?.addEventListener(event, () => {
        if (!tooltipTouchLayout.matches) return;
        document.querySelectorAll("dialog.tooltiptextnew[open]").forEach(positionTouchTooltip);
    });
}

const nestedTooltips = [];
const tooltipOrigins = new WeakMap();
const TOOLTIP_HOVER_DELAY = 150;
const TOOLTIP_OPEN_DELAY = 350;
let tooltipSettleTimer;
let tooltipHoverTimer;
let pendingTooltipHover;
let pendingNestedTooltip;

function cancelTooltipHover() {
    clearTimeout(tooltipHoverTimer);
    pendingTooltipHover = undefined;
}

function tooltipContentOverflows(dialog) {
    const body = dialog.querySelector(":scope > .tooltip-content");
    const topPadding = parseFloat(getComputedStyle(dialog).paddingTop);
    return body && body.offsetHeight > dialog.clientHeight - topPadding;
}

const tooltipSizeObserver = new ResizeObserver((entries) => {
    const dialogs = new Set(entries.map(({ target }) => target.closest("dialog.tooltiptextnew")));
    for (const dialog of dialogs) {
        if (dialog?.open) dialog.classList.toggle("tooltip-scrollable", tooltipContentOverflows(dialog));
    }
});

function closeNestedTooltips(from = 0) {
    while (nestedTooltips.length > from) {
        const dialog = nestedTooltips.pop();
        dialog.previousElementSibling?.classList.remove("tooltip-covered");
        tooltipSizeObserver.unobserve(dialog);
        tooltipSizeObserver.unobserve(dialog.firstElementChild);
        dialog.remove();
    }
}

function selectableTooltips() {
    return checkboxTooltip.checked || tooltipTouchLayout.matches;
}

function scheduleTooltipSettlement() {
    if (tooltipTouchLayout.matches) return;
    clearTimeout(tooltipSettleTimer);
    const origin = tooltipOrigins.get(nestedTooltips.at(-1));
    const insideAffinityTooltip = origin?.closest("#selectionsHolder[data-tooltip-container] .tooltiptextnew");
    tooltipSettleTimer = setTimeout(settleTooltipChain, insideAffinityTooltip ? 350 : TOOLTIP_HOVER_DELAY);
}

function settleTooltipChain() {
    const hovered = (element) => element?.isConnected && element.matches(":hover");
    while (nestedTooltips.length) {
        const dialog = nestedTooltips.at(-1);
        if (hovered(dialog) || hovered(tooltipOrigins.get(dialog))) break;
        closeNestedTooltips(nestedTooltips.length - 1);
    }
    for (const id of ["hoverDiv", "hoverDiv2"]) {
        const dialog = document.getElementById(id);
        const hasChild = nestedTooltips.some((child) => dialog.contains(tooltipOrigins.get(child)));
        if (dialog?.open && !hasChild && !hovered(dialog) && !hovered(tooltipOrigins.get(dialog))) {
            dialog.close();
        }
    }
}

function fillTooltip(dialog, content, origin) {
    tooltipOrigins.set(dialog, origin);
    let body = dialog.querySelector(":scope > .tooltip-content");
    if (!body) {
        body = document.createElement("div");
        body.className = "tooltip-content";
        dialog.replaceChildren(body);
        dialog.addEventListener("mouseleave", scheduleTooltipSettlement);
        tooltipSizeObserver.observe(dialog);
        tooltipSizeObserver.observe(body);
    }
    dialog.classList.remove("tooltip-scrollable");
    dialog.scrollTop = 0;
    body.innerHTML = content.innerHTML;
    if (origin?.dataset.key) {
        for (const link of dialog.querySelectorAll(".gameReference")) {
            if (link.dataset.key === origin.dataset.key) link.dataset.tooltipSkip = "true";
        }
    }
    if (selectableTooltips() || dialog.id === "hoverDiv") {
        HandleExtraTooltips(dialog);
    }
    if (tooltipTouchLayout.matches) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "tooltip-close";
        button.setAttribute("aria-label", getUserSettings()?.language?.toLowerCase() === "ru" ? "Закрыть подсказку" : "Close tooltip");
        button.textContent = "×";
        button.addEventListener("click", () => {
            const depth = nestedTooltips.indexOf(dialog);
            if (depth >= 0) closeNestedTooltips(depth);
            else closeTooltips();
        });
        body.prepend(button);
    }
}

function showTooltipDialog(dialog) {
    if (dialog.open) return;
    dialog.inert = true;
    dialog.show();
    dialog.inert = false;
}

function openNestedTooltip(parent, origin, content, event) {
    const depth = nestedTooltips.indexOf(parent) + 1;
    if (tooltipOrigins.get(nestedTooltips[depth]) === origin) return;
    closeNestedTooltips(depth);

    const dialog = document.createElement("dialog");
    dialog.className = "tooltiptextnew";
    // Later dialogs paint above the base windows when their bounds overlap.
    dialog.style.zIndex = 1001 + depth;
    dialog.style.pointerEvents = selectableTooltips() ? "auto" : "none";
    const container = parent.closest("[data-tooltip-container]");
    if (container) {
        dialog.style.position = "fixed";
        dialog.style.margin = "0";
    }
    if (container && parent === container) container.append(dialog);
    else parent.after(dialog);
    nestedTooltips.push(dialog);
    fillTooltip(dialog, content, origin);
    showTooltipDialog(dialog);
    if (tooltipTouchLayout.matches) {
        if (parent.matches(".tooltiptextnew")) parent.classList.add("tooltip-covered");
        positionTouchTooltip(dialog);
    } else placeTooltipBesideOrigin(dialog, origin, event);
}

function placeTooltipBesideOrigin(dialog, origin, event) {
    const anchor = origin.getBoundingClientRect();
    const box = dialog.getBoundingClientRect();
    const viewportHeight = window.innerHeight - 8;
    const choices = origin.closest("#selectionsHolder[data-tooltip-container]");
    if (choices) {
        const pointerX = event?.clientX ?? anchor.left;
        const pointerY = event?.clientY ?? anchor.top;
        const preview = origin.closest(".tooltiptextnew");
        let edge = anchor;
        dialog.style.boxSizing = "border-box";
        if (preview) {
            const links = [...preview.querySelectorAll('[data-tooltip-bound="true"]')];
            const bounds = links.flatMap((link) => [...link.getClientRects()]);
            const left = Math.min(anchor.left, ...bounds.map((rect) => rect.left));
            const rightEdge = Math.max(anchor.right, ...bounds.map((rect) => rect.right));
            const spaceRight = window.innerWidth - rightEdge - 10;
            const spaceLeft = left - 10;
            const right = spaceRight >= box.width || spaceRight >= spaceLeft;
            const space = right ? spaceRight : spaceLeft;
            if (space >= 300) {
                dialog.style.maxWidth = `${Math.min(space, box.width)}px`;
                dialog.style.maxHeight = `${viewportHeight - 8}px`;
                const width = dialog.getBoundingClientRect().width;
                clampToViewport(dialog, right ? rightEdge + 2 : left - width - 2, pointerY - 12);
                return;
            }
            const parent = preview.getBoundingClientRect();
            if (Math.max(parent.top, viewportHeight - parent.bottom) > 110) edge = parent;
        }
        // Anchor to the hovered row or link so the pointer can reach the card across a small gap.
        const spaceBelow = viewportHeight - edge.bottom - 2;
        const spaceAbove = edge.top - 10;
        const below = spaceBelow >= box.height || spaceBelow >= spaceAbove;
        dialog.style.maxHeight = `${Math.max(40, below ? spaceBelow : spaceAbove)}px`;
        if (tooltipContentOverflows(dialog)) dialog.classList.add("wide");
        const height = dialog.getBoundingClientRect().height;
        const top = below ? edge.bottom + 2 : edge.top - height - 2;
        clampToViewport(dialog, pointerX - 10, top);
        return;
    }
    if (anchor.bottom + box.height + 3 <= viewportHeight || anchor.top - box.height - 3 >= 8) {
        const top = anchor.bottom + box.height + 3 <= viewportHeight ? anchor.bottom + 3 : anchor.top - box.height - 3;
        clampToViewport(dialog, anchor.left, top);
        return;
    }
    const right = anchor.right + box.width + 3 <= window.innerWidth - 8;
    clampToViewport(dialog, right ? anchor.right + 3 : anchor.left - box.width - 3, anchor.top);
}

function addTooltipListeners(tooltip, content, secondary, hoverOnly = false, focusPreview = false, { dynamic = false, openOnClick = false } = {}) {
    if (!content) return;
    let span = typeof content === "function" ? undefined : content;
    const getContent = () => {
        if (dynamic && typeof content === "function") return content();
        if (span === undefined) span = content() ?? null;
        return span;
    };

    function open(event, hoverRequest) {
        if (!hoverRequest) cancelTooltipHover();
        const stillTriggered = () => tooltip.isConnected
            && (!hoverRequest || (pendingTooltipHover === hoverRequest && tooltip.matches(":hover")))
            && (event.type !== "focus" || tooltip.matches(":focus-visible"));
        const parent = tooltip.closest("dialog.tooltiptextnew, [data-tooltip-container]");
        if (parent?.open && (parent.hasAttribute("data-tooltip-container") || selectableTooltips())) {
            const nestedContent = getContent();
            if (nestedContent instanceof Promise) {
                const request = {};
                pendingNestedTooltip = request;
                nestedContent.then((result) => {
                    if (result && pendingNestedTooltip === request && parent.open && stillTriggered()) {
                        openNestedTooltip(parent, tooltip, result, event);
                    }
                });
            } else if (nestedContent) {
                pendingNestedTooltip = undefined;
                openNestedTooltip(parent, tooltip, nestedContent, event);
            }
            return;
        }
        const dialog = document.getElementById(secondary != undefined ? "hoverDiv2" : "hoverDiv");
        if (!dynamic && dialog.open && tooltipOrigins.get(dialog) === tooltip) return;
        const render = (shownContent) => {
            if (!shownContent || !stillTriggered()) return;
            TurnOnTooltip(shownContent, secondary, tooltip);
            showTooltipDialog(dialog);
            updateHoverDivPosition(event, secondary, tooltip);
        };
        const shownContent = getContent();
        if (shownContent instanceof Promise) shownContent.then(render);
        else render(shownContent);
    }

    tooltip.addEventListener("pointerenter", (event) => {
        if (tooltipTouchLayout.matches && !(hoverOnly && event.pointerType === "mouse" && tooltipHoverInput.matches)) return;
        cancelTooltipHover();
        const request = { origin: tooltip };
        pendingTooltipHover = request;
        tooltipHoverTimer = setTimeout(() => {
            if (pendingTooltipHover === request && tooltip.isConnected && tooltip.matches(":hover")) open(event, request);
        }, TOOLTIP_OPEN_DELAY);
    });
    tooltip.addEventListener("pointerleave", () => {
        if (pendingTooltipHover?.origin === tooltip) cancelTooltipHover();
    });
    tooltip.addEventListener("click", (event) => {
        if (hoverOnly || (!openOnClick && !tooltipTouchLayout.matches) || tooltip.closest("a[href]")) return;
        open(event);
    });
    tooltip.addEventListener("mouseleave", () => TurnOffTooltip(secondary, tooltip));
    if (focusPreview) {
        tooltip.addEventListener("focus", (event) => {
            if (tooltip.matches(":focus-visible")) open(event);
        });
        tooltip.addEventListener("blur", scheduleTooltipSettlement);
    }
}

function TurnOnTooltip(span, secondary, origin) {
    if (!span) return;
    closeNestedTooltips();
    const dialog = document.getElementById(secondary != undefined ? "hoverDiv2" : "hoverDiv");
    fillTooltip(dialog, span, origin);
}

function TurnOffTooltip(secondary, origin) {
    const dialog = document.getElementById(secondary != undefined ? "hoverDiv2" : "hoverDiv");
    if (!origin) {
        closeNestedTooltips();
        dialog.close();
    } else if (selectableTooltips()) scheduleTooltipSettlement();
    else dialog.close();
}

function getNormalizedPosition(event) {
    const screenWidth = window.innerWidth;
    const screenHeight = window.innerHeight;

    // event.clientX and event.clientY give the position of the mouse
    const xPosition = event.clientX;
    const yPosition = event.clientY;

    // Normalize to a range of 0 to 1
    const normalizedX = xPosition / screenWidth;
    const normalizedY = yPosition / screenHeight;

    return {
        x: normalizedX,
        y: normalizedY
    };
}
function updateHoverDivPosition(event, secondary, origin = event.currentTarget) {
    const settings = getUserSettings();

    let hoverDiv = secondary != undefined
        ? document.getElementById("hoverDiv2")
        : document.getElementById("hoverDiv");

    if (settings.tooltipselectable) {
        hoverDiv.setAttribute("Style", "pointer-events: all;");
    } else {
        hoverDiv.setAttribute("Style", "pointer-events: none;");
    }

    if (tooltipTouchLayout.matches) {
        hoverDiv.style.pointerEvents = "auto";
        positionTouchTooltip(hoverDiv);
        return;
    }

    var selectionsHolder = document.querySelector("#selectionsHolder > .selections") ?? document.getElementById("selectionsHolder");
    if (selectionsHolder && event.target.closest && event.target.closest("#selectionsHolder")) {
        var holderRect = selectionsHolder.getBoundingClientRect();
        var dialogRect = hoverDiv.getBoundingClientRect();

        var desiredLeft = (holderRect.right + 20 + dialogRect.width < window.innerWidth)
            ? holderRect.right + 20
            : holderRect.left - dialogRect.width - 20;

        clampToViewport(hoverDiv, desiredLeft, event.clientY - 50 );
        return;
    }

    if (settings.tooltipselectable && origin) {
        placeTooltipBesideOrigin(hoverDiv, origin);
        return;
    }

    var offset = secondary != undefined ? -5 : 10;
    clampToViewport(hoverDiv, event.clientX + offset, event.clientY + offset);
}
function getNormalizedHeight(element) {
    const elementWidth = element.getBoundingClientRect().height;
    const viewportWidth = window.innerHeight;
    return elementWidth / viewportWidth;
}

function getNormalizedWidth(element) {
    const elementWidth = element.getBoundingClientRect().width;
    const viewportWidth = window.innerWidth;
    return elementWidth / viewportWidth;
}

function clampToViewport(el, viewportLeft, viewportTop, margin = 8) {
    const rect = el.getBoundingClientRect(); // just need width/height
    const maxLeft = window.innerWidth - rect.width - margin;
    const maxTop = window.innerHeight - rect.height - margin;

    const clampedLeft = Math.min(Math.max(viewportLeft, margin), Math.max(maxLeft, margin));
    const clampedTop = Math.min(Math.max(viewportTop, margin), Math.max(maxTop, margin));

    const fixed = el.style.position === "fixed";
    el.style.left = (clampedLeft + (fixed ? 0 : window.pageXOffset)) + "px";
    el.style.top = (clampedTop + (fixed ? 0 : window.pageYOffset)) + "px";
}
