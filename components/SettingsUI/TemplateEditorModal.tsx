import React, {
	MutableRefObject,
	useCallback,
	useEffect,
	useMemo,
	useRef,
	useState,
} from "react";
import { App, Modal } from "obsidian";
import { createRoot, Root } from "react-dom/client";
import { StatusTemplate } from "@/types/pluginSettings";
import { NoteStatus } from "@/types/noteStatus";
import { Input } from "@/components/atoms/Input";
import { ObsidianIcon } from "@/components/atoms/ObsidianIcon";
import { SettingItem } from "./SettingItem";
import { TemplateStatusRow } from "./TemplateStatusRow";
import { isCustomTemplate, isTemplateNameUnique } from "@/utils/templateUtils";
import settingsService from "@/core/settingsService";
import { askChoice } from "./choiceModal";

export type TemplateEditorResult = {
	template: StatusTemplate;
	/** Old status name → new name, for the statuses the user renamed. */
	renamedStatuses: Map<string, string>;
	/** Names of the original statuses that were removed. */
	removedStatuses: Set<string>;
};

/** A status in the editor; the key stays the same while it is edited. */
export type EditorStatus = {
	key: string;
	originalName?: string;
	status: NoteStatus;
};

let nextStatusKey = 0;
const createStatusKey = () => `status-${nextStatusKey++}`;

const emptyStatus = (): NoteStatus => ({
	name: "",
	icon: "",
	lucideIcon: "",
	color: "#888888",
});

const toSlug = (value: string) =>
	value
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, "-")
		.replace(/^-+|-+$/g, "");

type TemplateEditorProps = {
	template?: StatusTemplate;
	onSave: (result: TemplateEditorResult) => Promise<boolean>;
	onCancel: () => void;
	dirtyRef: MutableRefObject<boolean>;
};

const TemplateEditor: React.FC<TemplateEditorProps> = ({
	template,
	onSave,
	onCancel,
	dirtyRef,
}) => {
	const isEditing = !!template;
	const isCustom = template ? isCustomTemplate(template) : true;

	const [name, setName] = useState(template?.name ?? "");
	const [id, setId] = useState(template?.id ?? "");
	const [isIdTouched, setIsIdTouched] = useState(isEditing);
	const [isIdUnlocked, setIsIdUnlocked] = useState(!isEditing);
	const [description, setDescription] = useState(template?.description ?? "");
	const [type, setType] = useState(template?.type ?? "");
	const [language, setLanguage] = useState(template?.language ?? "");
	const [authorGithub, setAuthorGithub] = useState(
		template?.authorGithub ?? "",
	);
	const [isAuthorUnlocked, setIsAuthorUnlocked] = useState(isCustom);
	const [items, setItems] = useState<EditorStatus[]>(() =>
		template?.statuses.length
			? template.statuses.map((status) => ({
					key: createStatusKey(),
					originalName: status.name,
					status: { ...status },
				}))
			: [{ key: createStatusKey(), status: emptyStatus() }],
	);
	const [newStatusKey, setNewStatusKey] = useState<string | null>(null);
	const [isSaving, setIsSaving] = useState(false);

	const templateId = id.trim();

	const buildTemplate = useCallback(
		(): StatusTemplate => ({
			...(template ?? {}),
			id: templateId,
			name: name.trim(),
			description: description.trim(),
			type: type.trim() || undefined,
			language: language.trim() || undefined,
			authorGithub: authorGithub.trim() || undefined,
			statuses: items
				.filter((item) => item.status.name.trim())
				.map((item) => ({
					...item.status,
					name: item.status.name.trim(),
					templateId,
				})),
		}),
		[
			template,
			templateId,
			name,
			description,
			type,
			language,
			authorGithub,
			items,
		],
	);

	const initialSnapshot = useRef<string | null>(null);
	const snapshot = JSON.stringify(buildTemplate());
	if (initialSnapshot.current === null) {
		initialSnapshot.current = snapshot;
	}
	useEffect(() => {
		dirtyRef.current = snapshot !== initialSnapshot.current;
	}, [snapshot, dirtyRef]);

	const statusErrors = useMemo(() => {
		const errors = new Map<string, string>();
		const seen = new Map<string, string>();
		items.forEach((item) => {
			const statusName = item.status.name.trim();
			if (!statusName) return;
			if (statusName.includes(":")) {
				errors.set(item.key, 'A status name cannot contain ":".');
				return;
			}
			if (seen.has(statusName)) {
				errors.set(item.key, "Another status has this name.");
				return;
			}
			seen.set(statusName, item.key);
		});
		return errors;
	}, [items]);

	const errors = useMemo(() => {
		const list: string[] = [];
		if (!name.trim()) {
			list.push("Enter a template name.");
		} else if (!isTemplateNameUnique(name.trim(), template?.id)) {
			list.push("Another template has this name.");
		}
		if (!templateId) {
			list.push("Enter a template ID.");
		} else if (
			templateId !== template?.id &&
			settingsService.settings.templates.some((t) => t.id === templateId)
		) {
			list.push("Another template has this ID.");
		}
		if (!description.trim()) list.push("Enter a description.");
		if (!items.some((item) => item.status.name.trim())) {
			list.push("Add at least one status with a name.");
		}
		if (statusErrors.size) list.push("Fix the highlighted statuses.");
		return list;
	}, [name, templateId, description, items, statusErrors, template?.id]);

	const handleNameChange = (value: string) => {
		setName(value);
		if (!isIdTouched) setId(toSlug(value));
	};

	const handleIdChange = (value: string) => {
		setId(value.toLowerCase().replace(/[^a-z0-9-]/g, ""));
		setIsIdTouched(true);
	};

	const updateStatus = useCallback(
		(key: string, changes: Partial<NoteStatus>) =>
			setItems((prev) =>
				prev.map((item) =>
					item.key === key
						? { ...item, status: { ...item.status, ...changes } }
						: item,
				),
			),
		[],
	);

	const removeStatus = useCallback(
		(key: string) =>
			setItems((prev) => prev.filter((item) => item.key !== key)),
		[],
	);

	const moveStatus = useCallback((from: number, to: number) => {
		setItems((prev) => {
			if (to < 0 || to >= prev.length || from === to) return prev;
			const next = [...prev];
			const [moved] = next.splice(from, 1);
			next.splice(to, 0, moved);
			return next;
		});
	}, []);

	const addStatus = () => {
		const key = createStatusKey();
		setItems((prev) => [...prev, { key, status: emptyStatus() }]);
		setNewStatusKey(key);
	};

	// Reordering by dragging the handle, with the pointer so it also works on
	// touch screens. The row follows the pointer past the middle of the next.
	const listRef = useRef<HTMLDivElement>(null);
	const [draggingKey, setDraggingKey] = useState<string | null>(null);

	const handleDragMove = (clientY: number) => {
		const rows = Array.from(
			listRef.current?.querySelectorAll<HTMLElement>(
				":scope > .template-status-row",
			) ?? [],
		);
		const from = items.findIndex((item) => item.key === draggingKey);
		if (from === -1) return;
		let before = rows.findIndex((row) => {
			const box = row.getBoundingClientRect();
			return clientY < box.top + box.height / 2;
		});
		if (before === -1) before = rows.length;
		moveStatus(from, before > from ? before - 1 : before);
	};

	const handleSave = async () => {
		if (errors.length || isSaving) return;
		const saved = buildTemplate();
		const finalNames = new Set(
			items.map((item) => item.status.name.trim()),
		);
		const renamedStatuses = new Map<string, string>();
		items.forEach(({ originalName, status }) => {
			const newName = status.name.trim();
			if (originalName && newName && newName !== originalName) {
				renamedStatuses.set(originalName, newName);
			}
		});
		const removedStatuses = new Set(
			(template?.statuses ?? [])
				.map((status) => status.name)
				.filter(
					(original) =>
						!items.some(
							(item) =>
								item.originalName === original &&
								item.status.name.trim(),
						) && !finalNames.has(original),
				),
		);
		setIsSaving(true);
		try {
			await onSave({ template: saved, renamedStatuses, removedStatuses });
		} finally {
			setIsSaving(false);
		}
	};

	return (
		<div className="note-status-template-editor">
			<div className="note-status-template-editor__body">
				<SettingItem name="Name">
					<Input
						variant="text"
						value={name}
						onChange={handleNameChange}
						placeholder="e.g. Project workflow"
					/>
				</SettingItem>

				<SettingItem
					name="Description"
					description="What the workflow is for."
				>
					<Input
						variant="text"
						value={description}
						onChange={setDescription}
						placeholder="e.g. Statuses for project management"
					/>
				</SettingItem>

				<SettingItem
					name="ID"
					description={
						isEditing
							? `Notes store statuses as "${templateId || "id"}:status". If you change it, you can update the notes when you save.`
							: `Notes store statuses as "${templateId || "id"}:status".`
					}
				>
					<div className="note-status-template-editor__inline">
						<Input
							variant="text"
							value={id}
							onChange={handleIdChange}
							placeholder="e.g. project-workflow"
							disabled={!isIdUnlocked}
						/>
						{!isIdUnlocked && (
							<button onClick={() => setIsIdUnlocked(true)}>
								Change
							</button>
						)}
					</div>
				</SettingItem>

				<div className="note-status-template-editor__statuses">
					<div className="note-status-template-editor__statuses-header">
						<div className="setting-item-name">Statuses</div>
						<div className="setting-item-description">
							Drag the handle to reorder. Open a status to choose
							its icon and description.
						</div>
					</div>
					<div
						ref={listRef}
						className="note-status-template-editor__status-list"
						onPointerMove={(e) =>
							draggingKey && handleDragMove(e.clientY)
						}
					>
						{items.map((item, index) => (
							<TemplateStatusRow
								key={item.key}
								item={item}
								index={index}
								count={items.length}
								error={statusErrors.get(item.key)}
								isDragging={draggingKey === item.key}
								autoFocus={newStatusKey === item.key}
								onChange={updateStatus}
								onRemove={removeStatus}
								onMove={moveStatus}
								onDragStart={setDraggingKey}
								onDragEnd={() => setDraggingKey(null)}
							/>
						))}
					</div>
					<button
						className="note-status-template-editor__add"
						onClick={addStatus}
					>
						<ObsidianIcon name="plus" size={16} />
						Add status
					</button>
				</div>

				<details className="note-status-template-editor__details">
					<summary>Marketplace details</summary>
					<SettingItem
						name="Type"
						description="e.g. Academic, Project Management, Writing, General."
					>
						<Input
							variant="text"
							value={type}
							onChange={setType}
							placeholder="Optional"
						/>
					</SettingItem>
					<SettingItem
						name="Language"
						description="Language of the status names."
					>
						<Input
							variant="text"
							value={language}
							onChange={setLanguage}
							placeholder="Optional"
						/>
					</SettingItem>
					<SettingItem
						name="Author"
						description={
							isCustom
								? "Your GitHub username, shown on the template."
								: "GitHub username of the original author."
						}
					>
						<div className="note-status-template-editor__inline">
							<Input
								variant="text"
								value={authorGithub}
								onChange={setAuthorGithub}
								placeholder="Optional"
								disabled={!isAuthorUnlocked}
							/>
							{!isAuthorUnlocked && (
								<button
									onClick={() => setIsAuthorUnlocked(true)}
								>
									Change
								</button>
							)}
						</div>
					</SettingItem>
				</details>
			</div>

			<div className="modal-button-container note-status-template-editor__footer">
				{errors.length > 0 && (
					<span className="note-status-template-editor__error">
						{errors[0]}
					</span>
				)}
				<button onClick={onCancel}>Cancel</button>
				<button
					className="mod-cta"
					onClick={() => {
						handleSave().catch(console.error);
					}}
					disabled={errors.length > 0 || isSaving}
				>
					{isEditing ? "Save" : "Create template"}
				</button>
			</div>
		</div>
	);
};

type TemplateEditorModalOptions = {
	template?: StatusTemplate;
	/** Resolves true when the template was saved and the editor can close. */
	onSave: (result: TemplateEditorResult) => Promise<boolean>;
};

export class TemplateEditorModal extends Modal {
	private root: Root | null = null;
	private readonly dirtyRef: MutableRefObject<boolean> = { current: false };
	private canClose = false;

	constructor(
		app: App,
		private readonly options: TemplateEditorModalOptions,
	) {
		super(app);
	}

	onOpen(): void {
		const { template, onSave } = this.options;
		this.titleEl.setText(template ? "Edit template" : "Create template");
		this.modalEl.addClass("note-status-template-editor-modal");
		this.root = createRoot(this.contentEl);
		this.root.render(
			<TemplateEditor
				template={template}
				dirtyRef={this.dirtyRef}
				onCancel={() => this.close()}
				onSave={async (result) => {
					const saved = await onSave(result);
					if (saved) this.closeWithoutAsking();
					return saved;
				}}
			/>,
		);
	}

	/** Escape, the close button and clicking outside ask before losing edits. */
	close(): void {
		if (this.canClose || !this.dirtyRef.current) {
			super.close();
			return;
		}
		askChoice(this.app, {
			title: "Discard changes?",
			message: ["The changes to this template have not been saved."],
			cancelLabel: "Keep editing",
			choices: [{ id: "discard", label: "Discard", variant: "warning" }],
		})
			.then((choice) => {
				if (choice === "discard") this.closeWithoutAsking();
			})
			.catch(console.error);
	}

	private closeWithoutAsking(): void {
		this.canClose = true;
		this.close();
	}

	onClose(): void {
		this.root?.unmount();
		this.root = null;
		this.contentEl.empty();
	}
}
