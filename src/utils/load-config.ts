import type { AsyncDResult, DResult, YResult } from '@zokugun/xtry';
import type { TuiColumn } from '#/audit/types.js';
import type { SeverityLevel, ExpectedVulnerability } from '#/types.js';

import fse from '@zokugun/fs-extra-plus/async';
import { isArray, isBoolean, isNonBlankString, isRecord, isString } from '@zokugun/is-it-type';
import { err, ok, stringifyError, xtrySync, yerr, yresAsync } from '@zokugun/xtry';
import YAML from 'yaml';

import { loadIgnore } from './load-ignore.js';

export type Config = {
	ignore: {
		dependenciesOf: string[];
		devDependencies: boolean;
		modules: string[];
		optionalDependencies: boolean;
	};
	level: SeverityLevel;
	output: {
		mode: 'json';
	} | {
		columns: TuiColumn[];
		level: SeverityLevel;
		mode: 'tui';
	};
	require: {
		acceptedAt: boolean;
		acceptedBy: boolean;
		expiresAt: 'unrestricted' | 'within-one-year';
		reason: boolean;
	};
	vulnerabilities: ExpectedVulnerability[];
};

const CONFIG_FILES: Array<{ name: string; type?: 'json' | 'yaml' }> = [
	{
		name: '.xlintdepsrc.yml',
		type: 'yaml',
	},
	{
		name: '.xlintdepsrc.yaml',
		type: 'yaml',
	},
	{
		name: '.xlintdepsrc.json',
		type: 'json',
	},
	{
		name: '.xlintdepsrc',
	},
];

const DEFAULT_COLUMNS: TuiColumn[] = ['url', 'module', 'title', 'paths', 'severity', 'expected'];
const SEVERITY_LEVELS = ['critical', 'high', 'info', 'low', 'moderate'];
const TUI_COLUMNS = ['expected', 'fix', 'module', 'paths', 'range', 'scope', 'severity', 'title', 'url'];

export async function loadConfig(fileRoot: string): AsyncDResult<Config> { // {{{
	for(const { name, type } of CONFIG_FILES) {
		const filename = fse.join(fileRoot, name);
		const config = await tryReadConfigFile(filename, fileRoot, name, type);

		if(config.fails) {
			return config;
		}

		if(config.success) {
			const result = await loadIgnore(fileRoot, config.value);

			if(result.fails) {
				return result;
			}

			return config;
		}
	}

	const config = await normalizeConfig({}, fileRoot, '');

	if(config.fails) {
		return config;
	}

	const result = await loadIgnore(fileRoot, config.value);

	if(result.fails) {
		return result;
	}

	return config;
} // }}}

async function normalizeConfig(data: unknown, root: string, source: string): AsyncDResult<Config> { // {{{
	if(!isRecord(data)) {
		return err(`Config file ${source} must export an object.`);
	}

	let level: SeverityLevel = 'info'

	if(isNonBlankString<string>(data.level)) {
		const trimmed = data.level.trim();

		if(SEVERITY_LEVELS.includes(trimmed)) {
			level = trimmed as SeverityLevel;
		}
	}

	const ignore: Config['ignore'] = {
		dependenciesOf: [],
		devDependencies: false,
		modules: [],
		optionalDependencies: false,
	};

	if(isRecord(data.ignore)) {
		const { dependenciesOf, devDependencies, modules, optionalDependencies } = data.ignore;

		if(isArray<string>(dependenciesOf, isNonBlankString)) {
			ignore.dependenciesOf = dependenciesOf;
		}

		if(isBoolean(devDependencies)) {
			ignore.devDependencies = devDependencies;
		}

		if(isArray<string>(modules, isNonBlankString)) {
			ignore.modules = modules;
		}

		if(isBoolean(optionalDependencies)) {
			ignore.optionalDependencies = optionalDependencies;
		}
	}

	let output: Config['output'] = {
		mode: 'tui',
		columns: [...DEFAULT_COLUMNS],
		level,
	};

	if(isNonBlankString<string>(data.output)) {
		const trimmed = data.output.trim();

		if(trimmed === 'json') {
			output = { mode: 'json' };
		}
	}
	else if(isRecord(data.output)) {
		const { mode } = data.output;

		if(isNonBlankString<string>(mode)) {
			const trimmed = mode.trim();

			if(trimmed === 'json') {
				output = { mode: 'json' };
			}
			else if(trimmed === 'tui') {
				const { columns, level } = data.output;

				if(isArray<string>(columns, isString)) {
					output.columns = [];

					for(const column of columns) {
						const trimmed = column.trim();

						if(TUI_COLUMNS.includes(trimmed)) {
							output.columns.push(trimmed as TuiColumn);
						}
					}

					if(output.columns.length === 0) {
						output.columns = [...DEFAULT_COLUMNS];
					}
				}

				if(isNonBlankString<string>(level)) {
					const trimmed = level.trim();

					if(SEVERITY_LEVELS.includes(trimmed)) {
						output.level = trimmed as SeverityLevel;
					}
				}
			}
		}
	}

	const require: Config['require'] = {
		acceptedAt: false,
		acceptedBy: false,
		expiresAt: 'within-one-year',
		reason: false,
	};

	if(isRecord(data.require)) {
		const { acceptedAt, acceptedBy, expiresAt, reason } = data.require;

		if(isBoolean(acceptedAt)) {
			require.acceptedAt = acceptedAt;
		}

		if(isBoolean(acceptedBy)) {
			require.acceptedBy = acceptedBy;
		}

		if(isNonBlankString<string>(expiresAt)) {
			const trimmed = expiresAt.trim();

			if(['unrestricted', 'within-one-year'].includes(trimmed)) {
				require.expiresAt = trimmed as Config['require']['expiresAt'];
			}
		}

		if(isBoolean(reason)) {
			require.reason = reason;
		}
	}

	return ok({
		ignore,
		level,
		output,
		require,
		vulnerabilities: [],
	});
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

async function tryReadConfigFile(filename: string, root: string, name: string, type?: 'json' | 'yaml'): Promise<YResult<Config, string, 'not-found'>> { // {{{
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

	return yresAsync(normalizeConfig(parsed.value, root, name));
} // }}}
