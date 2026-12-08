import { useState, useEffect, useRef, useCallback } from "react";
import { NoteStatus } from "@/types/noteStatus";

interface UseKeyboardNavigationProps {
	/** The statuses shown, in order. */
	statuses: NoteStatus[];
	/** The same action as clicking the status. */
	onToggleStatus: (status: NoteStatus) => void;
	searchFilter: string;
	setSearchFilter: (value: string) => void;
}

/**
 * Arrow keys move through the list and Enter toggles the focused status,
 * while typing stays in the search field. Tab and Backspace keep their
 * usual behavior.
 */
export const useKeyboardNavigation = ({
	statuses,
	onToggleStatus,
	searchFilter,
	setSearchFilter,
}: UseKeyboardNavigationProps) => {
	const [focusedIndex, setFocusedIndex] = useState(-1);
	const searchRef = useRef<HTMLInputElement>(null);

	const handleKeyDown = useCallback(
		(e: React.KeyboardEvent) => {
			const count = statuses.length;
			switch (e.key) {
				case "ArrowDown":
					e.preventDefault();
					if (count) setFocusedIndex((prev) => (prev + 1) % count);
					break;
				case "ArrowUp":
					e.preventDefault();
					if (count) {
						setFocusedIndex(
							(prev) => (prev <= 0 ? count : prev) - 1,
						);
					}
					break;
				case "Enter":
					// A focused button (a template tab) handles Enter itself.
					if ((e.target as Element).closest?.("button")) {
						break;
					}
					if (focusedIndex >= 0 && focusedIndex < count) {
						e.preventDefault();
						onToggleStatus(statuses[focusedIndex]);
					}
					break;
				default:
					// Typing anywhere in the selector searches.
					if (
						e.key.length === 1 &&
						!e.ctrlKey &&
						!e.metaKey &&
						!e.altKey &&
						e.target !== searchRef.current
					) {
						searchRef.current?.focus();
					}
			}
		},
		[statuses, focusedIndex, onToggleStatus],
	);

	/** Escape clears the search first; the modal closes on the next one. */
	const handleEscape = useCallback((): boolean => {
		if (!searchFilter) return false;
		setSearchFilter("");
		searchRef.current?.focus();
		return true;
	}, [searchFilter, setSearchFilter]);

	useEffect(() => {
		setFocusedIndex(statuses.length > 0 ? 0 : -1);
	}, [searchFilter, statuses.length]);

	useEffect(() => {
		searchRef.current?.focus();
	}, []);

	return {
		focusedIndex,
		searchRef,
		handleKeyDown,
		handleEscape,
	};
};
