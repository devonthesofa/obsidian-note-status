import React, { MutableRefObject } from "react";
import { Notice } from "obsidian";
import { NoteStatus, StatusSelection } from "@/types/noteStatus";
import {
	StatusSelectorGroup,
	Props as StatusSelectorGroupProps,
} from "./StatusSelectorGroup";
import { StatusTemplate } from "@/types/pluginSettings";

export interface Props {
	/** The statuses of the notes, from every status key. */
	selection: StatusSelection;
	/** The key new statuses are written to, unless a mapping says otherwise. */
	frontmatterTagName: string;
	availableStatuses: NoteStatus[];
	templates: StatusTemplate[];
	iconFrameMode?: "always" | "never";
	iconColorMode?: "status" | "theme";
	activeStatus?: NoteStatus;
	escapeHandlerRef?: MutableRefObject<(() => boolean) | null>;
	onRemoveStatus: (
		frontmatterTagName: string,
		status: NoteStatus,
	) => Promise<void>;
	onSelectStatus: (
		frontmatterTagName: string,
		status: NoteStatus,
	) => Promise<void>;
}

export const ChangeStatusModal: React.FC<Props> = ({
	selection,
	frontmatterTagName,
	availableStatuses,
	templates,
	iconFrameMode = "never",
	iconColorMode = "status",
	activeStatus,
	escapeHandlerRef,
	onRemoveStatus,
	onSelectStatus,
}) => {
	const handleSelectedState: StatusSelectorGroupProps["onSelectedState"] = (
		frontmatterTagName,
		status,
		action,
	) => {
		const update = action === "select" ? onSelectStatus : onRemoveStatus;
		update(frontmatterTagName, status).catch((error: unknown) => {
			console.error("Failed to change note status:", error);
			new Notice("Could not change note status.");
		});
	};

	return (
		<StatusSelectorGroup
			frontmatterTagName={frontmatterTagName}
			availableStatuses={availableStatuses}
			selection={selection}
			templates={templates}
			iconFrameMode={iconFrameMode}
			iconColorMode={iconColorMode}
			activeStatus={activeStatus}
			escapeHandlerRef={escapeHandlerRef}
			onSelectedState={handleSelectedState}
		/>
	);
};
