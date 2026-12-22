import type { CollectionNames, StorageOverride } from '@pacha-cms/core';
import type { CollectionFactory } from '@pacha-cms/core/collections';
import type { RoutesDeps } from './routes/index.js';

export const COLLECTION = 'chasqui_publications';

export interface ChasquiConfig {
	/** Where the publications live. @default the `collections` of `createPacha` */
	collections?: CollectionFactory;
	/** The real name of the collection (`chasqui_publications`): `{ chasqui_publications: 'routes' }`, or a function. @default none */
	names?: CollectionNames;
	/** A different place for the publications system. @default none */
	storage?: { publications?: StorageOverride };
	/**
	 * Which addresses a person may publish at, when they do it from a screen (the admin one, or the inline panel). The app chooses addresses
	 * and chasqui only receives them: return `false` to refuse (`path.startsWith(`/${user.handle}/`)`). Not asked when your code calls
	 * `publications.publish`, which is the app itself speaking.
	 * @default every valid address
	 */
	allowPath?: RoutesDeps['allowPath'];
	/** Where chasqui's admin screen lives, for the menu entry. */
	paths?: {
		/** @default '/admin/publications' */
		publications?: string;
	};
}
