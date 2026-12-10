# RealmLens · Gnome Tavern Hackathon

## DoraHacks fields

**Build name** · RealmLens

**Tagline** · See a Gno transaction take shape.

**Short description**

RealmLens turns a Gno transaction into a four-stage walkthrough, from a signed call to persistent variables and a native Onyx page. Visitors can write and upvote notes in a wallet-free sandbox, inspect the resulting JSON and Markdown, then use Adena to make the same calls on testnet. The interface supports English, Simplified Chinese, and Japanese.

**Project details**

A new builder can follow one real state change end to end. The lab shows the signed call payload, highlights Gno source for execution and state persistence, and compares the resulting snapshot and rendered Markdown. Its Sandbox opens with live Onyx data when available and applies interactions locally. Live mode uses Adena, verifies the committed transaction by hash and entry event, and reads the resulting state at the transaction block.

Onyx hosts both a stateful `realmlens` Realm and a reusable `lensfmt` formatting package. The Realm's native page renders directly from the same state the app inspects.

## Links and images

- Interactive app · https://xkoo115.github.io/realmlens/
- Native Onyx Realm · https://onyx.testnets.gno.land/r/g1vwa03qsae725dmzfyupr9rs5jggpswx6svdhkw/realmlens
- Public source · https://github.com/xkoo115/realmlens
- English demo (2:20, captions available) · https://xkoo115.github.io/realmlens/demo/
- Direct MP4 · https://xkoo115.github.io/realmlens/demo/realmlens-demo.mp4
- Project logo · [assets/logo.png](../assets/logo.png)
- Project banner · [assets/banner.png](../assets/banner.png)
- Execution illustration · [assets/pipeline.png](../assets/pipeline.png)

The demo's live Onyx call recorded entry #4 at block 1760909. Its receipt hash is `o/hN32oYObS64K31+YDGOne02yggbpxt4VG4/2ff7NQ=`.

## Event details

The official entry closes on 18 December 2026 at 09:00 Beijing time. Winners are contacted on 21 December. The event page lists 22 December as the KYC deadline for winners. Registration and submission carry the event and DoraHacks terms. [Official event](https://dorahacks.io/hackathon/gnome-tavern/detail)
