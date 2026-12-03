import { defineTestsWithInMemoryCommand, vol } from '@zokugun/vitest-toolkit';
import { ok } from '@zokugun/xtry/result';
import { stripVTControlCharacters } from 'node:util';
import { expect } from 'vitest';

type Response = {
    command: string;
    output: string;
};

await defineTestsWithInMemoryCommand(
	'#/commands/audit.js',
	'audit',
	async (manifest) => {
		const fromJSON = {};

		if(manifest['/input/.xlintdepsrc.yml']) {
			fromJSON[`/working/.xlintdepsrc.yml`] = manifest['/input/.xlintdepsrc.yml'];
		}

		if(manifest['/input/.xlintdepsignore.yml']) {
			fromJSON[`/working/.xlintdepsignore.yml`] = manifest['/input/.xlintdepsignore.yml'];
		}

		vol.reset();
		vol.fromJSON(fromJSON);

		const responses: Response[][] = [];

		if(manifest['/input/npm-audit.json']) {
			responses.push([
				{
					command: '*',
					output: manifest['/input/npm-audit.json'] as string,
				}
			])
		}
		else {
			for(const [key, output] of Object.entries(manifest)) {
				if(!key.startsWith('/command/')) {
					continue;
				}

				const parts = key.split('/');

				for(let i = 1; i < parts.length; i += 3) {
					if(parts[i] !== 'command') {
						continue;
					}

					responses.push([
						{
							command: parts[i + 1],
							output: output as string,
						}
					])
				}
			}
		}

		return ok({
			responses,
			args: [[], manifest.options ?? {}]
		});
	},
	({ code, commands, output }, manifest) => {
		expect(code).to.eql(manifest.exitCode);

		if(manifest.commands) {
			expect(commands).to.eql(manifest.commands);
		}

		const received = stripVTControlCharacters(output).trim().split('\n').map((value) => value.trim());
		const expected = (manifest.output as string).trim().split('\n').map((value) => value.trim());

		expect(received).to.eql(expected);
	},
	{
		assertFailure: (error, manifest) => {
			expect(error).toStartWith(manifest.error as string);
		},
		fixture: 'audit',
	},
);
