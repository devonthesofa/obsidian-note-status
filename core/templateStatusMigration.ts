import { TFile } from "obsidian";
import {
	PluginSettings,
	StatusFrontmatterMapping,
} from "@/types/pluginSettings";
import { BaseNoteStatusService } from "./noteStatusService";
import statusStoreManager from "./statusStoreManager";
import { getFrontmatterKeysForFile } from "./statusKeyHelpers";
import eventBus from "./eventBus";

/**
 * Status values are stored in notes as "templateId:name", or as a bare
 * "name" that resolves to the first enabled status with that name. When a
 * template changes its ID or renames statuses, these helpers find the
 * values that pointed to it and rewrite them, so notes keep their status.
 */

/** Returns the identifier to store instead, or the same one to keep it. */
export type IdentifierMapper = (identifier: string) => string;

export type TemplateIdentityChange = {
	fromTemplateId: string;
	toTemplateId: string;
	/** Old status name → new status name. */
	renamedStatuses: Map<string, string>;
};

const parse = (identifier: string) =>
	BaseNoteStatusService.parseStatusIdentifier(identifier);

const format = (templateId: string | undefined, name: string) =>
	BaseNoteStatusService.formatStatusIdentifier({ templateId, name });

/**
 * Whether a bare name currently resolves to a status of the template. It
 * reads the live settings, so call it before saving the change.
 */
const resolvesToTemplate = (name: string, templateId: string): boolean =>
	BaseNoteStatusService.resolveStatusFromIdentifier(name)?.templateId ===
	templateId;

/** Build the mapper while the settings still hold the old template. */
export const createIdentifierMapper = (
	change: TemplateIdentityChange,
): IdentifierMapper => {
	const { fromTemplateId, toTemplateId, renamedStatuses } = change;
	const bareNames = new Set(
		[...renamedStatuses.keys()].filter((name) =>
			resolvesToTemplate(name, fromTemplateId),
		),
	);

	return (identifier) => {
		const { templateId, name } = parse(identifier);
		if (templateId === fromTemplateId) {
			return format(toTemplateId, renamedStatuses.get(name) ?? name);
		}
		if (!templateId && bareNames.has(name)) {
			return renamedStatuses.get(name) ?? name;
		}
		return identifier;
	};
};

/**
 * Matches the values that point to a template, or only to some of its
 * statuses. Build it while the settings still hold the template.
 */
export const createTemplateStatusMatcher = (
	templateId: string,
	statusNames?: Set<string>,
): ((identifier: string) => boolean) => {
	const bareNames = new Map<string, boolean>();
	return (identifier) => {
		const parsed = parse(identifier);
		if (statusNames && !statusNames.has(parsed.name)) return false;
		if (parsed.templateId) return parsed.templateId === templateId;
		if (!bareNames.has(parsed.name)) {
			bareNames.set(
				parsed.name,
				resolvesToTemplate(parsed.name, templateId),
			);
		}
		return bareNames.get(parsed.name) ?? false;
	};
};

type StatusValues = { file: TFile; key: string; values: string[] };

const collectStatusValues = (): StatusValues[] => {
	const collected: StatusValues[] = [];
	for (const file of BaseNoteStatusService.app.vault.getFiles()) {
		const store = statusStoreManager.getStoreForFile(file);
		for (const key of getFrontmatterKeysForFile(file)) {
			const values = store.getStatuses(file, key);
			if (values.length) collected.push({ file, key, values });
		}
	}
	return collected;
};

/** Number of notes with at least one status value that matches. */
export const countNotesWithStatus = (
	matches: (identifier: string) => boolean,
): number => {
	const files = new Set<TFile>();
	collectStatusValues().forEach(({ file, values }) => {
		if (values.some(matches)) files.add(file);
	});
	return files.size;
};

const unique = (values: string[]) => [...new Set(values)];

/** Rewrite every stored status value; returns the number of notes updated. */
export const rewriteStatusValues = async (
	mapper: IdentifierMapper,
): Promise<number> => {
	const targets = collectStatusValues().filter(({ values }) =>
		values.some((value) => mapper(value) !== value),
	);
	const updated = new Set<TFile>();

	for (const { file, key } of targets) {
		const store = statusStoreManager.getStoreForFile(file);
		const changed = await store.mutateStatuses(
			file,
			key,
			(current) => {
				const next = unique(current.map(mapper));
				const hasChanged =
					next.length !== current.length ||
					next.some((value, index) => value !== current[index]);
				return hasChanged
					? { hasChanged: true, nextStatuses: next }
					: { hasChanged: false };
			},
			{ storeAsArray: true, keepExistingShape: true },
		);
		if (changed) updated.add(file);
	}

	updated.forEach((file) => eventBus.publish("status-changed", { file }));
	return updated.size;
};

const remapMapping = (
	mapping: StatusFrontmatterMapping,
	change: TemplateIdentityChange,
	mapper: IdentifierMapper,
): StatusFrontmatterMapping => {
	if (mapping.scope === "template") {
		return mapping.templateId === change.fromTemplateId
			? { ...mapping, templateId: change.toTemplateId }
			: mapping;
	}
	const mapped = parse(
		mapper(format(mapping.templateId, mapping.statusName)),
	);
	if (
		mapped.name === mapping.statusName &&
		mapped.templateId === mapping.templateId
	) {
		return mapping;
	}
	return {
		...mapping,
		templateId: mapped.templateId,
		statusName: mapped.name,
	};
};

/**
 * The settings that reference the template's statuses or ID, rewritten.
 * Only the settings that change are returned.
 */
export const remapSettingsReferences = (
	settings: PluginSettings,
	change: TemplateIdentityChange,
	mapper: IdentifierMapper,
): Partial<PluginSettings> => {
	const result: Partial<PluginSettings> = {};

	const quickCommands = settings.quickStatusCommands ?? [];
	const nextQuickCommands = unique(quickCommands.map(mapper));
	if (nextQuickCommands.join("\n") !== quickCommands.join("\n")) {
		result.quickStatusCommands = nextQuickCommands;
	}

	const defaultStatus = settings.defaultStatusForNewNotes;
	if (defaultStatus && mapper(defaultStatus) !== defaultStatus) {
		result.defaultStatusForNewNotes = mapper(defaultStatus);
	}

	const mappings = settings.statusFrontmatterMappings ?? [];
	const nextMappings = mappings.map((mapping) =>
		remapMapping(mapping, change, mapper),
	);
	if (nextMappings.some((mapping, index) => mapping !== mappings[index])) {
		result.statusFrontmatterMappings = nextMappings;
	}

	if (change.fromTemplateId !== change.toTemplateId) {
		const enabled = settings.enabledTemplates ?? [];
		if (enabled.includes(change.fromTemplateId)) {
			result.enabledTemplates = unique(
				enabled.map((id) =>
					id === change.fromTemplateId ? change.toTemplateId : id,
				),
			);
		}
	}

	return result;
};
