import type { AsyncDResult } from '@zokugun/xtry';
import type { Settings } from '../types.js';

import { exec } from '@zokugun/cli-utils';
import { err, ok } from '@zokugun/xtry';

export async function runNpmAudit({ cwd, ignore }: Settings, productionOnly: boolean): AsyncDResult<string> {
	const args = ['audit', '--json'];

	if(ignore.devDependencies || productionOnly) {
		args.push('--omit=dev');
	}

	if(ignore.optionalDependencies) {
		args.push('--omit=optional');
	}

	const result = await exec('npm', args, { cwd });

	if(result.fails) {
		if(result.error.stdout) {
			return ok(result.error.stdout);
		}

		return err(`Failed to run npm audit: ${result.error.stderr ?? 'Unknown error'}`)
	}

	return ok(result.value.stdout);
}
