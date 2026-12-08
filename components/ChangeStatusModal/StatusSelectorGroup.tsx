import React, {
	MutableRefObject,
	useCallback,
	useEffect,
	useMemo,
	useState,
} from "react";
import { NoteStatus, StatusSelection } from "@/types/noteStatus";
import { BaseNoteStatusService } from "@/core/noteStatusService";
import { SearchFilter } from "../atoms/SearchFilter";
import { StatusSelector } from "../atoms/StatusSelector";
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
	/** Set to a handler that returns true when it used the Escape key. */
	escapeHandlerRef?: MutableRefObject<(() => boolean) | null>;
	onSelectedState: (
		frontmatterTagName: string,
		status: NoteStatus,
		action: "select" | "unselected",
	) => void;
}

const TEMPLATE_ALL_VIEW = "__all__";
const TEMPLATE_CUSTOM_VIEW = "__custom__";

type TemplateViewOption = {
	id: string;
	label: string;
	statuses: NoteStatus[];
};

export const StatusSelectorGroup: React.FC<Props> = ({
	selection,
	availableStatuses,
	templates,
	frontmatterTagName,
	iconFrameMode,
	iconColorMode,
	activeStatus,
	escapeHandlerRef,
	onSelectedState,
}) => {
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

	const templateNames = useMemo(
		() =>
			new Map(templates.map((template) => [template.id, template.name])),
		[templates],
	);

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

		const views: TemplateViewOption[] = [
			{
				id: TEMPLATE_ALL_VIEW,
				label: "All",
				statuses: availableStatuses,
			},
		];

		// Settings order first, then any template missing from the settings.
		const templateIds = [
			...templates.map((template) => template.id),
			...statusesByTemplate.keys(),
		];
		new Set(templateIds).forEach((templateId) => {
			const statuses = statusesByTemplate.get(templateId);
			if (statuses?.length) {
				views.push({
					id: templateId,
					label: templateNames.get(templateId) ?? templateId,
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
	}, [availableStatuses, templates, templateNames]);

	const [selectedTemplateId, setSelectedTemplateId] = useState<string>(() => {
		if (activeStatus?.templateId) {
			return activeStatus.templateId;
		}
		const knownStatuses = selection.entries
			.filter((entry) => !entry.isUnknown)
			.map((entry) => entry.status);
		if (knownStatuses.length > 0) {
			const statusWithTemplate = knownStatuses.find((s) => s.templateId);
			return statusWithTemplate?.templateId ?? TEMPLATE_CUSTOM_VIEW;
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

	// A search looks through every status, whatever the template tab.
	const [searchFilter, setSearchFilter] = useState("");
	const shownStatuses = useMemo(() => {
		const term = searchFilter.trim().toLowerCase();
		if (!term) return activeTemplate?.statuses ?? [];
		return availableStatuses.filter((status) =>
			[
				status.name,
				status.description,
				status.templateId,
				status.templateId && templateNames.get(status.templateId),
			].some((text) => text && text.toLowerCase().includes(term)),
		);
	}, [searchFilter, activeTemplate, availableStatuses, templateNames]);

	// The template is only named where two shown statuses share a name.
	const getTemplateLabel = useMemo(() => {
		const nameCounts = new Map<string, number>();
		shownStatuses.forEach((status) =>
			nameCounts.set(status.name, (nameCounts.get(status.name) ?? 0) + 1),
		);
		return (status: NoteStatus) =>
			status.templateId && (nameCounts.get(status.name) ?? 0) > 1
				? (templateNames.get(status.templateId) ?? status.templateId)
				: undefined;
	}, [shownStatuses, templateNames]);

	const { focusedIndex, searchRef, handleKeyDown, handleEscape } =
		useKeyboardNavigation({
			statuses: shownStatuses,
			onToggleStatus: handleToggleStatus,
			searchFilter,
			setSearchFilter,
		});

	useEffect(() => {
		if (!escapeHandlerRef) return;
		escapeHandlerRef.current = handleEscape;
		return () => {
			escapeHandlerRef.current = null;
		};
	}, [escapeHandlerRef, handleEscape]);

	return (
		<div className="status-selector-group" onKeyDown={handleKeyDown}>
			<CurrentStatusChips
				selection={selection}
				onRemoveStatus={handleRemoveStatus}
			/>

			<SearchFilter
				ref={searchRef}
				value={searchFilter}
				onFilterChange={setSearchFilter}
				placeholder="Search all statuses..."
			/>

			{!searchFilter && templateViewOptions.length > 1 && (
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

			{shownStatuses.length === 0 ? (
				<div className="status-selector-empty">
					{searchFilter
						? `No statuses match "${searchFilter}"`
						: "No statuses found"}
				</div>
			) : (
				<StatusSelector
					availableStatuses={shownStatuses}
					totalFiles={selection.fileCount}
					getFileCount={getFileCount}
					getTemplateLabel={getTemplateLabel}
					focusedIndex={focusedIndex}
					iconFrameMode={iconFrameMode}
					iconColorMode={iconColorMode}
					onToggleStatus={handleToggleStatus}
				/>
			)}
		</div>
	);
};
