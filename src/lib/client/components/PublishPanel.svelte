<script lang="ts">
	import { enhance } from '$app/forms';
	import { useLocale, useMessages } from '@pacha-cms/core/client';
	import { chasquiMessages } from '../../messages/index.js';
	import type { PanelData } from '../../server/routes/index.js';

	let {
		panel,
		form = null,
		suggestedPath = '',
		origin = '',
		href = (path: string) => `${origin}${path}`,
		title
	}: {
		/** What `chasqui.routes.panel.load` returned for this asset. */
		panel: PanelData;
		/** The result of the last action of the page (`form` of the route). */
		form?: { error?: string; publication?: { path: string } | null } | null;
		/** What the address field offers while the asset is not published yet. The person can change it unless the app refuses it (`allowPath`). */
		suggestedPath?: string;
		/** The site's address, to show a link people can follow (`https://rumi.ar`). */
		origin?: string;
		/** Where an address can be visited, when it is not the origin followed by the address (an app that serves each author at a subdomain). */
		href?: (path: string) => string;
		/** @default the "Publish at an address" of the language */
		title?: string;
	} = $props();

	const t = useMessages(chasquiMessages);
	const locale = useLocale();

	const published = $derived(panel.publication);
	let path = $derived(published?.path ?? suggestedPath);
	const pinned = $derived(published?.version ?? '');
	const when = (date: Date) =>
		new Date(date).toLocaleString(locale(), { dateStyle: 'short', timeStyle: 'short' });
</script>

{#if panel.canPublish}
	<div class="card bg-base-100 border-base-300 border">
		<div class="card-body gap-3">
			<h3 class="card-title text-base">{title ?? t('panel.title')}</h3>

			{#if form?.error}<div role="alert" class="alert alert-error text-sm">
					<span>{form.error}</span>
				</div>{/if}

			<form
				method="POST"
				action="?/publishAt"
				use:enhance={() =>
					async ({ update }) =>
						update({ reset: false })}
				class="flex flex-wrap items-end gap-2"
			>
				<input type="hidden" name="kind" value={panel.ref.kind} />
				<input type="hidden" name="id" value={panel.ref.id} />
				<label class="form-control min-w-64 flex-1">
					<span class="label-text text-xs">{t('panel.address')}</span>
					<input
						name="path"
						class="input input-bordered w-full"
						bind:value={path}
						placeholder={t('panel.addressPlaceholder')}
						required
					/>
				</label>
				<button class="btn btn-primary btn-sm">
					{published
						? published.path === path
							? t('panel.save')
							: t('panel.move')
						: t('panel.publish')}
				</button>
			</form>

			{#if published}
				<p class="text-sm">
					{t('panel.publishedAt')}
					<a class="link" href={href(published.path)} target="_blank" rel="noreferrer">
						{href(published.path)}
					</a>
					<span class="text-base-content/60 text-xs">
						{t('panel.since', when(published.createdAt))}
					</span>
				</p>

				{#if panel.versions.length}
					<form
						method="POST"
						action="?/pinVersion"
						use:enhance={() =>
							async ({ update }) =>
								update({ reset: false })}
						class="flex flex-wrap items-end gap-2"
					>
						<input type="hidden" name="kind" value={panel.ref.kind} />
						<input type="hidden" name="id" value={panel.ref.id} />
						<label class="form-control min-w-48">
							<span class="label-text text-xs">{t('panel.versionShown')}</span>
							<select name="version" class="select select-bordered select-sm" value={pinned}>
								<option value="">{t('panel.latest')}</option>
								{#each panel.versions as version (version.id)}
									<option value={version.id}>
										{version.label} · {when(version.createdAt)}{version.note
											? ` · ${version.note}`
											: ''}
									</option>
								{/each}
							</select>
						</label>
						<button class="btn btn-ghost btn-sm">{t('panel.change')}</button>
					</form>
				{/if}

				<form
					method="POST"
					action="?/unpublishAt"
					use:enhance={() =>
						async ({ update }) =>
							update({ reset: false })}
				>
					<input type="hidden" name="kind" value={panel.ref.kind} />
					<input type="hidden" name="id" value={panel.ref.id} />
					<button
						class="btn btn-ghost btn-xs text-error"
						onclick={(e) => !confirm(t('panel.confirmUnpublish')) && e.preventDefault()}
					>
						{t('panel.unpublish')}
					</button>
				</form>
			{:else}
				<p class="text-base-content/60 text-xs">{t('panel.notPublished')}</p>
			{/if}
		</div>
	</div>
{/if}
