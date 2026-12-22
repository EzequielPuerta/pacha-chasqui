import { msg } from '@pacha-cms/core';
import type { AssetKind } from '@pacha-cms/core';
import { chasquiMessages } from '../messages/index.js';
import { publicationSchema } from '../schemas.js';

/** A publication, as an asset: it holds a reference to another asset, like a document holds references to charts. */
export function publicationKind(): AssetKind {
	// A publication holds a reference to an asset, like a document holds references to charts. Declaring it as a kind that embeds makes pacha
	// keep who uses what, so an asset that is published cannot be deleted from under its address.
	const publication: AssetKind<unknown, typeof publicationSchema> = {
		key: 'publication',
		label: msg(chasquiMessages, 'kinds.publication'),
		schema: publicationSchema,
		embeds: { refs: (entity) => [{ kind: entity.kind, id: entity.assetId }] }
	};

	return publication as AssetKind;
}
