import {
	AssetSystem,
	AuthorizerSystem,
	checkOptions,
	composition,
	definePlugin,
	msg,
	provide
} from '@pacha-cms/core';
import type { Plugin } from '@pacha-cms/core';
import { publicationSchema } from '../schemas.js';
import { COLLECTION } from './config.js';
import { chasquiMessages } from '../messages/index.js';
import type { ChasquiT } from '../messages/index.js';
import type { ChasquiConfig } from './config.js';
import { publicationKind } from './kinds.js';
import { PERMISSIONS } from './permissions.js';
import { createRoutes } from './routes/index.js';
import { PublicationSystem, PublicationSystemImplementation } from './systems/index.js';

/**
 * Takes assets to addresses. The app says where (a document goes to `/ana/mi-post`), chasqui remembers it and serves what is there: the
 * latest version of the asset by default, or one that was pinned, for a rollback. Making versions stays with the plugin that owns the asset
 * (harawi, for documents); chasqui only chooses which to show. It draws nothing itself: every kind brings its `AssetUI`.
 *
 * @example
 * const chasqui = createChasqui();
 * const pacha = createPacha({ plugins: [chakana, khipu, harawi, chasqui], collections });
 * // src/routes/[...path]/+page.server.ts
 * export const load = (event) => chasqui.routes.page.load(event);
 */
export function createChasqui(config: ChasquiConfig = {}) {
	checkOptions('createChasqui', config, {
		collections: {},
		names: {},
		storage: { fields: { publications: { fields: { collections: {}, blobs: {}, names: {} } } } },
		allowPath: {},
		paths: { fields: { publications: {} } }
	});
	const paths = { publications: config.paths?.publications ?? '/admin/publications' };
	const host = composition('chasqui');
	// What chasqui says, in the language of the request being served: asked of `pacha` when it is needed, not when this runs.
	const t: ChasquiT = (key, ...args) => host.pacha.scoped(chasquiMessages)(key, ...args);
	const plugin: Plugin = definePlugin({
		name: 'chasqui',
		messages: chasquiMessages,
		// Publishing is a permission like any other: administrators give it to roles. The users plugin answers.
		requires: [AuthorizerSystem],
		permissions: [
			{ key: PERMISSIONS.publish, label: msg(chasquiMessages, 'permissions.publish') },
			{ key: PERMISSIONS.admin, label: msg(chasquiMessages, 'permissions.admin') }
		],
		adminNav: [
			{
				label: msg(chasquiMessages, 'nav.publications'),
				href: paths.publications,
				permission: PERMISSIONS.publish,
				order: 60
			}
		],
		assets: [publicationKind()],
		storage: { collections: config.collections, names: config.names, systems: config.storage },
		onCompose: host.bind,
		systems: [
			provide(
				PublicationSystem,
				({ collections }) =>
					new PublicationSystemImplementation(
						collections(COLLECTION, {
							schema: publicationSchema,
							indexes: [
								{ fields: ['path'], unique: true },
								{ fields: ['kind', 'assetId'], unique: true },
								{ fields: ['publishedBy', 'updatedAt'] }
							]
						}),
						() => host.pacha.system(AssetSystem)
					)
			)
		]
	});

	// What an address serves, the admin screen and the inline panel are not a system (nothing is stored): they are built from the systems, once.
	const routes = host.lazy((pacha) => {
		const authorizer = pacha.system(AuthorizerSystem);
		return createRoutes({
			t,
			text: pacha.text,
			publications: pacha.system(PublicationSystem),
			assets: pacha.system(AssetSystem),
			can: (user, permission) => authorizer.can(user, permission),
			allowPath: config.allowPath,
			permissions: PERMISSIONS
		});
	});

	return {
		plugin,
		/** The publications, once `createPacha` has composed the plugin. Also `pacha.system(PublicationSystem)`. */
		get publications() {
			return host.pacha.system(PublicationSystem);
		},
		/** The ready-made routes: what an address serves, the admin screen, and the inline panel. */
		get routes() {
			return routes();
		},
		paths
	};
}

export type Chasqui = ReturnType<typeof createChasqui>;
