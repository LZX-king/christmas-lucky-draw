# 🎄 圣诞好运签

一个适合微信群小型活动的单场抽奖网站。参加者用手机填写昵称和序号，主持人确认后一次抽出六位得主。前端使用原生 HTML、CSS 和 JavaScript，Cloudflare Workers 处理请求，D1 保存名单和结果。

[本地试用](#本地试用) · [主持活动](#主持活动) · [独立部署](#独立部署) · [接口与数据](#接口与数据) · [常见问题](#常见问题)

> **准备试抽？请先在本地运行。** 正式开奖会立即停止报名，网站没有撤销或重抽按钮。只想看动画可进入私人礼盒。

## 三个入口

| 访问路径 | 谁可以用 | 用途 |
| --- | --- | --- |
| `/` | 持链接的访客 | 报名、查看人数和开奖后的中奖名单 |
| `/#admin` | 主持人 | 输入口令查看全部报名记录、确认开奖 |
| `/gift` | 主持人 | 输入展示昵称，自选奖项并打开礼盒，可重复播放 |

首页连续点「圣诞好运签」标题 5 次也能进入礼盒。两次间隔超过 1.2 秒或点到其他位置会重新计数。礼盒与管理页共用口令，**不要为了分享礼盒而分享主持人口令**。礼盒只做动画预览，不能作为中奖凭证。

## 本地试用

准备 Git 和 Node.js 24。以下命令使用 PowerShell，在新的项目目录运行。首次使用 npx 时会提示安装 Wrangler 4。

```powershell
git clone https://github.com/LZX-king/christmas-lucky-draw.git
cd christmas-lucky-draw
if (!(Test-Path .dev.vars)) { Copy-Item .dev.vars.example .dev.vars }
npx wrangler@4 d1 execute DB --local --file schema.sql
npx wrangler@4 dev
```

打开终端显示的本地网址，通常为 http://localhost:8787 。保持终端运行，按 Ctrl+C 停止服务。

**本地示例口令**为 `local-only-christmas-gift-2026`。仅在复制示例配置后生效。它公开可见，禁止用于公网实例。真实口令保存在各部署自己的 Cloudflare Secret 中。

### 五分钟验收

1. 用本地网址打开 `/gift`，输入示例口令，选一个奖项并开盒。回到首页，报名数应保持不变。
2. 在本地首页打开浏览器开发者工具，在控制台执行下方脚本。它只向回环地址写入六条虚拟报名，不会开奖。
3. 在网址后加 `/#admin`，检查名单。仅在本地测试库确认开奖。
4. 返回首页刷新，检查六个不同序号和对应奖项。重新加载后结果应保持一致。

```js
if (!['localhost', '127.0.0.1'].includes(location.hostname)) {
  throw new Error('请在本地首页运行')
}
for (let num = 1; num <= 6; num++) {
  const response = await fetch('/api', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'join', name: '测试' + num, num })
  })
  console.log(num, response.status)
}
```

首次在空库运行应返回六次 200。重复运行会遇到重复报名或活动结束的 409。停止服务不会重置本地 D1。

## 主持活动

| 奖项 | 礼品 | 名额 |
| --- | --- | ---: |
| 特等奖 | 99 元 | 1 |
| 一等奖 | 88 元 | 1 |
| 二等奖 | 66 元 | 1 |
| 三等奖 | 20 元 | 1 |
| 四等奖 | 一杯奶茶 | 1 |
| 五等奖 | 5 元小红包 | 1 |

现金合计 **278 元**，另加一杯奶茶。网站只展示结果，奖品由主持人自行发放。

- **报名之前**，在微信内用移动网络检查首页。只分享根网址。提醒大家使用群昵称，中奖后昵称和序号对所有链接访问者可见。
- **报名期间**，昵称最多 20 个字符，序号为 1 至 999999 的整数。昵称和序号分别唯一，001 和 1 算同一序号。页面可见时约每 30 秒自动刷新一次，最多 20 次，之后可手动刷新。
- **正式开奖**，至少 6 人报名后，主持人在管理页核对名单并点击开奖，确认后立即抽出全部奖项。以首页中奖名单为准。
- **活动结束**，按约定管理参与者数据。下次活动建议使用新的 Worker 名称和独立 D1，避免沿用旧结果和浏览器里的报名回执。

本项目不接入微信身份验证。拿到链接的人都可以报名，同一人换昵称、序号和浏览器仍可能重复参与。没有限流、身份核验或可独立验证的随机性证明，适合熟人小范围活动。

## 独立部署

需要自己的 Cloudflare 账号。先检查 [Workers 用量限制](https://developers.cloudflare.com/workers/platform/limits/) 和 [D1 计费说明](https://developers.cloudflare.com/d1/platform/pricing/)。这些步骤会在你的账号创建资源并公开网站，请先确认目标账号与套餐。

1. 在仓库根目录登录并创建独立数据库。

   ```powershell
   npx wrangler@4 login
   npx wrangler@4 whoami
   npx wrangler@4 d1 create christmas-lucky-draw
   ```

2. 编辑 `wrangler.toml`，用返回的 UUID 替换全零的 `database_id`。保留绑定名 `DB`，确保只有一份对应的绑定。按需修改 Worker 的 `name`，避免覆盖已有项目。
3. 初始化远程表，检查构建，然后发布。首次使用可能需要设置账号的 workers.dev 子域名。

   ```powershell
   npx wrangler@4 d1 execute DB --remote --file schema.sql
   npx wrangler@4 deploy --dry-run
   npx wrangler@4 deploy
   npx wrangler@4 secret put ADMIN_KEY
   ```

4. 在命令提示中输入密码管理器生成的 **至少 32 位随机英数字**。服务端拒绝长度不足 24 的口令。部署后首页即可报名，配置口令并验证管理页后再分享。
5. 检查首页、管理页和私人礼盒。正式库只查看状态，不要用虚拟数据试抽。GitHub 推送不会自动部署，除非另行配置持续部署。

密钥遗失或暴露时，确认账号和 Worker 名称后重新执行 `npx wrangler@4 secret put ADMIN_KEY` 设置新值。不要把真实口令写入源码、截图、提交记录或 URL。参阅 [Cloudflare Secrets](https://developers.cloudflare.com/workers/configuration/secrets/) 和 [D1 入门](https://developers.cloudflare.com/d1/get-started/)。

## 接口与数据

浏览器以 `POST /api` 发送 JSON，设置 `Content-Type: application/json`。管理操作通过 `X-Key` 请求头传递口令。

| action | 权限 | 行为 |
| --- | --- | --- |
| state | 公开 | 返回人数、奖项、中奖结果。主持人额外获得完整名单 |
| join | 公开 | 接收 name 和 num，未开奖时插入唯一报名 |
| preview | 主持人 | 只返回奖项，不访问 D1 |
| draw | 主持人 | 原子写入 6 条中奖记录，并返回结果 |

`guests` 表用 num 作主键，name 有唯一约束。`winners` 表用 rank 记录顺序，num 唯一并关联报名。开奖 SQL 在同一条语句中检查人数和已有结果，按 SQLite 的 random() 乱序选取 6 条记录。前端按 rank 顺序匹配奖项。**开奖后不要调整奖项顺序或名称**，历史页面会使用新配置解释旧序号。

## 项目结构与定制

| 文件 | 修改位置 |
| --- | --- |
| public/index.html | 首页、管理面板、标题点击和刷新逻辑 |
| public/gift.html | 礼盒、动画和独立登录表单 |
| worker.mjs | 奖品数组、口令校验、报名与开奖 SQL |
| schema.sql | 创建报名表、中奖表和约束 |
| wrangler.toml | Worker 名称、静态目录、D1 绑定 |
| .dev.vars.example | 仅供本地试用的配置模板 |

只换奖品时，保持六个名额并沿用「奖项 · 礼品」格式。变更名额时，同时修改 Worker 的人数检查、SQL LIMIT、首页文案、按钮和测试数据。

## 常见问题

| 现象 | 排查方式 |
| --- | --- |
| 登录返回 403 | 确认本地与公网口令没有混用，检查 ADMIN_KEY 的长度和目标 Worker |
| 报名返回 409 | 检查昵称、序号是否重复，活动是否已经开奖 |
| 开奖按钮不可点 | 核对报名人数是否达到 6 人，手动刷新状态 |
| 提示 no such table | 检查 DB 绑定，确认 schema.sql 已在对应的本地或远程数据库执行 |
| 看不到报名表 | 检查是否已开奖、是否处于管理页、浏览器是否已有本地回执 |
| 微信内打不开 | 尝试手机浏览器和其他网络。分享前验证目标网络能访问该域名 |
