import { PluginSettings } from "@/types/pluginSettings";
import React, { useMemo } from "react";
import { SettingItem } from "./SettingItem";
import { FrontmatterMappingsSettings } from "./FrontmatterMappingsSettings";
import { BaseNoteStatusService } from "@/core/noteStatusService";

export type Props = {
	settings: PluginSettings;
	onChange: (key: keyof PluginSettings, value: unknown) => void;
};

export const BehaviourSettings: React.FC<Props> = ({ settings, onChange }) => {
	const availableStatuses = useMemo(() => {
		return BaseNoteStatusService.getAllAvailableStatuses();
	}, [
		settings.templates,
		settings.customStatuses,
		settings.enabledTemplates,
	]);

	return (
		<div>
			<h3>Status tag</h3>

			<SettingItem setting="defaultStatusForNewNotes">
				<select
					value={settings.defaultStatusForNewNotes || ""}
					onChange={(e) => {
						const value = e.target.value;
						onChange(
							"defaultStatusForNewNotes",
							value === "" ? null : value,
						);
					}}
				>
					<option value="">None</option>
					{availableStatuses.map((status) => {
						const identifier =
							BaseNoteStatusService.formatStatusIdentifier({
								templateId: status.templateId,
								name: status.name,
							});
						const displayName = status.templateId
							? `${status.name} (${status.templateId})`
							: status.name;
						return (
							<option key={identifier} value={identifier}>
								{displayName}
							</option>
						);
					})}
				</select>
			</SettingItem>

			<SettingItem setting="useMultipleStatuses">
				<input
					type="checkbox"
					checked={settings.useMultipleStatuses}
					onChange={(e) =>
						onChange("useMultipleStatuses", e.target.checked)
					}
				/>
			</SettingItem>

			<SettingItem setting="singleStatusStorageMode">
				<select
					disabled={settings.useMultipleStatuses}
					value={settings.singleStatusStorageMode || "list"}
					onChange={(e) =>
						onChange("singleStatusStorageMode", e.target.value)
					}
				>
					<option value="list">List (status: [in-progress])</option>
					<option value="string">String (status: in-progress)</option>
				</select>
			</SettingItem>

			<SettingItem setting="applyStatusRecursivelyToSubfolders">
				<input
					type="checkbox"
					checked={
						settings.applyStatusRecursivelyToSubfolders || false
					}
					onChange={(e) =>
						onChange(
							"applyStatusRecursivelyToSubfolders",
							e.target.checked,
						)
					}
				/>
			</SettingItem>

			<SettingItem setting="tagPrefix">
				<input
					type="text"
					value={settings.tagPrefix}
					onChange={(e) => {
						if (e.target.value.trim()) {
							onChange("tagPrefix", e.target.value.trim());
						}
					}}
				/>
			</SettingItem>

			<SettingItem setting="strictStatuses">
				<input
					type="checkbox"
					checked={settings.strictStatuses || false}
					onChange={(e) =>
						onChange("strictStatuses", e.target.checked)
					}
				/>
			</SettingItem>

			<SettingItem setting="statusFrontmatterMappings" vertical>
				<FrontmatterMappingsSettings
					settings={settings}
					onChange={onChange}
				/>
			</SettingItem>

			<SettingItem setting="writeMappedTagsToDefault">
				<input
					type="checkbox"
					checked={settings.writeMappedTagsToDefault || false}
					onChange={(e) =>
						onChange("writeMappedTagsToDefault", e.target.checked)
					}
				/>
			</SettingItem>

			<SettingItem setting="vaultSizeLimit">
				<input
					type="number"
					min="0"
					value={settings.vaultSizeLimit || 15000}
					onChange={(e) => {
						const value = parseInt(e.target.value) || 15000;
						onChange("vaultSizeLimit", value);
					}}
				/>
			</SettingItem>
		</div>
	);
};
