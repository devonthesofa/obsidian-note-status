import React, { useCallback } from "react";
import { Notice } from "obsidian";
import { PluginSettings, StatusTemplate } from "@/types/pluginSettings";
import { BaseNoteStatusService } from "@/core/noteStatusService";
import settingsService from "@/core/settingsService";
import {
	countNotesWithStatus,
	createIdentifierMapper,
	createTemplateStatusMatcher,
	remapSettingsReferences,
	rewriteStatusValues,
	TemplateIdentityChange,
} from "@/core/templateStatusMigration";
import { TemplateItem } from "./TemplateItem";
import {
	TemplateEditorModal,
	TemplateEditorResult,
} from "./TemplateEditorModal";
import { MarketplaceShareModal } from "./MarketplaceShareModal";
import { MarketplaceBrowseModal } from "./MarketplaceBrowseModal";
import { askChoice } from "./choiceModal";
import { ObsidianIcon } from "../atoms/ObsidianIcon";
import {
	generateTemplateId,
	isTemplateNameUnique,
} from "@/utils/templateUtils";
import {
	SEARCHABLE_SETTINGS,
	settingAnchorProps,
} from "@/constants/settingsCatalog";

interface TemplateSettingsProps {
	settings: PluginSettings;
	onChange: (key: keyof PluginSettings, value: unknown) => void;
}

const pluralNotes = (count: number) =>
	count === 1 ? "1 note" : `${count} notes`;

const notesUse = (count: number) =>
	count === 1 ? "1 note uses" : `${count} notes use`;

/** "a → b, c → d" for the dialog, and the ID change when there is one. */
const describeChange = (change: TemplateIdentityChange): string => {
	const parts = [...change.renamedStatuses].map(
		([from, to]) => `${from} → ${to}`,
	);
	if (change.fromTemplateId !== change.toTemplateId) {
		parts.push(`ID ${change.fromTemplateId} → ${change.toTemplateId}`);
	}
	return parts.join(", ");
};

export const TemplateSettings: React.FC<TemplateSettingsProps> = ({
	settings,
	onChange,
}) => {
	// The modals outlive this render: handlers read the live settings.
	const setTemplateEnabled = useCallback(
		(templateId: string, enabled: boolean) => {
			const current = settingsService.settings.enabledTemplates || [];
			const next = enabled
				? current.includes(templateId)
					? current
					: [...current, templateId]
				: current.filter((id) => id !== templateId);
			if (next !== current) onChange("enabledTemplates", next);
		},
		[onChange],
	);

	const addTemplate = useCallback(
		(template: StatusTemplate) => {
			const { templates } = settingsService.settings;
			const id = templates.some((t) => t.id === template.id)
				? generateTemplateId(template.name, templates)
				: template.id;
			onChange("templates", [
				...templates,
				{
					...template,
					id,
					statuses: template.statuses.map((status) => ({
						...status,
						templateId: id,
					})),
				},
			]);
			setTemplateEnabled(id, true);
		},
		[onChange, setTemplateEnabled],
	);

	const handleInstallTemplate = useCallback(
		(template: StatusTemplate): boolean => {
			if (!isTemplateNameUnique(template.name, undefined)) {
				new Notice(
					`A template with the name "${template.name}" is already installed.`,
				);
				return false;
			}
			addTemplate(template);
			return true;
		},
		[addTemplate],
	);

	const saveEditedTemplate = useCallback(
		async (
			original: StatusTemplate,
			{
				template,
				renamedStatuses,
				removedStatuses,
			}: TemplateEditorResult,
		): Promise<boolean> => {
			const change: TemplateIdentityChange = {
				fromTemplateId: original.id,
				toTemplateId: template.id,
				renamedStatuses,
			};
			const changesIdentity =
				change.fromTemplateId !== change.toTemplateId ||
				renamedStatuses.size > 0;
			// Built before saving: they read how values resolve today.
			const mapper = changesIdentity
				? createIdentifierMapper(change)
				: null;
			const changedNotes = mapper
				? countNotesWithStatus((value) => mapper(value) !== value)
				: 0;
			const removedNotes = removedStatuses.size
				? countNotesWithStatus(
						createTemplateStatusMatcher(
							original.id,
							removedStatuses,
						),
					)
				: 0;

			let updateNotes = false;
			if (changedNotes || removedNotes) {
				const message: string[] = [];
				if (changedNotes) {
					message.push(
						`${notesUse(changedNotes)} statuses that change (${describeChange(change)}). Update them so they keep their status?`,
					);
				}
				if (removedNotes) {
					message.push(
						`${notesUse(removedNotes)} statuses you removed (${[...removedStatuses].join(", ")}). They keep the value, which will show as an unknown status.`,
					);
				}
				const choice = await askChoice(BaseNoteStatusService.app, {
					title: "Save template?",
					message,
					cancelLabel: "Back to editing",
					choices: changedNotes
						? [
								{ id: "save", label: "Save without updating" },
								{
									id: "update",
									label: `Save and update ${pluralNotes(changedNotes)}`,
									variant: "cta",
								},
							]
						: [{ id: "save", label: "Save", variant: "cta" }],
				});
				if (!choice) return false;
				updateNotes = choice === "update";
			}

			const { templates } = settingsService.settings;
			onChange(
				"templates",
				templates.map((t) => (t.id === original.id ? template : t)),
			);
			// Settings that point to the old names would stop matching
			// anything, so they follow the template in every case.
			if (mapper) {
				const references = remapSettingsReferences(
					settingsService.settings,
					change,
					mapper,
				);
				(Object.keys(references) as (keyof PluginSettings)[]).forEach(
					(key) => onChange(key, references[key]),
				);
			}

			if (updateNotes && mapper) {
				const updated = await rewriteStatusValues(mapper);
				new Notice(`Updated the status of ${pluralNotes(updated)}.`);
			}
			return true;
		},
		[onChange],
	);

	const openEditor = useCallback(
		(original?: StatusTemplate) => {
			new TemplateEditorModal(BaseNoteStatusService.app, {
				template: original,
				onSave: async (result) => {
					if (original) return saveEditedTemplate(original, result);
					addTemplate(result.template);
					return true;
				},
			}).open();
		},
		[addTemplate, saveEditedTemplate],
	);

	const handleDuplicateTemplate = useCallback(
		(template: StatusTemplate) => {
			const { templates } = settingsService.settings;
			let name = `${template.name} (copy)`;
			for (let n = 2; !isTemplateNameUnique(name, undefined); n++) {
				name = `${template.name} (copy ${n})`;
			}
			let id = `${template.id}-copy`;
			for (let n = 2; templates.some((t) => t.id === id); n++) {
				id = `${template.id}-copy-${n}`;
			}
			// The copy starts disabled: enabled next to the original, every
			// status name would be shown twice in the status selector.
			const copy: StatusTemplate = {
				...template,
				id,
				name,
				isPredefined: undefined,
				statuses: template.statuses.map((status) => ({
					...status,
					templateId: id,
				})),
			};
			const index = templates.findIndex((t) => t.id === template.id);
			onChange("templates", [
				...templates.slice(0, index + 1),
				copy,
				...templates.slice(index + 1),
			]);
			new Notice(`Created "${name}". Enable it to use its statuses.`);
		},
		[onChange],
	);

	const handleDeleteTemplate = useCallback(
		(templateId: string) => {
			const template = settingsService.settings.templates.find(
				(t) => t.id === templateId,
			);
			if (!template) return;
			const usedBy = countNotesWithStatus(
				createTemplateStatusMatcher(templateId),
			);
			askChoice(BaseNoteStatusService.app, {
				title: `Delete "${template.name}"?`,
				message: [
					"This removes the template and its statuses from Note Status.",
					...(usedBy
						? [
								`${notesUse(usedBy)} its statuses. They keep the value, which will show as an unknown status.`,
							]
						: []),
				],
				choices: [
					{ id: "delete", label: "Delete", variant: "warning" },
				],
			})
				.then((choice) => {
					if (choice !== "delete") return;
					const { templates, enabledTemplates } =
						settingsService.settings;
					onChange(
						"templates",
						templates.filter((item) => item.id !== templateId),
					);
					onChange(
						"enabledTemplates",
						enabledTemplates.filter((id) => id !== templateId),
					);
				})
				.catch(console.error);
		},
		[onChange],
	);

	return (
		<div>
			<h3 {...settingAnchorProps("templates")}>
				{SEARCHABLE_SETTINGS.templates.name}
			</h3>
			<p>
				Browse the marketplace to find common status workflows or create
				your own custom templates.
			</p>

			<div className="template-section">
				<div className="template-settings-actions">
					<button
						className="mod-cta marketplace-browse-btn"
						onClick={() =>
							new MarketplaceBrowseModal(
								BaseNoteStatusService.app,
								handleInstallTemplate,
							).open()
						}
					>
						<ObsidianIcon name="globe" size={16} />
						Browse Marketplace
					</button>
					<button
						className="template-create-btn"
						onClick={() => openEditor()}
					>
						+ Create Template
					</button>
				</div>
				<div className="template-list">
					{(settings.templates || []).map((template) => (
						<TemplateItem
							key={template.id}
							template={template}
							isEnabled={(
								settings.enabledTemplates || []
							).includes(template.id)}
							onToggle={setTemplateEnabled}
							onEdit={openEditor}
							onDuplicate={handleDuplicateTemplate}
							onDelete={handleDeleteTemplate}
							onShare={(item) =>
								new MarketplaceShareModal(
									BaseNoteStatusService.app,
									item,
								).open()
							}
						/>
					))}
				</div>
			</div>
		</div>
	);
};
