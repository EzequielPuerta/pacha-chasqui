<script lang="ts">
	import { useMessages } from '@pacha-cms/core/client';
	import { chasquiMessages } from '../../messages/index.js';
	import type { AssetUI } from '@pacha-cms/core';

	let {
		data,
		assets = []
	}: {
		/** What `chasqui.routes.page.load` returned. */
		data: { kind: string; id: string; data: unknown };
		/** The `AssetUI` of every kind the app can show: the ones of khipu, harawi... */
		assets?: AssetUI[];
	} = $props();

	const t = useMessages(chasquiMessages);

	const ui = $derived(assets.find((candidate) => candidate.key === data.kind));
	const Renderer = $derived(
		ui?.Renderer as
			| import('svelte').Component<{
					data: unknown;
					ref: { kind: string; id: string };
					params: unknown;
					assets: AssetUI[];
			  }>
			| undefined
	);
</script>

{#if Renderer}
	<Renderer data={data.data} ref={{ kind: data.kind, id: data.id }} params={null} {assets} />
{:else}
	<p class="alert alert-warning text-sm">{t('published.unknownKind', data.kind)}</p>
{/if}
