import React from "react";
import { NoteStatus, StatusSelection } from "@/types/noteStatus";
import { StatusDisplay } from "../atoms/StatusDisplay";
import { SettingItem } from "../SettingsUI/SettingItem";

interface Props {
	selection: StatusSelection;
	/** Removes the status from every note that has it. */
	onRemoveStatus: (status: NoteStatus) => void;
}

export const CurrentStatusChips: React.FC<Props> = ({
	selection,
	onRemoveStatus,
}) => {
	const { fileCount: totalFiles, entries } = selection;

	return (
		<SettingItem name="Current statuses" vertical>
			<div className="note-status-chips">
				{entries.map(({ identifier, status, fileCount, isUnknown }) => {
					const isPartial = fileCount < totalFiles;
					const titleParts = [
						isUnknown
							? `"${identifier}" is not a configured status`
							: identifier,
						isPartial
							? `in ${fileCount} of ${totalFiles} notes`
							: "",
					];
					return (
						<StatusDisplay
							key={identifier}
							status={status}
							variant="chip"
							removable
							className={[
								isUnknown ? "note-status-chip--unknown" : "",
								isPartial ? "note-status-chip--partial" : "",
							]
								.filter(Boolean)
								.join(" ")}
							title={titleParts.filter(Boolean).join(", ")}
							suffix={
								isPartial && (
									<span className="note-status-chip__count">
										{fileCount}/{totalFiles}
									</span>
								)
							}
							onRemove={() => onRemoveStatus(status)}
						/>
					);
				})}
			</div>
		</SettingItem>
	);
};
