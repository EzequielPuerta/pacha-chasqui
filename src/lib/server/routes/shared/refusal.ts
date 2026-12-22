import { fail } from '@sveltejs/kit';
import { InvalidPathError } from '../../paths.js';
import type { ChasquiT } from '../../../messages/index.js';
import { NotPublishableError, PathTakenError, UnknownVersionError } from '../../systems/index.js';

/** The errors of publishing, as the answer of a form action. */
export function refusal(cause: unknown, t: ChasquiT) {
	if (cause instanceof InvalidPathError)
		return fail(400, {
			error: t('errors.badAddress', cause.message.replace(/^Invalid address [^:]*: /, ''))
		});
	if (cause instanceof PathTakenError) return fail(409, { error: t('errors.addressTaken') });
	if (cause instanceof NotPublishableError) return fail(400, { error: t('errors.notPublishable') });
	if (cause instanceof UnknownVersionError) return fail(400, { error: t('errors.unknownVersion') });
	throw cause;
}
