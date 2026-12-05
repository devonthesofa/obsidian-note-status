import type { SettingDefinition, SettingDefinitionItem } from "obsidian";
import {
	SEARCHABLE_SETTINGS,
	SETTINGS_SECTIONS,
	SETTING_ID_ATTRIBUTE,
	SearchableSettingId,
	SearchableSettingInfo,
	SettingsSectionId,
} from "@/constants/settingsCatalog";

/**
 * Turns the settings catalog into Obsidian setting definitions (1.13+) so the
 * settings search can index a tab whose content is rendered by React.
 *
 * The definitions carry no control: Obsidian only uses them for search, and
 * the tab maps a selected definition back to its setting to reveal it.
 */
export class SettingsSearchIndex {
	private readonly definitions: SettingDefinitionItem[];
	private readonly settingIds = new Map<object, SearchableSettingId>();

	constructor() {
		const entries = Object.entries(SEARCHABLE_SETTINGS) as [
			SearchableSettingId,
			SearchableSettingInfo,
		][];

		this.definitions = SETTINGS_SECTIONS.map((section) => ({
			type: "group",
			heading: section.label,
			items: entries
				.filter(([, info]) => info.section === section.id)
				.map(([id, info]) => this.createDefinition(id, info)),
		}));
	}

	/** The same objects on every call, so a selected definition can be matched. */
	getDefinitions(): SettingDefinitionItem[] {
		return this.definitions;
	}

	getSettingId(definition: unknown): SearchableSettingId | undefined {
		if (typeof definition !== "object" || definition === null) {
			return undefined;
		}
		return this.settingIds.get(definition);
	}

	private createDefinition(
		id: SearchableSettingId,
		info: SearchableSettingInfo,
	): SettingDefinition {
		const definition: SettingDefinition = {
			name: info.name,
			desc: info.description,
			aliases: info.aliases ? [...info.aliases] : undefined,
		};
		this.settingIds.set(definition, id);
		return definition;
	}
}

export const getSettingSection = (id: SearchableSettingId): SettingsSectionId =>
	SEARCHABLE_SETTINGS[id].section;

export const findSettingElement = (
	container: HTMLElement,
	id: SearchableSettingId,
): HTMLElement | null =>
	container.querySelector<HTMLElement>(`[${SETTING_ID_ATTRIBUTE}="${id}"]`);
