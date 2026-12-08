import React, { ReactNode } from "react";
import { ObsidianIcon } from "./ObsidianIcon";

interface SelectableListItemProps {
	selected?: boolean;
	/** Some of the selected items have it, not all. */
	partial?: boolean;
	focused?: boolean;
	icon?: ReactNode;
	children: ReactNode;
	onClick?: (e: React.MouseEvent) => void;
	className?: string;
	title?: string;
}

export const SelectableListItem: React.FC<SelectableListItemProps> = ({
	selected = false,
	partial = false,
	focused = false,
	icon,
	children,
	onClick,
	className = "",
	title,
}) => {
	const handleClick = (e: React.MouseEvent) => {
		if (onClick) {
			e.currentTarget.win.setTimeout(() => {
				onClick(e);
			}, 150);
		}
	};

	const composedClassName = ["selectable-list-item", className]
		.filter(Boolean)
		.join(" ");

	return (
		<div
			className={composedClassName}
			data-selected={selected}
			data-partial={partial}
			data-focused={focused}
			onClick={handleClick}
			title={title}
		>
			{icon && <span className="selectable-list-item-icon">{icon}</span>}
			<span className="selectable-list-item-content">{children}</span>
			{(selected || partial) && (
				<ObsidianIcon
					name={selected ? "check" : "minus"}
					className="selectable-list-item-check"
				/>
			)}
		</div>
	);
};
