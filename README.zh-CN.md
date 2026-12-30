<div align="center">

<img src="docs/site/icon.svg" width="68" height="68" alt="小芽">

# 小芽 Sprout

**记下宝宝的新变化，看看今天怎么玩、下次留意什么。**

[官网](https://fsiaonma.github.io/elpis-sprout/) · [在线体验](https://fsiaonma.github.io/elpis-sprout/demo/) · [本机运行](#本机运行) · [English](README.md)

<a href="https://fsiaonma.github.io/elpis-sprout/demo/"><img src="docs/site/cover.png" width="900" alt="小芽 · AI 育儿助手，定制每月成长计划"></a>

</div>

## 使用示例

小满 11 个月了。家里人注意到他开始扶着沙发挪步，也会模仿声音。几天后，小满有了新的表达方式。

| 家人观察到的变化 | 打开示例，看看小芽怎么回应 |
| --- | --- |
| 小满扶着沙发挪了几步 | [从扶走记录到一个找软球的游戏](https://fsiaonma.github.io/elpis-sprout/demo/?story=0) |
| 我学小狗叫，小满也跟着学 | [听听宝宝怎么接话](https://fsiaonma.github.io/elpis-sprout/demo/?story=1) |
| 今天伸手指了指奶瓶 | [对比发音与指物两次记录带来的变化](https://fsiaonma.github.io/elpis-sprout/demo/?story=2) |
| 想提前看看 15 月龄 | [用同一条记录预览，不修改小满的实际月龄](https://fsiaonma.github.io/elpis-sprout/demo/?story=3) |

[在线体验](https://fsiaonma.github.io/elpis-sprout/demo/)默认中文，可随时切换到 EN。选择 11 个月，输入“宝宝开始扶着沙发走了”，点「模拟 AI 整理」并确认。展开「大动作」查看记录和分龄依据。切到 15 月龄生成预览，再点「回本月」对照。

官网与本机版共用 Vue 页面、月龄指南和记录逻辑。官网只在当前页面内存中保存体验数据，刷新即清空。请使用虚构资料。浏览器用规则识别输入，匹配已有千问示例或分龄参考，不调用在线模型。真实建档、千问生成和跨设备共享需要运行本机服务。

## 本机运行

安装 Git 与 Node.js 22.12 或更高版本，在终端执行以下命令。

```sh
git clone https://github.com/fsiaonma/elpis-sprout.git
cd elpis-sprout
npm ci
npm run dev
```

打开[本机小芽](http://localhost:8044/view/sprout)。Mac 也可双击「打开小芽.command」。手动记录和月龄指南无需模型。

- 云端千问可在本机 `.env` 中配置 `SPROUT_DASHSCOPE_API_KEY` 后重启服务，或在 Mac 双击「配置百炼.command」。云端调用需逐次授权，可能产生费用。可选本机模型通过 `npm run model:install` 安装。
- 家人使用手机时需保持电脑运行，按[手机配对说明](PHONE.md)连接。请先阅读[运行手册](OPERATIONS.md)，妥善保存家庭恢复码和服务端密钥。
- 本项目用于家庭体验。内容尚未完成专业审核，不能用于医学诊断或发育评估。

## 记录与计划

1. 点宝宝已满的月龄即可进入。点「更多月龄」可选 1～24 个月。仅选月龄需手动更新，按生日建档则自动更新。新建档案从空白开始。「体验示例」只使用虚构宝宝小满。
2. 在 11 月龄的监护人首页点「＋ 拍手」，会立即记作今天已会拍手。点错可以在下方撤销，稍后也能在「手部互动」里点「会拍手」更正。已经确认过的能力会逐步让位给其他选项。
3. 输入「开始扶着沙发走了，会挥手说再见」。本机即时列出识别到的事实。核对后点「记下来」只保存列出的变化，不上传模型。识别不到的短句可以点「只存原话」，保存为监护人可见的私有笔记。
4. 如果选择「同意本次 AI 整理」，本次输入交给云端提取，核对确认后生成建议。「范围与选项」可查看本次使用的数据和本机模型选项。不输入内容也可以点「AI 建议」。模型是否可用取决于服务配置和设备权限。
5. 点最近一次记录回看和更正。点指南右侧月龄可切换预览，回本月后才能记变化。完成大人的任务不会自动记录宝宝学会了动作。

## 每条计划从哪里来

- 监护人同意后，云端千问按目标月龄、已确认的成长事实、首次和最近记录距今天数及相关的近两周变化，分别撰写大动作、手部互动、语言沟通的目标、陪伴动作和下次可观察的反应。首页给出其中一个重点。展开对应行可核对具体记录、日期和分龄资料。没有相关观察时，明确标示月龄参考。
- 模型只能从当前主题的有效事实中指定依据。服务器检查结构、引用、主题和风险，并从家庭档案还原日期及描述。文字检查有局限，适合陪伴参考，不能用于发育评估。单项未通过则标「分龄参考」。睡眠、喂养、疫苗和安全提醒使用本地分龄资料，不开放模型写入。
- 月龄选择仅切换视图。可在未来月龄点「结合宝宝的记录，生成…月龄计划」单独授权预览。计划按宝宝和目标月龄分别保存在本机服务的家庭库里。刷新复用。新增、更正或删除观察、修改档案和家庭任务会让旧计划失效。仅保存记录不会外发，可再点「AI 建议」。
- 云端整理时会发送当次输入。生成计划时不会发送历史原话、私有笔记、档案生日或排班。本月云端不可用时，已配置的本机千问可从有依据的照护选项中选择建议。未来预览失败时保留原内容。电脑上的本地版与独立云端站点数据分开。
- 本地验收运行 `npm run build`、`npm test`、`npm run test:browser`、`npm run verify:business`、`npm run test:routing`。调用真实服务会产生模型费用，使用隔离测试库和虚构记录可运行 `npm run test:live`、`npm run test:live:browser` 及 `node --experimental-sqlite --env-file-if-exists=.env scripts/business/verify.cjs --live --month-preview`。

换班、陪玩和照护简报仍可从「家庭设置」中的「显示记录与照护工具」开启。已开启这些工具的浏览器可关闭开关，回到单列表。只读简报邀请的权限不变。
## 已核对内容与边界

以下按 2026-12-30 本机日期核对原文。活动玩法和分钟数是家庭可选的改编，月龄节点之间沿用邻近阶段参考。缺来源、标记失效、无 HTTPS 链接或超出适用分段时抑制该建议。链接可用性由人工复核，离线不会自动发现网站迁移。

| 范围 | 依据与使用方式 |
| --- | --- |
| 1～8 月龄观察 | [美国儿科学会满月观察](https://www.healthychildren.org/English/ages-stages/baby/Pages/Developmental-Milestones-1-Month.aspx)及美国 CDC [2 月龄](https://www.cdc.gov/act-early/milestones/2-months.html)、[4 月龄](https://www.cdc.gov/act-early/milestones/4-months.html)、[6 月龄](https://www.cdc.gov/act-early/milestones/6-months.html)资料。8 月龄提前了解 9 月龄观察重点。 |
| 低月龄喂养与儿保 | [WHO 婴幼儿喂养](https://www.who.int/news-room/fact-sheets/detail/infant-and-young-child-feeding)、[CDC 饥饱信号](https://www.cdc.gov/infant-toddler-nutrition/mealtime/signs-your-child-is-hungry-or-full.html)及[中国大陆健康管理节点](https://app.www.gov.cn/govdata/gov/202502/09/524439/article.html)。 |
| 中国大陆 12、18、24 月龄儿保 | [国家卫健委服务规范](https://www.nhc.gov.cn/ewebeditor/uploadfile/2017/03/20170329103413888.pdf#page=33) 和 [北京基本公共服务实施标准（2021 年版）](https://fgw.beijing.gov.cn/fgwzwgk/2024zcwj/bwqtwj/202204/W020240625572144865479.pdf#page=7)。11 月龄提前联系、13 月龄回看手册是家庭安排，具体以当地儿保为准。选择其他地区不展示大陆随访节点。 |
| 防跌倒、家具与抽屉安全 | [福建省卫健委居家安全资料](https://wjw.fj.gov.cn/ztzl/jkjy/jksh/202403/t20240325_6418826.htm) 与 [美国 CPSC 家庭安全装置](https://www.cpsc.gov/safety-education/safety-guides/kids-and-babies/Childproofing-Your-Home?language=en)。仅在确认观察后突出扶走和翻抽屉。 |
| 互动与观察 | 美国 CDC [9 月龄](https://www.cdc.gov/act-early/milestones/9-months.html)、[周岁](https://www.cdc.gov/act-early/milestones/1-year.html)、[15 月龄](https://www.cdc.gov/act-early/milestones/15-months.html)、[18 月龄](https://www.cdc.gov/act-early/milestones/18-months.html)、[2 岁](https://www.cdc.gov/act-early/milestones/2-years.html)。仅作活动和观察线索。 |
| 睡眠 | [WHO 孩童活动与睡眠建议](https://www.who.int/en/news/item/24-04-2019-to-grow-up-healthy-children-need-to-sit-less-and-play-more)按日计算，包含小睡。日程示例可按困意调整。 |
| 奶量与餐次 | [国家卫健委托育机构喂养与营养指南](https://zc.gjzwfw.gov.cn/art/2022/11/29/art_14_60864.html)的每日食物量参照表。过渡期按阶段参考，亲喂无需计量。 |
| 疫苗 | [国家免疫规划疫苗儿童免疫程序表（2026 年版）](https://www.sayibak.gov.cn/sybkq/c123254/202611/cb1333cfe5f34b22904733b0e508909c.shtml)仅提示核对，接种史及个体安排以当地接种门诊为准。 |
| 进餐 | [国家卫健委 WS/T 678—2020](https://www.nhc.gov.cn/fzs/c100048/202005/69a4ae35ff314ebbb34d281196a6dc87/files/1733125339160_47351.pdf#page=4) 的饥饱回应与协助自主进食原则，适用于健康足月儿辅食期，未生成个体食谱或剂量。 |
| 亲子互动与交接 | [国家卫健委养育风险咨询表 A1](https://www.nhc.gov.cn/wjw/c100378/202502/658e7e4eb5024746b13186ac0f97a27b/files/1741749469580_51223.pdf#page=1) 的 6～18 月龄藏找和生活交流建议，以及 [英国 NHS 分离适应资料](https://www.nhs.uk/baby/babys-development/behaviour/separation-anxiety/) 的短暂分开与告别建议。 |
| 风险提示 | [北京市政府急救提示](https://www.beijing.gov.cn/fuwu/bmfw/sy/jrts/202607/t20260713_4759730.html) 与上述 CDC 能力退步提示。风险识别有限，无法排除紧急情况，勿依赖应用分诊。 |

尚需儿保及儿童安全专业人员审核中文表述、风险词覆盖、活动安全和各地服务适用性。没有针对早产、特殊疾病和个体情况作判断。没有评分、诊断、药量或接种日期。

最值得实测的假设是照护人更换时，只读简报能否让下一位大人说清今天先做什么、哪件事已完成，并实际用手头条件玩一轮。建议以合成资料做一次当面交接，观察有无重复派活或错误理解临时安排。
