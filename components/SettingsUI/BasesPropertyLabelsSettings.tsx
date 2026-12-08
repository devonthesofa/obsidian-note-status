import React from "react";
import { PluginSettings } from "@/types/pluginSettings";
import { getKnownFrontmatterKeys } from "@/utils/frontmatterMappings";
import { Input } from "../atoms/Input";

type Props = {
	settings: PluginSettings;
	onChange: (key: keyof PluginSettings, value: unknown) => void;
};

/**
 * One label per status frontmatter key: the default key and the keys of the
 * frontmatter mappings.
 */
export const BasesPropertyLabelsSettings: React.FC<Props> = ({
	settings,
	onChange,
}) => {
	const labels = settings.basesStatusPropertyLabels ?? {};
	const keys = getKnownFrontmatterKeys(settings);

	const handleLabelChange = (key: string, value: string) => {
		const next = { ...labels };
		if (value.trim()) {
			next[key] = value;
		} else {
			delete next[key];
		}
		onChange("basesStatusPropertyLabels", next);
	};

	return (
		<div className="note-status-bases-labels">
			{keys.map((key) => (
				<div className="note-status-bases-labels__row" key={key}>
					<div className="note-status-bases-labels__key">
						<code>{key}</code>
						{key === settings.tagPrefix && (
							<span className="note-status-bases-labels__hint">
								Default key
							</span>
						)}
					</div>
					<Input
						variant="text"
						value={labels[key] ?? ""}
						onChange={(value) => handleLabelChange(key, value)}
						placeholder={key}
					/>
				</div>
			))}
		</div>
	);
};
