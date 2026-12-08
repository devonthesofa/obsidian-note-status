import React, { useEffect, useRef, useState } from "react";
import { NoteStatus } from "@/types/noteStatus";
import { Input } from "@/components/atoms/Input";
import { ObsidianIcon } from "@/components/atoms/ObsidianIcon";
import { StatusIcon } from "@/components/atoms/StatusIcon";
import { IconSelectionField } from "./IconSelectionField";
import type { EditorStatus } from "./TemplateEditorModal";

type TemplateStatusRowProps = {
	item: EditorStatus;
	index: number;
	count: number;
	error?: string;
	isDragging: boolean;
	autoFocus: boolean;
	onChange: (key: string, changes: Partial<NoteStatus>) => void;
	onRemove: (key: string) => void;
	onMove: (from: number, to: number) => void;
	onDragStart: (key: string) => void;
	onDragEnd: () => void;
};

export const TemplateStatusRow: React.FC<TemplateStatusRowProps> = ({
	item,
	index,
	count,
	error,
	isDragging,
	autoFocus,
	onChange,
	onRemove,
	onMove,
	onDragStart,
	onDragEnd,
}) => {
	const { key, status } = item;
	const [isOpen, setIsOpen] = useState(false);
	const nameRef = useRef<HTMLInputElement>(null);
	const hasIcon = Boolean(status.icon || status.lucideIcon);

	useEffect(() => {
		if (autoFocus) nameRef.current?.focus();
	}, [autoFocus]);

	const className = [
		"template-status-row",
		isDragging ? "is-dragging" : "",
		isOpen ? "is-open" : "",
		error ? "has-error" : "",
	]
		.filter(Boolean)
		.join(" ");

	return (
		<div className={className}>
			<div className="template-status-row__main">
				<button
					type="button"
					className="clickable-icon template-status-row__handle"
					aria-label={`Move ${status.name || "status"}: drag, or use the arrow keys`}
					onPointerDown={(e) => {
						if (e.button !== 0) return;
						e.preventDefault();
						e.currentTarget.setPointerCapture(e.pointerId);
						onDragStart(key);
					}}
					onPointerUp={onDragEnd}
					onPointerCancel={onDragEnd}
					onKeyDown={(e) => {
						if (e.key === "ArrowUp" || e.key === "ArrowDown") {
							e.preventDefault();
							onMove(
								index,
								index + (e.key === "ArrowUp" ? -1 : 1),
							);
						}
					}}
				>
					<ObsidianIcon name="grip-vertical" size={16} />
				</button>
				<button
					type="button"
					className="template-status-row__icon"
					style={{ color: status.color }}
					aria-label="Icon and description"
					aria-expanded={isOpen}
					onClick={() => setIsOpen((open) => !open)}
				>
					{hasIcon ? (
						<StatusIcon
							icon={status.icon}
							lucideIcon={status.lucideIcon}
							size={16}
						/>
					) : (
						<ObsidianIcon name="smile-plus" size={16} />
					)}
				</button>
				{/* Hidden label text: an aria-label would show Obsidian's
				    tooltip on every hover of the field. */}
				<label className="template-status-row__name">
					<span className="note-status-visually-hidden">
						Status name
					</span>
					<Input
						ref={nameRef}
						variant="text"
						value={status.name}
						onChange={(name) => onChange(key, { name })}
						placeholder="Status name"
					/>
				</label>
				<label className="template-status-row__color">
					<span className="note-status-visually-hidden">Color</span>
					<Input
						variant="color"
						value={status.color || "#888888"}
						onChange={(color) => onChange(key, { color })}
					/>
				</label>
				<button
					type="button"
					className="clickable-icon template-status-row__toggle"
					aria-label={isOpen ? "Hide details" : "Show details"}
					aria-expanded={isOpen}
					onClick={() => setIsOpen((open) => !open)}
				>
					<ObsidianIcon
						name={isOpen ? "chevron-up" : "chevron-down"}
						size={16}
					/>
				</button>
				<button
					type="button"
					className="clickable-icon template-status-row__remove"
					aria-label={`Remove ${status.name || "status"}`}
					disabled={count <= 1}
					onClick={() => onRemove(key)}
				>
					<ObsidianIcon name="trash-2" size={16} />
				</button>
			</div>
			{error && <div className="template-status-row__error">{error}</div>}
			{isOpen && (
				<div className="template-status-row__details">
					<IconSelectionField
						emojiValue={status.icon}
						onEmojiChange={(icon) => onChange(key, { icon })}
						emojiLabel="Emoji"
						emojiPlaceholder="e.g. ✅"
						emojiHint="Used where a Lucide icon is not set."
						lucideValue={status.lucideIcon || ""}
						onLucideChange={(lucideIcon) =>
							onChange(key, { lucideIcon })
						}
						lucideLabel="Lucide icon"
						lucidePlaceholder="Browse Lucide icons"
					/>
					<label className="template-status-row__label">
						Description
						<Input
							variant="text"
							value={status.description || ""}
							onChange={(description) =>
								onChange(key, { description })
							}
							placeholder="Optional, shown in tooltips"
						/>
					</label>
				</div>
			)}
		</div>
	);
};
