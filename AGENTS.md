<!-- LOVABLE:BEGIN -->

> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.

<!-- LOVABLE:END -->

## Project rules

- Visitor data (designs, mood boards, drafts) lives in browser storage via `src/lib/storage.ts` only; read it in effects/handlers, never during render. Why: the owner chose device-only saving, and SSR has no storage.
- Cake options and their labels are defined once in `src/lib/cake.ts`; `src/components/cake-preview.tsx` draws from a `CakeDesign`. Why: Studio, preview and My Creations must agree.
- Preview randomness uses the seeded generator in `cake-preview.tsx`, never `Math.random()`. Why: server and browser must draw the same SVG.
- Buttons use the `btn` variants in `src/components/atelier.tsx`; colours come from tokens in `src/styles.css`. Why: one consistent look.
- Inspiration Lab details are cut-outs the visitor selects inside their own photos (`detail-selector.tsx`, pixel rules in `src/lib/lab.ts`); the summary and Baker's Notes are rule-based (`writeSummary`, `src/lib/notes.ts`). Why: the owner rejected generic menus and has not approved paid AI, and nothing may claim to be AI.
- Lab and Studio are joined by `LabLink` in `storage.ts`: the Lab writes the brief, applies only what changed (`applyBrief`) to the Studio draft and sets the link; a saved `Creation` carries its `brief`. Why: either side can be edited in turn without losing the other's work.
- The 3D cake (`cake-3d.tsx`, React Three Fiber) is built procedurally from a `CakeDesign` and turns 90° each way. Why: it must update with every Studio option and the owner asked for 180°, not 360°.
- Browser-only libraries (`react-zoom-pan-pinch` in `perspective-studio.tsx`, `three` in `cake-3d.tsx`, `leaflet` in `bakery-map.tsx`) are default-exported components loaded with `React.lazy`. Why: importing them during server rendering breaks the page.
