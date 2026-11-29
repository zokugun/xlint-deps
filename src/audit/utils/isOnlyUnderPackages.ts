import { PackageVulnerability } from '../types.js';

export function isOnlyUnderPackages(name: string, vulnerabilities: Record<string, PackageVulnerability>, filter: (moduleName: string, installedVersions?: string[]) => string[], visiting: Record<string, boolean> = {}): boolean {
	if(filter(name).length > 0) {
		return true;
	}

	const vulnerability = vulnerabilities[name];

	if(!vulnerability || vulnerability.isRootDependency) {
		return false;
	}

	if(visiting[name]) {
		return true;
	}

	visiting[name] = true;

	const { affectedDependents = [] } = vulnerability;

	const result = affectedDependents.length > 0 && affectedDependents.every((name) => isOnlyUnderPackages(name, vulnerabilities, filter, visiting));

	visiting[name] = false;

	return result;
}
