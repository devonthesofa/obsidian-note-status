/**
 * Single source for the text of the settings tab.
 *
 * The React settings UI renders these sections and setting names, and the
 * settings tab turns the same entries into Obsidian setting definitions so they
 * appear in the settings search (Obsidian 1.13+). Add a setting here and render
 * it with `<SettingItem setting="...">` (or `settingAnchorProps`) to make it
 * searchable.
 */

export interface SettingsSectionInfo {
	id: string;
	label: string;
	description: string;
}

export const SETTINGS_SECTIONS = [
	{
		id: "templates-statuses",
		label: "Templates & Statuses",
		description: "Enable predefined workflows or define your own statuses.",
	},
	{
		id: "quick-actions",
		label: "Quick Actions",
		description: "Choose statuses with command palette shortcuts.",
	},
	{
		id: "status-bar",
		label: "Status Bar",
		description:
			"Icon, popup, badge style/content, and no-status behavior.",
	},
	{
		id: "editor-toolbar",
		label: "Editor Toolbar",
		description: "Button placement and visibility across panes.",
	},
	{
		id: "file-explorer",
		label: "File Explorer",
		description:
			"Icon placement, hiding unknown, and visual styling options.",
	},
	{
		id: "bases",
		label: "Bases",
		description:
			"Status pills, overflow and property labels for the status property in Bases views.",
	},
	{
		id: "unknown-appearance",
		label: "Unknown / No-Status Appearance",
		description: "Fallback icon and color when a note lacks status.",
	},
	{
		id: "behavior-storage",
		label: "Behavior & Storage",
		description:
			"Multi-status mode, tag key, mappings, and vault safeguards.",
	},
	{
		id: "synchronization",
		label: "Synchronization",
		description:
			"Keep custom statuses and templates in sync across multiple devices.",
	},
	{
		id: "experimental-features",
		label: "Experimental Features",
		description: "Opt into dashboard and grouped view previews.",
	},
] as const satisfies readonly SettingsSectionInfo[];

export type SettingsSectionId = (typeof SETTINGS_SECTIONS)[number]["id"];

export interface SearchableSettingInfo {
	section: SettingsSectionId;
	name: string;
	description?: string;
	/** Extra search terms that do not appear in the name or description. */
	aliases?: readonly string[];
}

/**
 * Searchable settings, in the order they appear inside each section. Keys are
 * the plugin setting they control when there is one.
 */
export const SEARCHABLE_SETTINGS = {
	// Templates & Statuses
	templates: {
		section: "templates-statuses",
		name: "Status templates",
		description:
			"Enable predefined workflows, import templates, or browse the community marketplace.",
		aliases: ["workflow", "marketplace"],
	},
	useCustomStatusesOnly: {
		section: "templates-statuses",
		name: "Use only custom statuses",
		description:
			"Hide default template statuses and use only your custom statuses",
	},
	customStatuses: {
		section: "templates-statuses",
		name: "Custom statuses",
		description:
			"Create custom statuses with emoji icons and optional Lucide icon names plus colors. All statuses require a name.",
		aliases: ["add status", "emoji", "icon", "color"],
	},

	// Quick Actions
	quickStatusCommands: {
		section: "quick-actions",
		name: "Quick status commands",
		description:
			"Select which statuses should have dedicated commands in the command palette.",
		aliases: ["hotkey", "shortcut", "command palette"],
	},

	// Status Bar
	showStatusBar: {
		section: "status-bar",
		name: "Show status icon in status bar",
		description:
			"Display a status icon in the status bar with the current note status.",
	},
	autoHideStatusBar: {
		section: "status-bar",
		name: "Hide icon when note has no status",
		description:
			"Automatically hide the status icon whenever the current note does not have a status.",
	},
	enableStatusOverviewPopup: {
		section: "status-bar",
		name: "Show status overview popup",
		description:
			"Show a popup listing statuses when hovering or interacting with the status icon.",
	},
	statusBarShowTemplateName: {
		section: "status-bar",
		name: "Show template names next to status",
		description:
			"Control how the template name is shown alongside the current status.",
	},
	statusBarBadgeStyle: {
		section: "status-bar",
		name: "Status bar badge style",
		description:
			"Match the file explorer visuals: accent stripe, solid fill, or dot marker.",
	},
	statusBarBadgeContentMode: {
		section: "status-bar",
		name: "Status bar badge content",
		description:
			"Choose whether the badge shows icon, text, both, or an empty accent.",
	},
	statusBarNoStatusText: {
		section: "status-bar",
		name: "Custom text when note has no status",
		description:
			"Pick what text should be shown in the status bar when a note does not have a status.",
	},
	statusBarShowNoStatusIcon: {
		section: "status-bar",
		name: "Show icon when note has no status",
		description:
			"Display the unknown status icon in the status bar next to the custom text.",
	},
	statusBarShowNoStatusText: {
		section: "status-bar",
		name: "Show text when note has no status",
		description:
			"Display the custom text in the status bar whenever no status is set.",
	},

	// Editor Toolbar
	showEditorToolbarButton: {
		section: "editor-toolbar",
		name: "Show editor toolbar button",
		description:
			"Add a button to the editor toolbar to change the note status.",
	},
	editorToolbarButtonPosition: {
		section: "editor-toolbar",
		name: "Editor toolbar button position",
		description:
			"Choose where the status button should appear in the editor toolbar.",
	},
	editorToolbarButtonDisplay: {
		section: "editor-toolbar",
		name: "Show toolbar button for",
		description: "Control which editors should display the toolbar button.",
	},

	// File Explorer
	showStatusIconsInExplorer: {
		section: "file-explorer",
		name: "Show status icons in file explorer",
		description:
			"Display a status icon for each file inside the file explorer.",
	},
	fileExplorerIconPosition: {
		section: "file-explorer",
		name: "Status icon position in file explorer",
		description:
			"Choose where the icon should be rendered next to the file name.",
	},
	hideUnknownStatusInExplorer: {
		section: "file-explorer",
		name: "Hide icon when file status is unknown",
		description:
			"Do not render a status icon in the explorer when a note status cannot be determined.",
	},
	fileExplorerColorFileName: {
		section: "file-explorer",
		name: "Color filename text using status color",
		description:
			"Apply the active status color to the filename text inside the file explorer.",
	},
	fileExplorerColorBlock: {
		section: "file-explorer",
		name: "Color the file explorer block based on status",
		description:
			"Tint the entire file explorer list item with the active status color.",
		aliases: ["background"],
	},
	fileExplorerLeftBorder: {
		section: "file-explorer",
		name: "Show colored left border",
		description:
			"Render a subtle colored strip on the left edge of the file explorer item.",
	},
	fileExplorerStatusDot: {
		section: "file-explorer",
		name: "Show colored status dot",
		description:
			"Append a compact colored dot next to the filename as an extra status indicator.",
	},
	fileExplorerUnderlineFileName: {
		section: "file-explorer",
		name: "Underline filename with status color",
		description:
			"Adds a colored underline below the filename without changing the text color.",
	},
	fileExplorerIconFrame: {
		section: "file-explorer",
		name: "Status icon frame",
		description:
			"Choose whether to display a frame around the status icon inside the file explorer.",
	},
	fileExplorerIconColorMode: {
		section: "file-explorer",
		name: "Status icon color",
		description:
			"Decide whether icons use their configured status colors or inherit the theme default.",
	},

	// Bases
	showStatusPillsInBasesCards: {
		section: "bases",
		name: "Status pills on cards",
		description:
			"Show the status property values in Bases card views as pills with the status color and icon. Add the status property to a view to see them.",
		aliases: ["cards", "pill", "base"],
	},
	showStatusPillsInBasesTable: {
		section: "bases",
		name: "Status pills in tables",
		description:
			"Show the status property values in Bases table views as pills with the status color and icon. They stay editable. The list view cannot be styled: it does not mark which property each value belongs to.",
		aliases: ["table", "pill", "base", "list"],
	},
	basesCardStatusOverflow: {
		section: "bases",
		name: "Statuses that do not fit on a card",
		description:
			"A card shows each property on one line. Group the extra statuses in a counter that lists them on hover, scroll them horizontally, or wrap them and scroll vertically.",
		aliases: ["overflow", "scroll", "wrap", "group", "counter"],
	},
	basesStatusPropertyLabels: {
		section: "bases",
		name: "Status property labels on cards",
		description:
			"Label shown on Bases cards for each status frontmatter key: the default key and the keys of your frontmatter mappings. Leave a label empty to show the key. A name set in the base itself is kept.",
		aliases: ["display name", "rename", "property name"],
	},

	// Unknown / No-Status Appearance
	unknownStatusIcon: {
		section: "unknown-appearance",
		name: "Icon for unknown status",
		description:
			"Emoji or Lucide icon name displayed whenever a note does not have a status.",
	},
	unknownStatusColor: {
		section: "unknown-appearance",
		name: "Color for unknown status",
		description: "Hex color used for unknown statuses (e.g., #8b949e).",
	},

	// Behavior & Storage
	defaultStatusForNewNotes: {
		section: "behavior-storage",
		name: "Default status for new notes",
		description: "Automatically apply this status to newly created notes.",
	},
	useMultipleStatuses: {
		section: "behavior-storage",
		name: "Enable multiple statuses",
		description: "Allow notes to have multiple statuses at the same time",
	},
	singleStatusStorageMode: {
		section: "behavior-storage",
		name: "Single status format",
		description:
			"Choose how the status frontmatter value is stored when multiple statuses are disabled. String format improves compatibility with plugins like TaskNotes.",
	},
	applyStatusRecursivelyToSubfolders: {
		section: "behavior-storage",
		name: "Apply status recursively to subfolders",
		description:
			"Show a folder context menu option that also processes notes inside nested folders.",
	},
	tagPrefix: {
		section: "behavior-storage",
		name: "Status tag prefix",
		description:
			"YAML frontmatter tag name for status (default: obsidian-note-status)",
		aliases: ["frontmatter key", "property"],
	},
	strictStatuses: {
		section: "behavior-storage",
		name: "Strict status validation",
		description:
			"Only show statuses that are defined in templates or custom statuses. ⚠️ WARNING: When enabled, any unknown statuses will be automatically removed when modifying file statuses.",
	},
	statusFrontmatterMappings: {
		section: "behavior-storage",
		name: "Frontmatter mappings",
		description:
			"Map templates or individual statuses to specific YAML keys. These mappings only apply to Markdown files with frontmatter.",
		aliases: ["property", "key"],
	},
	writeMappedTagsToDefault: {
		section: "behavior-storage",
		name: "Write mapped tags to default status tag",
		description:
			"When enabled, statuses mapped to custom frontmatter keys are also written to the default status tag.",
	},
	vaultSizeLimit: {
		section: "behavior-storage",
		name: "Vault size limit",
		description:
			"Disable dashboard and grouped view for vaults with more notes than this limit to improve performance. Set to 0 to disable this feature.",
		aliases: ["performance"],
	},

	// Synchronization
	enableExternalStatusSync: {
		section: "synchronization",
		name: "Enable settings synchronization",
		description:
			"Automatically save and load selected plugin settings from a file in your vault.",
		aliases: ["sync", "devices"],
	},
	externalStatusSyncPath: {
		section: "synchronization",
		name: "Settings sync file path",
		description:
			"Path to the JSON file where settings will be stored (relative to vault root).",
	},
	syncGroups: {
		section: "synchronization",
		name: "Selective synchronization",
		description: "Choose which groups of settings are synchronized.",
		aliases: ["export", "import"],
	},
	enableNonMarkdownSync: {
		section: "synchronization",
		name: "Sync non-Markdown statuses",
		description:
			"Store non-Markdown status data in a vault file instead of the internal plugin folder.",
		aliases: ["attachments"],
	},
	nonMarkdownSyncPath: {
		section: "synchronization",
		name: "Data sync file path",
		description:
			"Path to the JSON file where non-Markdown statuses will be stored.",
	},

	// Experimental Features
	enableExperimentalFeatures: {
		section: "experimental-features",
		name: "Enable experimental features",
		description: "Unlock beta views that are still under development.",
	},
	enableStatusDashboard: {
		section: "experimental-features",
		name: "Enable status dashboard",
		description:
			"Show the ribbon shortcut to open the status dashboard view.",
	},
	enableGroupedStatusView: {
		section: "experimental-features",
		name: "Enable grouped status view",
		description:
			"Show the ribbon shortcut to open the grouped status view.",
	},
} as const satisfies Record<string, SearchableSettingInfo>;

export type SearchableSettingId = keyof typeof SEARCHABLE_SETTINGS;

/** Attribute that marks the element of a searchable setting in the UI. */
export const SETTING_ID_ATTRIBUTE = "data-note-status-setting";

/** Props that mark an element as the place a searchable setting lives. */
export const settingAnchorProps = (id: SearchableSettingId) => ({
	[SETTING_ID_ATTRIBUTE]: id,
});
