import type { ReportedVulnerability } from '#/types.js';

import { compare, findMinimumForRange } from 'verkit';

import { SEVERITY_RANK } from '../constants.js';

export function sortVulnerabilities(a: ReportedVulnerability, b: ReportedVulnerability): number {
	if(a.moduleName !== b.moduleName || a.severity !== b.severity) {
		return SEVERITY_RANK[b.severity] - SEVERITY_RANK[a.severity];
	}

	const aMinimum = findMinimumForRange(a.moduleRange);
	const bMinimum = findMinimumForRange(b.moduleRange);

	if(!aMinimum) {
		return bMinimum ? 0 : 1;
	}

	if(!bMinimum) {
		return 1;
	}

	return compare(bMinimum, aMinimum);
}
