export type CompleteReport = {
	auditLevel: SeverityLevel;
	error?: undefined;
	exceptions: {
		unused: {
			dependenciesOf: string[];
			modules: string[];
			vulnerabilities: ExpectedVulnerability[];
		};
		used: {
			dependenciesOf: string[];
			modules: string[];
			vulnerabilities: ExpectedVulnerability[];
		};
	};
	passed: boolean;
	summary: Record<SeverityLevel, number> & {
		expected: number;
		ignored: number;
		total: number;
		unhandled: number;
		unused: number;
	};
	vulnerabilities: ReportedVulnerability[];
};

export type Disposition = 'belowThreshold' | 'expected' | 'ignored' | 'unhandled';

export type ExpectedVulnerability = {
	acceptedAt?: number;
	acceptedBy?: string;
	expiresAt: number;
	reason?: string;
	url: string;
};

export type FixAvailability = 'major' | 'no' | 'yes';

export type IncompleteReport = {
	passed: false;
	error: string;
};

export type PackageManager = 'npm' | 'pnpm';

export type Report = CompleteReport | IncompleteReport;

export type ReportedVulnerability = {
	disposition: Disposition;
	fix?: FixAvailability;
	module: string;
	paths: string[];
	scope?: 'dev' | 'prod';
	severity: SeverityLevel;
	title: string;
	url: string;
}

export type SeverityLevel = 'critical' | 'high' | 'info' | 'low' | 'moderate';
