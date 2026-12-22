import type { AssetRef, AssetVersion } from '@pacha-cms/core';
import type { Publication } from '../../../schemas.js';

/** What a screen or a panel needs to show about one published asset. */
export interface PanelData {
	ref: AssetRef;
	publication: Publication | null;
	versions: AssetVersion[];
	/** Whether this person may publish this asset (and so see the controls at all). */
	canPublish: boolean;
}

/** A publication as the admin screen shows it. */
export type PublicationRow = Publication & { title: string; kindLabel: string };

export interface PublicationsData {
	/** The list; with `?id=`, the one publication being edited. */
	publications: PublicationRow[] | PublicationRow;
	/** What this person may publish, by kind. */
	assetItems: Record<string, Array<{ id: string; title: string; description?: string }>>;
	kinds: Array<{ key: string; label: string }>;
	/** Editing one publication (`?id=`): the versions it could be fixed to. Empty on the list. */
	versions: AssetVersion[];
	isAdmin: boolean;
}
