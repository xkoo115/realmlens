![RealmLens cover with a glass prism connecting code, state, and a page](assets/banner.png)

# RealmLens

[Open the lab](https://xkoo115.github.io/realmlens/) · [Watch the 2:20 demo](https://xkoo115.github.io/realmlens/demo/) · [Native Onyx Realm](https://onyx.testnets.gno.land/r/g1vwa03qsae725dmzfyupr9rs5jggpswx6svdhkw/realmlens) · [Live formatting package](https://onyx.testnets.gno.land/p/g1vwa03qsae725dmzfyupr9rs5jggpswx6svdhkw/lensfmt) · [简体中文](README.zh-CN.md)

RealmLens is an interactive Gno.land testnet lab for learning how a transaction becomes persistent state and a native web page. Write a public note or upvote one to follow four stages, inspect the changed variables, and compare the realm's Markdown before and after.

The English demo shows the Sandbox, a real Onyx call signed with `gnokey`, and the same committed note in both the lab and the native page.

## Try it

1. Open **The lab** and stay in **Sandbox**. Select **Use example**, then **Run simulation**. The sandbox forks the latest readable Onyx snapshot, or a labeled sample when the RPC is unavailable. Changes are isolated in the tab. **Reset sandbox** returns to the latest available chain snapshot.
2. Choose an execution stage to inspect the Gno source. **Changes** shows the affected globals and entry IDs. **JSON** shows the full snapshot. Under **Render preview**, compare **Before** and **After**, or view the raw Markdown.
3. To make a real call, install [Adena](https://adena.app/), choose **Live**, and connect. Select or add Onyx (`onyx-1`) and get test GNOT from the [faucet](https://faucet.gno.land/). The wallet displays the testnet fee and storage deposit for your approval. Live notes and votes are public.
4. Open the **Native realm** to see the committed data in gnoweb. The language selector supports English, 简体中文, and 日本語. You can share a language directly with `?lang=en`, `?lang=zh`, or `?lang=ja`. The native realm serves English Markdown.

## Architecture

![Four stages from wallet signature to the native page](assets/pipeline.png)

| Component | Responsibility |
| --- | --- |
| [lensfmt](gno/p/lensfmt) | Pure Gno package for bounded Unicode text and safe JSON and Markdown formatting. |
| [realmlens](gno/r/realmlens) | Public Gno Realm with crossing write methods, package-level state, and a native `Render`. |
| [React + Vite lab](web) | Adena calls, a wallet-free simulator, real source excerpts, snapshot diff, three locales, and native Markdown preview. |
| [Vercel RPC proxy](web/api/rpc.ts) | Allow-lists the two RealmLens queries, the current chain height, and transaction receipts. The GitHub Pages build calls Onyx's CORS-enabled RPC directly. |

`RecordEntry` saves a note with a monotonically increasing ID and the committing block height. The realm retains the latest 50 notes, each limited to 140 Unicode code points. `UpvoteEntry` updates an entry and the lifetime vote count. A successful write emits an event containing the affected entry ID. The lab checks the wallet's transaction hash against that event and pins the result to the transaction's block. Other transactions in the same block can also appear in its snapshot.

`GetSnapshotJSON()` and `Render("")` read the same package globals at one block height. The four stages show relevant source excerpts and observable state transitions. The Gno packages and the web lab share the same limits and snapshot shape.

## Run locally

Use Node.js 22 and npm for the visualizer. For local chain development, use the [Gno v1.8.1-rc.1 toolchain and matching source tree](https://github.com/gnolang/gno/releases/tag/v1.8.1-rc.1). With prebuilt binaries, set `GNOROOT` to the extracted source tree.

~~~sh
npm --prefix web ci
npm --prefix web run dev
~~~

Vite serves the web app at its printed localhost address and proxies read requests to Onyx by default. To use a local chain, start this command from the repository root in a separate terminal.

~~~sh
gnodev local ./gno/p/lensfmt ./gno/r/realmlens
~~~

Copy `web/.env.example` to `web/.env.local` and enable the local RPC, web, and chain ID variables. Set `VITE_REALM_PATH` to the deployed path in `web/network.ts`. Browse the native local Realm under `/r/<namespace>/realmlens` on port 8888. The local node uses port 26657 for RPC. The wallet integration targets Onyx by default. For a local wallet session, set `VITE_WALLET_RPC_URL` to the local RPC and configure the `dev` network in Adena.

~~~sh
gno lint ./gno/p/lensfmt ./gno/r/realmlens
gno test -v ./gno/p/lensfmt ./gno/r/realmlens
npm --prefix web run build
npm --prefix web run preview
~~~

## Deploy another instance

Use the [`gnokey` deployment guide](https://docs.gno.land/builders/getting-started/#deploy-to-a-shared-network) and an Onyx-funded test wallet. Replace the example namespace in both `gnomod.toml` files, the Realm's `lensfmt` import, and the web network configuration. Publish the pure package first. Wait for `vm/qpkgmeta_json` to report it as live before publishing the Realm. Then set `VITE_REALM_PATH` to your deployed path.

For Vercel, import the repository, choose the Vite preset, set the root directory to `web`, and enable source files outside the root directory so the build can read the Gno excerpts. `ONYX_RPC_URL` and `VITE_RPC_URL` default to the Onyx endpoint and `/api/rpc`.

For a static host, set `VITE_RPC_URL` to `https://rpc.onyx.testnets.gno.land` and set `VITE_BASE_PATH` to the deployment's base path, including trailing slash. Run the web build and publish `web/dist`.

## Credits and license

RealmLens is an independent [Gnome Tavern Hackathon](https://dorahacks.io/hackathon/gnome-tavern/detail) project. Code is [MIT licensed](LICENSE). The three project images were supplied for the entry.

The lab uses React, Vite, Tailwind CSS, Motion, Lucide, react-markdown, and remark-gfm. Inter and IBM Plex Mono are distributed under their respective SIL Open Font Licenses. [Font licenses](web/public/licenses/)
