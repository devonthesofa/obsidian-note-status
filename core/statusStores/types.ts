import { TFile } from "obsidian";

export type StatusMutation =
	| { hasChanged: false }
	| { hasChanged: true; nextStatuses: string[] };

export type StatusMutator = (current: string[]) => StatusMutation;

export type StatusStoreOptions = {
	storeAsArray: boolean;
	/**
	 * Keep the stored shape (list or single value) of a value that already
	 * exists, for changes the user did not make in this note, such as a
	 * status renamed in the settings. storeAsArray applies to new values.
	 */
	keepExistingShape?: boolean;
};

export interface StatusStore {
	canHandle(file: TFile): boolean;
	getStatuses(file: TFile, frontmatterTagName: string): string[];
	mutateStatuses(
		file: TFile,
		frontmatterTagName: string,
		mutator: StatusMutator,
		options: StatusStoreOptions,
	): Promise<boolean>;
}
