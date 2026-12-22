import { fail } from '@sveltejs/kit';
import type { RequestEvent } from '@sveltejs/kit';
import type { AssetRef } from '@pacha-cms/core';
import type { RoutesDeps, User } from './shared/deps.js';
import { text } from './shared/forms.js';
import type { Guards } from './shared/guards.js';
import { refusal } from './shared/refusal.js';
import type { PanelData } from './shared/types.js';

/** The inline publishing of any other screen: what the `PublishPanel` shows and what it posts to. */
export function panelRoutes(deps: RoutesDeps, { isAdmin, requirePublisher, mayPublish }: Guards) {
	const { publications, assets, t } = deps;

	const inline = {
		/** Form: `kind`, `id`, `path`, optionally `version`. Takes the asset to that address. */
		publishAt: async ({ request, locals }: RequestEvent) => {
			const { user, admin } = await requirePublisher(locals);
			const form = await request.formData();
			const ref = { kind: text(form, 'kind'), id: text(form, 'id') };
			if (!ref.kind || !ref.id) return fail(400, { error: t('errors.chooseWhat') });
			if (!(await mayPublish(user, admin, ref)))
				return fail(403, { error: t('errors.cannotPublishThat') });
			const path = text(form, 'path');
			if (deps.allowPath && !(await deps.allowPath(path, { user, ref })))
				return fail(403, { error: t('errors.cannotPublishHere') });
			try {
				const version = form.has('version') ? text(form, 'version') || null : undefined;
				const publication = await publications.publish(ref, path, { by: user.id ?? null, version });
				return { publication };
			} catch (cause) {
				return refusal(cause, t);
			}
		},
		/** Form: `kind` and `id` of the asset. Stops serving it. */
		unpublishAt: async ({ request, locals }: RequestEvent) => {
			const { user, admin } = await requirePublisher(locals);
			const form = await request.formData();
			const ref = { kind: text(form, 'kind'), id: text(form, 'id') };
			if (!(await mayPublish(user, admin, ref)))
				return fail(403, { error: t('errors.cannotUnpublishThat') });
			await publications.unpublishAsset(ref);
			return { publication: null };
		},
		/** Form: `kind`, `id`, and `version` (empty: the latest). Serves a version the plugin that owns the asset already made. */
		pinVersion: async ({ request, locals }: RequestEvent) => {
			const { user, admin } = await requirePublisher(locals);
			const form = await request.formData();
			const ref = { kind: text(form, 'kind'), id: text(form, 'id') };
			if (!(await mayPublish(user, admin, ref)))
				return fail(403, { error: t('errors.cannotChangeThat') });
			const current = await publications.forAsset(ref);
			if (!current) return fail(404, { error: t('errors.notPublished') });
			try {
				return { publication: await publications.pin(current.path, text(form, 'version') || null) };
			} catch (cause) {
				return refusal(cause, t);
			}
		}
	};

	const panel = {
		/** What the panel for one asset shows. For someone who may not publish it, `canPublish` is `false` and there is nothing to show. */
		load: async ({ locals }: { locals: App.Locals }, ref: AssetRef): Promise<PanelData> => {
			const user = (locals as { user?: User | null }).user;
			if (!user) return { ref, publication: null, versions: [], canPublish: false };
			const admin = await isAdmin(user);
			const canPublish =
				(admin || (await deps.can(user, deps.permissions.publish))) &&
				(await mayPublish(user, admin, ref));
			if (!canPublish) return { ref, publication: null, versions: [], canPublish: false };
			const [publication, versions] = await Promise.all([
				publications.forAsset(ref),
				assets.versions(ref)
			]);
			return { ref, publication, versions, canPublish };
		},

		actions: inline
	};

	return panel;
}
