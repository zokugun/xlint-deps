import type { Options } from '#/audit/types.js';

import { logger, unwrapFatal } from '@zokugun/cli-utils';
import process from 'node:process';
import { normalizeRange } from 'verkit';

import { audit as doAudit } from '#/audit/audit.js';
import { configure } from '#/audit/configure.js';
import { printReport } from '#/audit/printReport.js';

export async function audit(files: string[], options: Options): Promise<void> {
	logger.beginTimer();

	if(files.length === 0) {
		files.push(process.cwd())
	}

	let exitCode = 0;

	for(const file of files) {
		const settings = unwrapFatal(await configure(file, options));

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

		if(!result.value.passed) {
			exitCode = 1;

			break;
		}
	}

	logger.exit(exitCode);
}
