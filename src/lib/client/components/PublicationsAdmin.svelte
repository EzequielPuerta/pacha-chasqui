<script lang="ts">
	import { useMessages } from '@pacha-cms/core/client';
	import { chasquiMessages } from '../../messages/index.js';
	import { GenericCRUD, defaultIconSet, getIconSet } from 'viracocha';
	import type { CustomAction, InterfaceMetadata } from 'viracocha';
	import { publicationMetadata } from '../meta.js';
	import type { PublicationRow } from '../meta.js';
	import type { PublicationsData } from '../../server/routes/index.js';

	let {
		data,
		form = null,
		meta,
		icon,
		origin = '',
		href = (path: string) => `${origin}${path}`,
		labelOne,
		labelMany
	}: {
		/** What `chasqui.routes.publications.load` returned. */
		data: Partial<PublicationsData>;
		form?: { error?: string } | null;
		/** Replaces the default fields. Start from `publicationMetadata()` and change what you need. */
		meta?: InterfaceMetadata<PublicationRow>;
		icon?: unknown;
		/** The site's address, to show links people can follow. */
		origin?: string;
		/** Where an address can be visited, when it is not the origin followed by the address. */
		href?: (path: string) => string;
		/** @default the "Publication" of the language */
		labelOne?: string;
		/** @default the "Publications" of the language */
		labelMany?: string;
	} = $props();

	const t = useMessages(chasquiMessages);

	// eslint-disable-next-line @typescript-eslint/no-explicit-any -- viracocha asks for the row type of its own table
	const visit: CustomAction<any> = {
		label: t('ui.open'),
		icon: (getIconSet() ?? defaultIconSet).view,
		href: (publication) => href(publication.path)
	};
</script>

<GenericCRUD
	labelOne={labelOne ?? t('ui.labelOne')}
	labelMany={labelMany ?? t('ui.labelMany')}
	{icon}
	{form}
	meta={meta ?? publicationMetadata(t)}
	{data}
	idKey="id"
	dataKey="publications"
	creation={{ endpoint: '?/create', continue: { enabled: false }, label: t('ui.publish') }}
	read={{ enabled: false }}
	update={{ endpoint: '?/update' }}
	deletion={{ endpoint: '?/delete', confirm: true, label: t('ui.unpublish') }}
	actions={{ custom: [visit] }}
/>
