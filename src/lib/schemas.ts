import { datetime, defineSchema, text, uuid } from '@pacha-cms/core/collections';
import type { Infer } from '@pacha-cms/core/collections';

/**
 * Where an asset is shown. One asset has at most one address, and an address holds one asset: both are unique, so two requests that
 * race for the same address cannot both win.
 *
 * - `path`: what the app chose (`/ana/mi-post`), normalised: starts with `/`, no trailing slash.
 * - `version`: `null` serves the latest version of the asset (a document's latest published revision); an id from `AssetKind.versions` pins
 *   that one, for a rollback.
 * - `publishedBy`: whoever did it, for lists that show a person their own.
 */
export const publicationSchema = defineSchema({
	id: uuid(),
	path: text(),
	kind: text(),
	assetId: text(),
	version: text({ nullable: true }),
	publishedBy: text({ nullable: true }),
	createdAt: datetime(),
	updatedAt: datetime()
});

export type Publication = Infer<typeof publicationSchema>;
