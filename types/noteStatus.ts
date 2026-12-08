export type NoteStatus = {
	name: string;
	icon: string;
	lucideIcon?: string;
	color?: string; // Optional color property
	description?: string; // Optional description property
	templateId?: string; // Optional template scope for namespacing
	[key: string]: unknown;
};

export type ScopedStatusName = {
	templateId?: string;
	name: string;
};

export type StatusIdentifier = string | ScopedStatusName;

export type GroupedStatuses = Record<string, NoteStatus[]>;

/** A status found in the notes shown in the status selector. */
export type StatusSelectionEntry = {
	/** "templateId:name" for a configured status, the stored value otherwise. */
	identifier: string;
	status: NoteStatus;
	/** How many of the notes have it, in any status key. */
	fileCount: number;
	/** The stored value is not a configured status. */
	isUnknown: boolean;
};

export type StatusSelection = {
	fileCount: number;
	entries: StatusSelectionEntry[];
};
