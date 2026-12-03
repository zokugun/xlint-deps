import type { Options } from '#/audit/types.js';

import { logger, unwrapFatal } from '@zokugun/cli-utils';
import { normalizeRange } from 'verkit';

import { audit as doAudit } from '#/audit/audit.js';
import { configure } from '#/audit/configure.js';
import { printReport } from '#/audit/printReport.js';

export async function audit(options: Options): Promise<void> {
	logger.beginTimer();

	const settings = unwrapFatal(await configure(options));

	if(settings.ci) {
		logger.flagCI()
	}

	const result = await doAudit(settings);

	if(result.fails) {
		if(settings.output.mode === 'json') {
			logger.fatal(JSON.stringify({ passed: false, error: result.error }, null, 2));
		}
		else {
			logger.fatal(result.error);
		}
	}

	if(settings.output.mode === 'json') {
		logger.print(JSON.stringify(result.value, (key, value) => {
			if(key === 'moduleRange') {
				return normalizeRange(value);
			}

			return value;
		}, 2));
	}
	else {
		logger.print(unwrapFatal(printReport(result.value, settings.output)));
	}

	logger.exit(result.value.passed ? 0 : 1);
}
