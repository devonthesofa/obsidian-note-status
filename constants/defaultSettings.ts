import { PluginSettings } from "types/pluginSettings";
import { PREDEFINED_TEMPLATES } from "./predefinedTemplates";
export const DEFAULT_PLUGIN_SETTINGS: PluginSettings = {
	fileExplorerIconPosition: "absolute-right",
	fileExplorerIconFrame: "never",
	fileExplorerIconColorMode: "status",
	statusColors: {
		active: "var(--text-success)",
		onHold: "var(--text-warning)",
		completed: "var(--text-accent)",
		dropped: "var(--text-error)",
		unknown: "var(--text-muted)",
	},
	showStatusBar: true,
	autoHideStatusBar: false,
	enableStatusOverviewPopup: true,
	templates: structuredClone(PREDEFINED_TEMPLATES),
	customStatuses: [],
	showStatusIconsInExplorer: true,
	hideUnknownStatusInExplorer: true, // Default to hide unknown status
	fileExplorerColorFileName: false,
	fileExplorerColorBlock: false,
	fileExplorerLeftBorder: false,
	fileExplorerStatusDot: false,
	fileExplorerUnderlineFileName: false,
	showStatusPillsInBasesCards: true,
	showStatusPillsInBasesTable: true,
	basesCardStatusOverflow: "group",
	basesStatusPropertyLabels: { "obsidian-note-status": "Status" },
	enableExperimentalFeatures: true,
	enableStatusDashboard: true,
	enableGroupedStatusView: true,
	enabledTemplates: PREDEFINED_TEMPLATES.map((t) => t.id),
	useCustomStatusesOnly: false,
	useMultipleStatuses: true,
	singleStatusStorageMode: "list",
	statusBarShowTemplateName: "auto", // Default to show template names only when needed
	tagPrefix: "obsidian-note-status",
	strictStatuses: false, // Default to show all statuses from frontmatter
	quickStatusCommands: ["active", "completed"], // Add default quick commands
	// Unknown status customization
	unknownStatusIcon: "❓",
	unknownStatusLucideIcon: "",
	unknownStatusColor: "#8b949e",
	statusBarNoStatusText: "No status",
	statusBarShowNoStatusIcon: false,
	statusBarShowNoStatusText: true,
	statusBarBadgeStyle: "accent",
	statusBarBadgeContentMode: "icon-text",
	vaultSizeLimit: 15000, // Disable dashboard and grouped view for vaults with more notes than this limit
	// Editor toolbar button settings
	showEditorToolbarButton: true, // Default to show the toolbar button
	editorToolbarButtonPosition: "right", // Default position on the right
	editorToolbarButtonDisplay: "all-notes", // Default to show button in all notes
	applyStatusRecursivelyToSubfolders: false,
	statusFrontmatterMappings: [],
	writeMappedTagsToDefault: false,
	enableExternalStatusSync: false,
	externalStatusSyncPath: "_note-status-sync.json",
	syncGroups: [
		"templates",
		"customStatuses",
		"statusColors",
		"uiAppearance",
		"workflow",
		"storage",
		"features",
	],
	enableNonMarkdownSync: false,
	nonMarkdownSyncPath: "_note-status-data.json",
	defaultStatusForNewNotes: null,
};
