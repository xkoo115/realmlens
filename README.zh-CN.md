![RealmLens 项目封面](assets/banner.png)

# RealmLens

[体验实验室](https://xkoo115.github.io/realmlens/) · [观看 2:20 英文演示](https://xkoo115.github.io/realmlens/demo/) · [Onyx 原生页面](https://onyx.testnets.gno.land/r/g1vwa03qsae725dmzfyupr9rs5jggpswx6svdhkw/realmlens) · [English](README.md)

RealmLens 是一个面向 Gno.land 初学者的交互实验室。写一条留言或给它点赞，即可观察 Gno 调用如何经过签名、执行、持久化、渲染，并查看全局状态和原生页面的变化。

## 试玩

- **沙盒**。无需钱包。点击「填入示例」和「运行模拟」。沙盒从最近一次读取的 Onyx 快照开始，RPC 不可用时会显示带标签的示例数据。点击「重置沙盒」即可重新读取链上基线。
- **实时**。安装 [Adena](https://adena.app/)，连接并切换至 `onyx-1`，从 [Onyx 水龙头](https://faucet.gno.land/) 领取测试代币。签名时可以查看钱包内的测试网手续费与存储押金。实时留言和点赞会公开记录。
- **检查结果**。选择流程阶段以查看对应的源代码。在「状态检查器」查看变更和 JSON。在「渲染预览」对比变更前后或打开 Onyx 原生页面。
- **切换语言**。右上角支持 English、简体中文和日本語。分享链接时可使用 `?lang=zh`。

## 结构与数据

- [gno/p/lensfmt](gno/p/lensfmt) 是无状态格式化包，可处理 Unicode 文本以及 JSON 和 Markdown 转义。
- [gno/r/realmlens](gno/r/realmlens) 保存最近 50 条留言及其点赞数。每条留言最长 140 个 Unicode 码点，ID 单调递增。写成功后会产生带留言 ID 的事件，前端根据交易哈希核验事件与区块。
- [web](web) 是 React、Vite 和 Tailwind CSS 前端。同一高度的 JSON 快照与 `Render()` Markdown 来自同一份 Realm 状态。GitHub Pages 直接读取 Onyx RPC，Vercel 版包含仅允许 RealmLens 读请求的代理。

## 本地启动

使用 Node.js 22 和 npm。运行 Gno 检查和本地链时，使用 [Gno v1.8.1-rc.1](https://github.com/gnolang/gno/releases/tag/v1.8.1-rc.1) 及匹配的源码目录，并设置 `GNOROOT`。

~~~sh
npm --prefix web ci
npm --prefix web run dev
gno lint ./gno/p/lensfmt ./gno/r/realmlens
gno test -v ./gno/p/lensfmt ./gno/r/realmlens
~~~

前端默认读取 Onyx。要联调本地节点，在另一终端运行 `gnodev local ./gno/p/lensfmt ./gno/r/realmlens`，把 `web/.env.example` 复制为 `web/.env.local` 后启用本地 RPC 与 gnoweb 配置。更多部署信息见英文说明。 [README](README.md#deploy-another-instance)

RealmLens 是一个独立参赛项目，代码采用 [MIT 协议](LICENSE)。
