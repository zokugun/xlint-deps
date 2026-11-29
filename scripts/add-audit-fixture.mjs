import { exec } from '@zokugun/exec-lite';
import fse from '@zokugun/fs-extra-plus/async';
import { parseDocument } from 'yaml';

const fixtureArg = process.argv[2];

if(!fixtureArg) {
	console.error('Usage: nsx taf <fixture-name>');
	process.exit(1);
}

export async function addNpmAuditToFixture(fixtureName) {
	const fixturePath = await resolveFixturePath(fixtureName);
	const sourceResult = await fse.readFile(fixturePath, 'utf8');

	if(sourceResult.fails) {
		throw new Error(`Failed to read fixture: ${sourceResult.error.message}`);
	}

	const source = sourceResult.value;
	const document = parseDocument(source);

	if(document.errors.length > 0) {
		throw new Error(`Invalid fixture YAML: ${document.errors.map((error) => error.message).join('; ')}`);
	}

	const inputPackage = document.get('/input/package.json');

	if(typeof inputPackage !== 'string') {
		throw new Error(`Fixture does not contain a /input/package.json block: ${fixturePath}`);
	}

	let packageJson = null;

	try {
		packageJson = JSON.parse(inputPackage);
	}
	catch(error) {
		throw new Error(`Invalid package.json in fixture: ${error.message}`, { cause: error });
	}

	const temporaryDirectoryResult = await fse.makeTempDir({ prefix: 'xlint-deps-audit-' });

	if(temporaryDirectoryResult.fails) {
		throw new Error(`Failed to create temporary directory: ${temporaryDirectoryResult.error.message}`);
	}

	const temporaryDirectory = temporaryDirectoryResult.value;

	try {
		const writeResult = await fse.writeFile(fse.join(temporaryDirectory, 'package.json'), JSON.stringify(packageJson, null, 2));

		if(writeResult.fails) {
			throw new Error(`Failed to write fixture package.json: ${writeResult.error.message}`);
		}

		const install = await exec('npm', ['install', '--package-lock-only', '--ignore-scripts', '--no-audit', '--no-fund', '--silent'], {
			cwd: temporaryDirectory,
			encoding: 'utf8',
		});

		if(install.fails) {
			throw new Error(`Failed to prepare fixture dependencies: ${install.error.stderr || install.error.error?.message || 'Unknown error'}`);
		}

		const audit = await exec('npm', ['audit', '--json'], {
			cwd: temporaryDirectory,
			encoding: 'utf8',
		});

		const stdout = audit.value?.stdout ?? audit.error?.stdout ?? '';

		if(!stdout) {
			throw new Error(`npm audit returned no JSON: ${audit.value.stderr || 'Unknown error'}`);
		}

		let auditOutput = '';

		try {
			auditOutput = JSON.stringify(JSON.parse(stdout), null, 2);
		}
		catch(error) {
			throw new Error(`npm audit returned invalid JSON: ${error.message}`, { cause: error });
		}

		document.set('/input/npm-audit.json', auditOutput);

		const writeFixtureResult = await fse.writeFile(fixturePath, document.toString());

		if(writeFixtureResult.fails) {
			throw new Error(`Failed to write fixture: ${writeFixtureResult.error.message}`);
		}

		return fixturePath;
	}
	finally {
		await fse.remove(temporaryDirectory);
	}
}

export async function resolveFixturePath(name) {
	const directPath = fse.resolve(name);

	if(await fse.isExisting(directPath)) {
		return directPath;
	}

	const fixturePath = fse.resolve('test', 'fixtures', 'audit', fse.baseName(name));

	if(await fse.isExisting(fixturePath)) {
		return fixturePath;
	}

	return directPath;
}

addNpmAuditToFixture(fixtureArg);
