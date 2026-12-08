import React, { useCallback, useEffect, useMemo, useState } from "react";
import { NoteStatus, StatusSelection } from "@/types/noteStatus";
import { BaseNoteStatusService } from "@/core/noteStatusService";
import { SearchFilter } from "../atoms/SearchFilter";
import { StatusSelector } from "../atoms/StatusSelector";
import { SettingItem } from "../SettingsUI/SettingItem";
import { CurrentStatusChips } from "./CurrentStatusChips";
import { useKeyboardNavigation } from "./useKeyboardNavigation";
import { StatusTemplate } from "@/types/pluginSettings";

export interface Props {
	frontmatterTagName: string;
	selection: StatusSelection;
	availableStatuses: NoteStatus[];
	templates: StatusTemplate[];
	iconFrameMode: "always" | "never";
	iconColorMode: "status" | "theme";
	activeStatus?: NoteStatus;
	onSelectedState: (
		frontmatterTagName: string,
		status: NoteStatus,
		action: "select" | "unselected",
	) => void;
}

export const StatusSelectorGroup: React.FC<Props> = ({
	selection,
	availableStatuses,
	templates,
	frontmatterTagName,
	iconFrameMode,
	iconColorMode,
	activeStatus,
	onSelectedState,
}) => {
	const TEMPLATE_ALL_VIEW = "__all__";
	const TEMPLATE_CUSTOM_VIEW = "__custom__";

	const handleRemoveStatus = useCallback(
		(status: NoteStatus) => {
			onSelectedState(frontmatterTagName, status, "unselected");
		},
		[onSelectedState, frontmatterTagName],
	);

	const fileCounts = useMemo(
		() =>
			new Map(
				selection.entries.map((entry) => [
					entry.identifier,
					entry.fileCount,
				]),
			),
		[selection],
	);

	const getFileCount = useCallback(
		(status: NoteStatus) =>
			fileCounts.get(BaseNoteStatusService.getStatusIdentifier(status)) ??
			0,
		[fileCounts],
	);

	// With several notes, a status that only some have is added to the rest;
	// it is only removed once every note has it.
	const handleToggleStatus = useCallback(
		(status: NoteStatus) => {
			const hasAll = getFileCount(status) === selection.fileCount;
			onSelectedState(
				frontmatterTagName,
				status,
				hasAll ? "unselected" : "select",
			);
		},
		[
			getFileCount,
			selection.fileCount,
			onSelectedState,
			frontmatterTagName,
		],
	);

	type TemplateViewOption = {
		id: string;
		label: string;
		statuses: NoteStatus[];
	};

	const templateViewOptions = useMemo<TemplateViewOption[]>(() => {
		const statusesByTemplate = new Map<string, NoteStatus[]>();
		const customStatuses: NoteStatus[] = [];

		availableStatuses.forEach((status) => {
			if (status.templateId) {
				const bucket = statusesByTemplate.get(status.templateId) ?? [];
				bucket.push(status);
				statusesByTemplate.set(status.templateId, bucket);
			} else {
				customStatuses.push(status);
			}
		});

		const templateOrder = templates.map((template) => template.id);
		const templateNameMap = new Map(
			templates.map((template) => [template.id, template.name]),
		);

		const views: TemplateViewOption[] = [
			{
				id: TEMPLATE_ALL_VIEW,
				label: "All",
				statuses: availableStatuses,
			},
		];

		templateOrder.forEach((templateId) => {
			const statuses = statusesByTemplate.get(templateId);
			if (statuses?.length) {
				views.push({
					id: templateId,
					label: templateNameMap.get(templateId) ?? templateId,
					statuses,
				});
				statusesByTemplate.delete(templateId);
			}
		});

		// Include any template-defined statuses that aren't present in the settings order
		statusesByTemplate.forEach((statuses, templateId) => {
			if (statuses.length) {
				views.push({
					id: templateId,
					label: templateNameMap.get(templateId) ?? templateId,
					statuses,
				});
			}
		});

		if (customStatuses.length) {
			views.push({
				id: TEMPLATE_CUSTOM_VIEW,
				label: "Custom",
				statuses: customStatuses,
			});
		}

		return views;
	}, [availableStatuses, templates]);

	const [selectedTemplateId, setSelectedTemplateId] = useState<string>(() => {
		if (activeStatus && activeStatus.templateId) {
			return activeStatus.templateId;
		}
		const knownStatuses = selection.entries
			.filter((entry) => !entry.isUnknown)
			.map((entry) => entry.status);
		if (knownStatuses.length > 0) {
			const statusWithTemplate = knownStatuses.find((s) => s.templateId);
			if (statusWithTemplate) {
				return statusWithTemplate.templateId as string;
			}
			return TEMPLATE_CUSTOM_VIEW;
		}
		return TEMPLATE_ALL_VIEW;
	});

	useEffect(() => {
		const exists = templateViewOptions.some(
			(option) => option.id === selectedTemplateId,
		);
		if (!exists) {
			setSelectedTemplateId(TEMPLATE_ALL_VIEW);
		}
	}, [templateViewOptions, selectedTemplateId]);

	const activeTemplate =
		templateViewOptions.find(
			(option) => option.id === selectedTemplateId,
		) ?? templateViewOptions[0];

	const statusesForView = activeTemplate?.statuses ?? [];

	const {
		focusedIndex,
		searchFilter,
		filteredStatuses,
		containerRef,
		searchRef,
		handleKeyDown,
		setSearchFilter,
	} = useKeyboardNavigation({
		availableStatuses: statusesForView,
		onToggleStatus: handleToggleStatus,
	});

	return (
		<div
			ref={containerRef}
			tabIndex={0}
			onKeyDown={handleKeyDown}
			className="status-selector-group"
		>
			{templateViewOptions.length > 1 && (
				<div
					className="note-status-template-tabs"
					role="tablist"
					aria-label="Status templates"
				>
					{templateViewOptions.map((option) => (
						<button
							type="button"
							role="tab"
							key={option.id}
							className={`note-status-template-tab${
								option.id === selectedTemplateId
									? " is-active"
									: ""
							}`}
							onClick={() => setSelectedTemplateId(option.id)}
							aria-selected={option.id === selectedTemplateId}
						>
							{option.label}
						</button>
					))}
				</div>
			)}

			<SearchFilter
				ref={searchRef}
				value={searchFilter}
				onFilterChange={setSearchFilter}
			/>

			<SettingItem name="Current statuses" vertical>
				{filteredStatuses.length === 0 ? (
					<div className="status-selector-empty">
						{searchFilter
							? `No statuses match "${searchFilter}"`
							: "No statuses found"}
					</div>
				) : (
					<StatusSelector
						availableStatuses={filteredStatuses}
						totalFiles={selection.fileCount}
						getFileCount={getFileCount}
						focusedIndex={focusedIndex}
						iconFrameMode={iconFrameMode}
						iconColorMode={iconColorMode}
						onToggleStatus={handleToggleStatus}
					/>
				)}
			</SettingItem>

			<CurrentStatusChips
				selection={selection}
				onRemoveStatus={handleRemoveStatus}
			/>
		</div>
	);
};
