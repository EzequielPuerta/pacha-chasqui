import { defineMessages, scopedTranslator } from '@pacha-cms/core/i18n';
import type { CatalogOf, ScopedTranslate } from '@pacha-cms/core/i18n';

/**
 * Everything chasqui says to people, in every language it ships. The app can override any of them, by its full key, in
 * `createPacha({ messages: { en: { 'chasqui.nav.publications': 'Pages' } } })`, and add a language the same way.
 */
export const chasquiMessages = defineMessages('chasqui', {
	es: {
		'nav.publications': 'Publicaciones',
		'permissions.publish': 'Publicar contenido en una dirección',
		'permissions.admin': 'Gestionar todas las publicaciones',
		'kinds.publication': 'Publicación',
		'errors.notAuthenticated': 'No autenticado',
		'errors.notFound': 'No encontrado',
		'errors.notAllowedToPublish': 'No tenés permiso para publicar',
		'errors.chooseWhat': 'Elegí qué publicar.',
		'errors.cannotPublishThat': 'No podés publicar eso.',
		'errors.cannotPublishHere': 'No podés publicar en esa dirección.',
		'errors.cannotUnpublishThat': 'No podés despublicar eso.',
		'errors.cannotChangeThat': 'No podés cambiar eso.',
		'errors.notPublished': 'No está publicado.',
		'errors.badAddress': (detail: string) => `Esa dirección no sirve: ${detail}`,
		'errors.addressTaken': 'Esa dirección ya está en uso por otro contenido.',
		'errors.notPublishable': 'Ese tipo de contenido no se puede publicar.',
		'errors.unknownVersion': 'Esa versión no existe.',
		'ui.labelOne': 'Publicación',
		'ui.labelMany': 'Publicaciones',
		'ui.open': 'Abrir',
		'ui.publish': 'Publicar',
		'ui.unpublish': 'Despublicar',
		'panel.title': 'Publicar en una dirección',
		'panel.address': 'Dirección',
		'panel.addressPlaceholder': '/mi-post',
		'panel.save': 'Guardar',
		'panel.move': 'Mover',
		'panel.publish': 'Publicar',
		'panel.publishedAt': 'Publicado en',
		'panel.versionShown': 'Versión que se muestra',
		'panel.latest': 'La última',
		'panel.change': 'Cambiar',
		'panel.confirmUnpublish': '¿Dejar de publicar esta dirección?',
		'panel.unpublish': 'Despublicar',
		'panel.notPublished': 'Todavía no se muestra en ninguna dirección.',
		'columns.path': 'Dirección',
		'columns.pathPlaceholder': '/dirección',
		'columns.kind': 'Tipo',
		'columns.content': 'Contenido',
		'columns.version': 'Versión',
		'columns.latest': 'La última',
		'columns.pinned': 'fijada',
		'columns.latestShort': 'la última',
		'columns.since': 'Desde',
		'panel.since': (when: string) => ` · desde ${when}`,
		'published.unknownKind': (kind: string) =>
			`Esta dirección sirve contenido de un tipo que esta aplicación no sabe mostrar (${kind}).`
	},
	en: {
		'nav.publications': 'Publications',
		'permissions.publish': 'Publish content at an address',
		'permissions.admin': 'Manage all publications',
		'kinds.publication': 'Publication',
		'errors.notAuthenticated': 'Not authenticated',
		'errors.notFound': 'Not found',
		'errors.notAllowedToPublish': 'You are not allowed to publish',
		'errors.chooseWhat': 'Choose what to publish.',
		'errors.cannotPublishThat': 'You cannot publish that.',
		'errors.cannotPublishHere': 'You cannot publish at that address.',
		'errors.cannotUnpublishThat': 'You cannot unpublish that.',
		'errors.cannotChangeThat': 'You cannot change that.',
		'errors.notPublished': 'It is not published.',
		'errors.badAddress': (detail: string) => `That address will not do: ${detail}`,
		'errors.addressTaken': 'That address is already used by other content.',
		'errors.notPublishable': 'That kind of content cannot be published.',
		'errors.unknownVersion': 'That version does not exist.',
		'ui.labelOne': 'Publication',
		'ui.labelMany': 'Publications',
		'ui.open': 'Open',
		'ui.publish': 'Publish',
		'ui.unpublish': 'Unpublish',
		'panel.title': 'Publish at an address',
		'panel.address': 'Address',
		'panel.addressPlaceholder': '/my-post',
		'panel.save': 'Save',
		'panel.move': 'Move',
		'panel.publish': 'Publish',
		'panel.publishedAt': 'Published at',
		'panel.versionShown': 'Version shown',
		'panel.latest': 'The latest',
		'panel.change': 'Change',
		'panel.confirmUnpublish': 'Stop publishing this address?',
		'panel.unpublish': 'Unpublish',
		'panel.notPublished': 'It is not shown at any address yet.',
		'columns.path': 'Address',
		'columns.pathPlaceholder': '/address',
		'columns.kind': 'Type',
		'columns.content': 'Content',
		'columns.version': 'Version',
		'columns.latest': 'The latest',
		'columns.pinned': 'pinned',
		'columns.latestShort': 'the latest',
		'columns.since': 'Since',
		'panel.since': (when: string) => ` · since ${when}`,
		'published.unknownKind': (kind: string) =>
			`This address serves a kind of content this app does not know how to show (${kind}).`
	}
});

/** `t` for chasqui's own messages: `t('errors.notFound')`. */
export type ChasquiT = ScopedTranslate<CatalogOf<typeof chasquiMessages>>;

/** Spanish, for code that runs outside a request (a script, a test) and was given no `t`. */
export const defaultT: ChasquiT = scopedTranslator(chasquiMessages);
