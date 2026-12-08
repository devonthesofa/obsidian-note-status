import React, { memo, useEffect, useRef } from "react";
import { NoteStatus } from "@/types/noteStatus";
import { SelectableListItem } from "./SelectableListItem";
import { getStatusTooltip } from "@/utils/statusUtils";
import { StatusIconPreview } from "./StatusIconPreview";
import { StatusIcon } from "./StatusIcon";

interface StatusOptionProps {
	status: NoteStatus;
	/** How many of the notes have it, and how many there are. */
	fileCount: number;
	totalFiles: number;
	/** Shown after the name when another shown status has the same name. */
	templateLabel?: string;
	isFocused: boolean;
	onSelect: () => void;
	iconFrameMode: "always" | "never";
	iconColorMode: "status" | "theme";
}

export const StatusModalOption: React.FC<StatusOptionProps> = memo(
	({
		status,
		fileCount,
		totalFiles,
		templateLabel,
		isFocused,
		onSelect,
		iconFrameMode,
		iconColorMode,
	}) => {
		const isPartial = fileCount > 0 && fileCount < totalFiles;

		return (
			<SelectableListItem
				selected={fileCount > 0 && fileCount === totalFiles}
				partial={isPartial}
				focused={isFocused}
				icon={
					<div className="note-status-option__icon-wrapper">
						<StatusIconPreview
							icon={
								<StatusIcon
									icon={status.icon}
									lucideIcon={status.lucideIcon}
									size={13}
								/>
							}
							color={status.color}
							iconFrameMode={iconFrameMode}
							iconColorMode={iconColorMode}
							withWrapper={false}
							compact
						/>
					</div>
				}
				onClick={onSelect}
				className="note-status-option"
				title={
					status.description ? getStatusTooltip(status) : undefined
				}
			>
				<div className="note-status-option__text">
					<span className="note-status-option__name">
						{status.name}
						{templateLabel && (
							<span className="note-status-option__template">
								{templateLabel}
							</span>
						)}
					</span>
					{status.description && (
						<span className="note-status-option__description">
							{status.description}
						</span>
					)}
				</div>
				{isPartial && (
					<span
						className="note-status-option__count"
						aria-label={`In ${fileCount} of ${totalFiles} notes`}
					>
						{fileCount}/{totalFiles}
					</span>
				)}
			</SelectableListItem>
		);
	},
);

export interface Props {
	availableStatuses: NoteStatus[];
	/** How many notes are being changed, and how many have each status. */
	totalFiles: number;
	getFileCount: (status: NoteStatus) => number;
	getTemplateLabel?: (status: NoteStatus) => string | undefined;
	focusedIndex?: number;
	/** Adds the status to every note, or removes it when all have it. */
	onToggleStatus: (status: NoteStatus) => void;
	iconFrameMode?: "always" | "never";
	iconColorMode?: "status" | "theme";
}

export const StatusSelector: React.FC<Props> = ({
	availableStatuses,
	totalFiles,
	getFileCount,
	getTemplateLabel,
	focusedIndex = -1,
	onToggleStatus,
	iconFrameMode = "never",
	iconColorMode = "status",
}) => {
	const listRef = useRef<HTMLDivElement>(null);

	// Keep the status chosen with the arrow keys in view.
	useEffect(() => {
		if (focusedIndex < 0) return;
		listRef.current?.children[focusedIndex]?.scrollIntoView({
			block: "nearest",
		});
	}, [focusedIndex]);

	return (
		<div className="note-status-options" role="listbox" ref={listRef}>
			{availableStatuses.map((status, index) => (
				<StatusModalOption
					key={`${status.templateId || "custom"}:${status.name}:${status.description}:${status.color}:${status.icon}:${status.lucideIcon ?? ""}`}
					status={status}
					fileCount={getFileCount(status)}
					totalFiles={totalFiles}
					templateLabel={getTemplateLabel?.(status)}
					isFocused={index === focusedIndex}
					onSelect={() => onToggleStatus(status)}
					iconFrameMode={iconFrameMode}
					iconColorMode={iconColorMode}
				/>
			))}
		</div>
	);
};
