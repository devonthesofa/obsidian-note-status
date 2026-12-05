import React from "react";
import {
	SEARCHABLE_SETTINGS,
	SearchableSettingId,
	settingAnchorProps,
} from "@/constants/settingsCatalog";

type SettingItemProps = {
	vertical?: boolean;
	children: React.ReactNode;
} & (
	| {
			/** Searchable setting: name and description come from the catalog. */
			setting: SearchableSettingId;
			name?: never;
			description?: never;
	  }
	| {
			setting?: never;
			name: string;
			description?: string;
	  }
);

export const SettingItem: React.FC<SettingItemProps> = ({
	setting,
	name,
	description,
	children,
	vertical,
}) => {
	const info: { name: string; description?: string } = setting
		? SEARCHABLE_SETTINGS[setting]
		: { name, description };

	return (
		<div
			className={
				vertical ? "setting-item setting-item-vertical" : "setting-item"
			}
			{...(setting ? settingAnchorProps(setting) : {})}
		>
			<div className="setting-item-info">
				<div className="setting-item-name">{info.name}</div>
				{info.description && (
					<div className="setting-item-description">
						{info.description}
					</div>
				)}
			</div>
			<div
				className={
					vertical ? "setting-item-full" : "setting-item-control"
				}
			>
				{children}
			</div>
		</div>
	);
};
