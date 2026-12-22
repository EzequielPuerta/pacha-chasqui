import { defineSystem } from '@pacha-cms/core';
import type { AssetRef, AssetSystem } from '@pacha-cms/core';
import { UniqueViolationError } from '@pacha-cms/core/collections';
import type { Collection } from '@pacha-cms/core/collections';
import type { Publication } from '../../schemas.js';
import { normalizePath } from '../paths.js';

/** The address is already holding another asset. */
export class PathTakenError extends Error {
	constructor(readonly path: string) {
		super(
			`The address ${path} already holds another asset: unpublish it first, or choose another address.`
		);
		this.name = 'PathTakenError';
	}
}

/** There is nothing to publish under that kind: nobody declares it, or its assets cannot be served (they have no `resolve`). */
export class NotPublishableError extends Error {
	constructor(readonly kind: string) {
		super(
			`Assets of kind "${kind}" cannot be published: no installed plugin declares a kind with that key that can be served.`
		);
		this.name = 'NotPublishableError';
	}
}

/** The version is not one of the asset's. */
export class UnknownVersionError extends Error {
	constructor(
		readonly ref: AssetRef,
		readonly version: string
	) {
		super(`${ref.kind} "${ref.id}" has no version "${version}".`);
		this.name = 'UnknownVersionError';
	}
}

/** What an address serves: the publication, and what the asset's renderer needs. */
export interface Served {
	publication: Publication;
	/** What the kind's `resolve` returned. Draw it with the kind's `AssetUI`. */
	data: unknown;
}

export interface PublishOptions {
	/** Whoever publishes it, for lists that show a person their own. */
	by?: string | null;
	/** Pin a version of the asset (see `AssetKind.versions`). Omitted: an asset published again keeps its pin, a new one serves the latest. `null`: the latest. */
	version?: string | null;
}

/** The assets that are published, and where. `chasqui.publications`. */
export interface PublicationSystem {
	/**
	 * Takes the asset to an address. An asset that was published elsewhere moves (it has one address); an address that holds another asset
	 * is refused. Whoever creates versions (harawi, for a document) is not asked: serving is choosing which of them to show.
	 */
	publish(ref: AssetRef, path: string, options?: PublishOptions): Promise<Publication>;
	/** Stops serving that address. `false` if it served nothing. */
	unpublish(path: string): Promise<boolean>;
	/** Stops serving this asset, wherever it is. `false` if it was not published. */
	unpublishAsset(ref: AssetRef): Promise<boolean>;
	/** Serves a version of the asset instead of the latest: a rollback. `null` goes back to the latest. */
	pin(path: string, version: string | null): Promise<Publication | null>;
	find(path: string): Promise<Publication | null>;
	forAsset(ref: AssetRef): Promise<Publication | null>;
	/** Newest first. */
	list(where?: { kind?: string; publishedBy?: string }): Promise<Publication[]>;
	/** What the address serves, or `null` when nothing is published there or the asset has nothing to show (a document with no published revision). */
	serve(path: string): Promise<Served | null>;
}

/** The token: ask for it with `pacha.system(PublicationSystem)`. */
export const PublicationSystem = defineSystem<PublicationSystem>('chasqui.publications');

export class PublicationSystemImplementation implements PublicationSystem {
	constructor(
		private readonly publications: Collection<Publication>,
		private readonly assets: () => AssetSystem
	) {}

	async publish(ref: AssetRef, path: string, options: PublishOptions = {}) {
		if (!this.assets().kind(ref.kind)?.resolve) throw new NotPublishableError(ref.kind);
		const address = normalizePath(path);
		if (options.version) await this.#check(ref, options.version);
		const [current, holder] = await Promise.all([this.forAsset(ref), this.find(address)]);
		if (holder && holder.id !== current?.id) throw new PathTakenError(address);
		const now = new Date();
		try {
			if (current) {
				const next: Publication = {
					...current,
					path: address,
					version: options.version === undefined ? current.version : options.version,
					updatedAt: now
				};
				await this.publications.put(next);
				return next;
			}
			return await this.publications.create({
				path: address,
				kind: ref.kind,
				assetId: ref.id,
				version: options.version ?? null,
				publishedBy: options.by ?? null,
				createdAt: now,
				updatedAt: now
			});
		} catch (error) {
			// Two requests raced for the address, or for the asset: the index let one in.
			if (error instanceof UniqueViolationError) throw new PathTakenError(address);
			throw error;
		}
	}

	async unpublish(path: string) {
		const found = await this.find(path);
		return found ? this.publications.remove(found.id) : false;
	}

	async unpublishAsset(ref: AssetRef) {
		const found = await this.forAsset(ref);
		return found ? this.publications.remove(found.id) : false;
	}

	async pin(path: string, version: string | null) {
		const found = await this.find(path);
		if (!found) return null;
		if (version) await this.#check({ kind: found.kind, id: found.assetId }, version);
		const next: Publication = { ...found, version, updatedAt: new Date() };
		await this.publications.put(next);
		return next;
	}

	async find(path: string) {
		const [found] = await this.publications.find({
			where: { path: normalizePath(path) },
			limit: 1
		});
		return found ?? null;
	}

	async forAsset(ref: AssetRef) {
		const [found] = await this.publications.find({
			where: { kind: ref.kind, assetId: ref.id },
			limit: 1
		});
		return found ?? null;
	}

	list(where: { kind?: string; publishedBy?: string } = {}) {
		return this.publications.find({ where, orderBy: { field: 'updatedAt', direction: 'desc' } });
	}

	async serve(path: string) {
		const publication = await this.find(path);
		if (!publication) return null;
		const data = await this.assets().resolve(
			{ kind: publication.kind, id: publication.assetId },
			{ version: publication.version ?? undefined }
		);
		return data === null || data === undefined ? null : { publication, data };
	}

	async #check(ref: AssetRef, version: string) {
		if (!(await this.assets().versions(ref)).some((v) => v.id === version))
			throw new UnknownVersionError(ref, version);
	}
}
