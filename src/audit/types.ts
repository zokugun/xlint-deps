import type { SemVerRange } from 'verkit';
import type { SeverityLevel, ExpectedVulnerability } from '#/types.js';

export type AuditResult = {
	vulnerabilities: Record<string, PackageVulnerability>;
};

export type Advisory = {
	severity: SeverityLevel;
	title: string;
	url: string;
	range: SemVerRange;
};

export type LockFilePackages = Record<string, { version?: string }>;

export type Options = {
	ci?: boolean;
	json?: boolean;
	level?: SeverityLevel;
	production?: boolean;
	skipOptional?: boolean;
};

export type PackageVulnerability = {
	advisories: Advisory[];
	affectedDependents: string[];
	fixAvailability: boolean | { name: string; version: string; isMajor: boolean };
	installedPaths: string[];
	isRootDependency: boolean;
	packageName: string;
}

export type Settings = {
	ci: boolean;
	cwd: string;
	ignore: {
		dependenciesOf: string[];
		devDependencies: boolean;
		modules: string[];
		optionalDependencies: boolean;
	};
	level: SeverityLevel;
	output: {
		mode: 'json';
	} | TuiSettings;
	require: {
		acceptedAt: boolean;
		acceptedBy: boolean;
		reason: boolean;
	};
	vulnerabilities: ExpectedVulnerability[];
}

export type TuiColumn = 'expected' | 'fix' | 'module' | 'paths' | 'range' | 'scope' | 'severity' | 'title' | 'url';

export type TuiSettings = {
	columns: TuiColumn[];
	level: SeverityLevel;
	mode: 'tui';
};
