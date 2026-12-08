import React from "react";
import { PluginSettings } from "@/types/pluginSettings";
import { Input } from "../atoms/Input";
import { Select } from "../atoms/Select";
import { SettingItem } from "./SettingItem";
import { IconSelectionField } from "./IconSelectionField";
import { BasesPropertyLabelsSettings } from "./BasesPropertyLabelsSettings";

export type Props = {
	settings: PluginSettings;
	onChange: (key: keyof PluginSettings, value: unknown) => void;
};

export const StatusBarSettings: React.FC<Props> = ({ settings, onChange }) => {
	const handleCheckbox =
		(key: keyof PluginSettings) =>
		(e: React.ChangeEvent<HTMLInputElement>) =>
			onChange(key, e.target.checked);

	return (
		<div className="ui-settings__group">
			<h3>Status Bar</h3>

			<SettingItem setting="showStatusBar">
				<input
					type="checkbox"
					checked={settings.showStatusBar}
					onChange={handleCheckbox("showStatusBar")}
				/>
			</SettingItem>

			<SettingItem setting="autoHideStatusBar">
				<input
					type="checkbox"
					checked={settings.autoHideStatusBar}
					onChange={handleCheckbox("autoHideStatusBar")}
				/>
			</SettingItem>

			<SettingItem setting="enableStatusOverviewPopup">
				<input
					type="checkbox"
					checked={settings.enableStatusOverviewPopup ?? true}
					onChange={handleCheckbox("enableStatusOverviewPopup")}
				/>
			</SettingItem>

			<SettingItem setting="statusBarShowTemplateName">
				<Select
					options={[
						{
							value: "never",
							display: "Never show template names",
						},
						{
							value: "auto",
							display: "Show only when status names conflict",
						},
						{
							value: "always",
							display: "Always show template names",
						},
					]}
					defaultValue={settings.statusBarShowTemplateName || "auto"}
					onChange={(value) =>
						onChange("statusBarShowTemplateName", value)
					}
				/>
			</SettingItem>

			<SettingItem setting="statusBarBadgeStyle">
				<Select
					options={[
						{ value: "accent", display: "Accent stripe (default)" },
						{ value: "filled", display: "Solid background" },
						{ value: "dot", display: "Dot marker" },
					]}
					defaultValue={settings.statusBarBadgeStyle || "accent"}
					onChange={(value) => onChange("statusBarBadgeStyle", value)}
				/>
			</SettingItem>

			<SettingItem setting="statusBarBadgeContentMode">
				<Select
					options={[
						{
							value: "icon-text",
							display: "Icon + text (default)",
						},
						{ value: "icon", display: "Icon only" },
						{ value: "text", display: "Text only" },
						{ value: "none", display: "Empty badge (accent only)" },
					]}
					defaultValue={
						settings.statusBarBadgeContentMode || "icon-text"
					}
					onChange={(value) =>
						onChange("statusBarBadgeContentMode", value)
					}
				/>
			</SettingItem>

			<h4>No Status Display</h4>

			<SettingItem setting="statusBarNoStatusText">
				<Input
					variant="text"
					value={settings.statusBarNoStatusText}
					onChange={(value) =>
						onChange("statusBarNoStatusText", value)
					}
					className="ui-settings__no-status-input"
					placeholder="No status"
				/>
			</SettingItem>

			<SettingItem setting="statusBarShowNoStatusIcon">
				<input
					type="checkbox"
					checked={settings.statusBarShowNoStatusIcon || false}
					onChange={handleCheckbox("statusBarShowNoStatusIcon")}
				/>
			</SettingItem>

			<SettingItem setting="statusBarShowNoStatusText">
				<input
					type="checkbox"
					checked={settings.statusBarShowNoStatusText ?? true}
					onChange={handleCheckbox("statusBarShowNoStatusText")}
				/>
			</SettingItem>
		</div>
	);
};

export const EditorToolbarSettings: React.FC<Props> = ({
	settings,
	onChange,
}) => {
	const handleCheckbox =
		(key: keyof PluginSettings) =>
		(e: React.ChangeEvent<HTMLInputElement>) =>
			onChange(key, e.target.checked);

	return (
		<div className="ui-settings__group">
			<h3>Editor Toolbar</h3>

			<SettingItem setting="showEditorToolbarButton">
				<input
					type="checkbox"
					checked={settings.showEditorToolbarButton ?? true}
					onChange={handleCheckbox("showEditorToolbarButton")}
				/>
			</SettingItem>

			<SettingItem setting="editorToolbarButtonPosition">
				<Select
					options={[
						{ value: "left", display: "Left side of toolbar" },
						{
							value: "right",
							display: "Right side (after all buttons)",
						},
						{
							value: "right-before",
							display: "Right side (before action buttons)",
						},
					]}
					defaultValue={
						settings.editorToolbarButtonPosition || "right"
					}
					onChange={(value) =>
						onChange("editorToolbarButtonPosition", value)
					}
				/>
			</SettingItem>

			<SettingItem setting="editorToolbarButtonDisplay">
				<Select
					options={[
						{ value: "all-notes", display: "All open notes" },
						{ value: "active-only", display: "Active note only" },
					]}
					defaultValue={
						settings.editorToolbarButtonDisplay || "all-notes"
					}
					onChange={(value) =>
						onChange("editorToolbarButtonDisplay", value)
					}
				/>
			</SettingItem>
		</div>
	);
};

export const FileExplorerSettings: React.FC<Props> = ({
	settings,
	onChange,
}) => {
	const handleCheckbox =
		(key: keyof PluginSettings) =>
		(e: React.ChangeEvent<HTMLInputElement>) =>
			onChange(key, e.target.checked);

	return (
		<div className="ui-settings__group">
			<h3>File Explorer</h3>

			<SettingItem setting="showStatusIconsInExplorer">
				<input
					type="checkbox"
					checked={settings.showStatusIconsInExplorer}
					onChange={handleCheckbox("showStatusIconsInExplorer")}
				/>
			</SettingItem>

			<SettingItem setting="fileExplorerIconPosition">
				<Select
					options={[
						{ display: "Filename left", value: "file-name-left" },
						{ display: "Filename right", value: "file-name-right" },
						{ display: "Absolute right", value: "absolute-right" },
					]}
					defaultValue={settings.fileExplorerIconPosition}
					onChange={(value) =>
						onChange("fileExplorerIconPosition", value)
					}
				/>
			</SettingItem>

			<SettingItem setting="hideUnknownStatusInExplorer">
				<input
					type="checkbox"
					checked={settings.hideUnknownStatusInExplorer || false}
					onChange={handleCheckbox("hideUnknownStatusInExplorer")}
				/>
			</SettingItem>

			<SettingItem setting="fileExplorerColorFileName">
				<input
					type="checkbox"
					checked={settings.fileExplorerColorFileName || false}
					onChange={handleCheckbox("fileExplorerColorFileName")}
				/>
			</SettingItem>

			<SettingItem setting="fileExplorerColorBlock">
				<input
					type="checkbox"
					checked={settings.fileExplorerColorBlock || false}
					onChange={handleCheckbox("fileExplorerColorBlock")}
				/>
			</SettingItem>

			<h4>Additional status visualization in file explorer</h4>

			<SettingItem setting="fileExplorerLeftBorder">
				<input
					type="checkbox"
					checked={settings.fileExplorerLeftBorder || false}
					onChange={handleCheckbox("fileExplorerLeftBorder")}
				/>
			</SettingItem>

			<SettingItem setting="fileExplorerStatusDot">
				<input
					type="checkbox"
					checked={settings.fileExplorerStatusDot || false}
					onChange={handleCheckbox("fileExplorerStatusDot")}
				/>
			</SettingItem>

			<SettingItem setting="fileExplorerUnderlineFileName">
				<input
					type="checkbox"
					checked={settings.fileExplorerUnderlineFileName || false}
					onChange={handleCheckbox("fileExplorerUnderlineFileName")}
				/>
			</SettingItem>

			<SettingItem setting="fileExplorerIconFrame">
				<Select
					options={[
						{ value: "never", display: "Never show a frame" },
						{ value: "always", display: "Always show a frame" },
					]}
					defaultValue={settings.fileExplorerIconFrame || "never"}
					onChange={(value) =>
						onChange("fileExplorerIconFrame", value)
					}
				/>
			</SettingItem>

			<SettingItem setting="fileExplorerIconColorMode">
				<Select
					options={[
						{
							value: "status",
							display: "Use custom status colors",
						},
						{ value: "theme", display: "Use theme default colors" },
					]}
					defaultValue={
						settings.fileExplorerIconColorMode || "status"
					}
					onChange={(value) =>
						onChange("fileExplorerIconColorMode", value)
					}
				/>
			</SettingItem>
		</div>
	);
};

export const BasesSettings: React.FC<Props> = ({ settings, onChange }) => (
	<div className="ui-settings__group">
		<h3>Bases</h3>

		<SettingItem setting="showStatusPillsInBasesCards">
			<input
				type="checkbox"
				checked={settings.showStatusPillsInBasesCards}
				onChange={(e) =>
					onChange("showStatusPillsInBasesCards", e.target.checked)
				}
			/>
		</SettingItem>

		<SettingItem setting="showStatusPillsInBasesTable">
			<input
				type="checkbox"
				checked={settings.showStatusPillsInBasesTable}
				onChange={(e) =>
					onChange("showStatusPillsInBasesTable", e.target.checked)
				}
			/>
		</SettingItem>

		<SettingItem setting="basesCardStatusOverflow">
			<Select
				options={[
					{ value: "group", display: "Group in a counter" },
					{ value: "scroll", display: "Scroll horizontally" },
					{ value: "wrap", display: "Wrap and scroll vertically" },
				]}
				defaultValue={settings.basesCardStatusOverflow}
				onChange={(value) => onChange("basesCardStatusOverflow", value)}
			/>
		</SettingItem>

		<SettingItem setting="basesStatusPropertyLabels" vertical>
			<BasesPropertyLabelsSettings
				settings={settings}
				onChange={onChange}
			/>
		</SettingItem>
	</div>
);

export const UnknownStatusAppearanceSettings: React.FC<Props> = ({
	settings,
	onChange,
}) => (
	<div className="ui-settings__group">
		<h3>Unknown / No-Status Appearance</h3>

		<SettingItem setting="unknownStatusIcon" vertical>
			<IconSelectionField
				emojiValue={settings.unknownStatusIcon}
				onEmojiChange={(value) => onChange("unknownStatusIcon", value)}
				emojiPlaceholder="❓"
				emojiHint="Type any emoji or text fallback."
				lucideValue={settings.unknownStatusLucideIcon || ""}
				onLucideChange={(value) =>
					onChange("unknownStatusLucideIcon", value)
				}
				lucidePlaceholder="Choose Lucide icon"
				lucideHint="Matches the Obsidian toolbar style."
			/>
		</SettingItem>

		<SettingItem setting="unknownStatusColor">
			<Input
				variant="color"
				value={settings.unknownStatusColor || "#8b949e"}
				onChange={(value) => onChange("unknownStatusColor", value)}
				placeholder="No status"
			/>
		</SettingItem>
	</div>
);

export const ExperimentalSettings: React.FC<Props> = ({
	settings,
	onChange,
}) => {
	const handleCheckbox =
		(key: keyof PluginSettings) =>
		(e: React.ChangeEvent<HTMLInputElement>) =>
			onChange(key, e.target.checked);

	return (
		<div className="ui-settings__group">
			<h3>Experimental features</h3>

			<SettingItem setting="enableExperimentalFeatures">
				<input
					type="checkbox"
					checked={settings.enableExperimentalFeatures || false}
					onChange={handleCheckbox("enableExperimentalFeatures")}
				/>
			</SettingItem>

			<SettingItem setting="enableStatusDashboard">
				<input
					type="checkbox"
					disabled={!settings.enableExperimentalFeatures}
					checked={settings.enableStatusDashboard || false}
					onChange={handleCheckbox("enableStatusDashboard")}
				/>
			</SettingItem>

			<SettingItem setting="enableGroupedStatusView">
				<input
					type="checkbox"
					disabled={!settings.enableExperimentalFeatures}
					checked={settings.enableGroupedStatusView || false}
					onChange={handleCheckbox("enableGroupedStatusView")}
				/>
			</SettingItem>
		</div>
	);
};
