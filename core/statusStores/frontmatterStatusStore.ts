import { App, TFile } from "obsidian";
import { StatusMutation, StatusStore, StatusStoreOptions } from "./types";

export class FrontmatterStatusStore implements StatusStore {
	constructor(private readonly app: App) {}

	canHandle(file: TFile): boolean {
		return file.extension === "md";
	}

	getStatuses(file: TFile, frontmatterTagName: string): string[] {
		const cachedMetadata = this.app.metadataCache.getFileCache(file);
		const frontmatter = cachedMetadata?.frontmatter;
		if (!frontmatter) return [];

		return this.normalizeValue(frontmatter[frontmatterTagName]);
	}

	async mutateStatuses(
		file: TFile,
		frontmatterTagName: string,
		mutator: (current: string[]) => StatusMutation,
		options: StatusStoreOptions,
	): Promise<boolean> {
		let changed = false;
		await this.app.fileManager.processFrontMatter(
			file,
			(frontmatter: Record<string, unknown>) => {
				const currentStatuses = this.normalizeValue(
					frontmatter?.[frontmatterTagName],
				);
				const mutation = mutator([...currentStatuses]);

				if (!mutation.hasChanged) return;

				const current = frontmatter?.[frontmatterTagName];
				const storeAsArray =
					options.keepExistingShape && current !== undefined
						? Array.isArray(current) ||
							mutation.nextStatuses.length > 1
						: options.storeAsArray;
				this.writeStatuses(
					frontmatter,
					frontmatterTagName,
					mutation.nextStatuses,
					storeAsArray,
				);
				changed = true;
			},
		);
		return changed;
	}

	private normalizeValue(value: unknown): string[] {
		if (!value) return [];
		const values: unknown[] = Array.isArray(value) ? value : [value];
		return values
			.map((status) => this.toStatusName(status))
			.filter((status): status is string => Boolean(status));
	}

	/**
	 * Frontmatter statuses are scalars. Nested objects and lists are ignored
	 * instead of being stored as "[object Object]".
	 */
	private toStatusName(value: unknown): string | undefined {
		if (typeof value === "string") return value;
		if (typeof value === "number" || typeof value === "boolean") {
			return String(value);
		}
		return undefined;
	}

	private writeStatuses(
		frontmatter: Record<string, unknown>,
		frontmatterTagName: string,
		statuses: string[],
		storeAsArray: boolean,
	) {
		if (!statuses.length) {
			if (storeAsArray) {
				frontmatter[frontmatterTagName] = [];
			} else {
				delete frontmatter[frontmatterTagName];
			}
			return;
		}

		if (storeAsArray) {
			frontmatter[frontmatterTagName] = [...statuses];
		} else {
			frontmatter[frontmatterTagName] = statuses[0];
		}
	}
}
