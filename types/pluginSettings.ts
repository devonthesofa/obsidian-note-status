import { NoteStatus } from "./noteStatus";

export type StatusFrontmatterMapping =
	| {
			id: string;
			scope: "template";
			templateId: string;
			frontmatterKeys: string[];
	  }
	| {
			id: string;
			scope: "status";
			templateId?: string;
			statusName: string;
			frontmatterKeys: string[];
	  };

export interface StatusTemplate {
	id: string;
	name: string;
	description: string;
	authorGithub?: string;
	language?: string;
	type?: string;
	isPredefined?: boolean;
	statuses: NoteStatus[];
}

export type SyncGroup =
	| "templates"
	| "customStatuses"
	| "statusColors"
	| "uiAppearance"
	| "workflow"
	| "storage"
	| "features";

export type PluginSettings = {
	fileExplorerIconPosition:
		| "absolute-right"
		| "file-name-left"
		| "file-name-right";
	fileExplorerIconFrame: "always" | "never";
	fileExplorerIconColorMode: "status" | "theme";
	statusColors: Record<string, string>;
	showStatusBar: boolean;
	autoHideStatusBar: boolean;
	enableStatusOverviewPopup: boolean; // Whether to show popup with grouped statuses
	templates: StatusTemplate[];
	customStatuses: NoteStatus[];
	statusBarShowTemplateName: "always" | "never" | "auto"; // How to show template names in status bar
	statusBarBadgeStyle: "accent" | "filled" | "dot";
	statusBarBadgeContentMode: "icon-text" | "icon" | "text" | "none";
	showStatusIconsInExplorer: boolean;
	hideUnknownStatusInExplorer: boolean;
	fileExplorerColorFileName: boolean; // Whether to color the file explorer filename text using the current status color
	fileExplorerColorBlock: boolean; // Whether to tint the entire explorer list item background using the status color
	fileExplorerLeftBorder: boolean; // Whether to display a colored border on the explorer item
	fileExplorerStatusDot: boolean; // Whether to append a small colored dot next to the filename
	fileExplorerUnderlineFileName: boolean; // Whether to underline the filename using the status color
	showStatusPillsInBasesCards: boolean; // Whether to style status property values on Bases cards
	showStatusPillsInBasesTable: boolean; // Whether to style status property values in Bases tables
	basesCardStatusOverflow: "group" | "scroll" | "wrap"; // How Bases cards show status values that do not fit in one line
	basesStatusPropertyLabels: Record<string, string>; // Label shown on Bases cards for each status frontmatter key (missing or empty keeps the key)
	enableExperimentalFeatures: boolean; // Gate for experimental features
	enableStatusDashboard: boolean; // Toggle for the status dashboard experiment
	enableGroupedStatusView: boolean; // Toggle for the grouped status view experiment
	enabledTemplates: string[]; // IDs of enabled templates
	useCustomStatusesOnly: boolean; // Whether to use only custom statuses or include templates
	useMultipleStatuses: boolean; // Whether to allow multiple statuses per note
	singleStatusStorageMode: "list" | "string"; // How to store single statuses when multiple statuses are disabled
	tagPrefix: string; // Prefix for the status tag (default: 'status')
	strictStatuses: boolean; // Whether to only show known statuses
	quickStatusCommands: string[];
	// Unknown status customization
	unknownStatusIcon: string; // Custom icon for unknown status
	unknownStatusLucideIcon?: string; // Optional Lucide icon for unknown status
	unknownStatusColor: string; // Custom hex color for unknown status
	statusBarNoStatusText: string; // Custom text for status bar when no status
	statusBarShowNoStatusIcon: boolean; // Whether to show icon in status bar for no status
	statusBarShowNoStatusText: boolean; // Whether to show text in status bar for no status
	vaultSizeLimit: number; // Disable dashboard and grouped view for vaults with more notes than this limit
	// Editor toolbar button settings
	showEditorToolbarButton: boolean; // Whether to show the toolbar button
	editorToolbarButtonPosition: "left" | "right" | "right-before"; // Position of the toolbar button
	editorToolbarButtonDisplay: "all-notes" | "active-only"; // Whether to show button in all notes or only active one
	applyStatusRecursivelyToSubfolders: boolean; // Whether to show recursive folder context option
	statusFrontmatterMappings: StatusFrontmatterMapping[]; // Custom mappings between templates/statuses and frontmatter keys
	writeMappedTagsToDefault: boolean; // Whether mapped tags should also write to the default tag
	enableExternalStatusSync: boolean; // Whether to sync statuses to an external file
	externalStatusSyncPath: string; // Path to the external sync file
	syncGroups: SyncGroup[]; // Selected groups of settings to synchronize
	enableNonMarkdownSync: boolean; // Whether to sync non-markdown statuses to a vault file
	nonMarkdownSyncPath: string; // Path to the non-markdown sync file
	defaultStatusForNewNotes: string | null; // Default status to apply to new notes
	[key: string]: unknown;
};
