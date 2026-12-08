import eventBus from "@/core/eventBus";
import { BaseNoteStatusService } from "@/core/noteStatusService";
import settingsService from "@/core/settingsService";
import { getAllFrontmatterKeys } from "@/core/statusKeyHelpers";
import { NoteStatus } from "@/types/noteStatus";
import { PluginSettings } from "@/types/pluginSettings";
import { resolveLucideIconName } from "@/utils/iconUtils";
import { resolveStatusColor } from "@/utils/statusColor";
import { Plugin, WorkspaceLeaf, setIcon } from "obsidian";
import { StatusesInfoPopup } from "../popups/statusesInfoPopupIntegration";

const BASES_VIEW_TYPE = "bases";

/** Settings that change which values are styled or how they look. */
const RELEVANT_SETTINGS: ReadonlySet<keyof PluginSettings> = new Set([
	"showStatusPillsInBasesCards",
	"showStatusPillsInBasesTable",
	"basesStatusPropertyLabels",
	"basesCardStatusOverflow",
	"tagPrefix",
	"statusFrontmatterMappings",
	"templates",
	"enabledTemplates",
	"useCustomStatusesOnly",
	"customStatuses",
]);

/**
 * Value elements Bases renders for a list or text property, inside an element
 * with `data-property`: read-only lists (cards view) and editable pills (table
 * view). The list view does not mark its properties, so it is not styled.
 */
const LIST_VALUE_SELECTOR = ".value-list-element";
/** Bases renders values that look like a URI, such as `template:status`, as links. */
const LIST_VALUE_LINK_SELECTOR = ":scope > a";
const PILL_VALUE_SELECTOR = ".multi-select-pill";
const PILL_TEXT_SELECTOR = ".multi-select-pill-content";
/** Read-only text values (cards view) when statuses are stored as a string. */
const TEXT_VALUE_SELECTOR = '.bases-rendered-value[data-property-type="text"]';

const PILL_CLASS = "note-status-bases-pill";
const ICON_CLASS = "note-status-bases-pill__icon";
const TEXT_CLASS = "note-status-bases-pill__text";
const COLOR_VAR = "--note-status-pill-color";
const STYLED_VALUE_ATTR = "noteStatusPill";

/** Property label of each card. The table header is not marked with its property. */
const CARD_LABEL_SELECTOR = ":scope > .bases-cards-label";
const PROPERTY_ATTR = "data-property";
const NOTE_PROPERTY_PREFIX = "note.";
/** Original label of a relabeled card property, to restore it. */
const ORIGINAL_LABEL_ATTR = "noteStatusOriginalLabel";

/**
 * Card properties have a fixed height of one line, so the status values that
 * do not fit are grouped or made scrollable, as configured.
 */
const CARD_PROPERTY_CLASS = "bases-cards-property";
/** A table cell. Its pills are Obsidian's editable pills. */
const TABLE_CELL_CLASS = "bases-td";
const VALUE_LIST_SELECTOR = ".value-list-container";
const OVERFLOW_CLASS_PREFIX = "note-status-bases-overflow--";
const MORE_CLASS = "note-status-bases-more";
/** Hides a grouped value. A class, so hiding it does not wake the observer. */
const GROUPED_VALUE_CLASS = "note-status-bases-grouped";
const CARD_LINE_SELECTOR = ".bases-cards-line";
/** Marks a scrollable line that has more values past its visible end. */
const HAS_MORE_CLASS = "note-status-bases-has-more";

/**
 * Styles the status property values shown in Bases views (Obsidian 1.9+) with
 * the color and icon of each status, and shows the label configured for each
 * status frontmatter key instead of the key on cards.
 *
 * Bases has no API to decorate its built-in views, so this works on the values
 * it already renders: the user decides with Bases' own property picker whether
 * a view shows the status property, and the status is resolved from the value
 * text, the same identifier stored in the frontmatter.
 */
export class BasesIntegration {
	private plugin: Plugin;
	private observers = new Map<HTMLElement, MutationObserver>();
	private pendingFrames = new Map<HTMLElement, number>();
	/** Lines that already listen to scroll and wheel events. */
	private scrollingLines = new WeakSet<HTMLElement>();
	/** Closes the listeners of the popup opened from a card counter. */
	private popupListeners: AbortController | null = null;

	private readonly SETTINGS_SUBSCRIPTION_ID = "bases-integration-settings";

	constructor(plugin: Plugin) {
		this.plugin = plugin;
	}

	async integrate(): Promise<void> {
		this.plugin.app.workspace.onLayoutReady(() => this.observeBasesViews());
		this.plugin.registerEvent(
			this.plugin.app.workspace.on("layout-change", () =>
				this.observeBasesViews(),
			),
		);
		this.plugin.registerEvent(
			this.plugin.app.workspace.on("active-leaf-change", () =>
				this.closeStatusesPopup(),
			),
		);

		eventBus.subscribe(
			"plugin-settings-changed",
			({ key }) => {
				if (RELEVANT_SETTINGS.has(key)) {
					this.refresh();
				}
			},
			this.SETTINGS_SUBSCRIPTION_ID,
		);
	}

	destroy(): void {
		eventBus.unsubscribe(
			"plugin-settings-changed",
			this.SETTINGS_SUBSCRIPTION_ID,
		);
		this.disconnectAll();
		this.getBasesContainers().forEach((container) =>
			this.clearContainer(container),
		);
	}

	/** Re-applies the styling to every open Bases view. */
	private refresh(): void {
		this.disconnectAll();
		this.getBasesContainers().forEach((container) =>
			this.clearContainer(container),
		);
		this.observeBasesViews();
	}

	private getBasesContainers(): HTMLElement[] {
		return this.plugin.app.workspace
			.getLeavesOfType(BASES_VIEW_TYPE)
			.map((leaf: WorkspaceLeaf) => leaf.view.containerEl);
	}

	/**
	 * Observes the Bases views that are not observed yet. Bases renders its
	 * rows lazily and re-renders values when the data changes, so each view is
	 * observed for as long as it is open.
	 */
	private observeBasesViews(): void {
		const { showStatusPillsInBasesCards, showStatusPillsInBasesTable } =
			settingsService.settings;
		if (
			!showStatusPillsInBasesCards &&
			!showStatusPillsInBasesTable &&
			!this.hasPropertyLabels()
		) {
			return;
		}

		const containers = this.getBasesContainers();
		this.observers.forEach((observer, container) => {
			if (!containers.includes(container)) {
				this.disconnect(container);
			}
		});

		containers.forEach((container) => {
			if (this.observers.has(container)) {
				return;
			}
			const observer = new MutationObserver(() =>
				this.scheduleProcessing(container),
			);
			observer.observe(container, {
				childList: true,
				subtree: true,
				characterData: true,
				// Bases sizes and places the cards with inline styles: regroup
				// the values when a card changes size.
				attributes: true,
				attributeFilter: ["style"],
			});
			this.observers.set(container, observer);
			this.scheduleProcessing(container);
		});
	}

	/** Batches the mutations of a frame into one pass over the view. */
	private scheduleProcessing(container: HTMLElement): void {
		if (this.pendingFrames.has(container)) {
			return;
		}
		const win = container.win;
		const frame = win.requestAnimationFrame(() => {
			this.pendingFrames.delete(container);
			this.processContainer(container);
		});
		this.pendingFrames.set(container, frame);
	}

	private processContainer(container: HTMLElement): void {
		const propertySelector = getAllFrontmatterKeys()
			.map((key) => `[data-property="note.${CSS.escape(key)}"]`)
			.join(", ");
		if (!propertySelector) {
			return;
		}

		const { showStatusPillsInBasesCards, showStatusPillsInBasesTable } =
			settingsService.settings;

		container
			.querySelectorAll<HTMLElement>(propertySelector)
			.forEach((property) => {
				this.relabelProperty(property);
				if (
					property.hasClass(TABLE_CELL_CLASS) &&
					showStatusPillsInBasesTable
				) {
					this.styleTablePills(property);
				} else if (
					property.hasClass(CARD_PROPERTY_CLASS) &&
					showStatusPillsInBasesCards
				) {
					this.styleCardValues(property);
				}
			});
	}

	/** Table cells: Obsidian's editable pills. */
	private styleTablePills(cell: HTMLElement): void {
		cell.querySelectorAll<HTMLElement>(PILL_VALUE_SELECTOR).forEach(
			(pill) => {
				const text =
					pill.querySelector<HTMLElement>(PILL_TEXT_SELECTOR);
				if (text) {
					this.styleValue(pill, text);
				}
			},
		);
	}

	/** Card properties: read-only list or text values on one line. */
	private styleCardValues(property: HTMLElement): void {
		this.applyCardOverflow(property);
		property
			.querySelectorAll<HTMLElement>(LIST_VALUE_SELECTOR)
			.forEach((element) =>
				this.styleValue(
					element,
					element.querySelector<HTMLElement>(
						LIST_VALUE_LINK_SELECTOR,
					) ?? element,
				),
			);
		const textValue =
			property.querySelector<HTMLElement>(TEXT_VALUE_SELECTOR);
		if (textValue) {
			this.styleTextValue(textValue);
		}
	}

	private getPropertyLabel(key: string): string {
		return (
			settingsService.settings.basesStatusPropertyLabels?.[key]?.trim() ??
			""
		);
	}

	private hasPropertyLabels(): boolean {
		return getAllFrontmatterKeys().some((key) =>
			Boolean(this.getPropertyLabel(key)),
		);
	}

	/**
	 * Shows the label configured for the property's frontmatter key instead of
	 * the key on a card. A label the user set in the base (a display name)
	 * differs from the key and is kept as it is.
	 */
	private relabelProperty(property: HTMLElement): void {
		const labelEl =
			property.querySelector<HTMLElement>(CARD_LABEL_SELECTOR);
		const key = property
			.getAttribute(PROPERTY_ATTR)
			?.slice(NOTE_PROPERTY_PREFIX.length);
		if (!labelEl || !key || labelEl.textContent !== key) {
			return;
		}
		const label = this.getPropertyLabel(key);
		if (!label) {
			return;
		}
		labelEl.dataset[ORIGINAL_LABEL_ATTR] = key;
		labelEl.setText(label);
	}

	/**
	 * Groups or scrolls the status values of a card that do not fit in its
	 * one-line property. Grouping keeps the first value and replaces the rest
	 * with a "+N" counter that shows every status on hover, like the file
	 * explorer.
	 */
	private applyCardOverflow(property: HTMLElement): void {
		if (!property.hasClass(CARD_PROPERTY_CLASS)) {
			return;
		}
		const mode = settingsService.settings.basesCardStatusOverflow;
		const modeClass = `${OVERFLOW_CLASS_PREFIX}${mode}`;
		if (!property.hasClass(modeClass)) {
			this.clearCardOverflow(property);
			property.addClass(modeClass);
		}
		const line = property.querySelector<HTMLElement>(CARD_LINE_SELECTOR);
		if (!line) {
			return;
		}
		if (mode !== "group") {
			this.setUpScrolling(line, mode);
			return;
		}

		const list = property.querySelector<HTMLElement>(VALUE_LIST_SELECTOR);
		if (list) {
			this.groupValues(property, line, list);
		}
	}

	/**
	 * The line is too short for a visible scrollbar, so it is hidden: a fade
	 * shows that there are more values, and the mouse wheel scrolls the line
	 * horizontally until its end, then the cards as usual.
	 */
	private setUpScrolling(line: HTMLElement, mode: "scroll" | "wrap"): void {
		const updateHint = () =>
			line.toggleClass(HAS_MORE_CLASS, this.hasMoreToScroll(line, mode));
		updateHint();
		if (this.scrollingLines.has(line)) {
			return;
		}
		this.scrollingLines.add(line);
		line.addEventListener("scroll", updateHint, { passive: true });
		if (mode === "scroll") {
			line.addEventListener("wheel", (event) => {
				if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) {
					return;
				}
				const maxScroll = line.scrollWidth - line.clientWidth;
				const canScroll =
					event.deltaY > 0
						? line.scrollLeft < maxScroll - 1
						: line.scrollLeft > 0;
				if (!canScroll) {
					return;
				}
				event.preventDefault();
				line.scrollLeft += event.deltaY;
			});
		}
	}

	private hasMoreToScroll(
		line: HTMLElement,
		mode: "scroll" | "wrap",
	): boolean {
		return mode === "scroll"
			? line.scrollLeft + line.clientWidth < line.scrollWidth - 1
			: line.scrollTop + line.clientHeight < line.scrollHeight - 1;
	}

	/**
	 * Shows the values that fit in the line and groups the rest in a "+N"
	 * counter. Only the counter text is a DOM change that the observer sees, and
	 * it only changes when the count does, so a pass that finds nothing new
	 * changes nothing.
	 */
	private groupValues(
		property: HTMLElement,
		line: HTMLElement,
		list: HTMLElement,
	): void {
		const values = Array.from(
			list.querySelectorAll<HTMLElement>(
				`:scope > ${LIST_VALUE_SELECTOR}`,
			),
		);
		let counter = list.querySelector<HTMLElement>(
			`:scope > .${MORE_CLASS}`,
		);
		if (values.length <= 1) {
			counter?.remove();
			values.forEach((value) => value.removeClass(GROUPED_VALUE_CLASS));
			return;
		}
		if (!counter) {
			counter = list.createSpan({ cls: MORE_CLASS });
			const counterEl = counter;
			counterEl.addEventListener("mouseenter", () =>
				this.openStatusesPopup(property, list, counterEl),
			);
			counterEl.addEventListener("mouseleave", () =>
				this.closeStatusesPopup(),
			);
		}

		values.forEach((value) => value.removeClass(GROUPED_VALUE_CLASS));
		counter.addClass(GROUPED_VALUE_CLASS);
		const overflows = () => line.scrollWidth > line.clientWidth;
		let hidden = 0;
		if (overflows()) {
			counter.removeClass(GROUPED_VALUE_CLASS);
			while (overflows() && hidden < values.length - 1) {
				hidden += 1;
				values[values.length - hidden]?.addClass(GROUPED_VALUE_CLASS);
			}
		}

		const text = hidden > 0 ? `+${hidden}` : "";
		if (counter.textContent !== text) {
			counter.setText(text);
		}
	}

	private openStatusesPopup(
		property: HTMLElement,
		list: HTMLElement,
		counter: HTMLElement,
	): void {
		const key = property
			.getAttribute(PROPERTY_ATTR)
			?.slice(NOTE_PROPERTY_PREFIX.length);
		if (!key) {
			return;
		}
		const statuses = Array.from(
			list.querySelectorAll<HTMLElement>(
				`:scope > ${LIST_VALUE_SELECTOR}`,
			),
		)
			.map((element) => element.dataset[STYLED_VALUE_ATTR])
			.filter((identifier): identifier is string => Boolean(identifier))
			.map((identifier) =>
				BaseNoteStatusService.resolveStatusFromIdentifier(identifier),
			)
			.filter((status): status is NoteStatus => Boolean(status));

		StatusesInfoPopup.open({
			statuses: { [key]: statuses },
			defaultTagName: settingsService.settings.tagPrefix,
		});

		// Clicking the card opens the note and hides the view, so the counter
		// never receives mouseleave: also close on any click or scroll.
		this.popupListeners?.abort();
		this.popupListeners = new AbortController();
		const options = {
			capture: true,
			passive: true,
			signal: this.popupListeners.signal,
		};
		const close = () => this.closeStatusesPopup();
		counter.win.addEventListener("pointerdown", close, options);
		counter.win.addEventListener("wheel", close, options);
	}

	/** Closes the popup only if a card counter opened it. */
	private closeStatusesPopup(): void {
		if (!this.popupListeners) {
			return;
		}
		this.popupListeners.abort();
		this.popupListeners = null;
		StatusesInfoPopup.close();
	}

	private clearCardOverflow(property: HTMLElement): void {
		Array.from(property.classList)
			.filter((cls) => cls.startsWith(OVERFLOW_CLASS_PREFIX))
			.forEach((cls) => property.removeClass(cls));
		property
			.querySelectorAll(`.${MORE_CLASS}`)
			.forEach((counter) => counter.remove());
		property
			.querySelectorAll(`.${GROUPED_VALUE_CLASS}`)
			.forEach((value) => value.removeClass(GROUPED_VALUE_CLASS));
		property
			.querySelectorAll(`.${HAS_MORE_CLASS}`)
			.forEach((line) => line.removeClass(HAS_MORE_CLASS));
	}

	/**
	 * Styles one value. `textEl` holds the status identifier; the icon is
	 * inserted before it, inside `pillEl`.
	 */
	private styleValue(pillEl: HTMLElement, textEl: HTMLElement): void {
		const identifier = this.readIdentifier(pillEl, textEl);
		if (this.isStyled(pillEl, identifier)) {
			return;
		}

		this.clearValue(pillEl);
		const status = identifier
			? BaseNoteStatusService.resolveStatusFromIdentifier(identifier)
			: undefined;
		if (!identifier || !status) {
			return;
		}

		this.applyPill(pillEl, status, identifier);
		pillEl.insertBefore(
			this.createIcon(status),
			textEl === pillEl ? pillEl.firstChild : textEl,
		);
	}

	/**
	 * A text value is a plain text node inside the line: wrap it so it can be
	 * styled as a pill without styling the whole line.
	 */
	private styleTextValue(lineEl: HTMLElement): void {
		const existing = lineEl.querySelector<HTMLElement>(`.${PILL_CLASS}`);
		if (existing) {
			this.styleValue(
				existing,
				existing.querySelector<HTMLElement>(`.${TEXT_CLASS}`) ??
					existing,
			);
			return;
		}

		if (lineEl.children.length > 0) {
			return;
		}
		const identifier = lineEl.textContent?.trim();
		const status = identifier
			? BaseNoteStatusService.resolveStatusFromIdentifier(identifier)
			: undefined;
		if (!identifier || !status) {
			return;
		}

		const pill = lineEl.ownerDocument.createElement("span");
		const text = pill.createSpan({ cls: TEXT_CLASS, text: identifier });
		lineEl.empty();
		lineEl.appendChild(pill);
		this.applyPill(pill, status, identifier);
		pill.insertBefore(this.createIcon(status), text);
	}

	private readIdentifier(
		pillEl: HTMLElement,
		textEl: HTMLElement,
	): string | undefined {
		if (textEl !== pillEl) {
			return textEl.textContent?.trim() || undefined;
		}
		// The icon lives inside the element itself: read only the text nodes.
		const text = Array.from(pillEl.childNodes)
			.filter((node) => node.nodeType === Node.TEXT_NODE)
			.map((node) => node.textContent ?? "")
			.join("")
			.trim();
		return text || undefined;
	}

	private isStyled(pillEl: HTMLElement, identifier?: string): boolean {
		return (
			pillEl.dataset[STYLED_VALUE_ATTR] === identifier &&
			pillEl.querySelector(`:scope > .${ICON_CLASS}`) !== null
		);
	}

	private applyPill(
		pillEl: HTMLElement,
		status: NoteStatus,
		identifier: string,
	): void {
		pillEl.addClass(PILL_CLASS);
		pillEl.dataset[STYLED_VALUE_ATTR] = identifier;
		const color = resolveStatusColor(status);
		if (color) {
			pillEl.style.setProperty(COLOR_VAR, color);
		}
		if (status.description) {
			pillEl.setAttribute("aria-label", status.description);
		}
	}

	private createIcon(status: NoteStatus): HTMLElement {
		const icon = createSpan({ cls: ICON_CLASS });
		icon.setAttribute("aria-hidden", "true");
		const lucideName = resolveLucideIconName(
			status.lucideIcon,
			status.icon,
		);
		if (lucideName) {
			setIcon(icon, lucideName);
		} else {
			icon.setText(status.icon);
		}
		return icon;
	}

	private clearValue(pillEl: HTMLElement): void {
		if (!pillEl.hasClass(PILL_CLASS)) {
			return;
		}
		pillEl.removeClass(PILL_CLASS);
		pillEl.style.removeProperty(COLOR_VAR);
		pillEl.removeAttribute("aria-label");
		delete pillEl.dataset[STYLED_VALUE_ATTR];
		pillEl
			.querySelectorAll(`:scope > .${ICON_CLASS}`)
			.forEach((icon) => icon.remove());
	}

	private clearContainer(container: HTMLElement): void {
		this.closeStatusesPopup();
		container
			.querySelectorAll<HTMLElement>(`.${CARD_PROPERTY_CLASS}`)
			.forEach((property) => this.clearCardOverflow(property));
		container
			.querySelectorAll<HTMLElement>(`[data-note-status-original-label]`)
			.forEach((labelEl) => {
				labelEl.setText(labelEl.dataset[ORIGINAL_LABEL_ATTR] ?? "");
				delete labelEl.dataset[ORIGINAL_LABEL_ATTR];
			});
		container
			.querySelectorAll<HTMLElement>(`.${PILL_CLASS}`)
			.forEach((pillEl) => {
				const text = pillEl.querySelector(`:scope > .${TEXT_CLASS}`);
				if (text) {
					// A wrapped text value: put the plain text back.
					pillEl.replaceWith(text.textContent ?? "");
					return;
				}
				this.clearValue(pillEl);
			});
	}

	private disconnect(container: HTMLElement): void {
		this.observers.get(container)?.disconnect();
		this.observers.delete(container);
		const frame = this.pendingFrames.get(container);
		if (frame !== undefined) {
			container.win.cancelAnimationFrame(frame);
			this.pendingFrames.delete(container);
		}
	}

	private disconnectAll(): void {
		Array.from(this.observers.keys()).forEach((container) =>
			this.disconnect(container),
		);
	}
}
