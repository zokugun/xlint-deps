import type { DResult } from '@zokugun/xtry';
import type { CompleteReport } from '#/types.js';
import type { TuiSettings } from './types.js';

import { c } from '@zokugun/cli-utils';
import { ok } from '@zokugun/xtry';

import { formatTable } from '#/utils/format-table.js';
import { SEVERITY_RANK } from './constants.js';
import { sortVulnerabilities } from './utils/sort-vulnerabilities.js';
import { toHumanRange } from './utils/to-human-range.js';

const COLUMN_LABELS = {
	'expected': 'Ex.',
	'fix': 'Fix',
	'module': 'Module',
	'paths': 'Paths',
	'range': 'Range',
	'scope': 'Scope',
	'severity': 'Severity',
	'title': 'Title',
	'url': 'URL',
}

export function printReport(report: CompleteReport, settings: TuiSettings): DResult<string> {
	const rows: string[][] = [[' ', ...settings.columns.map((header) => c.grey(COLUMN_LABELS[header]))]];

	const vulnerabilities = Object.values(report.vulnerabilities).sort(sortVulnerabilities);

	for(const vulnerability of vulnerabilities) {
		if(vulnerability.disposition === 'belowThreshold' || vulnerability.disposition === 'ignored') {
			continue;
		}

		if(SEVERITY_RANK[vulnerability.severity] < SEVERITY_RANK[settings.level]) {
			continue;
		}

		const row: string[] = [' '];

		for(const column of settings.columns) {
			if(column === 'expected') {
				if(vulnerability.disposition === 'expected') {
					row.push(c.grey('yes'));
				}
				else if(vulnerability.disposition === 'unhandled') {
					row.push(c.red('no'));
				}
				else {
					row.push(c.dim.grey('no'));
				}
			}
			else if(column === 'fix') {
				if(vulnerability.fix) {
					if(vulnerability.fix.version) {
						row.push(`${vulnerability.fix.moduleName ? `${vulnerability.fix.moduleName}@` : ''}${vulnerability.fix.version}${vulnerability.fix.major ? ' (major)' : ''}`);
					}
					else {
						row.push(vulnerability.fix.major ? 'major' : 'yes');
					}
				}
				else {
					row.push('no');
				}
			}
			else if(column === 'module') {
				row.push(vulnerability.moduleName);
			}
			else if(column === 'paths') {
				row.push(vulnerability.paths.join(', '));
			}
			else if(column === 'range') {
				row.push(toHumanRange(vulnerability.moduleRange));
			}
			else if(column === 'scope') {
				row.push(vulnerability.scope ?? '');
			}
			else if(column === 'severity') {
				if(vulnerability.severity === 'critical') {
					row.push(c.red(vulnerability.severity));
				}
				else if(vulnerability.severity === 'high') {
					row.push(c.red(vulnerability.severity));
				}
				else if(vulnerability.severity === 'moderate') {
					row.push(c.yellow(vulnerability.severity));
				}
				else if(vulnerability.severity === 'low') {
					row.push(c.cyan(vulnerability.severity));
				}
				else {
					row.push(c.grey(vulnerability.severity));
				}
			}
			else if(column === 'title') {
				row.push(c.cyan(vulnerability.title));
			}
			else if(column === 'url') {
				row.push(vulnerability.url);
			}
		}

		rows.push(row);
	}

	if(rows.length === 1) {
		const total = report.summary.expected + report.summary.unhandled;

		if(total === 0) {
			return ok('No vulnerabilities found.\n');
		}
		else {
			return ok(`${total} vulnerabilities found.\n`);
		}
	}

	const align = settings.columns.map((column) => column === 'severity' ? 'R' : 'L').join('');

	const lines: string[] = ['', ...formatTable(rows, align), '', ''];

	return ok(lines.join('\n'));
}
