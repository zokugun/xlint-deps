import type { FixAvailability } from '#/types.js';

import { isRecord } from '@zokugun/is-it-type';

export function normalizeFixAvailability(fixAvailability: boolean | { name: string; version: string; isMajor: boolean; }): FixAvailability | undefined {
	if(isRecord(fixAvailability)) {
		return fixAvailability.isMajor ? 'major' : 'yes';
	}
	else {
		return fixAvailability ? 'yes' : 'no';
	}
}
