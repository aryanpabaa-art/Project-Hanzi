import moreExamples from './examples.json'
import recorded from './recordings.json'
import { Dictionary, Entry, entry, band, gloss } from './dictionary'
export const levels = [
  'Absolute beginner',
  'Foundation',
  'Everyday communication',
  'Building sentences',
  'Independent reading',
  'Detailed expression',
  'Fluent discussion',
  'Advanced reading',
  'Precise expression',
  'Context and nuance',
]
export type Lesson = {
  id: string
  level: number
  title: string
  body: string
  words: string[]
  cn: string
  en: string
  py: string
  q: string
  a: string[]
  set?: Entry[]
}
// Each choice set begins with its answer. Presentation order is randomized per attempt.
const syllabus: [number, string, string, string, string, string, string, string, string][] = [
  [
    0,
    'The four tones',
    'Mandarin uses pitch to distinguish words. Pinyin writes the sounds with Roman letters. Say ma four ways. Keep the first high and level, lift the second, dip low on the third and drop sharply on the fourth. An unmarked vowel is usually light and brief. Listen before repeating.',
    '妈 麻 马 骂 吗',
    '妈妈好吗？',
    'Is Mom well?',
    'Māma hǎo ma?',
    'Which syllable has a rising tone?',
    'má|mā|mǎ|mà',
  ],
  [
    0,
    'Initials and finals',
    'An initial starts a syllable and the final carries its vowel. In nǐ, n is the initial and i is the final. In hǎo, h meets ao. For b and p, hold a tissue near your lips. Chinese p produces a puff of air, b much less. Repeat the pair bā and pā.',
    '八 趴 你 好',
    '你好！',
    'Hello!',
    'Nǐ hǎo!',
    'What is the final in hǎo?',
    'ao|h|o|hao',
  ],
  [
    0,
    'Tones in conversation',
    'When two third tones meet, pronounce the first like a second tone. Write nǐ hǎo, say ní hǎo. Before a fourth tone, 不 bù becomes bú. 一 yī becomes yí before a fourth tone and yì before a first, second or third tone when counting things.',
    '你好 不 是 一 个',
    '不是。',
    'No, it isn’t.',
    'Bú shì.',
    'How does 不 sound in 不是?',
    'bú|bù|bǔ|bū',
  ],
  [
    0,
    'Meet the characters',
    'A character fits inside an imaginary square. Some look like pictures. 山 suggests peaks and 木 suggests a tree. Two trees side by side make 林, woods. Recognize each shape before trying to write it.',
    '山 木 林 人 口',
    '山上有树。',
    'There are trees on the mountain.',
    'Shān shang yǒu shù.',
    'Which combines two trees?',
    '林|口|山|木',
  ],
  [
    0,
    'Your first brush strokes',
    'Draw horizontal lines left to right and vertical lines top to bottom. Write from the top down, usually from left to right. In 十 draw the horizontal stroke first. Close the bottom of an enclosure last, as in 国. Practice 一, 二 and 十 in Handwriting.',
    '一 二 三 十 国',
    '一、二、三。',
    'One, two, three.',
    'Yī, èr, sān.',
    'Which stroke comes first in 十?',
    'Horizontal|Vertical|Dot',
  ],
  [
    0,
    'Radicals and meaning',
    'A radical is the part used to file a character in a dictionary. It can also hint at meaning. The water radical 水 often appears as 氵 on the left of a character. Look for it in 河 and 海.',
    '水 河 海 火 日 月',
    '我喝水。',
    'I drink water.',
    'Wǒ hē shuǐ.',
    'Which character has the water radical?',
    '河|火|日|月',
  ],
  [
    0,
    'Count to ten',
    'Say the numbers in order. From eleven to nineteen, put the ones after 十. For twenty, put 二 before 十. Use 零 for zero.',
    '零 一 二 三 四 五 六 七 八 九 十',
    '十二、二十。',
    'Twelve, twenty.',
    'Shí’èr, èrshí.',
    'How do you write thirteen?',
    '十三|三十|三|十二',
  ],
  [
    0,
    'Hello and goodbye',
    'Use 你好 to greet someone. Use 您好 when you want to sound more respectful. Add 吗 to a statement to make a yes or no question. 谢谢 means thanks. 再见 is goodbye.',
    '你好 您好 谢谢 再见 吗 好',
    '你好吗？',
    'How are you?',
    'Nǐ hǎo ma?',
    'Which expression ends a conversation?',
    '再见|你好|您好|吗',
  ],
  [
    1,
    'Introducing yourself',
    'Put the person first. Follow 我 with 叫 and your name. Use 什么 to ask what and 名字 for name. The question word stays where the answer goes.',
    '我 叫 什么 名字 你',
    '你叫什么名字？',
    'What is your name?',
    'Nǐ jiào shénme míngzi?',
    'Complete 我___小明。',
    '叫|吗|谁',
  ],
  [
    1,
    'Family and possession',
    'Put the owner before 的 and then the thing owned. With close family you can often leave 的 out. Add 们 to pronouns to make plurals.',
    '他 她 我们 的 爸爸 妈妈 哥哥 姐姐 家',
    '她是我的姐姐。',
    'She is my older sister.',
    'Tā shì wǒ de jiějie.',
    'Which word means we?',
    '我们|她|你|他',
  ],
  [
    1,
    'Dates and time',
    'Give the largest unit first. Year, month, day. Say the year one digit at a time. Use 点 for o’clock and 分 for minutes. Put the time before the verb.',
    '今天 明天 年 月 号 点 分 几',
    '你几点起床？',
    'What time do you get up?',
    'Nǐ jǐ diǎn qǐchuáng?',
    'Which means three o’clock?',
    '三点|三月|三年|三分',
  ],
  [
    1,
    'Who, where and what',
    'Subject, verb, object is a useful starting pattern. Replace the unknown information with 谁, 哪儿 or 什么. Questions with these words usually do not need 吗.',
    '谁 在 哪儿 学校 学生 老师 是',
    '谁是老师？',
    'Who is the teacher?',
    'Shéi shì lǎoshī?',
    'Ask about a place with…',
    '哪儿|谁|几岁|什么时间',
  ],
  [
    1,
    'Counting things',
    'Between a number and a noun use a measure word. 个 works for many things, 本 for books and 杯 for cups. Use 两 for two before most measure words.',
    '个 本 杯 两 书 茶 水',
    '我要两杯茶。',
    'I would like two cups of tea.',
    'Wǒ yào liǎng bēi chá.',
    'Complete 两___书。',
    '本|杯|只',
  ],
  [
    2,
    'Ordering a meal',
    'Start a request with 请 or say 我想要 to express what you would like. Add 一份 for one serving. Repeat the order at natural speed.',
    '想 要 饭 米饭 菜 鸡蛋 面条 水 茶 请',
    '请给我一碗面。',
    'Please give me a bowl of noodles.',
    'Qǐng gěi wǒ yì wǎn miàn.',
    'What does the customer order?',
    'Noodles|Tea|Rice|Eggs',
  ],
  [
    2,
    'Shopping and prices',
    'Ask how much with 多少钱. 块 is a conversational unit for yuan. 太 plus an adjective and 了 expresses a strong reaction.',
    '买 钱 多少 贵 便宜 块 元',
    '这个多少钱？',
    'How much is this?',
    'Zhège duōshao qián?',
    'What does 太贵了 mean?',
    'Too expensive|Very cheap|Too small',
  ],
  [
    2,
    'Getting around',
    'Use 坐 with a form of transport and 去 with the destination. In a sequence of actions, mention them in the order they happen.',
    '坐 地铁 车 机场 公共汽车 火车 去',
    '我坐地铁去机场。',
    'I take the subway to the airport.',
    'Wǒ zuò dìtiě qù jīchǎng.',
    'How am I travelling?',
    'By subway|By bus|On foot',
  ],
  [
    2,
    'Asking for directions',
    'Start politely with 请问. Use 往 before a direction and 走 for walk or go. To ask how to get somewhere, name the destination before 怎么走.',
    '左 右 前面 后面 走 怎么 路 请问',
    '请问，车站怎么走？',
    'Excuse me, how do I get to the station?',
    'Qǐngwèn, chēzhàn zěnme zǒu?',
    'Which direction is 往左走?',
    'Left|Right|Straight ahead',
  ],
  [
    2,
    'A day in your life',
    'Use 每天 before an action for something you do each day. Use 先 and 然后 to order two activities. Describe your own morning out loud.',
    '每天 早上 起床 吃 工作 睡觉 晚上',
    '我每天七点起床。',
    'I get up at seven every day.',
    'Wǒ měitiān qī diǎn qǐchuáng.',
    'How often is 每天?',
    'Every day|Every week|Every evening',
  ],
  [
    2,
    'How do you feel?',
    'An adjective can act as the predicate. 很 often connects the subject and the adjective without a strong sense of very. Use 不 for a negative.',
    '高兴 快乐 累 难过 今天 很 忙',
    '我今天很高兴。',
    'I am happy today.',
    'Wǒ jīntiān hěn gāoxìng.',
    'Which sentence means I am tired?',
    '我很累。|我很忙。|我很高兴。',
  ],
  [
    3,
    'Comparing two things',
    'Place 比 between two things and give the point of comparison last. For a neutral comparison omit 很. For a difference in quantity, put the amount at the end.',
    '比 更 高 以前 现在',
    '今天比昨天冷。',
    'Today is colder than yesterday.',
    'Jīntiān bǐ zuótiān lěng.',
    'Which day was warmer?',
    'Yesterday|Today|Both the same',
  ],
  [
    3,
    'Talking about experience',
    'Use 过 after a verb to describe a past experience. Use 没有 before the verb to deny it. Ask your partner where they have been.',
    '过 经历 旅行 以前 从来',
    '我去过北京。',
    'I have been to Beijing.',
    'Wǒ qùguo Běijīng.',
    'What does 过 mark here?',
    'Experience|A future plan|An obligation',
  ],
  [
    4,
    'Cause and effect',
    '因为 introduces the cause and 所以 leads to the outcome. Chinese allows both in one sentence. Listen once and summarize the result.',
    '因为 所以 结果 影响',
    '因为下雨，所以我们没去。',
    'We didn’t go because it rained.',
    'Yīnwèi xiàyǔ, suǒyǐ wǒmen méi qù.',
    'What happened?',
    'We stayed behind|We went anyway|It stopped raining',
  ],
  [
    4,
    'Changing an object',
    'Use 把 before a known object when the action does something specific to it. Include the result or destination after the verb.',
    '把 放 打开 关上 结果',
    '请把书放在桌子上。',
    'Please put the book on the table.',
    'Qǐng bǎ shū fàng zài zhuōzi shang.',
    'What is being moved?',
    'The book|The table|The chair',
  ],
  [
    5,
    'Even if and even though',
    '即使 introduces a hypothetical concession and 也 preserves the result. 虽然 commonly introduces an established fact followed by 但是.',
    '即使 虽然 但是 仍然 坚持',
    '即使下雨，我也会去。',
    'Even if it rains, I will go.',
    'Jíshǐ xiàyǔ, wǒ yě huì qù.',
    'Is rain certain?',
    'No, it is hypothetical|Yes, it is raining|It already stopped',
  ],
  [
    5,
    'A passive viewpoint',
    'Put the affected person or object first. 被 can introduce the agent before the verb. Look for the result complement.',
    '被 发现 拿走 解决',
    '我的自行车被人骑走了。',
    'Someone rode off on my bicycle.',
    'Wǒ de zìxíngchē bèi rén qí zǒu le.',
    'What did the speaker lose?',
    'A bicycle|A train ticket|A chance',
  ],
  [
    6,
    'Weighing alternatives',
    '与其 introduces a less attractive option. 不如 presents the option the speaker prefers. Listen for the change of direction.',
    '与其 不如 选择 考虑',
    '与其等待，不如行动。',
    'It is better to act than to wait.',
    'Yǔqí děngdài, bùrú xíngdòng.',
    'What does the speaker recommend?',
    'Acting|Waiting|Giving up',
  ],
  [
    6,
    'Reading between the lines',
    '未必 weakens a claim. The writer questions whether the conclusion follows. Try rewriting the sentence as a stronger assertion.',
    '未必 有效 措施 复杂',
    '复杂的方案未必更有效。',
    'A complex plan is not necessarily more effective.',
    'Fùzá de fāng’àn wèibì gèng yǒuxiào.',
    'What does the writer question?',
    'Complexity guarantees results|There is a plan|Plans can be complex',
  ],
  [
    7,
    'Idioms in context',
    '画蛇添足 literally describes drawing a snake and adding feet. Use it when an unnecessary addition spoils a good result. Identify the implied criticism.',
    '画蛇添足 蛇 多余 反而',
    '最后那句话反而画蛇添足。',
    'That last sentence only spoiled things by adding too much.',
    'Zuìhòu nà jù huà fǎn’ér huàshétiānzú.',
    'What edit would help?',
    'Remove the last line|Add more examples|Change the topic',
  ],
  [
    8,
    'Distinguishing conditions',
    '只有…才 marks a necessary condition. 只要…就 presents a sufficient one. Decide whether a condition guarantees the outcome or merely permits it.',
    '只有 只要 条件 充分 必要',
    '只有亲自尝试，才能体会其中的难处。',
    'Only by trying it yourself can you appreciate the difficulty involved.',
    'Zhǐyǒu qīnzì chángshì, cái néng tǐhuì qízhōng de nánchu.',
    'What is required?',
    'Firsthand experience|A guarantee|An explanation',
  ],
  [
    9,
    'Nuance in argument',
    'Read the sentence aloud. 固然 concedes a point before 但 shifts the emphasis. Summarize the argument in your own words, then name the value the speaker defends.',
    '固然 效率 公平 忽视',
    '效率固然重要，但公平也不容忽视。',
    'Efficiency is certainly important, but fairness must also be considered.',
    'Xiàolǜ gùrán zhòngyào, dàn gōngpíng yě bù róng hūshì.',
    'What is the author defending?',
    'Fairness alongside efficiency|Only efficiency|Removing all rules',
  ],
  [
    1,
    'At a first meeting',
    'Listen for 也, which means also. It normally comes after the subject and before the verb. Read both parts aloud, then answer as yourself.',
    '认识 也 学生 老师',
    '你也是学生吗？是，我也是学生。',
    'Are you a student too? Yes, I am a student too.',
    'Nǐ yě shì xuésheng ma? Shì, wǒ yě shì xuésheng.',
    'What do the speakers have in common?',
    'They are students|They are teachers|They work together',
  ],
  [
    2,
    'A change of plans',
    'Read the exchange and look for 吧. At the end of a proposal it makes the suggestion sound more collaborative. Try suggesting a different day.',
    '今天 明天 电影 一起 有空',
    '今天一起去看电影吧。今天我没空，明天怎么样？',
    'Let’s go see a movie today. I’m busy today. How about tomorrow?',
    'Jīntiān yìqǐ qù kàn diànyǐng ba. Jīntiān wǒ méi kòng, míngtiān zěnmeyàng?',
    'When does the second speaker want to go?',
    'Tomorrow|Today|Next week',
  ],
  [
    3,
    'Finding the right train',
    'Listen once for the destination. Then identify the correction. Here 得 is pronounced děi and expresses necessity.',
    '坐 到 换 地铁 车站',
    '这趟车到机场吗？不到，你得在下一站换车。',
    'Does this train go to the airport? No, you have to change at the next stop.',
    'Zhè tàng chē dào jīchǎng ma? Bú dào, nǐ děi zài xià yí zhàn huàn chē.',
    'What must the passenger do next?',
    'Change trains at the next stop|Stay on until the airport|Buy a ticket now',
  ],
  [
    4,
    'Reading a notice',
    'Find the former and new arrangements. 原定 introduces the original plan. The formal verb 改为 introduces its replacement. Rewrite the notice as a message to a friend.',
    '原定 会议 改为 地点 不变',
    '原定周五举行的会议改为下周一举行，地点不变。',
    'The meeting scheduled for Friday has been moved to next Monday. The location is unchanged.',
    'Yuándìng zhōuwǔ jǔxíng de huìyì gǎiwéi xià zhōuyī jǔxíng, dìdiǎn bú biàn.',
    'What has changed?',
    'The date only|The room only|Both the date and room',
  ],
  [
    5,
    'An indirect refusal',
    'A speaker can soften disagreement or a refusal with 恐怕. Read for intent, then offer an alternative time using 要不.',
    '恐怕 来不及 要不 提前',
    '今晚能把报告发给我吗？恐怕来不及了。要不明早给你？',
    'Can you send me the report tonight? I’m afraid I won’t have time. How about tomorrow morning?',
    'Jīnwǎn néng bǎ bàogào fā gěi wǒ ma? Kǒngpà láibují le. Yàobù míngzǎo gěi nǐ?',
    'How does the second speaker respond?',
    'Proposes a later time|Agrees to send it tonight|Cancels the report',
  ],
  [
    6,
    'Reporting a trade-off',
    'Read this short report. 尽管 acknowledges a drawback and 却 redirects attention to the benefit. Retell it first from a passenger’s point of view, then from the operator’s.',
    '尽管 路线 时间 缩短 增加',
    '尽管新路线增加了两站，乘客的平均通勤时间却缩短了。',
    'Although two stops were added to the new route, average commuting time fell.',
    'Jǐnguǎn xīn lùxiàn zēngjiā le liǎng zhàn, chéngkè de píngjūn tōngqín shíjiān què suōduǎn le.',
    'Which outcome surprised the writer?',
    'Commuting took less time|Two stops were removed|Fares increased',
  ],
  [
    7,
    'A dispute over wording',
    'Notice how 与其说…不如说 reinterprets a situation. Restate each speaker’s explanation, then decide which explanation the second speaker prefers.',
    '反对 方案 担心 成本',
    '他是反对这个方案吗？与其说他反对，不如说他担心成本。',
    'Is he against this proposal? I’d say he is worried about the cost more than opposed to it.',
    'Tā shì fǎnduì zhège fāng’àn ma? Yǔqí shuō tā fǎnduì, bùrú shuō tā dānxīn chéngběn.',
    'What is the second speaker emphasizing?',
    'Concern over cost|Complete opposition|Agreement on the price',
  ],
  [
    8,
    'Interpreting evidence',
    'Read for the distinction between a trend and its explanation. 尚不足以 marks a limit on what the evidence can establish. Summarize that limit in one sentence.',
    '数据 下降 证明 措施 见效',
    '数据虽呈下降趋势，却尚不足以证明这些措施已经见效。',
    'Although the figures show a downward trend, they do not yet prove that these measures have worked.',
    'Shùjù suī chéng xiàjiàng qūshì, què shàng bù zúyǐ zhèngmíng zhèxiē cuòshī yǐjīng jiànxiào.',
    'Which interpretation is justified?',
    'A decline is visible, but the cause is uncertain|The measures have failed|The figures are increasing',
  ],
  [
    9,
    'A qualified endorsement',
    'Identify the speaker’s position and the reservation. 值得肯定 expresses approval, while 至于 shifts to a separate issue. Explain how the stance would change if 仍有待 were omitted.',
    '方向 肯定 至于 实施 商榷',
    '改革的方向值得肯定。至于如何实施，仍有待商榷。',
    'The direction of the reform deserves support. How to implement it remains open to discussion.',
    'Gǎigé de fāngxiàng zhíde kěndìng. Zhìyú rúhé shíshī, réng yǒudài shāngquè.',
    'Which best captures the speaker’s position?',
    'Supports the direction but questions implementation|Rejects the reform completely|Endorses a specific implementation',
  ],
]
export const lessons: Lesson[] = syllabus.map(
  ([level, title, body, words, cn, en, py, q, choices], i) => ({
    id: 'l' + i,
    level,
    title,
    body,
    words: words.split(' '),
    cn,
    en,
    py,
    q,
    a: choices.split('|'),
  })
)
export type Example = { id: string; cn: string; py: string; en: string }
const sourced: Record<string, Example> = moreExamples
export const examples = (s: string): Example[] => {
  const exact = lessons.filter((l) => l.cn.includes(s) && l.words.includes(s))
  const extra = sourced[s] ? [sourced[s]] : []
  return [...exact, ...extra, ...lessons.filter((l) => l.cn.includes(s) && !exact.includes(l))]
}
export const tones = [
  'High and level',
  'Rising',
  'Low, then rising in isolation',
  'Falling',
  'Neutral and light',
]
export const groups = ['妈 麻 马 骂 吗', '衣 姨 椅 意', '书 熟 鼠 树', '诗 十 史 是']
export const anti = [
  '大 小',
  '好 坏',
  '上 下',
  '左 右',
  '前 后',
  '高 低',
  '远 近',
  '快 慢',
  '贵 便宜',
  '冷 热',
  '早 晚',
  '长 短',
  '开 关',
  '来 去',
  '有 没有',
]
export const similar = [
  '高兴 开心',
  '美丽 漂亮',
  '知道 了解',
  '常常 经常',
  '非常 很',
  '以前 过去',
  '喜欢 喜爱',
  '马上 立刻',
  '但是 可是',
  '帮助 帮忙',
]
export const hname = (n: number) => 'HSK ' + band(n) + ' · 2025'
export function content(db: Dictionary) {
  const hsk = db.all.filter((w) => w.h).sort((a, b) => (a.f || 1e6) - (b.f || 1e6))
  const decks: Record<string, Entry[]> = {}
  const essential = db.words(
    '你好 你 我 好 是 不 谢谢 再见 吗 他 她 我们 有 没有 这 那 谁 什么 叫 名字 人 一 二 三 四 五 六 七 八 九 十 零 个 两 的 在 很 也 都 和 去 来 说 听 看 吃 喝 水 茶 饭 书 学习 中文 中国 老师 学生 学校 朋友 家 爸爸 妈妈 爱 喜欢 想 要 能 会 可以 今天 明天 昨天 现在 年 月 天 点 分 几 多少 钱 哪里 哪儿 怎么 为什么 对不起 没关系 请 您 好吃 早上 晚上 大 小 多 少 冷 热 忙 高兴 漂亮 认识'
  )
  const common = Array.from(
    new Map([...essential, ...hsk.filter((w) => w.h < 4)].map((w) => [w.s, db.pick(w.s)!])).values()
  )
  decks['First 100 words'] = common.slice(0, 100)
  decks['Everyday Chinese'] = common.slice(0, 500)
  decks['Common characters'] = Array.from(
    new Map(
      db.all
        .filter((w) => w.s.length === 1 && w.f && db.meta[w.s])
        .sort((a, b) => a.f - b.f)
        .map((w) => [db.pick(w.s)!.s, db.pick(w.s)!])
    ).values()
  ).slice(0, 1000)
  decks['Pinyin & pronunciation'] = db.words(
    '八 趴 妈 发 大 他 你 拉 哥 科 喝 鸡 七 西 知 吃 诗 日 字 次 四 一 五 鱼 爱 北 早 走 安 本 忙 冷 东 月 云 女'
  )
  decks['Mandarin tones'] = db.words(groups.join(' '))
  decks['Native recordings'] = db.words(Object.keys(recorded).join(' '))
  decks['Basic strokes'] = [
    '一 héng Horizontal →',
    '丨 shù Vertical ↓',
    '丿 piě Left-falling ↙',
    '㇏ nà Right-falling ↘',
    '丶 diǎn Dot',
    '㇀ tí Rising ↗',
    '𠃌 héngzhégōu Horizontal, turn and hook',
    '亅 shùgōu Vertical hook',
  ].map((r, i) => {
    let [s, p, ...rest] = r.split(' ')
    return entry('stroke' + i, s, p, rest.join(' '))
  })
  decks['Kangxi radicals'] = Array.from({ length: 214 }, (_, i) => {
    const s = String.fromCodePoint(0x2f00 + i).normalize('NFKC'),
      m = db.meta[s],
      d = db.pick(s)
    return entry(
      'rad' + i,
      s,
      m?.[5]?.[0] || d?.p || '',
      i + 1 + ' · ' + (m?.[4] || d?.e || 'Kangxi radical'),
      'Kangxi'
    )
  })
  decks['Chinese grammar'] = lessons
    .slice(8)
    .map((l) => entry('gram' + l.id, l.cn, l.py, l.en, 'Lesson'))
  for (const [key, words] of Object.entries({
    'Measure words': '个 本 张 条 只 杯 件 辆 位 台 瓶 双 块 碗 份 次 家 些 种',
    'Numbers & math': '零 一 二 三 四 五 六 七 八 九 十 百 千 万 亿 加 减 乘 除 等于 数学 数字 一半',
    'Food & drinks':
      '米饭 面条 水 茶 咖啡 菜 苹果 饭 早饭 午饭 晚饭 鸡蛋 牛奶 牛肉 羊肉 鱼 水果 面包 果汁 好吃 好喝 餐厅 菜单 甜',
    'Travel & transport':
      '车 走 路 飞机 机场 公共汽车 火车 票 骑 地铁 出租车 自行车 车站 高铁 旅行 护照 行李 酒店 地图 左 右 方向',
    'Daily conversations':
      '你好 您好 谢谢 对不起 没关系 再见 请 请问 早上 晚安 不客气 怎么样 为什么 多少 当然 欢迎 明白 没问题',
  }))
    decks[key] = db.words(words)
  decks['Chinese idioms'] = db.all
    .filter((w) => w.s.length === 4 && w.e.includes('(idiom)'))
    .slice(0, 300)
  for (const key of ['verb', 'adjective'])
    decks['Common ' + key + 's'] = hsk.filter((w) => w.pos.split(', ').includes(key)).slice(0, 250)
  for (let n = 1; n <= 7; n++) decks[hname(n)] = hsk.filter((w) => w.h === n)
  const path: Lesson[] = []
  for (let level = 0; level <= 9; level++) {
    path.push(...lessons.filter((l) => l.level === level))
    if (level < 1) continue
    const list = decks[hname(Math.min(level, 7))]
    const slice =
      level < 7 ? list : list.slice([0, 1900, 3800][level - 7], [1900, 3800, 5600][level - 7])
    for (let i = 0; i < slice.length; i += 10) {
      const set = slice.slice(i, i + 10)
      path.push({
        id: 'v' + level + '-' + i,
        title: 'Vocabulary set ' + (i / 10 + 1),
        body: 'Recall each word in both directions. Listen, repeat and take the mastery check.',
        level,
        set,
        words: set.map((w) => w.s),
        cn: '',
        en: '',
        py: '',
        q: '',
        a: [],
      })
    }
  }
  for (const w of Object.values(decks).flat()) db.byId.set(w.id, w)
  return { path, decks }
}
