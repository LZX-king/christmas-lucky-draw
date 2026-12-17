# 圣诞好运签

使用 Cloudflare Workers、D1 和原生 HTML 的单场抽奖网站。

- 首页按昵称和序号报名，两者分别唯一，无法验证微信身份。
- 主持人访问 /#admin 查看名单。至少 6 人时可以一次抽出 6 位得主，开奖后停止报名，不能重抽。
- 连点首页标题 5 次进入 /gift，主持人可自选礼盒预览。预览不读写抽奖数据库。
- 链接访问者可查看中奖昵称和序号，请使用昵称。奖品由主持人自行发放。

## 本地运行

使用 Node.js 24 和 Wrangler 4。在本地 .dev.vars 中设置 ADMIN_KEY 为至少 32 位随机英数字，勿提交到 Git。

    npx wrangler@4 d1 execute DB --local --file schema.sql
    npx wrangler@4 dev

## 独立部署

登录后创建自己的 D1，将 wrangler.toml 中的全零 database_id 换成创建返回的 UUID，按需调整 Worker 名称。deploy 会公开网站，secret put 在终端中输入强随机口令。请勿使用正式库试抽。

    npx wrangler@4 login
    npx wrangler@4 d1 create christmas-lucky-draw
    npx wrangler@4 d1 execute DB --remote --file schema.sql
    npx wrangler@4 deploy
    npx wrangler@4 secret put ADMIN_KEY
