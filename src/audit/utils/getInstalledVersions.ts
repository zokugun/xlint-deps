import type { LockFilePackages } from '../types.js';

import { isArray, isString } from '@zokugun/is-it-type';

export function getInstalledVersions(nodes: string[], packages: LockFilePackages): string[] {
	const versions = nodes.map((node) => packages?.[node]?.version);

	return isArray<string>(versions, isString) ? versions : [];
}
