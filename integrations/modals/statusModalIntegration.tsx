import { App, KeymapEventHandler, Modal, Notice } from "obsidian";
import { createRoot, Root } from "react-dom/client";
import {
	ChangeStatusModal,
	Props,
} from "@/components/ChangeStatusModal/ChangeStatusModal";
import SelectorService from "@/core/selectorService";
import {
	MultipleNoteStatusService,
	NoteStatusService,
	BaseNoteStatusService,
} from "@/core/noteStatusService";
import eventBus from "@/core/eventBus";
import settingsService from "@/core/settingsService";
import { NoteStatus } from "@/types/noteStatus";

export class StatusModalIntegration extends Modal {
	private root: Root | null = null;
	private static instance: StatusModalIntegration | null = null;
	private selectorService: SelectorService;
	private activeStatus?: NoteStatus;
	/** Lets the selector use Escape (to clear its search) before the modal. */
	private escapeHandlerRef: { current: (() => boolean) | null } = {
		current: null,
	};

	constructor(app: App) {
		super(app);
	}

	static open(
		app: App,
		noteStatusService: NoteStatusService | MultipleNoteStatusService,
		activeStatus?: NoteStatus,
	) {
		if (StatusModalIntegration.instance) {
			throw new Error("Status Modal is already open");
		}
		StatusModalIntegration.instance = new StatusModalIntegration(app);
		StatusModalIntegration.instance.selectorService = new SelectorService(
			noteStatusService,
		);

		eventBus.subscribe(
			"status-changed",
			() => {
				// TODO: There are multiple calls to populateStatuses, in this case the noteStatusService is passed by reference, so redundant computations
				// FIXME: Line 27
				StatusModalIntegration.instance?.selectorService.noteStatusService.populateStatuses();
				StatusModalIntegration.instance?.render();
			},
			"statusModalIntegrationSubscription1",
		);

		StatusModalIntegration.instance.activeStatus = activeStatus;
		StatusModalIntegration.instance.open();
	}

	private onRemoveStatus: Props["onRemoveStatus"] = async (
		frontmatterTagName,
		status,
	) => {
		const removed =
			await this.selectorService.noteStatusService.removeStatus(
				frontmatterTagName,
				status,
			);
		if (!removed) {
			new Notice(`Could not remove the status "${status.name}".`);
		}
	};
	private onSelectStatus: Props["onSelectStatus"] = async (
		frontmatterTagName,
		status,
	) => {
		const scopedIdentifier = status.templateId
			? BaseNoteStatusService.formatStatusIdentifier({
					templateId: status.templateId,
					name: status.name,
				})
			: status.name;

		const added = await this.selectorService.noteStatusService.addStatus(
			frontmatterTagName,
			scopedIdentifier,
		);
		if (!added) {
			new Notice(`Could not add the status "${status.name}".`);
			return;
		}
		// With one status per note, picking it is all there is to do.
		if (!settingsService.settings.useMultipleStatuses) {
			this.close();
		}
	};

	onOpen() {
		this.modalEl.addClass("note-status-change-modal");
		this.replaceEscapeHandler();
		this.render();
	}

	private replaceEscapeHandler() {
		const { keys } = this.scope as unknown as {
			keys: (KeymapEventHandler & { key: string | null })[];
		};
		keys.filter((handler) => handler.key === "Escape").forEach((handler) =>
			this.scope.unregister(handler),
		);
		this.scope.register([], "Escape", () => {
			if (!this.escapeHandlerRef.current?.()) {
				this.close();
			}
			return false;
		});
	}

	private updateTitle(fileCount: number) {
		this.setTitle(
			fileCount === 1
				? "Change note status"
				: `Change status of ${fileCount} notes`,
		);
	}

	private render() {
		const { contentEl } = this;

		if (!this.root) {
			this.root = createRoot(contentEl);
		}

		const selection = this.selectorService.noteStatusService.getSelection();
		this.updateTitle(selection.fileCount);

		this.root.render(
			<ChangeStatusModal
				availableStatuses={NoteStatusService.getAllAvailableStatuses()}
				selection={selection}
				frontmatterTagName={settingsService.settings.tagPrefix}
				templates={settingsService.settings.templates}
				iconFrameMode={
					settingsService.settings.fileExplorerIconFrame || "never"
				}
				iconColorMode={
					settingsService.settings.fileExplorerIconColorMode ||
					"status"
				}
				activeStatus={this.activeStatus}
				escapeHandlerRef={this.escapeHandlerRef}
				onRemoveStatus={this.onRemoveStatus}
				onSelectStatus={this.onSelectStatus}
			/>,
		);
	}

	onClose() {
		if (this.root) {
			this.root.unmount();
			this.root = null;
		}
		const { contentEl } = this;
		contentEl.empty();
		StatusModalIntegration.instance = null;

		eventBus.unsubscribe(
			"status-changed",
			"statusModalIntegrationSubscription1",
		);
	}
}
