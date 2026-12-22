/** An address that cannot be used, and why. */
export class InvalidPathError extends Error {
	constructor(
		readonly path: string,
		reason: string
	) {
		super(`Invalid address ${JSON.stringify(path)}: ${reason}`);
		this.name = 'InvalidPathError';
	}
}

const MAX = 200;
const SEGMENT = /^[A-Za-z0-9._~!$&'()*+,;=:@%-]+$/;

/**
 * The address an asset is published at, in the one form chasqui stores and looks up: it starts with `/`, has no trailing slash (but `/` itself
 * is fine), no empty, `.` or `..` segment, and only characters that are valid in a URL path. Case is kept: URLs are case-sensitive.
 * The app chooses addresses; this only refuses the ones that could never be served, or could climb out of where they were meant to be.
 */
export function normalizePath(input: string): string {
	if (typeof input !== 'string') throw new InvalidPathError(String(input), 'it must be text');
	const path = input.trim();
	if (!path.startsWith('/')) throw new InvalidPathError(input, 'it must start with "/"');
	if (path.length > MAX) throw new InvalidPathError(input, `it is longer than ${MAX} characters`);
	// eslint-disable-next-line no-control-regex -- control characters are exactly what is refused
	if (/[?#\s\u0000-\u001f]/.test(path))
		throw new InvalidPathError(input, 'it cannot have spaces, "?", "#" or control characters');
	// A loop, not `/\/+$/`: that regular expression is slow on a long run of slashes.
	let end = path.length;
	while (end > 1 && path[end - 1] === '/') end--;
	const trimmed = path.slice(0, end);
	if (trimmed === '/') return '/';
	const segments = trimmed.slice(1).split('/');
	for (const segment of segments) {
		if (!segment) throw new InvalidPathError(input, 'it has an empty part ("//")');
		if (segment === '.' || segment === '..')
			throw new InvalidPathError(input, 'it has a "." or ".." part');
		if (!SEGMENT.test(segment))
			throw new InvalidPathError(input, `"${segment}" has characters a URL path does not allow`);
	}
	return `/${segments.join('/')}`;
}
