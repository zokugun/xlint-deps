import type { AsyncDResult } from '@zokugun/xtry';
import type { AuditResult, Settings } from './types.js';

import { runNpmAudit } from './npm/runNpmAudit.js';
import { parseNpmAuditOutput } from './npm/parseNpmAuditOutput.js';
import { logger } from '@zokugun/cli-utils';

export async function runAudit(settings: Settings, productionOnly: boolean): AsyncDResult<AuditResult> {
	logger.showProgress('loading audit...');

	const runResult = await runNpmAudit(settings, productionOnly);

	if(runResult.fails) {
		logger.stopProgress();

		return runResult;
	}

	const parseResult = await parseNpmAuditOutput(runResult.value);

	logger.stopProgress();

	return parseResult;
}
