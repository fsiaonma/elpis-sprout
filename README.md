<div align="center">

<img src="docs/site/icon.svg" width="68" height="68" alt="Sprout">

# Elpis Sprout · 小芽

**Turn a family observation into a play idea for your baby, from 1 to 24 months.**

[官网](https://fsiaonma.github.io/elpis-sprout/) · [在线体验](https://fsiaonma.github.io/elpis-sprout/demo/) · [English website](https://fsiaonma.github.io/elpis-sprout/?lang=en) · [Quick start](#quick-start) · [简体中文](README.zh-CN.md)

<a href="https://fsiaonma.github.io/elpis-sprout/demo/"><img src="docs/site/cover.png" width="900" alt="小芽 · AI 育儿助手，定制每月成长计划"></a>
</div>

Sprout is a Chinese-language parenting app built with [Elpis](https://github.com/fsiaonma/elpis), Vue and SQLite. The website and example are available in Chinese and English.

## Try an example

An 11-month-old starts cruising along the sofa. A parent records the change and confirms it. Sprout suggests a game, explains which observation it used and offers one detail to look for next time. When the family later records pointing, the language activity changes. They can preview month 15 without changing the child's profile.

[Try Sprout in English](https://fsiaonma.github.io/elpis-sprout/demo/?lang=en). Choose 11 months, enter “Baby is cruising along the sofa”, then choose **Try AI demo** and confirm. Expand Movement for the evidence or preview month 15. The site defaults to Chinese. Switch languages without losing the draft or plan.

GitHub Pages loads the same Vue app, age guide and observation logic as the local installation. The site build substitutes an in-memory adapter for the family API. Use fictional details only. Reloading clears changes. Input is matched by rules to recorded Qwen examples or age-based guidance. Persistent storage, live models and device sharing require the local service.

## Quick start

Use Node.js 22.12 or later and Git. The Mac launchers are optional.

```sh
git clone https://github.com/fsiaonma/elpis-sprout.git
cd elpis-sprout
npm ci
npm run dev
```

Open [localhost:8044/view/sprout](http://localhost:8044/view/sprout). Pick a month or enter a birthday. You can use the guide without a model. Keep a family recovery code somewhere safe before clearing browser data.

- **Qwen** — Set `SPROUT_DASHSCOPE_API_KEY` in a local `.env` using [.env.example](.env.example) and restart the server. On macOS, you can use [配置百炼.command](配置百炼.command). Cloud requests need explicit consent and may incur charges. For an optional local model, run `npm run model:install`.
- **Family sharing** — Keep the computer awake and connect phones over trusted home Wi-Fi. Open 手机共享 and follow the [pairing and certificate checks](PHONE.md). GitHub Pages hosts only the public website and example.
- **Storage** — Family records are encrypted in the server's SQLite database. Keep the local data, keys, backups and recovery codes private. See [operations](OPERATIONS.md) and the [Chinese guide](README.zh-CN.md).

This preview is for family use. The source material and model outputs have not completed clinical review. Sprout does not diagnose conditions or assess development.

## Development

```sh
npm test
npm run build
npm run verify:business
npm run test:browser
npm run build:site
npm run test:site
```

Browser tests require Chrome. The public site is built from `website/` into `docs/`. GitHub Pages publishes only `main:/docs`. Rebuild before committing website changes. The demo uses the reviewed excerpts in [website/replay.json](website/replay.json). Never substitute personal family data.
