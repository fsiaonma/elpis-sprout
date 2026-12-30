// Each month offers a different play idea. Only the named reference ages are milestones.
export const infantLabels = {
  limbs: '会动动手脚',
  nearFace: '小手会靠近脸',
  face: '喜欢看人脸',
  headUp: '趴着时能短暂抬头',
  openHands: '会张开小手',
  smile: '会回应微笑',
  steadyHead: '抱着时头能保持稳定',
  grip: '能握住玩具',
  coo: '会咿呀发声',
  roll: '会自己翻身',
  reach: '会伸手够玩具',
  turns: '会轮流发声',
  leanSit: '坐着时能用手撑住',
}
type Skill = keyof typeof infantLabels | 'sit' | 'transfer' | 'nameResponse'
type Activity = [Skill, string, string]
type Stage = { source: string; node: number; move: Activity; hands: Activity; talk: Activity }
export const infancy: Stage[] = [
  {
    source: 'first',
    node: 1,
    move: [
      'limbs',
      '醒着时，看看小手小脚怎么动',
      '换尿布时停一停，轻声说“脚丫动啦”，看看宝宝自然伸展的样子。',
    ],
    hands: ['nearFace', '小手会靠近嘴边或脸旁', '宝宝安静时，看看小拳头会不会靠近脸，轻轻说“小手在这里”。'],
    talk: ['face', '喜欢看熟悉的脸', '抱稳宝宝，托好头颈，面对面说声“你好呀”。宝宝转开目光就歇一歇。'],
  },
  {
    source: 'twoMonths',
    node: 2,
    move: [
      'headUp',
      '俯卧时，试着短暂抬头',
      '只在宝宝清醒、大人全程看护的俯卧活动中，和宝宝平视，等宝宝自己抬头。睡觉时仰卧。',
    ],
    hands: [
      'openHands',
      '小拳头偶尔会松开',
      '宝宝醒着时，在旁慢慢张开自己的手，看看宝宝的手指有没有自然舒展。',
    ],
    talk: ['smile', '看到你的笑脸，可能也会笑', '面对宝宝笑一笑，轻声打招呼，停下来看看宝宝的表情。'],
  },
  {
    source: 'twoMonths',
    node: 2,
    move: ['limbs', '听你说话时，手脚怎么动', '宝宝醒着躺好时，轻声说“小脚丫”，看看手脚是伸开还是收回来。'],
    hands: ['openHands', '留意手指张开又合拢', '换衣服时，看小手什么时候松开，顺着动作说“小手打开啦”。'],
    talk: ['smile', '在熟悉的声音里找笑容', '宝宝看向你时，微笑着重复一句熟悉的话，等宝宝回应。'],
  },
  {
    source: 'fourMonths',
    node: 4,
    move: [
      'steadyHead',
      '抱着时，头部逐渐稳下来',
      '日常抱稳宝宝时留意头部是否更平稳，按需托好头颈，不松手测试。',
    ],
    hands: ['grip', '试着握住手里的玩具', '把适龄的大软玩具轻轻碰一碰宝宝的手心，看看小手会不会握住。'],
    talk: ['coo', '听听“啊”“咿”这样的声音', '宝宝出声时，学一声“啊”，停下来听听宝宝还想说什么。'],
  },
  {
    source: 'fourMonths',
    node: 4,
    move: [
      'steadyHead',
      '日常抱起时，观察头部稳定性',
      '抱好宝宝、支撑好头颈，和宝宝面对面说话，留意头的位置有没有变化。',
    ],
    hands: ['grip', '握着玩具，看一看小手', '宝宝握住适龄的大软玩具时，说说玩具的颜色，等宝宝自己松开。'],
    talk: ['coo', '用元音和家人打招呼', '早上见面时轻声说“啊”，给宝宝留点时间，听听有没有不同的声音。'],
  },
  {
    source: 'sixMonths',
    node: 6,
    move: [
      'roll',
      '从趴着翻到仰面',
      '清醒时在地垫上全程看护，给宝宝留出翻身空间，等宝宝自己动。睡觉时仰卧。',
    ],
    hands: ['reach', '主动伸手够喜欢的玩具', '把适龄的大软玩具放在伸手能碰到的位置，等宝宝自己去够。'],
    talk: ['turns', '你一声，我一声', '宝宝发声后，模仿他的声音，再停一停，听听宝宝会怎样接话。'],
  },
  {
    source: 'sixMonths',
    node: 6,
    move: [
      'leanSit',
      '坐着时，小手撑在身前',
      '宝宝能在支撑下坐着玩时，在身边护好，看看小手会不会撑住身体，不催独坐。',
    ],
    hands: ['reach', '看准想要的东西，伸手去拿', '把两件适龄的大软玩具放在面前，看看宝宝会先伸手够哪件。'],
    talk: [
      'turns',
      '轮流发声，试试不同语调',
      '宝宝咿呀时，用稍不同的语调回应。留一点安静的时间让宝宝接着说。',
    ],
  },
  {
    source: 'nine',
    node: 9,
    move: [
      'sit',
      '提前看看坐稳后怎样玩',
      '宝宝自己坐起时，在地垫旁护好，看看能否腾出手玩。不拉坐，不催独坐。',
    ],
    hands: [
      'transfer',
      '玩具从一只手换到另一只手',
      '宝宝手里有大软玩具时，从另一侧展示第二件，观察宝宝怎么腾出手。',
    ],
    talk: ['nameResponse', '听到小名，会不会看过来', '在宝宝身边轻声叫一次小名，等宝宝看向你时笑一笑。'],
  },
]
export const areas = ['move', 'hands', 'talk'] as const
export const infantKeys = (m: number, area: (typeof areas)[number]) =>
  Array.from(new Set(infancy.slice(0, m).map((stage) => stage[area][0])))
export function infantNote(stage: Stage, m: number) {
  return (
    (stage.node > m ? '提前了解 ' : '参考 ') +
    stage.node +
    ' 月龄的观察重点，宝宝可以按自己的节奏来。有疑问或已会的能力消失时，及时咨询儿保医生。'
  )
}
