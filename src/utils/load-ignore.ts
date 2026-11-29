import type { AsyncDResult, DResult, YResult } from '@zokugun/xtry';
import type { ExpectedVulnerability } from '#/types.js';
import type { Config } from './load-config.js';

import fse from '@zokugun/fs-extra-plus/async';
import { isArray, isNonBlankString, isRecord } from '@zokugun/is-it-type';
import { err, OK, stringifyError, xtrySync, yerr, yresAsync } from '@zokugun/xtry';
import YAML from 'yaml';

const FILES: Array<{ name: string; type?: 'json' | 'yaml' }> = [
	{
		name: '.xlintdepsignore.yml',
		type: 'yaml',
	},
	{
		name: '.xlintdepsignore.yaml',
		type: 'yaml',
	},
	{
		name: '.xlintdepsignore.json',
		type: 'json',
	},
	{
		name: '.xlintdepsignore',
	},
];

export async function loadIgnore(fileRoot: string, config: Config): AsyncDResult { // {{{
	for(const { name, type } of FILES) {
		const filename = fse.join(fileRoot, name);
		const result = await tryReadConfigFile(filename, fileRoot, name, type, config);

		if(result.fails || !result.success) {
			return result;
		}
	}

	return normalizeConfig({}, fileRoot, '', config);
} // }}}

async function normalizeConfig(data: unknown, root: string, source: string, config: Config): AsyncDResult { // {{{
	if(!isArray(data)) {
		return err(`Ignore file ${source} must export an array.`);
	}

	const maxAcceptedAt = Date.now() + (24 * 3_600_000);
	const maxExpiresAt = config.require.expiresAt === 'within-one-year' ? (Date.now() + (365 * 24 * 3_600_000)) : Number.MAX_SAFE_INTEGER;

	for(const item of data) {
		if(!isRecord(item)) {
			continue;
		}

		const { acceptedAt, acceptedBy, expiresAt, reason, url } = item;

		if(!isNonBlankString<string>(url) || !isNonBlankString<string>(expiresAt)) {
			continue;
		}

		const vulnerability: ExpectedVulnerability = {
			expiresAt: Date.parse(expiresAt),
			url,
		};

		if(vulnerability.expiresAt > maxExpiresAt) {
			return err(`expiresAt "${expiresAt}" cannot be after ${(new Date(maxExpiresAt)).toISOString().slice(0, 10)}.`)
		}

		if(isNonBlankString<string>(acceptedAt)) {
			vulnerability.acceptedAt = Date.parse(acceptedAt);

			if(vulnerability.acceptedAt > maxAcceptedAt) {
				return err(`acceptedAt "${acceptedAt}" cannot be in the future.`)
			}
		}
		else if(config.require.acceptedAt) {
			continue;
		}

		if(isNonBlankString<string>(acceptedBy)) {
			vulnerability.acceptedBy = acceptedBy;
		}
		else if(config.require.acceptedBy) {
			continue;
		}

		if(isNonBlankString<string>(reason)) {
			vulnerability.reason = reason;
		}
		else if(config.require.reason) {
			continue;
		}

		config.vulnerabilities.push(vulnerability);
	}

	return OK;
} // }}}

function parseConfigContent(content: string, type?: 'json' | 'yaml'): DResult<unknown> { // {{{
	if(type === 'json') {
		return xtrySync(() => JSON.parse(content) as unknown, stringifyError);
	}

	if(type === 'yaml') {
		return xtrySync(() => YAML.parse(content) as unknown, stringifyError);
	}

	let result = xtrySync(() => JSON.parse(content) as unknown, stringifyError);

	if(result.fails) {
		result = xtrySync(() => YAML.parse(content) as unknown, stringifyError);
	}

	return result;
} // }}}

async function tryReadConfigFile(filename: string, root: string, name: string, type: 'json' | 'yaml' | undefined, config: Config): Promise<YResult<void, string, 'not-found'>> { // {{{
	const content = await fse.readFile(filename, 'utf8');

	if(content.fails) {
		if(content.error.code === 'ENOENT') {
			return yerr('not-found');
		}

		return err(`Failed to read ${name} from package: ${stringifyError(content.error)}`);
	}

	const parsed = parseConfigContent(content.value, type);

	if(parsed.fails) {
		return err(`Failed to parse ${name} from package: ${parsed.error}`);
	}

	return yresAsync(normalizeConfig(parsed.value, root, name, config));
} // }}}
