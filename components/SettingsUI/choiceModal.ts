import { App, Modal, Setting } from "obsidian";

export type Choice<T extends string> = {
	id: T;
	label: string;
	variant?: "cta" | "warning";
};

type ChoiceModalOptions<T extends string> = {
	title: string;
	/** One paragraph per entry. */
	message: string[];
	choices: Choice<T>[];
	cancelLabel?: string;
};

class ChoiceModal<T extends string> extends Modal {
	private choice: T | null = null;

	constructor(
		app: App,
		private readonly options: ChoiceModalOptions<T>,
		private readonly resolve: (choice: T | null) => void,
	) {
		super(app);
	}

	onOpen(): void {
		const { title, message, choices, cancelLabel } = this.options;
		this.titleEl.setText(title);
		message.forEach((text) => this.contentEl.createEl("p", { text }));

		const buttons = new Setting(this.contentEl).addButton((button) =>
			button
				.setButtonText(cancelLabel ?? "Cancel")
				.onClick(() => this.close()),
		);
		choices.forEach(({ id, label, variant }) =>
			buttons.addButton((button) => {
				button.setButtonText(label).onClick(() => {
					this.choice = id;
					this.close();
				});
				if (variant === "cta") button.setCta();
				// setWarning is deprecated and its replacement needs Obsidian
				// 1.13; the class is what both apply.
				if (variant === "warning")
					button.buttonEl.addClass("mod-warning");
			}),
		);
	}

	onClose(): void {
		this.contentEl.empty();
		this.resolve(this.choice);
	}
}

/** Ask the user to pick one of the choices; null when cancelled or closed. */
export const askChoice = <T extends string>(
	app: App,
	options: ChoiceModalOptions<T>,
): Promise<T | null> =>
	new Promise((resolve) =>
		new ChoiceModal<T>(app, options, (choice) => resolve(choice)).open(),
	);
