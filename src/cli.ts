import { Command, createOption } from '@zokugun/cli-utils/commander';
import { registerSafetyHandlers } from '@zokugun/cli-utils/utils';

import pkg from '../package.json' with { type: 'json' };
import { audit } from './commands/audit.js';

registerSafetyHandlers();

const program = new Command();

program
	.version(pkg.version, '-v, --version')
	.description(pkg.description);

program
	.command('audit')
	.description('Check dependencies for vulnerabilities.')
	.option('--ci', 'Enable CI mode (auto-detected in CI).')
	.option('-j, --json', 'Output JSON.')
	.addOption(createOption('-l, --level <level>', 'Minimum severity to report.').choices(['critical', 'high', 'info', 'low', 'moderate']))
	.option('-p, --production', 'Skip dev dependencies.')
	.option('--skip-optional', 'Skip optional dependencies.')
	.argument('[files...]')
	.action(audit);

program.parse();
