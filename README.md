# C109 三日目 · 会场地图与摊位导览

[打开会场地图](https://amahamiucat526-ops.github.io/c109-map/) · [东 1 馆热度图](https://amahamiucat526-ops.github.io/c109-map/#heat=e1) · [写真集](https://amahamiucat526-ops.github.io/c109-map/#photos) · [交通与车站](https://amahamiucat526-ops.github.io/c109-map/#station) · [餐饮](https://amahamiucat526-ops.github.io/c109-map/#food)

2026 年 12 月 31 日，东京 Big Sight。本项目是非官方参展导览，覆盖 10,059 个社团和 127 个企业展位。第二日西 1 馆写真专区单独展示，不会混入第三日的路线。

- 地图支持 2D 和 3D 视图。点选场馆后，可以按摊位号、社团、作者、IP、题材或商品查找。
- 打开[场贩图册](site/sales.html)，按馆浏览公开品书、单品、贩卖公告和网店配图。默认仅看有图摊位，点击图片可放大，点击名称可查价。地图搜索也能组合勾选「有贩卖图」和「本届可网购」。
- 在搜索中勾选「本届可网购」，即可看到摊位的在售商品。优先显示匹配书名的商品，其余可展开。点「可网购」直达网店。详情会列出不同店铺的价格和预购状态，网购金额不计入现场预算。
- 火焰数字是历史销量和收藏的综合分。往届品书区分会场价与通販价。楼层通行和入场安排以现场工作人员的指引为准。
- 收藏、采购记录和笔记保存在当前浏览器。换设备或换网址时，在「收藏」中导出 JSON，再从新页面导入。请勿将个人清单提交至仓库。

## 数据

[主办方](https://www.comiket.co.jp/) · [官方社团目录](https://webcatalog.circle.ms/) · [场馆交通](https://www.bigsight.jp/visitor/access/) · [餐饮](https://www.bigsight.jp/visitor/shop/) · [国土地理院底图](https://maps.gsi.go.jp/development/ichiran.html)

作品、图片和场馆资料归各自权利人所有。详情中保留原始出处。代表图片用于辨认摊位，具体贩卖内容请核对本届公告。外部图片可能因来源调整而失效。

## 本地运行

使用 Node.js 22 或更高版本，无需安装项目依赖。运行 `npm start` 后访问终端显示的本地网址。运行 `npm test` 核对地图、目录、路线、网购、筛选与图片索引。商品信息的核对方法见[目录数据](site/data/README.md)。

## 场贩图册

核对并更新商品与图片后运行 `npm run album` 生成网页图册索引，再运行 `npm test` 校验摊位、来源、图片文件和商品归属。图册只读取公开目录。

要导出单文件离线版，可运行 `npm run album -- ../C109-sales.html`。第二个可选参数为已缩小的 WebP 图片目录，文件名须与 `site/sale-photos/` 大图一致。浏览和放大不需要联网，打开出处、网店或公共地图时需要联网。

## 发布

GitHub Pages 通过 GitHub Actions 发布 `site/`。主分支变更、手动触发及每日东京时间 09:00 和 21:00 的计划任务均会校验目录并发布。旧图源域名失效后，`npm run refresh` 默认检查五组本地索引并保留原核对日期。若日后核实了兼容的 HTTPS 图源，可将 `C109_GALLERY_BASE` 设为该目录地址再刷新。场贩和网购数据单独维护，发布操作不会自动刷新库存。

### 本地图片和第三日场贩

使用 Node.js 22 或更新版本。首次运行 `npm start`、`npm test` 或 `npm run album` 时会校验并解开 `scripts/image-bundles.json` 列出的公开图片包，无需另行下载。直接使用本地静态服务器前，运行一次 `node scripts/prepare-media.mjs`。页面只读取 `site` 里的图片，访客不会下载整个压缩包。原有图片更新流程保持不变。

核对场贩时，请分别保留现场价格、网店标价和限购条件。商品详情显示的核对日期与原帖发布日期分开。缺席或仅展示的摊位不提供现场购买操作。已售完的网店链接也不代表会场售罄。

修改已发布的图片时请使用新文件名，更新图片索引。增量图片可用 `git add -f` 添加到对应的 `site/sale-photos` 或 `site/x-faces` 目录，也可以增加同格式的 STORE 压缩包并更新清单。校验过程会保留已有文件，遇到同名不同内容时停止。刷新目录后运行 `npm run album` 和 `npm test`。
