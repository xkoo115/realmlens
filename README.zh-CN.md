![RealmLens 项目封面](assets/banner.png)

# RealmLens

[体验实验室](https://xkoo115.github.io/realmlens/) · [观看带英文字幕的演示](https://xkoo115.github.io/realmlens/demo/) · [Onyx 原生页面](https://onyx.testnets.gno.land/r/g1vwa03qsae725dmzfyupr9rs5jggpswx6svdhkw/realmlens) · [English](README.md)

RealmLens 是一个面向 Gno.land 初学者的交互实验室。写一条留言或给它点赞，即可观察 Gno 调用如何经过签名、执行、持久化、渲染，并查看全局状态和原生页面的变化。

## 试玩

- **沙盒**。无需钱包。点击「填入示例」和「运行模拟」。沙盒从最近一次读取的 Onyx 快照开始，RPC 不可用时会显示带标签的示例数据。点击「重置沙盒」即可重新读取链上基线。
- **实时**。安装 [Adena](https://adena.app/)，连接并切换至 `onyx-1`，从 [Onyx 水龙头](https://faucet.gno.land/) 领取测试代币。签名时可以查看钱包内的测试网手续费与存储押金。实时留言和点赞会公开记录。
- **查看区块**。点击区块查看父哈希和交易笔数。Onyx RPC 暂不可用时，首屏显示明确标注的本地 Gno 区块记录。
- **检查结果**。点击流程节点看源代码，或重播已有流程。用条形图对比状态变化，在留言簿切换变更前后，按需打开 JSON 和 Markdown。
- **切换语言**。支持英语、简体中文、繁體中文、日语、韩语、西班牙语、葡萄牙语、法语、意大利语、俄语和阿拉伯语。阿拉伯语使用从右向左的布局。分享链接时可使用 `?lang=zh-TW` 或 `?lang=ar`。

## 结构与数据

- [gno/p/lensfmt](gno/p/lensfmt) 是无状态格式化包，可处理 Unicode 文本以及 JSON 和 Markdown 转义。
- [gno/r/realmlens](gno/r/realmlens) 保存最近 50 条留言及其点赞数。每条留言最长 140 个 Unicode 码点，ID 单调递增。写成功后会产生带留言 ID 的事件，前端根据交易哈希核验事件与区块。
- [web](web) 是 React、Vite 和 Tailwind CSS 前端。JSON 快照和 `Render()` Markdown 都读取 Realm 的全局变量。GitHub Pages 直接读取 Onyx RPC，Vercel 版包含只允许指定读请求的代理。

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
