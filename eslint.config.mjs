import { defineConfig, globalIgnores } from "eslint/config";
import obsidianmd from "eslint-plugin-obsidianmd";

export default defineConfig([
	globalIgnores([
		"main.js",
		"test-vault/",
		"esbuild.config.mjs",
		"eslint.config.mjs",
		"version-bump.mjs",
	]),
	...obsidianmd.configs.recommended,
	{
		files: ["**/*.{ts,tsx}"],
		languageOptions: {
			parserOptions: { projectService: true },
		},
		rules: {
			"@typescript-eslint/no-unused-vars": ["error", { args: "none" }],
			"@typescript-eslint/no-empty-function": "off",
			// Settings definitions were introduced after the supported minimum.
			"obsidianmd/settings-tab/prefer-setting-definitions": "off",
		},
	},
]);
