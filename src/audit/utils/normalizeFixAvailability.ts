import type { FixAvailability } from '#/types.js';

import { isRecord } from '@zokugun/is-it-type';

export function normalizeFixAvailability(fixAvailability: boolean | { name: string; version: string; isMajor: boolean; }): FixAvailability | undefined {
	if(!fixAvailability) {
		return undefined;
	}

	if(isRecord(fixAvailability)) {
		return {
			major: fixAvailability.isMajor,
			moduleName: fixAvailability.name,
			version: fixAvailability.version,
		};
	}
	else {
		return {
			major: false,
		};
	}
}
