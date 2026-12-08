import React, { useEffect, useState } from "react";
import { Notice } from "obsidian";
import { PluginSettings } from "@/types/pluginSettings";
import {
	SETTINGS_SECTIONS,
	SettingsSectionId,
} from "@/constants/settingsCatalog";
import { TemplateSettings } from "./TemplateSettings";
import { BehaviourSettings } from "./BehaviourSettings";
import { CustomStatusSettings } from "./CustomStatusSettings";
import { QuickCommandsSettings } from "./QuickCommandsSettings";
import { SynchronizationSettings } from "./SynchronizationSettings";
import {
	EditorToolbarSettings,
	ExperimentalSettings,
	FileExplorerSettings,
	BasesSettings,
	StatusBarSettings,
	UnknownStatusAppearanceSettings,
} from "./UISettings";

/** Asks the UI to open the section that contains a setting. */
export type SettingRevealRequest = {
	sectionId: SettingsSectionId;
};

export type Props = {
	settings: PluginSettings;
	onChange: (key: keyof PluginSettings, value: unknown) => void;
	/** A new object opens its section, even if the user collapsed it before. */
	reveal?: SettingRevealRequest;
};

const SettingsUI: React.FC<Props> = ({ settings, onChange, reveal }) => {
	const [localSettings, setLocalSettings] = useState(settings);
	const [expandedSections, setExpandedSections] = useState<
		Partial<Record<SettingsSectionId, boolean>>
	>({});

	useEffect(() => {
		setLocalSettings(settings);
	}, [settings]);

	// Adjust state while rendering so the section is open in the same render:
	// the settings search looks for the setting element right after rendering.
	const [handledReveal, setHandledReveal] = useState<
		SettingRevealRequest | undefined
	>(undefined);
	if (reveal && reveal !== handledReveal) {
		setHandledReveal(reveal);
		setExpandedSections((prev) => ({ ...prev, [reveal.sectionId]: true }));
	}

	const handleChange = (key: keyof PluginSettings, value: unknown) => {
		setLocalSettings((prev) => ({ ...prev, [key]: value }));
		onChange(key, value);
	};

	const handleSupportClick = (url: string, label: string) => {
		window.open(url);
		navigator.clipboard
			.writeText(url)
			.then(() => new Notice(`Copied ${label} URL to clipboard!`))
			.catch((error: unknown) => {
				console.error(error);
				new Notice(`Could not copy the ${label} URL.`);
			});
	};

	const sectionContent: Record<SettingsSectionId, React.ReactNode> = {
		"templates-statuses": (
			<div className="note-status-settings__stack">
				<TemplateSettings
					settings={localSettings}
					onChange={handleChange}
				/>
				<CustomStatusSettings
					settings={localSettings}
					onChange={handleChange}
				/>
			</div>
		),
		"quick-actions": (
			<QuickCommandsSettings
				settings={localSettings}
				onChange={handleChange}
			/>
		),
		"status-bar": (
			<StatusBarSettings
				settings={localSettings}
				onChange={handleChange}
			/>
		),
		"editor-toolbar": (
			<EditorToolbarSettings
				settings={localSettings}
				onChange={handleChange}
			/>
		),
		"file-explorer": (
			<FileExplorerSettings
				settings={localSettings}
				onChange={handleChange}
			/>
		),
		bases: (
			<BasesSettings settings={localSettings} onChange={handleChange} />
		),
		"unknown-appearance": (
			<UnknownStatusAppearanceSettings
				settings={localSettings}
				onChange={handleChange}
			/>
		),
		"behavior-storage": (
			<BehaviourSettings
				settings={localSettings}
				onChange={handleChange}
			/>
		),
		synchronization: (
			<SynchronizationSettings
				settings={localSettings}
				onChange={handleChange}
			/>
		),
		"experimental-features": (
			<ExperimentalSettings
				settings={localSettings}
				onChange={handleChange}
			/>
		),
	};

	return (
		<div className="note-status-settings">
			{SETTINGS_SECTIONS.map((section) => {
				const isOpen = expandedSections[section.id] ?? false;
				return (
					<div
						key={section.id}
						className={`note-status-section ${
							isOpen ? "is-open" : ""
						}`}
					>
						<button
							type="button"
							className="note-status-section__header"
							aria-expanded={isOpen}
							onClick={() =>
								setExpandedSections((prev) => ({
									...prev,
									[section.id]: !prev[section.id],
								}))
							}
						>
							<div className="note-status-section__title-block">
								<div className="setting-item-name">
									{section.label}
								</div>
								<div className="setting-item-description">
									{section.description}
								</div>
							</div>
							<span
								className="note-status-section__chevron"
								aria-hidden="true"
							>
								{isOpen ? "v" : ">"}
							</span>
						</button>
						{isOpen ? (
							<div className="note-status-section__content">
								{sectionContent[section.id]}
							</div>
						) : null}
					</div>
				);
			})}

			<div className="note-status-settings__intro">
				<p className="note-status-settings__description">
					Note Status keeps your vault aligned with clear,
					configurable workflows. Tune the sections below to match how
					you review notes, surface statuses, and keep storage tidy.
				</p>
				<div className="note-status-settings__support">
					<button
						className="note-status-settings__support-link"
						onClick={() =>
							handleSupportClick(
								"https://paypal.me/aleixsoler",
								"PayPal",
							)
						}
					>
						<img
							src="https://img.shields.io/badge/PayPal-00457C?style=for-the-badge&logo=paypal&logoColor=white"
							alt="PayPal"
							style={{ height: "20px" }}
						/>
						<span className="note-status-settings__support-link-label">
							Support via PayPal
						</span>
						<span className="note-status-settings__support-link-url">
							paypal.me/aleixsoler
						</span>
					</button>
					<button
						className="note-status-settings__support-link"
						onClick={() =>
							handleSupportClick(
								"https://buymeacoffee.com/aleixsoler",
								"Buy Me a Coffee",
							)
						}
					>
						<img
							src="https://img.shields.io/badge/Buy%20Me%20a%20Coffee-FFDD00?style=for-the-badge&logo=buy-me-a-coffee&logoColor=black"
							alt="Buy me a coffee"
							style={{ height: "20px" }}
						/>
						<span className="note-status-settings__support-link-label">
							Buy me a coffee
						</span>
						<span className="note-status-settings__support-link-url">
							buymeacoffee.com/aleixsoler
						</span>
					</button>
					<button
						className="note-status-settings__support-link"
						onClick={() =>
							handleSupportClick(
								"https://github.com/devonthesofa/obsidian-note-status",
								"GitHub",
							)
						}
					>
						<span className="note-status-settings__support-link-label">
							Star on GitHub
						</span>
						<span className="note-status-settings__support-link-url">
							github.com/devonthesofa/obsidian-note-status
						</span>
					</button>
				</div>
			</div>
		</div>
	);
};
export default SettingsUI;
