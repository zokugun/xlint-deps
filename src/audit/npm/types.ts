import type { SemVerRange } from 'verkit';
import type { SeverityLevel } from '#/types.js';

export type AuditRaw = {
	auditReportVersion: number;
	vulnerabilities: Record<string, Vulnerability>;
};

export type FixInfo = {
	isSemVerMajor: boolean;
	name: string;
	version: string;
};

export type Vulnerability = {
	effects: string[];
	fixAvailable: boolean | FixInfo;
	id: number;
	isDirect: boolean;
	name: string;
	nodes: string[];
	range: string;
	severity: SeverityLevel;
	title: string;
	url: string;
	via: (string | VulnerabilityVia)[];
};

export type VulnerabilityDetail = {
	range: SemVerRange;
	source: number;
	title: string;
	url: string;
};

export type VulnerabilityVia = {
	dependency: string;
	name: string;
	range: string;
	severity: SeverityLevel;
	source: number;
	title: string;
	url: string;
};
