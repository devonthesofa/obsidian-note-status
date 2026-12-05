import SettingsUI, { SettingRevealRequest } from "@/components/SettingsUI";
import settingsService from "@/core/settingsService";
import { Plugin, PluginSettingTab, SettingDefinitionItem } from "obsidian";
import { flushSync } from "react-dom";
import { createRoot, Root } from "react-dom/client";
import {
	SettingsSearchIndex,
	findSettingElement,
	getSettingSection,
} from "./settingsSearch";

export class PluginSettingIntegration extends PluginSettingTab {
	private static instance: PluginSettingIntegration | null = null;
	private root: Root | null = null;
	private plugin: Plugin;
	private searchIndex: SettingsSearchIndex | null = null;

	constructor(plugin: Plugin) {
		if (PluginSettingIntegration.instance) {
			throw new Error("The status bar instance is already created");
		}
		super(plugin.app, plugin);
		this.plugin = plugin;
		PluginSettingIntegration.instance = this;
	}

	async integrate() {
		// INFO: This will integrate the "display" function component
		this.plugin.addSettingTab(this);
	}

	/**
	 * Indexes the settings for Obsidian's settings search (1.13+). Earlier
	 * versions never call it. The definitions carry no controls: the tab keeps
	 * rendering its own UI (see renderTab).
	 */
	getSettingDefinitions(): SettingDefinitionItem[] {
		this.searchIndex ??= new SettingsSearchIndex();
		return this.searchIndex.getDefinitions();
	}

	/**
	 * Called by Obsidian (1.13+, not part of the public API) when the user
	 * picks a search result, to scroll to and highlight the setting. Obsidian's
	 * own implementation only knows the rows it renders, so open the setting's
	 * section synchronously and return its element.
	 */
	getElementForDefinition(definition: unknown): HTMLElement | null {
		const settingId = this.searchIndex?.getSettingId(definition);
		if (!settingId) {
			return null;
		}

		// Render the UI first if Obsidian has not rendered this tab yet.
		if (!this.root) {
			this.display();
		}
		flushSync(() =>
			this.renderSettings({ sectionId: getSettingSection(settingId) }),
		);
		return findSettingElement(this.containerEl, settingId);
	}

	/**
	 * Called by Obsidian 1.13+ (not part of the public API) to render the tab.
	 * Its own implementation renders the setting definitions instead of calling
	 * display() whenever a tab returns any, which would replace this UI with
	 * rows that have no controls. Earlier versions call display() directly.
	 */
	renderTab(): void {
		this.display();
	}

	display(): void {
		this.unmount();
		this.containerEl.empty();
		this.root = createRoot(this.containerEl);
		this.renderSettings();
	}

	hide(): void {
		this.unmount();
	}

	private unmount(): void {
		this.root?.unmount();
		this.root = null;
	}

	private renderSettings(reveal?: SettingRevealRequest): void {
		this.root?.render(
			<SettingsUI
				settings={settingsService.settings}
				onChange={(key, value) => {
					settingsService.setValue(key, value);
				}}
				reveal={reveal}
			/>,
		);
	}

	destroy(): void {
		this.unmount();
		PluginSettingIntegration.instance = null;
	}
}
