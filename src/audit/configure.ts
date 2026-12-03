import type { AsyncDResult } from '@zokugun/xtry';
import type { Options, Settings } from './types.js';

import { isCI } from '@zokugun/cli-utils';
import fse from '@zokugun/fs-extra-plus/async';
import { isBoolean } from '@zokugun/is-it-type';
import { ok } from '@zokugun/xtry';

import { loadConfig } from '#/utils/load-config.js';

export async function configure(path: string, options: Options): AsyncDResult<Settings> {
	const root = (await fse.isFile(path)) ? fse.parentPath(path) : path;

	const configResult = await loadConfig(root);

	if(configResult.fails) {
		return configResult;
	}

	const config = configResult.value;
	const settings: Partial<Settings> = {
		...config,
		ci: options.ci ?? isCI(),
		cwd: root,
	}

	if(options.json) {
		settings.output = { mode: 'json' };
	}

	if(options.level) {
		settings.level = options.level;
	}

	if(isBoolean(options.production)) {
		settings.ignore!.devDependencies = options.production;
	}

	if(isBoolean(options.skipOptional)) {
		settings.ignore!.optionalDependencies = options.skipOptional;
	}

	return ok(settings as Settings)
};
