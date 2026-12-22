import { adminRoutes } from './admin.js';
import type { RoutesDeps } from './shared/deps.js';
import { guards } from './shared/guards.js';
import { pageRoutes } from './page.js';
import { panelRoutes } from './panel.js';

export type { RoutesDeps } from './shared/deps.js';
export type { PanelData, PublicationRow, PublicationsData } from './shared/types.js';

/**
 * Ready-made routes. `page.load` serves what an address holds. `publications` is the admin screen (list, create, edit and delete, which
 * viracocha's `GenericCRUD` drives). `panel` is the inline publishing of any other screen: `panel.load` gives the `PublishPanel` what it shows
 * and `panel.actions` is what it posts to (`export const actions = { ...harawi.routes.editor.actions, ...chasqui.routes.panel.actions }`).
 * What those actions return is named `publication` (the asset's address now, or `null` when it has none) so it never collides with the
 * results of the screen they are mounted on (harawi's `published` is a revision number).
 */
export function createRoutes(deps: RoutesDeps) {
	const checks = guards(deps);
	return {
		page: pageRoutes(deps),
		panel: panelRoutes(deps, checks),
		publications: adminRoutes(deps, checks)
	};
}
