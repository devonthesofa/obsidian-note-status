import eventBus from "@/core/eventBus";
import { BaseNoteStatusService } from "@/core/noteStatusService";
import settingsService from "@/core/settingsService";
import { getAllFrontmatterKeys } from "@/core/statusKeyHelpers";
import { NoteStatus } from "@/types/noteStatus";
import { PluginSettings } from "@/types/pluginSettings";
import { resolveLucideIconName } from "@/utils/iconUtils";
import { resolveStatusColor } from "@/utils/statusColor";
import { Plugin, WorkspaceLeaf, setIcon } from "obsidian";

const BASES_VIEW_TYPE = "bases";

/** Settings that change which values are styled or how they look. */
const RELEVANT_SETTINGS: ReadonlySet<keyof PluginSettings> = new Set([
	"showStatusPillsInBases",
	"basesStatusPropertyLabels",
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
		if (
			!settingsService.settings.showStatusPillsInBases &&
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

		const showPills = settingsService.settings.showStatusPillsInBases;

		container
			.querySelectorAll<HTMLElement>(propertySelector)
			.forEach((property) => {
				this.relabelProperty(property);
				if (!showPills) {
					return;
				}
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
				property
					.querySelectorAll<HTMLElement>(PILL_VALUE_SELECTOR)
					.forEach((pill) => {
						const text =
							pill.querySelector<HTMLElement>(PILL_TEXT_SELECTOR);
						if (text) {
							this.styleValue(pill, text);
						}
					});
				const textValue = property.matches(TEXT_VALUE_SELECTOR)
					? property
					: property.querySelector<HTMLElement>(TEXT_VALUE_SELECTOR);
				if (textValue) {
					this.styleTextValue(textValue);
				}
			});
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
