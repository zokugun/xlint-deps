import type { SemVerRange } from 'verkit';

import { satisfies, tryParseRange } from 'verkit';

export function prepareModuleFilter(patterns: string[]): {
	filter: (moduleName: string, installedVersions?: string[]) => string[];
	useVersion: boolean;
} {
	const filters: Array<(moduleName: string) => boolean> = [];
	const ranges: Array<SemVerRange | null> = [];
	let useVersion = false;

	for(const pattern of patterns) {
		const { name, range } = parseModulePattern(pattern);

		if(name.includes('*')) {
			const pattern = name
				.split('*')
				.map((part) => part.replace(/[.+?^${}()|[\]\\]/g, '\\$&'))
				.join('.*');
			const regex = new RegExp(`^${pattern}$`);

			filters.push((moduleName) => regex.test(moduleName));
		}
		else {
			filters.push((moduleName) => moduleName === name);
		}

		if(range) {
			const svRange = tryParseRange(range);

			ranges.push(svRange);

			useVersion ||= !!svRange;
		}
		else {
			ranges.push(null);
		}
	}

	return {
		filter: (moduleName, installedVersions) => {
			const matches: string[] = [];

			for(const [index, filter] of filters.entries()) {
				if(!filter(moduleName)) {
					continue;
				}

				const range = ranges[index];

				if(range) {
					if(installedVersions && installedVersions.length > 0 && installedVersions.every((v) => satisfies(v, range))) {
						matches.push(patterns[index]);
					}
				}
				else {
					matches.push(patterns[index]);
				}
			}

			return matches;
		},
		useVersion,
	};
}

function parseModulePattern(pattern: string): { name: string; range?: string } { // {{{
	const index = pattern.lastIndexOf('@');

	if(index > 0 && index < pattern.length - 1) {
		return {
			name: pattern.slice(0, index),
			range: pattern.slice(index + 1),
		};
	}

	return { name: pattern };
} // }}}
