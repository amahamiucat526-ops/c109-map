# C109 三日目 · 会场地图与摊位导览

[打开会场地图](https://amahamiucat526-ops.github.io/c109-map/) · [东 1 馆热度图](https://amahamiucat526-ops.github.io/c109-map/#heat=e1) · [写真集](https://amahamiucat526-ops.github.io/c109-map/#photos) · [交通与车站](https://amahamiucat526-ops.github.io/c109-map/#station) · [餐饮](https://amahamiucat526-ops.github.io/c109-map/#food)

2026 年 12 月 31 日，东京 Big Sight。本项目是非官方参展导览，覆盖 10,059 个社团和 127 个企业展位。第二日西 1 馆写真专区单独展示，不会混入第三日的路线。

- 地图支持 2D 和 3D 视图。点选场馆后，可以按摊位号、社团、作者、IP、题材或商品查找。
- 火焰数字是历史销量和收藏的综合分。社团记录按届次展示排队见闻和售罄消息。往届品书区分会场价与通販价。楼层通行、排队和入场安排以现场工作人员的指引为准。
- 收藏、采购记录和笔记保存在当前浏览器。换设备或换网址时，在「收藏」中导出 JSON，再从新页面导入。请勿将个人清单提交至仓库。

## 数据

[主办方](https://www.comiket.co.jp/) · [社团目录](https://comicmarket-labo.com/c109/gallery/) · [场馆交通](https://www.bigsight.jp/visitor/access/) · [餐饮](https://www.bigsight.jp/visitor/shop/) · [国土地理院底图](https://maps.gsi.go.jp/development/ichiran.html)

作品、图片和场馆资料归各自权利人所有。详情中保留原始出处。代表图片用于辨认摊位，具体贩卖内容请核对本届公告。外部图片可能因来源调整而失效。

## 本地运行

使用 Node.js 22 或更高版本，无需安装项目依赖。运行 `npm start` 后访问终端显示的本地网址。运行 `npm test` 核对地图、目录、路线、筛选与图片索引。运行 `npm run refresh` 刷新公开目录中的全龄品书和作品预览。

## 发布

GitHub Pages 通过 GitHub Actions 发布 `site/`。主分支变更、手动触发及每日东京时间 09:00 和 21:00 的计划任务均会先尝试刷新五组目录数据，再检查并发布。单组数据不完整时保留该组上一次通过校验的索引。GitHub 的定时运行可能延迟。
