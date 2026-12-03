import type { AsyncDResult, Result } from '@zokugun/xtry';
import type { AuditRaw } from './types.js';
import type { Advisory, AuditResult } from '../types.js';

import { isBoolean } from '@zokugun/is-it-type';
import { err, ok, parseJSON, stringifyError } from '@zokugun/xtry';

import { resolveVulnerabilityDetails } from './resolveVulnerabilityDetails.js';

export async function parseNpmAuditOutput(output: string): AsyncDResult<AuditResult> {
	const result = parseJSON(output) as Result<AuditRaw, SyntaxError>;

	if(result.fails) {
		return err(`Failed to parse npm audit output: ${stringifyError(result.error)}`);
	}

	if(!result.value.vulnerabilities) {
		return err('Failed to parse npm audit output: Invalid audit output structure');
	}

	const vulnerabilities: AuditResult['vulnerabilities'] = {};

	for(const [name, vulnerability] of Object.entries(result.value.vulnerabilities)) {
		const details = resolveVulnerabilityDetails(vulnerability);

		if(details.length === 0) {
			continue;
		}

		const advisories: Advisory[] = [];

		for(const detail of details) {
			advisories.push({
				range: detail.range,
				severity: vulnerability.severity,
				title: detail.title,
				url: detail.url,
			});
		}

		vulnerabilities[name] = {
			advisories,
			affectedDependents: vulnerability.effects,
			fixAvailability: isBoolean(vulnerability.fixAvailable) ? vulnerability.fixAvailable : {
				isMajor: vulnerability.fixAvailable.isSemVerMajor,
				name: vulnerability.fixAvailable.name,
				version: vulnerability.fixAvailable.version,
			},
			installedPaths: vulnerability.nodes,
			isRootDependency: vulnerability.isDirect,
			packageName: name,
		};
	}

	return ok({ vulnerabilities });
}
