import type { AsyncDResult } from '@zokugun/xtry';
import type { CompleteReport, Disposition, ReportedVulnerability } from '#/types.js';
import type { AuditResult, LockFilePackages, Settings } from './types.js';

import { ok } from '@zokugun/xtry';
import { difference } from 'es-toolkit/array';

import { SEVERITY_RANK } from './constants.js';
import { getInstalledVersions } from './utils/getInstalledVersions.js';
import { prepareModuleFilter } from './utils/prepareModuleFilter.js';
import { readLockfilePackages } from './utils/readLockfilePackages.js';
import { isOnlyUnderPackages } from './utils/isOnlyUnderPackages.js';
import { shortenInstallPath } from './utils/shortenInstallPath.js';
import { normalizeFixAvailability } from './utils/normalizeFixAvailability.js';

export async function buildReport(audit: AuditResult, productionAdvisories: Record<string, boolean> | undefined, settings: Settings): AsyncDResult<CompleteReport> {
	const auditLevel = SEVERITY_RANK[settings.level];
	const now = Date.now();
	const vulnerabilities: ReportedVulnerability[] = [];
	const { filter: moduleFilter, useVersion } = prepareModuleFilter(settings.ignore.modules);
	const { filter: dependenciesOfFilter } = prepareModuleFilter(settings.ignore.dependenciesOf);

	let lockfilePackages: LockFilePackages | undefined;

	if(useVersion) {
		const result = await readLockfilePackages(settings.cwd);

		if(result.fails) {
			return result;
		}

		lockfilePackages = result.value;
	}

	const exceptions: CompleteReport['exceptions'] = {
		unused: {
			dependenciesOf: [],
			modules: [],
			vulnerabilities: [],
		},
		used: {
			dependenciesOf: [],
			modules: [],
			vulnerabilities: [],
		},
	};

	const summary: CompleteReport['summary'] = {
		critical: 0,
		expected: 0,
		high: 0,
		ignored: 0,
		info: 0,
		low: 0,
		moderate: 0,
		total: 0,
		unhandled: 0,
		unused: 0,
	};

	const used = {
		dependenciesOf: {},
		modules: {},
		vulnerabilities: {},
	};

	for(const { advisories, fixAvailability, installedPaths, packageName } of Object.values(audit.vulnerabilities)) {
		const installedVersions = lockfilePackages ? getInstalledVersions(installedPaths, lockfilePackages) : [];
		const matchedDependencyOf = settings.ignore.dependenciesOf.length > 0 ? isOnlyUnderPackages(packageName, audit.vulnerabilities, dependenciesOfFilter) : false;
		const paths = installedPaths.map(shortenInstallPath);

		for(const advisory of advisories) {
			const shouldAudit = SEVERITY_RANK[advisory.severity] >= auditLevel;
			let disposition: Disposition = shouldAudit ? 'unhandled' : 'belowThreshold';

			const matchedVulnerability = settings.vulnerabilities.find(({ expiresAt, url }) => expiresAt > now && url === advisory.url);
			const matchedModulePatterns = moduleFilter(packageName, installedVersions);

			if(matchedVulnerability) {
				disposition = 'expected';

				summary.expected += 1;
			}
			else if(matchedDependencyOf || matchedModulePatterns.length > 0) {
				disposition = 'ignored';

				summary.ignored += 1;
			}
			else if(shouldAudit) {
				summary.unhandled += 1;
			}

			if(shouldAudit) {
				summary[advisory.severity] += 1;
				summary.total += 1;

				if(matchedVulnerability) {
					if(!used.vulnerabilities[matchedVulnerability.url]) {
						used.vulnerabilities[matchedVulnerability.url] = true;

						exceptions.used.vulnerabilities.push(matchedVulnerability);
					}
					else {
						if(matchedModulePatterns.length > 0) {
							for(const match of matchedModulePatterns) {
								if(!used.modules[match]) {
									used.modules[match] = true;

									exceptions.used.modules.push(match);
								}
							}
						}

						if(matchedDependencyOf) {
							for(const match of settings.ignore.dependenciesOf) {
								if(!used.dependenciesOf[match]) {
									used.dependenciesOf[match] = true;

									exceptions.used.dependenciesOf.push(match);
								}
							}
						}
					}
				}
			}

			const vulnerability: ReportedVulnerability = {
				disposition,
				fix: normalizeFixAvailability(fixAvailability),
				moduleName: packageName,
				moduleRange: advisory.range,
				paths,
				severity: advisory.severity,
				title: advisory.title,
				url: advisory.url,
			}

			if(productionAdvisories) {
				vulnerability.scope = productionAdvisories[advisory.url] ? 'prod' : 'dev';
			}

			vulnerabilities.push(vulnerability);
		}
	}

	exceptions.unused.vulnerabilities = difference(settings.vulnerabilities, exceptions.used.vulnerabilities);
	exceptions.unused.modules = difference(settings.ignore.modules, exceptions.used.modules);
	exceptions.unused.dependenciesOf = difference(settings.ignore.dependenciesOf, exceptions.used.dependenciesOf);

	summary.unused = exceptions.unused.vulnerabilities.length;

	return ok({
		auditLevel: settings.level,
		exceptions,
		passed: summary.unhandled === 0,
		summary,
		vulnerabilities,
	});
}
