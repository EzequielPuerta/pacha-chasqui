import { error, fail } from '@sveltejs/kit';
import type { RequestEvent, ServerLoad } from '@sveltejs/kit';
import type { Publication } from '../../schemas.js';
import type { RoutesDeps } from './shared/deps.js';
import { text } from './shared/forms.js';
import type { Guards } from './shared/guards.js';
import { refusal } from './shared/refusal.js';
import type { PublicationsData } from './shared/types.js';

/** The admin screen: list, create, edit and delete publications (what viracocha's `GenericCRUD` drives). */
export function adminRoutes(deps: RoutesDeps, { requirePublisher, mayPublish, label }: Guards) {
	const { publications, assets, t } = deps;

	/** The row the admin screen shows for one publication. */
	const row = (p: Publication, titleOf: (p: Publication) => string) => ({
		...p,
		title: titleOf(p),
		kindLabel: label(p.kind)
	});

	const list = {
		load: (async ({ url, locals }) => {
			const { user, admin } = await requirePublisher(locals);
			const items = await assets.options(user);
			const titleOf = (p: Publication) =>
				items[p.kind]?.find((item) => item.id === p.assetId)?.title ?? p.assetId;
			const publishable = assets.kinds().filter((kind) => kind.resolve);
			const kinds = publishable.map((kind) => ({ key: kind.key, label: deps.text(kind.label) }));

			// `?id=`: the screen is editing one publication (under the same key as the list), and needs the versions it could be fixed to.
			const id = url.searchParams.get('id');
			if (id) {
				const found = (await publications.list()).find((p) => p.id === id);
				if (!found || !(await mayPublish(user, admin, { kind: found.kind, id: found.assetId })))
					error(404, t('errors.notFound'));
				const versions = await assets.versions({ kind: found.kind, id: found.assetId });
				return {
					publications: row(found, titleOf),
					versions,
					assetItems: {},
					kinds,
					isAdmin: admin
				};
			}

			const all = admin
				? await publications.list()
				: await publications.list({ publishedBy: user.id });
			return {
				publications: all.map((p) => row(p, titleOf)),
				assetItems: Object.fromEntries(
					publishable.map((kind) => [kind.key, items[kind.key] ?? []])
				),
				kinds,
				versions: [],
				isAdmin: admin
			} satisfies PublicationsData;
		}) satisfies ServerLoad,

		actions: {
			/** Form: `kind`, `assetId`, `path`. */
			create: async ({ request, locals }: RequestEvent) => {
				const { user, admin } = await requirePublisher(locals);
				const form = await request.formData();
				const ref = { kind: text(form, 'kind'), id: text(form, 'assetId') };
				if (!ref.kind || !ref.id) return fail(400, { error: t('errors.chooseWhat') });
				if (!(await mayPublish(user, admin, ref)))
					return fail(403, { error: t('errors.cannotPublishThat') });
				const path = text(form, 'path');
				if (deps.allowPath && !(await deps.allowPath(path, { user, ref })))
					return fail(403, { error: t('errors.cannotPublishHere') });
				try {
					await publications.publish(ref, path, { by: user.id ?? null });
				} catch (cause) {
					return refusal(cause, t);
				}
				return { success: true };
			},
			/** Form: `id` (the publication), `path` (where it goes now) and `version` (empty: the latest). */
			update: async ({ request, locals }: RequestEvent) => {
				const { user, admin } = await requirePublisher(locals);
				const form = await request.formData();
				const found = (await publications.list()).find((p) => p.id === text(form, 'id'));
				if (!found) return fail(404, { error: t('errors.notPublished') });
				const ref = { kind: found.kind, id: found.assetId };
				if (!(await mayPublish(user, admin, ref)))
					return fail(403, { error: t('errors.cannotChangeThat') });
				const path = text(form, 'path') || found.path;
				if (path !== found.path && deps.allowPath && !(await deps.allowPath(path, { user, ref })))
					return fail(403, { error: t('errors.cannotPublishHere') });
				try {
					await publications.publish(ref, path, {
						by: user.id ?? null,
						version: text(form, 'version') || null
					});
				} catch (cause) {
					return refusal(cause, t);
				}
				return { success: true };
			},
			/** Form: `id` (the publication). Stops serving it. */
			delete: async ({ request, locals }: RequestEvent) => {
				const { user, admin } = await requirePublisher(locals);
				const id = text(await request.formData(), 'id');
				const found = (await publications.list()).find((p) => p.id === id);
				if (!found) return fail(404, { error: t('errors.notPublished') });
				const ref = { kind: found.kind, id: found.assetId };
				if (!(await mayPublish(user, admin, ref)))
					return fail(403, { error: t('errors.cannotUnpublishThat') });
				await publications.unpublishAsset(ref);
				return { success: true };
			}
		}
	};

	return list;
}
