import type { SemVerRange } from 'verkit';

export function toHumanRange(range: SemVerRange): string {
	return range.sets.map((set) => {
		if(set.length === 2) {
			const result: string[] = []

			if(set[0].operator === '>=') {
				result.push(set[0].value.slice(2));
			}
			else {
				result.push(set[0].value);
			}

			result.push('-');

			if(set[1].operator === '<=') {
				result.push(set[1].value.slice(2));
			}
			else {
				if((set[1].version?.patch ?? -1) > 0) {
					result.push(`${set[1].version!.major}.${set[1].version!.minor}.${set[1].version!.patch - 1}`);
				}
				else {
					result.push(set[1].value);
				}
			}

			return result.join(' ');
		}

		const comparators = set.map(({ value }) => value).filter(Boolean);

		return comparators.length ? comparators.join(' ') : '*';
	}).join(' || ');
}
