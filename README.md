<p align="center"><img src="assets/logo.png" alt="@pacha-cms/chasqui" width="200" /></p>

# @pacha-cms/chasqui

[![npm](https://img.shields.io/npm/v/@pacha-cms/chasqui?label=npm&logo=npm&logoColor=white)](https://www.npmjs.com/package/@pacha-cms/chasqui)
[![GitHub release (latest by date)](https://img.shields.io/github/v/release/EzequielPuerta/pacha-chasqui?label=Latest%20Release&display_name=tag&logo=github&logoColor=white)](https://github.com/EzequielPuerta/pacha-chasqui/releases/latest)
![GitHub License](https://img.shields.io/github/license/EzequielPuerta/pacha-chasqui?label=License&logo=github&logoColor=white)
[![CI](https://img.shields.io/github/actions/workflow/status/EzequielPuerta/pacha-chasqui/ci.yml?branch=main&label=CI&logo=githubactions&logoColor=white)](https://github.com/EzequielPuerta/pacha-chasqui/actions/workflows/ci.yml)
[![CodeQL](https://img.shields.io/github/actions/workflow/status/EzequielPuerta/pacha-chasqui/codeql.yml?branch=main&label=CodeQL&logo=github&logoColor=white)](https://github.com/EzequielPuerta/pacha-chasqui/actions/workflows/codeql.yml)

Takes [pacha](https://github.com/EzequielPuerta/pacha) assets to addresses. A *chasqui* was an Inca relay runner who took what he was given to the next post of the road: this plugin takes a document, a chart or a table to a URL and serves it from there.

- **The app chooses the address; chasqui receives it.** `/ana/mi-post`, `/informes/2026`, `/` for a home page: chasqui checks that it can be served, remembers which asset lives there and serves it.
- **Any asset that can be served, not just documents.** A published document (harawi), a chart or a table (khipu), whatever another plugin declares with a `resolve`. Every kind brings its own `AssetUI`, so chasqui draws nothing itself.
- **The latest version by default, and a rollback when you need it.** An asset that keeps versions (a document's published revisions) is served at its latest; you can pin an older one and go back. Making versions is still the job of the plugin that owns the asset.
- **From a menu screen, or without leaving the editor.** An admin screen lists and manages publications; a panel (`PublishPanel`) goes inside the editor of a document or a chart, to publish it right there.
- **Nothing published can be deleted from under its address.** A publication counts as a use of the asset, like a document that embeds a chart: pacha refuses to remove it until it is unpublished.

## Install

```bash
pnpm add @pacha-cms/core @pacha-cms/chasqui
```

Chasqui needs something that knows who people are (`@pacha-cms/chakana`, or any plugin that provides the `AuthorizerSystem`): publishing is a permission like any other.

## Usage

```ts
// src/lib/server/pacha.ts
import { createChasqui } from '@pacha-cms/chasqui';

export const chasqui = createChasqui();
export const pacha = createPacha({ plugins: [chakana, khipu, harawi, chasqui], collections });
```

**Serve what an address holds**, with one route for everything the app wants chasqui to serve:

```ts
// src/routes/[...path]/+page.server.ts
export const load = (event) => chasqui.routes.page.load(event);
```

```svelte
<!-- src/routes/[...path]/+page.svelte -->
<script lang="ts">
  import { Published } from '@pacha-cms/chasqui/client';
  import { chartAsset, tableAsset } from '@pacha-cms/khipu/client';
  import { documentAsset } from '@pacha-cms/harawi/client';
  let { data } = $props();
  const assets = [chartAsset(), tableAsset(), documentAsset()];   // how each kind is drawn
</script>

<Published {data} {assets} />
```

An app that rewrites requests (a space per author at a subdomain, say) tells chasqui which address a request means: `chasqui.routes.page.load(event, () => `/${params.handle}/${params.slug}`)`.

**Publish from code**, when the app already knows the address (a post is published at its slug):

```ts
await chasqui.publications.publish({ kind: 'document', id: post.documentId }, `/${handle}/${post.slug}`, { by: user.id });
await chasqui.publications.unpublishAsset({ kind: 'document', id: post.documentId });
```

**Publish from a screen.** The admin screen:

```ts
// src/routes/admin/publications/+page.server.ts
export const { load, actions } = chasqui.routes.publications;
```

```svelte
<PublicationsAdmin {data} {form} />   <!-- import { PublicationsAdmin } from '@pacha-cms/chasqui/client' -->
<!-- viracocha's `GenericCRUD`: publish (a kind, one of that kind, an address), move it or fix a version, unpublish. Columns in `publicationMetadata()`. -->
```

And inline, inside the screen of another plugin: mount chasqui's actions next to the page's own, and put the panel in the slot the screen offers:

```ts
// src/routes/app/charts/[id]/+page.server.ts
export const load = async (event) => ({ ...(await khipu.routes.chartEditor.load(event)), panel: await chasqui.routes.panel.load(event, { kind: 'chart', id: event.params.id }) });
export const actions = { ...khipu.routes.chartEditor.actions, ...chasqui.routes.panel.actions };
```

```svelte
<ChartEditorScreen {data} {form}>
  {#snippet panels()}<PublishPanel panel={data.panel} {form} suggestedPath="/ana/" />{/snippet}
</ChartEditorScreen>
```

(`EditorScreen` of harawi has the same `panels` slot.)

## Who may publish, and where

- The permission `chasqui.publications.publish` lets someone publish **what they are offered to pick** (their own documents, charts…: whatever the kind's `list` gives them). `chasqui.publications.admin` lets them publish and manage anyone's. Both are given to roles in the roles screen; superusers have them already.
- The address is the app's business. From code, chasqui takes whatever valid address it is given. From the screens, the app can say which addresses a person may use:

  ```ts
  createChasqui({ allowPath: (path, { user }) => path.startsWith(`/${handleOf(user)}/`) })
  ```

- One asset has one address, and an address holds one asset (both are unique, so two requests that race for the same address cannot both win). Publishing an asset somewhere else moves it.

## Versions and rollback

An asset that keeps versions says so with `AssetKind.versions` (harawi's documents list their revisions). By default chasqui serves the latest; pin another from the panel, or with code:

```ts
await chasqui.publications.pin('/ana/mi-post', revisionId);   // serve that revision
await chasqui.publications.pin('/ana/mi-post', null);         // back to the latest
```

A pin stays until you change it: a newer version does not move it.

## What it keeps

One collection, `chasqui_publications` (`id`, `path`, `kind`, `assetId`, `version`, `publishedBy`, dates), which you can rename with `names` like any other. It is the host's choice what is served at `/`: publish an asset there.

## Options

| Option | Default | What it does |
|---|---|---|
| `collections` | pacha's | Another place for the publications. |
| `names` | none | The real name of the collection: `{ chasqui_publications: 'routes' }`, or a function. |
| `storage` | none | `{ publications: { collections?, names? } }`: a different place for the publications system. |
| `allowPath` | every valid address | `(path, { user, ref }) => boolean`: which addresses a person may publish at from a screen. |
| `paths` | `/admin/publications` | `{ publications }`: where the admin screen lives, for the menu entry. |

Your editor autocompletes these options, and a mistake gets a message that says how to fix it.

## Notes

- Chasqui provides one system, `PublicationSystem` (`chasqui.publications`), reachable with `pacha.system(token)` or through the getter of what `createChasqui` returns. `chasqui.routes` holds the ready-made routes, which store nothing and so are not a system. Replacing `PublicationSystem` is your responsibility.
- A document that nobody has published (no revision yet) can be given an address: it answers 404 until there is something to show.
- Deleting a published asset is refused (`AssetInUseError`): unpublish it first. A screen that deletes things should say so (khipu's do).
- What an action returns is named `publication` (the asset's address, or `null`), so it never clashes with the results of the screen it is mounted on.

## Languages

chasqui speaks Spanish and English, in the language of each request, and an app can change any text or add a language. Every text it has, by key and in each language, is listed in [docs/messages.md](docs/messages.md); see [internationalization](https://github.com/EzequielPuerta/pacha/blob/main/docs/i18n.md).

## License

MIT © Ezequiel Puerta
