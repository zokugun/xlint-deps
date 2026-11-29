import type { AsyncDResult } from '@zokugun/xtry';
import type { AuditResult, Settings } from './types.js';

import { runNpmAudit } from './npm/runNpmAudit.js';
import { parseNpmAuditOutput } from './npm/parseNpmAuditOutput.js';

export async function runAudit(settings: Settings, productionOnly: boolean): AsyncDResult<AuditResult> {
	const result = await runNpmAudit(settings, productionOnly);

	if(result.fails) {
		return result;
	}

	return await parseNpmAuditOutput(result.value);
}
