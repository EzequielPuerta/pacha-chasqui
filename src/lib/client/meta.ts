import { AttributeType, formatDatetime } from 'viracocha';
import type { InterfaceMetadata } from 'viracocha';
import { defaultT } from '../messages/index.js';
import type { ChasquiT } from '../messages/index.js';
import type { PublicationRow, PublicationsData } from '../server/routes/index.js';

export type { PublicationRow };

type Page = Pick<PublicationsData, 'assetItems' | 'kinds' | 'versions'>;

/**
 * The columns and form fields of the publications screen, as viracocha metadata: what is published (a kind, then one of that kind), where,
 * and which version. Spread it and override or add entries. `t` is chasqui's messages, from `useMessages(chasquiMessages)`.
 */
export function publicationMetadata(t: ChasquiT = defaultT) {
	return {
		path: {
			label: t('columns.path'),
			type: AttributeType.text,
			placeholder: t('columns.pathPlaceholder'),
			required: true
		},
		kind: {
			label: t('columns.kind'),
			type: AttributeType.select,
			required: true,
			options: (data: Page) => (data.kinds ?? []).map((k) => ({ value: k.key, label: k.label })),
			excludedFromUpdate: true,
			formatter: (data: Page) => (value: unknown) =>
				data.kinds?.find((k) => k.key === value)?.label ?? String(value ?? '')
		},
		assetId: {
			label: t('columns.content'),
			type: AttributeType.select,
			required: true,
			dependentOptions: (data: Page, record: Record<string, unknown>) =>
				(data.assetItems?.[String(record.kind ?? '')] ?? []).map((item) => ({
					value: item.id,
					label: item.description ? `${item.title} · ${item.description}` : item.title
				})),
			excludedFromList: true,
			excludedFromUpdate: true
		},
		title: {
			label: t('columns.content'),
			type: AttributeType.text,
			excludedFromCreate: true,
			excludedFromUpdate: true,
			sortable: false
		},
		version: {
			label: t('columns.version'),
			type: AttributeType.select,
			options: (data: Page) => [
				{ value: '', label: t('columns.latest') },
				...(data.versions ?? []).map((v) => ({ value: v.id, label: v.label }))
			],
			default: '',
			excludedFromCreate: true,
			formatter: () => (value: unknown) => (value ? t('columns.pinned') : t('columns.latestShort'))
		},
		updatedAt: {
			label: t('columns.since'),
			type: AttributeType.datetime,
			formatter: formatDatetime(),
			excludedFromCreate: true,
			excludedFromUpdate: true
		}
	} satisfies InterfaceMetadata<PublicationRow & { assetId: string }>;
}
