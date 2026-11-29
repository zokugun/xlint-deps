export function shortenInstallPath(path: string): string {
	return path.replace('node_modules/', '').replace(/\/node_modules\//g, '>');
}
