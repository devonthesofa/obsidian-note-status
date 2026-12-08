import React, { useState, useMemo } from "react";
import { App, Modal } from "obsidian";
import { createRoot, Root } from "react-dom/client";
import { StatusTemplate } from "@/types/pluginSettings";
import settingsService from "@/core/settingsService";
import {
	PREDEFINED_TEMPLATES,
	COMMUNITY_TEMPLATES,
} from "@/constants/predefinedTemplates";
import { StatusDisplay } from "../atoms/StatusDisplay";
import { ObsidianIcon } from "../atoms/ObsidianIcon";
import { SearchFilter } from "../atoms/SearchFilter";

interface MarketplaceBrowserProps {
	/** Returns whether the template was installed. */
	onInstall: (template: StatusTemplate) => boolean;
}

const getInstalledNames = () =>
	new Set(
		settingsService.settings.templates.map((t) => t.name.toLowerCase()),
	);

const MarketplaceBrowser: React.FC<MarketplaceBrowserProps> = ({
	onInstall,
}) => {
	const [installedNames, setInstalledNames] = useState(getInstalledNames);
	const [searchQuery, setSearchQuery] = useState("");
	const [languageFilter, setLanguageFilter] = useState("");
	const [typeFilter, setTypeFilter] = useState("");

	const allTemplates = useMemo(() => {
		return [...PREDEFINED_TEMPLATES, ...COMMUNITY_TEMPLATES];
	}, []);

	const availableLanguages = useMemo(() => {
		const langs = new Set<string>();
		allTemplates.forEach((t) => {
			if (t.language) langs.add(t.language);
		});
		return Array.from(langs).sort();
	}, [allTemplates]);

	const availableTypes = useMemo(() => {
		const types = new Set<string>();
		allTemplates.forEach((t) => {
			if (t.type) types.add(t.type);
		});
		return Array.from(types).sort();
	}, [allTemplates]);

	const filteredTemplates = useMemo(() => {
		return allTemplates.filter((t) => {
			const matchesSearch =
				t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
				t.description.toLowerCase().includes(searchQuery.toLowerCase());

			const matchesLanguage =
				!languageFilter || t.language === languageFilter;
			const matchesType = !typeFilter || t.type === typeFilter;

			return matchesSearch && matchesLanguage && matchesType;
		});
	}, [allTemplates, searchQuery, languageFilter, typeFilter]);

	const handleInstall = (template: StatusTemplate) => {
		if (onInstall(template)) setInstalledNames(getInstalledNames());
	};

	return (
		<div className="marketplace-browser">
			<div className="marketplace-filters">
				<SearchFilter
					value={searchQuery}
					onFilterChange={setSearchQuery}
					placeholder="Search templates..."
				/>
				{availableLanguages.length > 0 && (
					<select
						value={languageFilter}
						onChange={(e) => setLanguageFilter(e.target.value)}
						className="dropdown"
					>
						<option value="">All languages</option>
						{availableLanguages.map((lang) => (
							<option key={lang} value={lang}>
								{lang}
							</option>
						))}
					</select>
				)}
				{availableTypes.length > 0 && (
					<select
						value={typeFilter}
						onChange={(e) => setTypeFilter(e.target.value)}
						className="dropdown"
					>
						<option value="">All types</option>
						{availableTypes.map((type) => (
							<option key={type} value={type}>
								{type}
							</option>
						))}
					</select>
				)}
			</div>

			<div className="marketplace-browser__results">
				<div className="marketplace-grid">
					{filteredTemplates.map((template) => {
						const isInstalled = installedNames.has(
							template.name.toLowerCase(),
						);
						return (
							<div key={template.id} className="marketplace-card">
								<div className="marketplace-card-header">
									<div className="marketplace-card-title">
										{template.name}
									</div>
									<div className="marketplace-card-meta">
										<span
											className={`template-badge ${template.isPredefined ? "badge-accent" : "badge-info"}`}
										>
											{template.isPredefined
												? "Built-in"
												: "Community"}
										</span>
										{template.type && (
											<span className="template-badge badge-neutral">
												{template.type}
											</span>
										)}
										{template.language && (
											<span className="template-badge badge-neutral">
												{template.language}
											</span>
										)}
										{template.authorGithub && (
											<div className="marketplace-card-author">
												by{" "}
												<a
													href={`https://github.com/${template.authorGithub}`}
													target="_blank"
													rel="noopener noreferrer"
												>
													@{template.authorGithub}
												</a>
											</div>
										)}
									</div>
								</div>
								<div className="marketplace-card-description">
									{template.description}
								</div>
								<div className="marketplace-card-statuses">
									{template.statuses.map((status, idx) => (
										<StatusDisplay
											key={idx}
											status={status}
											variant="template"
										/>
									))}
								</div>
								<div className="marketplace-card-actions">
									<button
										className={`marketplace-install-btn ${
											isInstalled
												? "installed"
												: "mod-cta"
										}`}
										onClick={() =>
											!isInstalled &&
											handleInstall(template)
										}
										disabled={isInstalled}
									>
										<ObsidianIcon
											name={
												isInstalled
													? "check"
													: "download"
											}
											size={16}
										/>
										{isInstalled ? "Installed" : "Install"}
									</button>
								</div>
							</div>
						);
					})}
				</div>
				{filteredTemplates.length === 0 && (
					<div className="marketplace-empty">
						<ObsidianIcon name="search-x" size={48} />
						<p>No templates match your search.</p>
					</div>
				)}
			</div>
		</div>
	);
};

export class MarketplaceBrowseModal extends Modal {
	private root: Root | null = null;

	constructor(
		app: App,
		private readonly onInstall: (template: StatusTemplate) => boolean,
	) {
		super(app);
	}

	onOpen(): void {
		this.titleEl.setText("Template marketplace");
		this.modalEl.addClass("note-status-marketplace-modal");
		this.root = createRoot(this.contentEl);
		this.root.render(<MarketplaceBrowser onInstall={this.onInstall} />);
	}

	onClose(): void {
		this.root?.unmount();
		this.root = null;
		this.contentEl.empty();
	}
}
