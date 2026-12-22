# chasqui: messages

<!-- Generated from the plugin's messages by `pnpm docs:messages`. Do not edit: change the messages, and run it again. A test fails while this file is out of date. -->

Everything chasqui says to people, in es, en. There are 46 messages. Each key starts with the plugin's name, so it is clear where a text comes from.

## Change a text

Give the app's own words in `createPacha({ messages })`, by language and full key. It wins over what the plugin ships:

```ts
createPacha({
  plugins: [/* … */],
  messages: { en: { 'chasqui.nav.publications': 'My own text' } }
});
```

## Add a language

Give `messages` the language and whatever you have of the keys below. What you leave out is shown in the default language, and `pacha.missingMessages('pt')` lists what is left. See [internationalization](https://github.com/EzequielPuerta/pacha/blob/main/docs/i18n.md).

A message that takes values is a function: write yours with the same arguments, in the order they are listed.

## nav

| Key | es | en |
| --- | --- | --- |
| `chasqui.nav.publications` | `Publicaciones` | `Publications` |

## permissions

| Key | es | en |
| --- | --- | --- |
| `chasqui.permissions.publish` | `Publicar contenido en una dirección` | `Publish content at an address` |
| `chasqui.permissions.admin` | `Gestionar todas las publicaciones` | `Manage all publications` |

## kinds

| Key | es | en |
| --- | --- | --- |
| `chasqui.kinds.publication` | `Publicación` | `Publication` |

## errors

| Key | es | en |
| --- | --- | --- |
| `chasqui.errors.notAuthenticated` | `No autenticado` | `Not authenticated` |
| `chasqui.errors.notFound` | `No encontrado` | `Not found` |
| `chasqui.errors.notAllowedToPublish` | `No tenés permiso para publicar` | `You are not allowed to publish` |
| `chasqui.errors.chooseWhat` | `Elegí qué publicar.` | `Choose what to publish.` |
| `chasqui.errors.cannotPublishThat` | `No podés publicar eso.` | `You cannot publish that.` |
| `chasqui.errors.cannotPublishHere` | `No podés publicar en esa dirección.` | `You cannot publish at that address.` |
| `chasqui.errors.cannotUnpublishThat` | `No podés despublicar eso.` | `You cannot unpublish that.` |
| `chasqui.errors.cannotChangeThat` | `No podés cambiar eso.` | `You cannot change that.` |
| `chasqui.errors.notPublished` | `No está publicado.` | `It is not published.` |
| `chasqui.errors.badAddress` | `` (detail) => `Esa dirección no sirve: ${detail}` `` | `` (detail) => `That address will not do: ${detail}` `` |
| `chasqui.errors.addressTaken` | `Esa dirección ya está en uso por otro contenido.` | `That address is already used by other content.` |
| `chasqui.errors.notPublishable` | `Ese tipo de contenido no se puede publicar.` | `That kind of content cannot be published.` |
| `chasqui.errors.unknownVersion` | `Esa versión no existe.` | `That version does not exist.` |

## ui

| Key | es | en |
| --- | --- | --- |
| `chasqui.ui.labelOne` | `Publicación` | `Publication` |
| `chasqui.ui.labelMany` | `Publicaciones` | `Publications` |
| `chasqui.ui.open` | `Abrir` | `Open` |
| `chasqui.ui.publish` | `Publicar` | `Publish` |
| `chasqui.ui.unpublish` | `Despublicar` | `Unpublish` |

## panel

| Key | es | en |
| --- | --- | --- |
| `chasqui.panel.title` | `Publicar en una dirección` | `Publish at an address` |
| `chasqui.panel.address` | `Dirección` | `Address` |
| `chasqui.panel.addressPlaceholder` | `/mi-post` | `/my-post` |
| `chasqui.panel.save` | `Guardar` | `Save` |
| `chasqui.panel.move` | `Mover` | `Move` |
| `chasqui.panel.publish` | `Publicar` | `Publish` |
| `chasqui.panel.publishedAt` | `Publicado en` | `Published at` |
| `chasqui.panel.versionShown` | `Versión que se muestra` | `Version shown` |
| `chasqui.panel.latest` | `La última` | `The latest` |
| `chasqui.panel.change` | `Cambiar` | `Change` |
| `chasqui.panel.confirmUnpublish` | `¿Dejar de publicar esta dirección?` | `Stop publishing this address?` |
| `chasqui.panel.unpublish` | `Despublicar` | `Unpublish` |
| `chasqui.panel.notPublished` | `Todavía no se muestra en ninguna dirección.` | `It is not shown at any address yet.` |
| `chasqui.panel.since` | `` (when) => ` · desde ${when}` `` | `` (when) => ` · since ${when}` `` |

## columns

| Key | es | en |
| --- | --- | --- |
| `chasqui.columns.path` | `Dirección` | `Address` |
| `chasqui.columns.pathPlaceholder` | `/dirección` | `/address` |
| `chasqui.columns.kind` | `Tipo` | `Type` |
| `chasqui.columns.content` | `Contenido` | `Content` |
| `chasqui.columns.version` | `Versión` | `Version` |
| `chasqui.columns.latest` | `La última` | `The latest` |
| `chasqui.columns.pinned` | `fijada` | `pinned` |
| `chasqui.columns.latestShort` | `la última` | `the latest` |
| `chasqui.columns.since` | `Desde` | `Since` |

## published

| Key | es | en |
| --- | --- | --- |
| `chasqui.published.unknownKind` | `` (kind) => `Esta dirección sirve contenido de un tipo que esta aplicación no sabe mostrar (${kind}).` `` | `` (kind) => `This address serves a kind of content this app does not know how to show (${kind}).` `` |
