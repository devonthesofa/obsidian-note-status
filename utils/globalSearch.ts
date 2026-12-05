import { App } from "obsidian";

/**
 * The core search plugin is not part of Obsidian's public API, so only the
 * members this plugin relies on are described here.
 */
interface GlobalSearchInstance {
	openGlobalSearch(query: string): void;
}

interface AppWithInternalPlugins {
	internalPlugins?: {
		plugins?: Record<string, { instance?: unknown } | undefined>;
	};
}

const isGlobalSearchInstance = (
	instance: unknown,
): instance is GlobalSearchInstance =>
	typeof instance === "object" &&
	instance !== null &&
	typeof (instance as Partial<GlobalSearchInstance>).openGlobalSearch ===
		"function";

/**
 * Opens Obsidian's search pane with the given query.
 * Returns false when the core search plugin is not available.
 */
export const openGlobalSearch = (app: App, query: string): boolean => {
	const instance = (app as AppWithInternalPlugins).internalPlugins?.plugins?.[
		"global-search"
	]?.instance;
	if (!isGlobalSearchInstance(instance)) {
		return false;
	}

	instance.openGlobalSearch(query);
	return true;
};
