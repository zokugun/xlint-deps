import type { AsyncDResult } from '@zokugun/xtry';
import type { CompleteReport } from '#/types.js';
import type { Settings } from './types.js';

import { SEVERITY_RANK } from './constants.js';
import { buildReport } from './buildReport.js';
import { runAudit } from './runAudit.js';

export async function audit(settings: Settings): AsyncDResult<CompleteReport> {
	const auditResult = await runAudit(settings, false);

	if(auditResult.fails) {
		return auditResult;
	}

	let productionAdvisories: Record<string, boolean> | undefined

	if(settings.output.mode === 'json' || (settings.output.mode === 'tui' && settings.output.columns.includes('scope'))) {
		const auditResult = await runAudit(settings, true);

		if(auditResult.fails) {
			return auditResult;
		}

		productionAdvisories = {};

		const auditLevel = SEVERITY_RANK[settings.level];

		for(const { advisories} of Object.values(auditResult.value.vulnerabilities)) {
			for(const advisory of advisories) {
				if(SEVERITY_RANK[advisory.severity] >= auditLevel) {
					productionAdvisories[advisory.url] = true;
				}
			}
		}
	}

	return buildReport(auditResult.value, productionAdvisories, settings);
}
