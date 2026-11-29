import type { AsyncDResult } from '@zokugun/xtry';
import type { LockFilePackages } from '../types.js';

import { isRecord } from '@zokugun/is-it-type';
import fse from '@zokugun/fs-extra-plus/async';
import { ok, OK_UNDEFINED } from '@zokugun/xtry';

export async function readLockfilePackages(dir: string): AsyncDResult<LockFilePackages | undefined> {
	for(const name of ['package-lock.json', 'npm-shrinkwrap.json']) {
		const read = await fse.readJSON(fse.join(dir, name), 'utf8');

		if(isRecord(read.value) && isRecord(read.value.packages)) {
			return ok(read.value.packages as LockFilePackages)
		}
	}

	return OK_UNDEFINED;
}
