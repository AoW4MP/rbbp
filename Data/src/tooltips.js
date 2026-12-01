const tooltipTouchLayout = window.matchMedia("(max-width: 800px), (hover: none)");

function closeTooltips() {
    clearTimeout(tooltipSettleTimer);
    clearTimeout(tooltipSwitchTimer);
    closeNestedTooltips();
    document.getElementById("hoverDiv")?.close();
    document.getElementById("hoverDiv2")?.close();
}

document.addEventListener("pointerdown", event => {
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
    dialog.style.top = `${viewport.offsetTop + viewport.height - dialog.offsetHeight}px`;
}

for (const event of ["resize", "scroll"]) {
    window.visualViewport?.addEventListener(event, () => {
        if (!tooltipTouchLayout.matches) return;
        document.querySelectorAll("dialog.tooltiptextnew[open]").forEach(positionTouchTooltip);
    });
}

const nestedTooltips = [];
const tooltipOrigins = new WeakMap();
const initializedTooltipDialogs = new WeakSet();
const TOOLTIP_HOVER_DELAY = 150;
let tooltipSettleTimer;
let tooltipSwitchTimer;

function closeNestedTooltips(from = 0) {
    while (nestedTooltips.length > from) {
        const dialog = nestedTooltips.pop();
        dialog.previousElementSibling?.classList.remove("tooltip-covered");
        dialog.remove();
    }
}

function selectableTooltips() {
    return checkboxTooltip.checked || tooltipTouchLayout.matches;
}

function scheduleTooltipSettlement() {
    if (tooltipTouchLayout.matches) return;
    clearTimeout(tooltipSettleTimer);
    tooltipSettleTimer = setTimeout(settleTooltipChain, TOOLTIP_HOVER_DELAY);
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
    dialog.innerHTML = content.innerHTML;
    if (!initializedTooltipDialogs.has(dialog)) {
        dialog.addEventListener("mouseleave", scheduleTooltipSettlement);
        initializedTooltipDialogs.add(dialog);
    }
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
        dialog.prepend(button);
    }
}

function showTooltipDialog(dialog) {
    if (dialog.open) return;
    dialog.inert = true;
    dialog.show();
    dialog.inert = false;
}

function openNestedTooltip(parent, origin, content) {
    const depth = nestedTooltips.indexOf(parent) + 1;
    if (tooltipOrigins.get(nestedTooltips[depth]) === origin) return;
    closeNestedTooltips(depth);

    const dialog = document.createElement("dialog");
    dialog.className = "tooltiptextnew";
    // Later dialogs paint above the base windows when their bounds overlap.
    dialog.style.zIndex = 1001 + depth;
    dialog.style.pointerEvents = "auto";
    parent.after(dialog);
    nestedTooltips.push(dialog);
    fillTooltip(dialog, content, origin);
    showTooltipDialog(dialog);
    if (tooltipTouchLayout.matches) {
        parent.classList.add("tooltip-covered");
        positionTouchTooltip(dialog);
    } else placeTooltipBesideOrigin(dialog, origin);
}

function placeTooltipBesideOrigin(dialog, origin) {
    const anchor = origin.getBoundingClientRect();
    const box = dialog.getBoundingClientRect();
    const viewportHeight = window.innerHeight - 8;
    if (anchor.bottom + box.height + 3 <= viewportHeight || anchor.top - box.height - 3 >= 8) {
        const top = anchor.bottom + box.height + 3 <= viewportHeight ? anchor.bottom + 3 : anchor.top - box.height - 3;
        clampToViewport(dialog, anchor.left, top);
        return;
    }
    const right = anchor.right + box.width + 3 <= window.innerWidth - 8;
    clampToViewport(dialog, right ? anchor.right + 3 : anchor.left - box.width - 3, anchor.top);
}

function addTooltipListeners(tooltip, content, secondary) {
    if (!content) return;
    let span = typeof content === "function" ? undefined : content;
    const getContent = () => {
        if (span === undefined) span = content() ?? null;
        return span;
    };

    function open(event) {
        clearTimeout(tooltipSwitchTimer);
        const parent = tooltip.closest("dialog.tooltiptextnew");
        if (parent?.open && selectableTooltips()) {
            const nestedContent = getContent();
            if (nestedContent) openNestedTooltip(parent, tooltip, nestedContent);
            return;
        }
        const dialog = document.getElementById(secondary != undefined ? "hoverDiv2" : "hoverDiv");
        if (dialog.open && tooltipOrigins.get(dialog) === tooltip) return;
        const show = () => {
            const shownContent = getContent();
            if (!shownContent) return;
            TurnOnTooltip(shownContent, secondary, tooltip);
            showTooltipDialog(dialog);
            updateHoverDivPosition(event, secondary, tooltip);
        };

        if (checkboxTooltip.checked && !tooltipTouchLayout.matches
            && document.querySelector("#hoverDiv[open], #hoverDiv2[open]")) {
            // The pointer can cross a neighboring trigger in the gap before it reaches the active dialog.
            tooltipSwitchTimer = setTimeout(() => {
                if (tooltip.isConnected && tooltip.matches(":hover")) show();
            }, TOOLTIP_HOVER_DELAY);
            return;
        }
        show();
    }

    tooltip.addEventListener("mouseenter", (event) => {
        if (!tooltipTouchLayout.matches) open(event);
    });
    tooltip.addEventListener("click", (event) => {
        if (!tooltipTouchLayout.matches || tooltip.closest("a[href]")) return;
        open(event);
    });
    tooltip.addEventListener("mouseleave", () => TurnOffTooltip(secondary, tooltip));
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

    el.style.left = (clampedLeft + window.pageXOffset) + "px";
    el.style.top = (clampedTop + window.pageYOffset) + "px";
}
