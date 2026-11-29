import { SeverityLevel } from '#/types.js';

export const SEVERITY_RANK: Record<SeverityLevel, number> = {
	info: 1,
	low: 2,
	moderate: 3,
	high: 4,
	critical: 5,
};
