import { afterEach, describe, expect, it } from 'vitest';
import {
	AssetInUseError,
	AssetSystem,
	AuthorizerSystem,
	createPacha,
	definePlugin,
	defineSystem,
	provide
} from '@pacha-cms/core';
import type { AssetKind } from '@pacha-cms/core';
import { defineSchema, json, text, uuid } from '@pacha-cms/core/collections';
import type { Collection } from '@pacha-cms/core/collections';
import {
	createChasqui,
	InvalidPathError,
	normalizePath,
	NotPublishableError,
	PathTakenError,
	PERMISSIONS,
	UnknownVersionError
} from '../src/lib/server/index.js';
import { engines } from './engines.js';

const docSchema = defineSchema({
	id: uuid(),
	ownerId: text(),
	title: text(),
	versions: json<string[]>()
});
type Doc = { id: string; ownerId: string; title: string; versions: string[] };
const Docs = defineSystem<{ docs: Collection<Doc> }>('notes.docs');

/** People, as the tests need them: each email has the permissions listed. */
const people = (grants: Record<string, string[]>) =>
	definePlugin({
		name: 'people',
		systems: [
			provide(AuthorizerSystem, () => ({
				can: async (user, permission) => (grants[user.email] ?? []).includes(permission)
			}))
		]
	});

/** Something that keeps versions (like a document), and something that does not (like a chart). */
const content = () => {
	let docs!: Collection<Doc>;
	const doc: AssetKind = {
		key: 'doc',
		label: 'Documento',
		schema: docSchema,
		resolve: async (id, options) => {
			const found = await docs.get(id);
			if (!found || !found.versions.length) return null; // nothing published yet
			return { title: found.title, body: options?.version ?? found.versions.at(-1) };
		},
		versions: async (id) =>
			((await docs.get(id))?.versions ?? [])
				.map((v, i) => ({ id: v, label: `#${i + 1}`, createdAt: new Date(2026, 0, i + 1) }))
				.reverse(),
		list: async (user) =>
			(await docs.find({ where: user ? { ownerId: user.id! } : { id: 'none' } })).map((d) => ({
				id: d.id,
				title: d.title
			}))
	};
	const chart: AssetKind = {
		key: 'chart',
		label: 'Gráfico',
		resolve: (id) => ({ chart: id }),
		list: (user) => (user ? [{ id: 'c1', title: 'Gráfico 1' }] : [])
	};
	const plugin = definePlugin({
		name: 'notes',
		assets: [doc, chart],
		systems: [
			provide(Docs, ({ collections }) => ({
				docs: (docs = collections('notes_docs', { schema: docSchema })) as Collection<Doc>
			}))
		]
	});
	return plugin;
};

const ana = { id: '11111111-1111-4111-8111-111111111111', email: 'ana@x.com' };
const bob = { id: '22222222-2222-4222-8222-222222222222', email: 'bob@x.com' };
const root = { id: '33333333-3333-4333-8333-333333333333', email: 'root@x.com' };
const grants = {
	'ana@x.com': [PERMISSIONS.publish],
	'bob@x.com': [PERMISSIONS.publish],
	'root@x.com': [PERMISSIONS.publish, PERMISSIONS.admin]
};
const as = (user: typeof ana | null) => ({ user }) as never;
const form = (fields: Record<string, string>) => {
	const data = new FormData();
	for (const [k, v] of Object.entries(fields)) data.append(k, v);
	return new Request('http://x/', { method: 'POST', body: data });
};

describe('addresses', () => {
	it('are kept in one form, and refused when they could never be served', () => {
		expect(normalizePath('/')).toBe('/');
		expect(normalizePath(' /ana/mi-post/ ')).toBe('/ana/mi-post');
		expect(normalizePath('/@ana/Post_1.v2~x')).toBe('/@ana/Post_1.v2~x');
		for (const bad of [
			'',
			'ana',
			'/a//b',
			'/a/../b',
			'/a/./b',
			'/a b',
			'/a?x=1',
			'/a#b',
			'/ñ',
			`/${'x'.repeat(250)}`,
			'/a\nb'
		]) {
			expect(() => normalizePath(bad), JSON.stringify(bad)).toThrow(InvalidPathError);
		}
	});
});

for (const [engine, open] of Object.entries(engines)) {
	describe(`chasqui on ${engine}`, () => {
		const cleanups: Array<() => Promise<void>> = [];
		afterEach(async () => {
			while (cleanups.length) await cleanups.pop()!();
		});

		async function setup(over: Parameters<typeof createChasqui>[0] = {}) {
			const { collections, cleanup } = await open();
			if (cleanup) cleanups.push(cleanup);
			const chasqui = createChasqui(over);
			const pacha = createPacha({ plugins: [people(grants), content(), chasqui], collections });
			const docs = pacha.system(Docs).docs;
			const mine = async (owner = ana, versions: string[] = []) =>
				docs.create({ ownerId: owner.id, title: 'Un documento', versions });
			return { chasqui, pacha, docs, mine, publications: chasqui.publications };
		}

		describe('publications', () => {
			it('take an asset to an address, and serve what the asset says', async () => {
				const { publications, mine } = await setup();
				const doc = await mine(ana, ['v1']);
				const p = await publications.publish({ kind: 'doc', id: doc.id }, '/ana/mi-post/', {
					by: ana.id
				});
				expect(p).toMatchObject({
					path: '/ana/mi-post',
					kind: 'doc',
					assetId: doc.id,
					version: null,
					publishedBy: ana.id
				});
				expect(await publications.serve('/ana/mi-post')).toMatchObject({
					data: { title: 'Un documento', body: 'v1' }
				});
				expect(await publications.serve('/ana/mi-post/')).not.toBeNull();
				expect(await publications.serve('/otra')).toBeNull();
				expect(await publications.find('/ana/mi-post')).toMatchObject({ id: p.id });
				expect(await publications.forAsset({ kind: 'doc', id: doc.id })).toMatchObject({
					id: p.id
				});
			});

			it('serve the latest version, and a later one when the plugin that owns the asset makes it', async () => {
				const { publications, mine, docs } = await setup();
				const doc = await mine(ana, ['v1']);
				await publications.publish({ kind: 'doc', id: doc.id }, '/a');
				await docs.put({ ...doc, versions: ['v1', 'v2'] });
				expect(await publications.serve('/a')).toMatchObject({ data: { body: 'v2' } });
			});

			it('can pin an older version, for a rollback, and go back to the latest', async () => {
				const { publications, mine, docs } = await setup();
				const doc = await mine(ana, ['v1', 'v2', 'v3']);
				await publications.publish({ kind: 'doc', id: doc.id }, '/a');
				expect((await publications.pin('/a', 'v1'))?.version).toBe('v1');
				expect(await publications.serve('/a')).toMatchObject({ data: { body: 'v1' } });
				await docs.put({ ...doc, versions: ['v1', 'v2', 'v3', 'v4'] });
				expect(await publications.serve('/a')).toMatchObject({ data: { body: 'v1' } }); // pinned: a new version does not move it
				await publications.pin('/a', null);
				expect(await publications.serve('/a')).toMatchObject({ data: { body: 'v4' } });
				await expect(publications.pin('/a', 'nope')).rejects.toBeInstanceOf(UnknownVersionError);
				expect(await publications.pin('/nowhere', 'v1')).toBeNull();
				await expect(
					publications.publish({ kind: 'doc', id: doc.id }, '/a', { version: 'nope' })
				).rejects.toBeInstanceOf(UnknownVersionError);
				expect(
					(await publications.publish({ kind: 'doc', id: doc.id }, '/a', { version: 'v2' })).version
				).toBe('v2');
			});

			it('keep the pin when an asset is published again, unless it is told otherwise', async () => {
				const { publications, mine } = await setup();
				const doc = await mine(ana, ['v1', 'v2']);
				await publications.publish({ kind: 'doc', id: doc.id }, '/a', { version: 'v1' });
				expect((await publications.publish({ kind: 'doc', id: doc.id }, '/b')).version).toBe('v1');
				expect(
					(await publications.publish({ kind: 'doc', id: doc.id }, '/b', { version: null })).version
				).toBeNull();
			});

			it('give an asset one address, which moves, and an address one asset', async () => {
				const { publications, mine } = await setup();
				const one = await mine();
				const two = await mine();
				await publications.publish({ kind: 'doc', id: one.id }, '/a');
				await expect(
					publications.publish({ kind: 'doc', id: two.id }, '/a')
				).rejects.toBeInstanceOf(PathTakenError);
				await publications.publish({ kind: 'doc', id: one.id }, '/b'); // moves
				expect(await publications.find('/a')).toBeNull();
				expect((await publications.list()).map((p) => p.path)).toEqual(['/b']);
				await publications.publish({ kind: 'doc', id: two.id }, '/a'); // now free
				expect((await publications.list()).map((p) => p.path).sort()).toEqual(['/a', '/b']);
			});

			it('let only one of two requests that race for an address win', async () => {
				const { publications, mine } = await setup();
				const [one, two] = [await mine(), await mine()];
				const results = await Promise.allSettled([
					publications.publish({ kind: 'doc', id: one.id }, '/same'),
					publications.publish({ kind: 'doc', id: two.id }, '/same')
				]);
				expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
				expect(results.find((r) => r.status === 'rejected')).toMatchObject({
					reason: expect.any(PathTakenError)
				});
			});

			it('refuse kinds that cannot be served, and addresses that cannot be', async () => {
				const { publications, mine } = await setup();
				const doc = await mine();
				await expect(publications.publish({ kind: 'nope', id: 'x' }, '/a')).rejects.toBeInstanceOf(
					NotPublishableError
				);
				await expect(
					publications.publish({ kind: 'publication', id: 'x' }, '/a')
				).rejects.toBeInstanceOf(NotPublishableError);
				await expect(publications.publish({ kind: 'doc', id: doc.id }, 'a')).rejects.toBeInstanceOf(
					InvalidPathError
				);
			});

			it('say nothing is there when the asset has nothing to show yet, and stop on unpublish', async () => {
				const { publications, mine } = await setup();
				const draft = await mine(ana, []); // no version made yet
				await publications.publish({ kind: 'doc', id: draft.id }, '/draft');
				expect(await publications.serve('/draft')).toBeNull();
				const doc = await mine(ana, ['v1']);
				await publications.publish({ kind: 'doc', id: doc.id }, '/live');
				expect(await publications.unpublish('/live')).toBe(true);
				expect(await publications.unpublish('/live')).toBe(false);
				expect(await publications.serve('/live')).toBeNull();
				expect(await publications.unpublishAsset({ kind: 'doc', id: draft.id })).toBe(true);
				expect(await publications.unpublishAsset({ kind: 'doc', id: draft.id })).toBe(false);
			});

			it('list newest first, and a person’s own', async () => {
				const { publications, mine } = await setup();
				const [a, b] = [await mine(ana, ['v1']), await mine(bob, ['v1'])];
				await publications.publish({ kind: 'doc', id: a.id }, '/a', { by: ana.id });
				await new Promise((resolve) => setTimeout(resolve, 5));
				await publications.publish({ kind: 'doc', id: b.id }, '/b', { by: bob.id });
				expect((await publications.list()).map((p) => p.path)).toEqual(['/b', '/a']);
				expect((await publications.list({ publishedBy: ana.id })).map((p) => p.path)).toEqual([
					'/a'
				]);
				expect(await publications.list({ kind: 'chart' })).toEqual([]);
			});

			it('keep an asset from being deleted while it has an address, and let it go after', async () => {
				const { publications, mine, docs, pacha } = await setup();
				const doc = await mine(ana, ['v1']);
				await publications.publish({ kind: 'doc', id: doc.id }, '/a');
				await expect(docs.remove(doc.id)).rejects.toBeInstanceOf(AssetInUseError);
				expect(await pacha.system(AssetSystem).usedBy({ kind: 'doc', id: doc.id })).toEqual([
					{ kind: 'publication', id: (await publications.find('/a'))!.id }
				]);
				await publications.unpublish('/a');
				expect(await docs.remove(doc.id)).toBe(true);
			});
		});

		describe('routes', () => {
			it('serve what an address holds, by the request’s path or by what the app says it is', async () => {
				const { chasqui, publications, mine } = await setup();
				const doc = await mine(ana, ['v1']);
				await publications.publish({ kind: 'doc', id: doc.id }, '/ana/post');
				const page = chasqui.routes.page;
				expect(await page.load({ url: new URL('http://x/ana/post') } as never)).toMatchObject({
					path: '/ana/post',
					kind: 'doc',
					id: doc.id,
					pinned: null,
					data: { body: 'v1' }
				});
				expect(
					await page.load({ url: new URL('http://x/s/ana/post') } as never, () => '/ana/post')
				).toMatchObject({ path: '/ana/post' });
				await expect(page.load({ url: new URL('http://x/nope') } as never)).rejects.toMatchObject({
					status: 404
				});
				await expect(
					page.load({ url: new URL('http://x/a/../b') } as never, () => '/a//b')
				).rejects.toMatchObject({ status: 404 });
			});

			it('publish what a person may pick, not what is someone else’s, unless they administer', async () => {
				const { chasqui, mine, publications } = await setup();
				const theirs = await mine(bob, ['v1']);
				const own = await mine(ana, ['v1']);
				const { publishAt } = chasqui.routes.panel.actions;
				const run = (user: typeof ana | null, fields: Record<string, string>) =>
					publishAt({ request: form(fields), locals: as(user) } as never) as Promise<{
						status?: number;
						data?: { error: string };
						publication?: { path: string };
					}>;

				await expect(run(null, { kind: 'doc', id: own.id, path: '/a' })).rejects.toMatchObject({
					status: 401
				});
				await expect(
					run({ id: ana.id, email: 'nobody@x.com' }, { kind: 'doc', id: own.id, path: '/a' })
				).rejects.toMatchObject({ status: 403 });
				expect(await run(ana, { kind: 'doc', id: theirs.id, path: '/a' })).toMatchObject({
					status: 403
				});
				expect(await run(ana, { kind: 'doc', id: own.id, path: '/a' })).toMatchObject({
					publication: { path: '/a', publishedBy: ana.id }
				});
				expect(await run(root, { kind: 'doc', id: theirs.id, path: '/b' })).toMatchObject({
					publication: { path: '/b', publishedBy: root.id }
				});
				expect(await run(ana, { kind: '', id: '', path: '/c' })).toMatchObject({ status: 400 });
				expect((await publications.list()).map((p) => p.path).sort()).toEqual(['/a', '/b']);
			});

			it('answer an address that is not valid or is taken, and leave to the app which ones a person may use', async () => {
				const { chasqui, mine } = await setup({
					allowPath: (path, { user }) => path.startsWith(`/${user.email.split('@')[0]}/`)
				});
				const [one, two] = [await mine(ana, ['v1']), await mine(ana, ['v1'])];
				const run = (fields: Record<string, string>, user = ana) =>
					chasqui.routes.panel.actions.publishAt({
						request: form(fields),
						locals: as(user)
					} as never) as Promise<{ status?: number; data?: { error: string } }>;
				expect(await run({ kind: 'doc', id: one.id, path: '/bob/post' })).toMatchObject({
					status: 403
				}); // not ana's space
				expect(await run({ kind: 'doc', id: one.id, path: '/ana/a b' })).toMatchObject({
					status: 400
				});
				expect(await run({ kind: 'doc', id: one.id, path: '/ana/post' })).toMatchObject({
					publication: { path: '/ana/post' }
				});
				expect(await run({ kind: 'doc', id: two.id, path: '/ana/post' })).toMatchObject({
					status: 409
				});
				expect(await run({ kind: 'chart', id: 'c1', path: '/ana/chart' })).toMatchObject({
					publication: { kind: 'chart' }
				});
			});

			it('unpublish and pin from a screen, for one’s own assets only', async () => {
				const { chasqui, mine, publications } = await setup();
				const own = await mine(ana, ['v1', 'v2']);
				const theirs = await mine(bob, ['v1']);
				await publications.publish({ kind: 'doc', id: own.id }, '/a');
				await publications.publish({ kind: 'doc', id: theirs.id }, '/b');
				const { pinVersion, unpublishAt } = chasqui.routes.panel.actions;
				const call = (
					action: (event: never) => Promise<unknown>,
					user: typeof ana,
					fields: Record<string, string>
				) =>
					action({ request: form(fields), locals: as(user) } as never) as Promise<{
						status?: number;
						publication?: { version: string | null } | null;
					}>;
				expect(
					await call(pinVersion, ana, { kind: 'doc', id: own.id, version: 'v1' })
				).toMatchObject({ publication: { version: 'v1' } });
				expect(await call(pinVersion, ana, { kind: 'doc', id: own.id, version: '' })).toMatchObject(
					{ publication: { version: null } }
				);
				expect(
					await call(pinVersion, ana, { kind: 'doc', id: own.id, version: 'zzz' })
				).toMatchObject({ status: 400 });
				expect(
					await call(pinVersion, ana, { kind: 'doc', id: theirs.id, version: 'v1' })
				).toMatchObject({ status: 403 });
				expect(await call(unpublishAt, ana, { kind: 'doc', id: theirs.id })).toMatchObject({
					status: 403
				});
				expect(await call(unpublishAt, ana, { kind: 'doc', id: own.id })).toMatchObject({
					publication: null
				});
				expect(await publications.find('/a')).toBeNull();
				expect(await publications.find('/b')).not.toBeNull();
				expect(
					await call(pinVersion, ana, { kind: 'doc', id: own.id, version: 'v1' })
				).toMatchObject({ status: 404 }); // not published any more
			});

			it('give the panel what it shows: the address and the versions, to whoever may publish that asset', async () => {
				const { chasqui, mine, publications } = await setup();
				const own = await mine(ana, ['v1', 'v2']);
				const theirs = await mine(bob, ['v1']);
				await publications.publish({ kind: 'doc', id: own.id }, '/a');
				const panel = chasqui.routes.panel;
				const mineData = await panel.load({ locals: as(ana) }, { kind: 'doc', id: own.id });
				expect(mineData).toMatchObject({ canPublish: true, publication: { path: '/a' } });
				expect(mineData.versions.map((v) => v.label)).toEqual(['#2', '#1']);
				expect(await panel.load({ locals: as(ana) }, { kind: 'doc', id: theirs.id })).toMatchObject(
					{ canPublish: false, publication: null, versions: [] }
				);
				expect(
					await panel.load({ locals: as(root) }, { kind: 'doc', id: theirs.id })
				).toMatchObject({ canPublish: true });
				expect(await panel.load({ locals: as(null) }, { kind: 'doc', id: own.id })).toMatchObject({
					canPublish: false
				});
				expect(
					await panel.load(
						{ locals: as({ id: ana.id, email: 'nobody@x.com' }) },
						{ kind: 'doc', id: own.id }
					)
				).toMatchObject({ canPublish: false });
			});

			it('list, for the screen, a person’s own publications and what they may publish; everything for an administrator', async () => {
				const { chasqui, mine, publications } = await setup();
				const [a, b] = [await mine(ana, ['v1']), await mine(bob, ['v1'])];
				await publications.publish({ kind: 'doc', id: a.id }, '/a', { by: ana.id });
				await publications.publish({ kind: 'doc', id: b.id }, '/b', { by: bob.id });
				const load = chasqui.routes.publications.load;
				const forAna = (await load({ url: new URL('http://x/'), locals: as(ana) } as never)) as {
					publications: Array<{ path: string; title: string; kindLabel: string }>;
					assetItems: Record<string, Array<{ id: string }>>;
					kinds: Array<{ key: string }>;
					isAdmin: boolean;
				};
				expect(forAna.publications.map((p) => p.path)).toEqual(['/a']);
				expect(forAna.publications[0]).toMatchObject({
					title: 'Un documento',
					kindLabel: 'Documento'
				});
				expect(forAna.assetItems.doc.map((i) => i.id)).toEqual([a.id]);
				expect(forAna.kinds.map((k) => k.key).sort()).toEqual(['chart', 'doc']); // `publication` is not something to publish
				expect(forAna.isAdmin).toBe(false);
				const forRoot = (await load({
					url: new URL('http://x/'),
					locals: as(root)
				} as never)) as typeof forAna;
				expect(forRoot.publications.map((p) => p.path).sort()).toEqual(['/a', '/b']);
				expect(forRoot.isAdmin).toBe(true);
				await expect(
					load({ url: new URL('http://x/'), locals: as(null) } as never)
				).rejects.toMatchObject({ status: 401 });
			});

			it('the admin screen creates, edits (moves it, fixes a version) and deletes publications, by the same rules', async () => {
				const { chasqui, mine, publications } = await setup();
				const [a, b] = [await mine(ana, ['v1', 'v2']), await mine(bob, ['v1'])];
				const {
					load,
					actions: { create, update, delete: remove }
				} = chasqui.routes.publications;
				const run = (
					action: (event: never) => unknown,
					fields: Record<string, string>,
					user = ana
				) =>
					action({ request: form(fields), locals: as(user) } as never) as Promise<{
						success?: boolean;
						status?: number;
						data?: { error: string };
					}>;

				expect(await run(create, { kind: 'doc', assetId: a.id, path: '/a' })).toEqual({
					success: true
				});
				expect((await publications.find('/a'))?.assetId).toBe(a.id);
				expect((await run(create, { kind: 'doc', assetId: b.id, path: '/b' })).status).toBe(403); // not hers to publish
				expect((await run(create, { kind: 'doc', assetId: a.id, path: 'sin barra' })).status).toBe(
					400
				);

				const id = (await publications.find('/a'))!.id;
				const edit = (await load({
					url: new URL('http://x/?id=' + id),
					locals: as(ana)
				} as never)) as unknown as {
					publications: { path: string; title: string };
					versions: Array<{ id: string }>;
				};
				expect(edit.publications).toMatchObject({ path: '/a', title: 'Un documento' });
				expect(edit.versions.length).toBe(2);
				await expect(
					load({ url: new URL('http://x/?id=' + id), locals: as(bob) } as never)
				).rejects.toMatchObject({ status: 404 });

				expect(await run(update, { id, path: '/a2', version: 'v1' })).toEqual({ success: true });
				expect(await publications.find('/a')).toBeNull(); // it moved
				expect(await publications.find('/a2')).toMatchObject({ assetId: a.id, version: 'v1' });
				expect(await run(update, { id, path: '/a2', version: '' })).toEqual({ success: true });
				expect((await publications.find('/a2'))?.version).toBeNull();
				expect((await run(update, { id, path: '/a2' }, bob)).status).toBe(403);

				expect((await run(remove, { id }, bob)).status).toBe(403);
				expect(await run(remove, { id })).toEqual({ success: true });
				expect(await publications.find('/a2')).toBeNull();
				expect((await run(remove, { id })).status).toBe(404);
			});
		});
	});
}

describe('the plugin', () => {
	it('declares its permissions, a menu entry and the kind that makes published assets undeletable', async () => {
		const { collections } = await engines.memory();
		const chasqui = createChasqui({ paths: { publications: '/admin/rutas' } });
		const pacha = createPacha({ plugins: [people(grants), content(), chasqui], collections });
		expect(pacha.permissions().map((p) => p.key)).toEqual([PERMISSIONS.publish, PERMISSIONS.admin]);
		expect(pacha.adminNav().map((n) => n.href)).toEqual(['/admin/rutas']);
		expect(pacha.assetKinds().map((k) => k.key)).toContain('publication');
		expect(pacha.systems().map((s) => s.name)).toEqual(
			expect.arrayContaining(['chasqui.publications'])
		);
	});

	it('refuses unknown options with a suggestion, and starts only with someone who knows who people are', () => {
		expect(() => createChasqui({ path: {} } as never)).toThrow(
			/unknown option "path"\. Did you mean "paths"\?/
		);
		expect(() => createPacha({ plugins: [createChasqui()], collections: undefined })).toThrow(
			/AuthorizerSystem|pacha.authorizer/
		);
	});
});
