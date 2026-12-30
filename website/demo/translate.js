import { en, english } from '../story'
import records from '../replay.json'
import guide from './guide.en.json'
import { warning } from '../../app/core/guide'

// Keys are the exact source copy, including the shared guide and source locators.
// The demo never calls a translation service or rewrites a user's note.
const copy = {
  '存在家庭电脑，使用云端 AI 前会先问你': '请用虚构资料，刷新即清空',
  '千问根据分龄资料设计了互动，具体玩法由模型生成。': '本页使用分龄参考和匹配的千问示例，不调用模型。',
  '还没保存。确认后，AI 会结合家庭记录，把建议显示在月龄指南里。':
    '确认后，月龄指南会显示根据体验记录匹配的示例计划。',
  '授权后才会发送给云端。': '仅在本页体验，不发送数据。',
  '仅监护人可见，保存在家庭电脑。本机千问可在以后定制时找回这条记录，云端计划不会读取这段细节。':
    '体验数据仅保留在当前页面，刷新即清空。',
  '同意本次 AI 整理': '模拟 AI 整理',
  '确认并生成 AI 计划': '确认并查看示例计划',
  同意并生成本次计划: '生成示例计划',
  同意并生成预览: '生成示例预览',
  'AI 建议已显示在月龄指南里': '示例计划已显示在月龄指南里',
  'AI 整理后确认': '模拟整理后确认',
  'AI 提取': '按规则整理',
}
const dict = {
  ...guide,
  [warning]:
    'Contact your pediatrician promptly for illness, unusual signs or loss of skills. For emergencies such as trouble breathing or altered consciousness, call local emergency services immediately.',
}
records.forEach((record, i) =>
  ['goal', 'action', 'observe', 'basis'].forEach((k, j) => (dict[record[k]] = english[i][j])),
)
const phrases = `
小芽|Sprout
宝宝几个月啦？|How old is your baby?
和小芽打招呼|Say hello to Sprout
支持 1～24 月龄，按生日自动更新。|Ages 1–24 months. Updates with the birth date.
选择已满月龄，查看 1～24 月龄指南。|Choose an age from 1 to 24 months.
更多月龄|All ages
收起|Show less
用生日自动更新|Use birth date
出生日期|Birth date
查看月龄指南|Open guide
返回选月龄|Choose age instead
小名与地区|Nickname and region
小名（选填）|Nickname (optional)
不用真实姓名|Use a fictional name
地区|Region
其他地区|Other region
体验示例|Try a sample profile
请用虚构资料，刷新即清空|Use fictional details. Reload to reset.
正在读取月龄计划…|Loading your plan…
个月| mo
月龄| mo
啦|!
手机共享|Phone access
添加宝宝|Add baby
家庭设置|Settings
家庭共享|Family sharing
在线体验没有连接家庭服务。请在本机运行小芽后，再邀请家人或连接手机。|This demo runs in one page. Run Sprout locally to invite family or connect phones.
查看本机运行方法|Run locally
示例宝宝|Sample baby
小满|Manman
宝宝|Baby
现在| is now
预览| preview
回顾| review
回本月确认|Return to confirm
回本月继续输入|Return to keep writing
今天学了什么新本领？|What did your baby learn today?
一岁啦，最近学会了什么？|One year old! What’s new?
宝宝最近学会了什么？|What’s new with your baby?
请先查看下方提醒|Read the alert below first
查看已确认的记录|View confirmed notes
新变化|New observation
试着给示例宝宝记一句…|Try “Manman clapped today”…
说说今天的小变化…|What happened today?
更新建议|Update
AI 建议|AI ideas
手动记录|Log manually
一键记|Quick log
记下|Log
已经记下|Logged
动手脚|Moves
手靠脸|Hand to face
看人脸|Looks at faces
抬头|Head lift
张手|Opens hands
回应笑|Smiles
头稳|Head steady
握玩具|Grasps
咿呀|Coos
翻身|Rolls
够玩具|Reaches
轮流发声|Takes turns
手撑坐|Propped sit
扶着走|Cruises
叫家人|Calls family
拍手|Claps
换手拿|Switches hands
叫名回应|Knows name
独立走|Walks
说新词|New words
走几步|Takes steps
连说两词|Two words
双手开盒|Opens box
叠积木|Stacks
听懂指令|Follows cues
伸手穿衣|Dresses
会动动手脚|Moves arms and legs
小手会靠近脸|Hands near face
喜欢看人脸|Looks at faces
趴着时能短暂抬头|Lifts head briefly
会张开小手|Opens hands
会回应微笑|Smiles back
抱着时头能保持稳定|Holds head steady
能握住玩具|Grasps a toy
会咿呀发声|Coos
会自己翻身|Rolls over
会伸手够玩具|Reaches for toys
会轮流发声|Takes turns with sounds
坐着时能用手撑住|Sits with hand support
能独坐|Sits alone
会换手拿玩具|Transfers toys
听到小名会看过来|Responds to name
会把玩具放进盒子|Puts toys in a box
会叠两块积木|Stacks two blocks
会说新的词|Says new words
会独立行走|Walks independently
会伸手穿袖子|Reaches through sleeves
会模仿做家务|Copies chores
能听懂一步指令|Follows one step
会跑|Runs
会踢球|Kicks a ball
会连说两个词|Combines two words
会用双手配合开盒|Opens a box
能独立走几步|Takes a few steps
会拍手|Claps
会叫家人|Calls a parent
爱翻抽屉|Explores drawers
抽屉装锁|Drawer locks
会扶站|Stands with support
会爬行|Crawls
家中已做防护|Home childproofed
会挥手再见|Waves goodbye
喜欢藏找|Likes peekaboo
分开时哭闹|Cries at separation
想自己吃饭|Tries self-feeding
家有绘本|Has picture books
已约周岁儿保|One-year visit booked
已做周岁儿保|One-year visit complete
夜里醒来|Wakes at night
吃饭积极性下降|Less interest in meals
正在长牙|Teething
健康或安全担忧|Health or safety concern
月龄指南|Monthly guide
成长计划|Growth plan
切换月龄|Change age
选择月龄|Choose age
上一个月|Previous month
下一个月|Next month
回本月|Today
本月|Now
对照|Compared with
可以留意这些新本领|Look for these new skills
部分参考相同，点开看这个月的玩法|Some guidance overlaps. Expand for play ideas.
月龄回顾|months in review
只显示当月留下的记录|Only notes from that month
暂时没有可核验的分龄参考，请咨询当地儿保。|No verified guidance is available. Ask your local clinic.
大动作|Movement
手部互动|Hand skills
语言沟通|Language
睡眠作息|Sleep
奶量饮食|Feeding
儿保疫苗|Checkups
互动与告别|Goodbyes
周岁前后看什么|Around one year
这个阶段看什么|What to look for
本月关注|This month
日常参考|Daily guide
家长怎么做|What you can do
相关提醒|Reminders
宝宝已会|Skills observed
家里已记录|Family notes
当月记录|Notes this month
目前已会|Already observed
还没有确认的记录|No confirmed notes yet
这个月没留下相关记录|No notes for this month
挥手再见|Wave
放进盒子|Put in box
扶站|Stand
扶走|Cruise
模仿发音|Copy sounds
在指南记下|Log in guide
更正|Edit
新关注|New
待确认|Review
可以试试|Try
分龄参考|Age guide
查看依据|Sources
查看分龄依据|Age references
本页使用分龄参考和匹配的千问示例，不调用模型。|Uses age guidance and matching saved Qwen examples. No live model.
动作和语言按阶段观察，宝宝可以有自己的节奏。|Use movement and language milestones as a guide. Every baby has their own pace.
正在预览其他月龄，回到本月可以记录新变化。|Previewing another month. Return to this month to add notes.
监护人|Guardian
刷新即清空|Reload resets
仅供照护参考|For guidance only
演示时用规则识别，确认后匹配示例计划。|Rules identify observations. Confirm to see a sample plan.
范围与选项|Details
清空输入|Clear
记下来|Save
只存原话|Save as note
核对后记录|Review first
本机识别|Detected
可存为私有笔记，仅监护人可见。|Save as a private guardian note.
模拟 AI 整理|Try AI demo
这样记，对吗？|Does this look right?
返回修改|Edit text
按规则整理|Rule-based
点下方内容可更正|Tap below to edit
确认并查看示例计划|Confirm and view sample plan
确认并更新计划|Confirm and update plan
确认后，月龄指南会显示根据体验记录匹配的示例计划。|Confirm to see a sample plan based on these notes.
今天先试试|Try today
预览重点|Preview focus
上次计划|Previous plan
千问示例|Qwen replay
分龄示例|Sample plan
留意|Watch for
今天怎么做|Try today
届时可以试试|Try then
下次留意|Watch next
为什么选这项|Why this idea?
记录|Logged
最早记录于|First noted
近一周有|Last week
天记录，| days logged,
天观察到| days observed
暂无相关家庭记录，按|No matching notes. Based on
月龄参考设计。| months.
仅分龄参考|Age guide only
示例计划已显示在月龄指南里|Sample plan added to the guide
已重新核对，本月建议和上次相同|Reviewed again. The plan is unchanged.
今天|Today
昨天|Yesterday
记住啦|Saved
已更新指南|Guide updated
撤销|Undo
已撤销这条记录|Note removed
已存为私有笔记|Private note saved
留了一条私有笔记|Private note
关闭|Close
为这个家定制计划|Make a family plan
整理新变化|Review this note
演示使用分龄参考和千问示例，不发送输入。|Uses age guidance and saved Qwen examples. Nothing is sent.
查看本次参考的资料|See what informs the plan
生成示例计划|Create sample plan
同意本次 AI 整理与定制|Review and customize
仅在本机整理|Use rules only
清除所有月龄的 AI 计划|Remove plans for all ages
月龄计划|Monthly plan
使用本页记录和分龄参考预览，不调用模型。|Preview with these notes and age guidance. No model calls.
预览单独保存，不修改本月计划或宝宝的月龄。不会发送草稿、历史原话、私有笔记或照护排班。|Preview separately without changing this month’s plan or age. No drafts, quotes, notes or schedules are sent.
生成示例预览|Create preview
只看分龄参考|Age guide only
小满是固定在 11 个月 23 天的虚构宝宝。添加宝宝可从空白记录开始。|Manman is a fictional baby aged 11 months and 23 days. Add a baby to start from scratch.
示例|Sample
宝宝资料|Baby profile
月龄方式|Age method
只填月龄|Age in months
按生日计算|Birth date
满月龄|Full months
支持 1～24 月龄。只填月龄需手动更新，按生日则每天打开时自动计算。|Ages 1–24 months. Update a manual age yourself or use a birth date for automatic updates.
所在地区|Region
创建空白计划|Create blank plan
保存设置|Save settings
创建后从空白记录开始，不带入示例。请由监护人填写。|Guardians can start a plan with no sample notes.
体验数据仅保留在当前页面，刷新即清空。|Data stays on this page until you reload.
家庭成员与设备|Family and devices
模型与数据使用|Model and data
显示记录与照护工具|Show care tools
请先处理输入框里的草稿|Finish your draft first
换班、陪玩和简报，仅在此浏览器显示|Handoffs, play and caregiver briefs
清空所有家庭资料|Clear family data
清空所有资料？|Clear all data?
将清空本页的体验记录。|This will clear your demo notes.
确认全部清空|Confirm reset
成长记录|Growth log
照护简报|Care brief
回到月龄计划|Back to plan
条| entries
小芽记得|Sprout remembers
来自|From
天的确认记录| days of notes
首次记录|First noted
近 7 天|Last 7 days
前 7 天|Previous 7 days
出现天数 / 有记录的天数。同一天按最后一次确认计，空白天不作推断。|Days observed / days logged. Only the last confirmation per day counts. Missing dates are excluded.
当前有效的记忆会随下方记录的更正和撤销一起更新。|Edit or remove notes below to update memory.
近期没有仍生效的观察|No recent active notes
模拟整理后确认|Confirmed in demo
撤销这条|Remove
为什么推荐|Why this suggestion?
交给谁来做|Assign to
暂不分工|Unassigned
明天再看|Tomorrow
已完成|Done
不适合我家|Hide this idea
参考来源|Sources
核验|checked
待专业复核|Pending professional review
专业已审|Reviewed
恢复|Restore
已收起|Hidden
项| items
已标为处理完|Marked done
已恢复待办|Restored
已更新提醒时间|Reminder updated
分工已更新|Assignment updated
已收起，不再推荐|Hidden
已恢复推荐|Restored
妈妈|Mom
爸爸|Dad
奶奶|Grandma (dad)
爷爷|Grandpa (dad)
外婆|Grandma (mom)
外公|Grandpa (mom)
阿姨|Auntie
家人|Family
小手|Hands
表达|Language
日常|Routine
家里|Home
补充变化|Add details
是|Yes
否|No
计划已更新|Plan updated
确认新变化|Confirm note
更正这条记录|Edit note
请核对后保存。未提及的项目沿用其他记录。|Review before saving. Other observations stay as recorded.
还没有匹配到具体项目，可以只留一句细节，或从下方选择。|No match found. Keep a note or select observations below.
让小芽记住一句细节（选填）|Add a private note (optional)
填入刚才的话|Use my text
日期与照护安排|Date and care
照护安排|Care schedule
（选填）| (optional)
记录日期|Date
谁来照护|Caregiver
未提及|Unspecified
仅限当天|This day only
当天可用分钟|Minutes available
已更正，指南已更新|Correction saved
已记下，指南已更新|Saved and updated
查看本月计划|View current plan
已重新核对，目前没有需要变动的提醒。|Reviewed. No reminders need to change.
暂未记录家庭变化|No family notes yet
新增|New
延续|Continues
调整|Updated
已解决|Resolved
根据最新记录与月龄，已移出当前计划。|Removed based on age and recent notes.
宝宝开始扶走，通用检查已换成沿途安全检查。|Now that cruising has started, check the route.
仅在本页体验，不发送数据。|Demo only. Nothing is sent.
下月|Next month
一起玩| play
分钟|min
看看怎么玩|How to play
的照护简报| care brief
把今天要做的事放在一页里|Today’s activities on one page
为下月留个准备|Prepare for next month
回看成长|Look back
提前看看|Look ahead
回到本月|Back to today
沿用已确认的观察和日常照护人。今天的临时换班和可用时间不会带入下月。|Confirmed observations and regular care carry over. Today’s temporary arrangements do not.
可以查看这个月龄的指南和当时确认的记录。|Review this month’s guide and notes.
这里只展示分龄指南，家庭计划会在临近时按新记录调整。|Preview the age guide. Later notes will shape the plan.
今天谁带|Who’s caring today?
今天谁带宝宝？|Who’s caring today?
只改今天，明天恢复日常安排。|Applies today. Your regular schedule resumes tomorrow.
能一起玩多久？|Time to play
保存今天的安排|Save for today
标准字|Regular type
大字|Large type
打印|Print
今天换班|Today’s handoff
日常安排|Routine
今天陪玩|Play today
建议 5 分钟|Try 5 minutes
换人带|Switch
还没有已办记录|No completed tasks yet
AI 交接提醒|Handoff idea
邀请家人|Invite family
原因与来源|Why and sources
接下来做什么|What’s next
优先咨询专业人员|Seek professional advice first
暂无可用建议，请查看计划或咨询当地儿保。|No ideas available. Check the plan or ask your clinic.
用示例更新计划|Use sample
核对一下|Review
记一件新变化|Add a note
试试示例|Try example
试记一件新变化…|Try a note…
写下宝宝的新变化…|Add an observation…
例如，今天会拍手了…|For example, clapped today…
这里只更新示例。|Only the example changes.
用 AI 整理|Review with AI
重新定制|Update
用 AI 定制计划|Try an AI plan
仅本机整理|Use rules only
还没有记录，先记下宝宝的新变化吧。|Add an observation to start your log.
这个月龄没有留下记录。|No notes at this age.
本机建议|Age guide
AI 定制|Sample plan
计划已更新|Plan updated
已重新核对家庭记录|Reviewed the family notes
陪玩已调整|Play updated
收起变化|Dismiss
查看照护简报|View care brief
上月记录|Last month
已处理|Done
已保存，指南已更新|Saved and updated
请至少选一项事实|Select an observation first
手动填写|Manual entry
离线整理|Offline
不记录|Remove
家人记录为否|Marked no
夜里没醒|No night waking
吃饭积极性未下降|No drop in appetite
进食积极性未下降|No drop in appetite
没有在长牙|Not teething
分开时没有哭闹|No separation tears
不翻抽屉|Does not open drawers
还没开始扶走|Not cruising yet
抽屉未上锁|Drawers unlocked
夜醒次数（选填）|Night wakings (optional)
如 2 或 2–3|e.g. 2 or 2–3
私有细节|Private notes
记下宝宝特别喜欢的事或家里的习惯|Favorite activities or family habits
请填写 1～24 月龄|Enter an age from 1 to 24 months
请选择出生日期|Choose a birth date
小名支持 8 个以内的汉字、字母或数字|Use up to 8 Chinese characters, letters or digits
请检查资料是否在 1～24 月龄内，最多添加 7 位宝宝。|Check age (1–24 months) and the limit of seven profiles.
重试|Retry
忽略错误|Dismiss
急救参考|Emergency reference
查看或更正记录|Review notes
请先查看本机提醒。|Review the alert first.
这句话有些不确定，请核对下面的项目，尤其是谁在带。没选的不会新增。|Please check these details, especially the caregiver. Only selected details will be added.
过往记录|Previous notes
请先核对健康或安全担忧|Review the health or safety concern first
沿宝宝爬过的路线检查地面|Check your baby’s crawling path
沿着宝宝活动的路线收好电线和散落的玩具，铺平地垫。|Clear loose toys and cords and flatten floor mats along the route.
你记录了宝宝开始爬行，检查范围跟着活动路线走。|You noted crawling. Follow the route as you check.
挥手又见面|Wave goodbye and hello
家人陪玩，最多 5 分钟。面对宝宝挥挥手，轻声说再见，再笑着打招呼。全程留在宝宝看得见的地方。 只玩一小轮，不催宝宝模仿。 宝宝转头或累了就停。|Play for up to five minutes. Wave goodbye, smile and say hello. Stay in view. Keep it brief and stop if your baby turns away or tires.
未指定照护人。先试 5 分钟。用熟悉的告别动作陪玩，无需道具。玩法按参考资料改编，时长由家庭决定。|No caregiver assigned. Try five minutes with familiar goodbye gestures. No props needed. Adapted from the sources. Choose the duration.
把下一口的节奏交给宝宝|Let your baby set the pace
全程在旁照看，宝宝想尝试时给予协助。留意张口、转头等信号，停下来等回应，不追着喂。|Supervise and help as needed. Look for an open mouth or turning away. Pause and follow your baby’s cues.
你记录了宝宝想自己吃饭，家里可以先统一怎样回应饥饱信号。|You noted interest in self-feeding. Agree on how to respond to hunger and fullness cues.
已撤销这次安排|Handoff removed
请填 1～60 之间的整数分钟|Use whole minutes from 1 to 60
已确认抽屉装锁，不再提醒。|Drawer locks confirmed. Reminder removed.
抽屉已锁，不再提醒|Drawer locks confirmed
周岁儿保已完成|One-year checkup complete
周岁儿保已预约|One-year checkup booked
居家防护已做好|Childproofing done
抽屉已装锁|Drawer locks fitted
`
for (const pair of phrases.trim().split('\n')) {
  const [key, value] = pair.split('|')
  dict[key] = value
}
function render(s) {
  const key = Object.hasOwn(copy, s) ? copy[s] : s
  if (!en.value) return key.replace('AI 整理后确认', '模拟整理后确认')
  if (Object.hasOwn(dict, key)) return dict[key]
  const play = key.match(/^(.+?)陪玩，最多 (\d+) 分钟。(.*?)(?: 只玩一小轮| 还有兴致的话)/)
  if (play) {
    const example =
      dict['家人陪玩，最多 5 分钟。' + play[3] + ' 只玩一小轮，不催宝宝模仿。 宝宝转头或累了就停。']
    if (example)
      return (
        render(play[1]) +
        ' · ' +
        example.replace('five minutes', play[2] + ' min') +
        (Number(play[2]) > 5 ? ' If still interested, take turns copying expressions.' : '')
      )
  }
  const why = key.match(/^(?:由(.+)照护|未指定照护人)。(?:今天有|先试) (\d+) 分钟。(.*?)玩法按参考资料改编/)
  if (why)
    return (
      (why[1] ? render(why[1]) : 'Unassigned') +
      ' · ' +
      why[2] +
      ' min. ' +
      (dict['未指定照护人。先试 5 分钟。' + why[3] + '玩法按参考资料改编，时长由家庭决定。'] || '').replace(
        /^No caregiver assigned. Try five minutes( with a picture book)?./,
        why[3].includes('绘本') ? 'Use a picture book.' : '',
      )
    )
  if (key.startsWith('今天由'))
    return render(key.slice(3, key.indexOf('带'))) + ' today. Regular schedule tomorrow.'
  if (/^(今天|日常|当天).+带$/.test(key))
    return (key.startsWith('日常') ? 'Usual' : 'Today') + ' · ' + render(key.slice(2, -1))
  if (/^(.*)带 · 换班$/.test(key)) return render(key.split('带')[0]) + ' · Switch'
  if (/^(.*)负责$/.test(key)) return render(key.slice(0, -2))
  if (/^夜醒 (.+) 次$/.test(key)) return 'Night wakings ' + key.slice(3, -2)
  if (/^\d+ 分钟$/.test(key)) return key.split(' ')[0] + ' min'
  const parts = key.split(/\s*·\s*|、/)
  if (parts.length > 1) return parts.map((x) => render(x.trim())).join(' · ')
  for (const prefix of ['在指南记下', '已经记下', '记下', '更正', '留意', '不记录']) {
    if (key.startsWith(prefix)) return (dict[prefix] || 'Remove') + ' ' + render(key.slice(prefix.length))
  }
  return key
    .replace(/^结合宝宝的记录，生成 (\d+) 月龄计划$/, 'Preview a plan for $1 months using your notes')
    .replace(/^(\d+) 月龄计划已生成，本月记录不变$/, 'Preview ready at $1 months. Current notes unchanged.')
    .replace(/^依据 (\d+) 月龄参考$/, 'Based on the $1-month guide')
    .replace(/^暂无相关家庭记录$/, 'No matching notes yet')
    .replace(/^根据 (\d+) 月 (\d+) 日 的记录$/, 'From your note on $1/$2')
    .replace(/^(\d+) 月 (\d+) 日$/, '$1/$2')
    .replace(/^(\d+) 月龄记录$/, 'Notes at $1 months')
    .replace(/^(\d+) 月龄看什么$/, 'At $1 months')
    .replace(/^(\d+) 月龄参考$/, '$1-month guide')
    .replace(/^(\d+) (?:个?月龄|个月)$/, '$1 mo')
    .replace(/^(\d+) 天$/, ' $1 days')
    .replace(/^(\d+) 天前$/, '$1 days ago')
    .replace(/^宝宝 (\d+)$/, 'Baby $1')
    .replace(/^(.*) 等 (\d+) 项$/, (_, x, n) => render(x) + ' (' + n + ' total)')
    .replace(/^(.*)，改为(是|否)$/, (_, x, v) => render(x) + ' ' + dict[v])
}
export function translate(value) {
  if (typeof value !== 'string' || !/[一-龥]/.test(value)) return value
  return value.replace(/\S[\s\S]*?(?=\s*$)/, (s) => render(s.replace(/\s+/g, ' ')))
}
