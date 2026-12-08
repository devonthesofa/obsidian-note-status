import React, { useMemo } from "react";
import { StatusTemplate } from "@/types/pluginSettings";
import { StatusDisplay } from "../atoms/StatusDisplay";
import { isCustomTemplate, isTemplateModified } from "@/utils/templateUtils";
import { ObsidianIcon } from "../atoms/ObsidianIcon";

interface TemplateItemProps {
	template: StatusTemplate;
	isEnabled: boolean;
	onToggle: (templateId: string, enabled: boolean) => void;
	onEdit?: (template: StatusTemplate) => void;
	onDuplicate?: (template: StatusTemplate) => void;
	onDelete?: (templateId: string) => void;
	onShare?: (template: StatusTemplate) => void;
}

interface TemplateActionProps {
	icon: string;
	label: string;
	onClick: () => void;
	className?: string;
}

const TemplateAction: React.FC<TemplateActionProps> = ({
	icon,
	label,
	onClick,
	className,
}) => (
	<button
		type="button"
		className={["clickable-icon", "template-item__action", className]
			.filter(Boolean)
			.join(" ")}
		aria-label={label}
		title={label}
		onClick={onClick}
	>
		<ObsidianIcon name={icon} size={16} />
	</button>
);

export const TemplateItem: React.FC<TemplateItemProps> = ({
	template,
	isEnabled,
	onToggle,
	onEdit,
	onDuplicate,
	onDelete,
	onShare,
}) => {
	const isCustom = useMemo(() => isCustomTemplate(template), [template]);
	const isModified = useMemo(
		() => !isCustom && isTemplateModified(template),
		[isCustom, template],
	);

	const toggle = () => onToggle(template.id, !isEnabled);

	return (
		<div
			className={`template-item ${isEnabled ? "is-enabled" : "is-disabled"}`}
		>
			<div className="template-item__header">
				<div className="template-item__title">
					<span className="template-item__name">{template.name}</span>
					{isCustom ? (
						<span className="template-badge badge-accent">
							Custom
						</span>
					) : (
						<span className="template-badge badge-neutral">
							Marketplace
						</span>
					)}
					{isModified && (
						<span className="template-badge badge-warning">
							Modified
						</span>
					)}
				</div>
				<div className="template-item__controls">
					{isCustom && onShare && (
						<TemplateAction
							icon="share"
							label="Submit to marketplace"
							onClick={() => onShare(template)}
						/>
					)}
					{onDuplicate && (
						<TemplateAction
							icon="copy"
							label="Duplicate template"
							onClick={() => onDuplicate(template)}
						/>
					)}
					{onEdit && (
						<TemplateAction
							icon="pencil"
							label="Edit template"
							onClick={() => onEdit(template)}
						/>
					)}
					{onDelete && (
						<TemplateAction
							icon="trash-2"
							label="Delete template"
							className="template-item__action--danger"
							onClick={() => onDelete(template.id)}
						/>
					)}
					<div
						className={`checkbox-container ${isEnabled ? "is-enabled" : ""}`}
						role="switch"
						aria-checked={isEnabled}
						aria-label={`Use ${template.name}`}
						title={isEnabled ? "Enabled" : "Disabled"}
						tabIndex={0}
						onClick={toggle}
						onKeyDown={(e) => {
							if (e.key === " " || e.key === "Enter") {
								e.preventDefault();
								toggle();
							}
						}}
					>
						<input
							type="checkbox"
							checked={isEnabled}
							tabIndex={-1}
							readOnly
						/>
					</div>
				</div>
			</div>
			{(template.description || template.authorGithub) && (
				<div className="template-item__description">
					{template.description}
					{template.authorGithub && (
						<span className="template-item__author">
							{template.description && " · "}
							by{" "}
							<a
								href={`https://github.com/${template.authorGithub}`}
								target="_blank"
								rel="noopener noreferrer"
							>
								@{template.authorGithub}
							</a>
						</span>
					)}
				</div>
			)}
			<div className="template-statuses">
				{template.statuses.map((status, index) => (
					<StatusDisplay
						key={index}
						status={status}
						variant="template"
					/>
				))}
			</div>
		</div>
	);
};
