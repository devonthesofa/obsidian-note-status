import React, { useState, useCallback, useEffect } from "react";
import { App, Modal, Notice } from "obsidian";
import { createRoot, Root } from "react-dom/client";
import { StatusTemplate } from "@/types/pluginSettings";
import { ObsidianIcon } from "../atoms/ObsidianIcon";

interface MarketplaceShareProps {
	template: StatusTemplate;
}

const MarketplaceShare: React.FC<MarketplaceShareProps> = ({ template }) => {
	const [copied, setCopied] = useState(false);

	const marketplaceTemplate = {
		...template,
		id: template.id.replace(/^custom-/, ""),
		statuses: template.statuses.map((s) => ({
			...s,
			templateId: template.id.replace(/^custom-/, ""),
		})),
	};

	const jsonString = JSON.stringify(marketplaceTemplate, null, 2);
	const filename = `${marketplaceTemplate.id}.json`;

	const handleCopy = useCallback(() => {
		navigator.clipboard
			.writeText(jsonString)
			.then(() => setCopied(true))
			.catch((error: unknown) => {
				console.error(error);
				new Notice("Could not copy template JSON.");
			});
	}, [jsonString]);

	useEffect(() => {
		if (!copied) return;
		const timer = window.setTimeout(() => setCopied(false), 2000);
		return () => window.clearTimeout(timer);
	}, [copied]);

	return (
		<div className="marketplace-share">
			<div>
				<p>
					Share your template with the community by following these
					steps:
				</p>

				<ol className="marketplace-steps">
					<li>
						<strong>Copy</strong> the template JSON data below.
					</li>
					<li>
						Go to the <strong>templates folder</strong> in the
						official repository:
						<br />
						<a
							href="https://github.com/devonthesofa/obsidian-note-status/tree/master/templates"
							target="_blank"
							rel="noopener noreferrer"
						>
							github.com/devonthesofa/obsidian-note-status/templates
						</a>
					</li>
					<li>
						Click <strong>Add file</strong> &gt;{" "}
						<strong>Create new file</strong>.
					</li>
					<li>
						Name it <code>{filename}</code> and{" "}
						<strong>paste</strong> the content.
					</li>
					<li>
						Click <strong>Propose new file</strong> and submit the
						Pull Request.
					</li>
				</ol>

				<p className="marketplace-note">
					<em>
						Note: Submissions are reviewed by maintainers. Once
						verified, your template will be included in the next
						plugin update for all users!
					</em>
				</p>

				<div className="marketplace-json-preview">
					<div className="json-preview-header">
						<span>{filename}</span>
						<button
							className={`copy-btn ${copied ? "success" : ""}`}
							onClick={handleCopy}
						>
							<ObsidianIcon
								name={copied ? "check" : "copy"}
								size={14}
							/>
							{copied ? "Copied!" : "Copy JSON"}
						</button>
					</div>
					<pre>{jsonString}</pre>
				</div>
			</div>
		</div>
	);
};

export class MarketplaceShareModal extends Modal {
	private root: Root | null = null;

	constructor(
		app: App,
		private readonly template: StatusTemplate,
	) {
		super(app);
	}

	onOpen(): void {
		this.titleEl.setText("Submit to marketplace");
		this.modalEl.addClass("note-status-marketplace-modal");
		this.root = createRoot(this.contentEl);
		this.root.render(<MarketplaceShare template={this.template} />);
	}

	onClose(): void {
		this.root?.unmount();
		this.root = null;
		this.contentEl.empty();
	}
}
