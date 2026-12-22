import type { AssetRef, AssetSystem, Text } from '@pacha-cms/core';
import type { ChasquiT } from '../../../messages/index.js';
import type { PublicationSystem } from '../../systems/index.js';

export type User = { id?: string; email: string };

export interface RoutesDeps {
	/** chasqui's messages, in the language of the request being served. */
	t: ChasquiT;
	/** Shows a label (a kind's name) in the language of the request being served. */
	text: (value: Text) => string;
	publications: PublicationSystem;
	assets: AssetSystem;
	/** The users plugin answers, from the roles. */
	can: (user: User, permission: string) => Promise<boolean>;
	/**
	 * Lets the app say which addresses a person may publish at (their own space: `/ana/…`). Return `false` to refuse. Not asked when code calls
	 * `publications.publish` directly: that is the app itself speaking.
	 */
	allowPath?: (path: string, context: { user: User; ref: AssetRef }) => boolean | Promise<boolean>;
	permissions: { publish: string; admin: string };
}
