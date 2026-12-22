import { error } from '@sveltejs/kit';
import type { RequestEvent } from '@sveltejs/kit';
import { InvalidPathError } from '../paths.js';
import type { RoutesDeps } from './shared/deps.js';

/** What an address serves. */
export function pageRoutes(deps: RoutesDeps) {
	const { publications, t } = deps;

	const page = {
		/**
		 * What the address holds. By default the address is the request's own path; give `pathOf` when the app rewrites requests (subdomains)
		 * and the address is not what the URL says.
		 */
		load: async (event: RequestEvent, pathOf?: (event: RequestEvent) => string) => {
			const path = pathOf ? pathOf(event) : event.url.pathname;
			let served;
			try {
				served = await publications.serve(path);
			} catch (cause) {
				if (cause instanceof InvalidPathError) error(404, t('errors.notFound'));
				throw cause;
			}
			if (!served) error(404, t('errors.notFound'));
			const { publication, data } = served;
			return {
				path: publication.path,
				kind: publication.kind,
				id: publication.assetId,
				pinned: publication.version,
				data
			};
		}
	};

	return page;
}
