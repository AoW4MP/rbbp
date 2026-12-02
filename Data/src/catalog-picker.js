const catalogSelectPickers = new WeakMap();

function initializeCatalogPicker(picker) {
    const summary = picker.querySelector("summary");
    const panel = picker.querySelector(".catalog-picker-options");
    const close = () => {
        picker.open = false;
        summary.focus();
    };

    function placePanel() {
        if (!picker.open) return;
        panel.style.insetInlineStart = "";
        panel.style.insetInlineEnd = "auto";
        const { left, width } = panel.getBoundingClientRect();
        const maxLeft = document.documentElement.clientWidth - width - 8;
        panel.style.insetInlineStart = `${Math.max(8, Math.min(left, maxLeft)) - picker.getBoundingClientRect().left}px`;
    }

    picker.addEventListener("toggle", placePanel);
    window.addEventListener("resize", placePanel);
    document.addEventListener("pointerdown", (event) => {
        if (picker.open && !picker.contains(event.target)) picker.open = false;
    });
    picker.addEventListener("focusout", (event) => {
        if (event.relatedTarget && !picker.contains(event.relatedTarget)) picker.open = false;
    });
    picker.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && picker.open) {
            event.preventDefault();
            close();
        } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            picker.open = true;
            placePanel();
            const options = [...panel.querySelectorAll("button:enabled")];
            if (!options.length) return;
            const index = options.indexOf(document.activeElement);
            const step = event.key === "ArrowDown" ? 1 : -1;
            const next = index < 0 && step === -1 ? options.length - 1 : (index + step + options.length) % options.length;
            options[next].focus();
        }
    });
    return close;
}

function buildCatalogSelect(select, { iconFor, optionKey = "catalogOption", separateGroups = false } = {}) {
    let picker = select.nextElementSibling;
    if (!picker?.matches(".catalog-picker")) {
        picker = document.createElement("details");
        picker.className = "catalog-picker";
        const summary = document.createElement("summary");
        summary.className = "catalog-control";
        const selection = document.createElement("span");
        selection.id = `${select.id}-selection`;
        summary.setAttribute("aria-labelledby", `${select.labels[0].id} ${selection.id}`);
        summary.append(selection);
        const panel = document.createElement("div");
        panel.className = "catalog-picker-options";
        picker.append(summary, panel);
        select.after(picker);
    }
    const summary = picker.querySelector("summary");
    const selection = summary.firstElementChild;
    const panel = picker.querySelector(".catalog-picker-options");
    const close = initializeCatalogPicker(picker);
    const buttons = new Map();

    function addOption(option) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "catalog-control";
        button.dataset[optionKey] = option.value;
        const content = document.createElement("span");
        content.className = "catalog-option-label";
        const file = iconFor?.(option.value);
        if (file) {
            const icon = document.createElement("img");
            icon.src = "/rbbp/Icons/" + file;
            icon.alt = "";
            icon.width = icon.height = 24;
            content.append(icon);
        }
        const text = document.createElement("span");
        text.className = "catalog-option-text";
        text.textContent = option.textContent;
        content.append(text);
        button.append(content);
        button.addEventListener("click", () => {
            select.value = option.value;
            close();
            select.dispatchEvent(new Event("change", { bubbles: true }));
        });
        buttons.set(option, button);
        panel.append(button);
    }

    for (const option of select.children) {
        if (option.tagName === "OPTGROUP") {
            const heading = document.createElement("strong");
            heading.textContent = option.label;
            panel.append(heading);
            for (const child of option.children) addOption(child);
            if (separateGroups && option.nextElementSibling?.tagName === "OPTION") panel.append(document.createElement("hr"));
        } else {
            addOption(option);
        }
    }

    select.hidden = true;
    for (const label of select.labels) {
        label.addEventListener("click", (event) => {
            event.preventDefault();
            summary.focus();
            picker.open = true;
        });
    }
    catalogSelectPickers.set(select, { buttons, selection });
    select.addEventListener("change", () => syncCatalogSelect(select));
    syncCatalogSelect(select);
}

function syncCatalogSelect(select) {
    const picker = catalogSelectPickers.get(select);
    if (!picker) return;
    for (const [option, button] of picker.buttons) {
        button.disabled = option.disabled || (option.parentElement.tagName === "OPTGROUP" && option.parentElement.disabled);
        button.setAttribute("aria-pressed", String(option.selected));
        if (option.selected && picker.selection.dataset.selected !== option.value) {
            picker.selection.replaceChildren(button.firstElementChild.cloneNode(true));
            picker.selection.dataset.selected = option.value;
        }
    }
}
