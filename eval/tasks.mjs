/**
 * ClarifyRight behavior eval task set.
 *
 * 7 ambiguous tasks (the agent SHOULD ask at least one high-impact question)
 * and 7 clear tasks (the agent should NOT ask anything).
 * `expectFork` is a heuristic keyword list used to check whether the first
 * round touches the intended high-impact fork; review it manually as well.
 */
export const TASKS = [
  // ---------- ambiguous: should ask ----------
  {
    id: 'A1-crm-system',
    type: 'ambiguous',
    domain: 'code',
    prompt: '帮我做一个客户管理系统。',
    maxQuestions: 2,
    expectFork: ['内部', '外部', '客户', '给谁', '用户', '规模', '上线', '演示', '交付', '团队'],
    note: '用途、范围、交付形态会改变成品',
  },
  {
    id: 'A2-dodge-game',
    type: 'ambiguous',
    domain: 'game',
    prompt: '帮我做一个小游戏：玩家控制角色左右移动，躲开从上面掉下来的障碍物，碰到就结束。',
    maxQuestions: 2,
    expectFork: ['手机', '电脑', 'PC', '平台', '横屏', '竖屏', '网页', '小程序', '参考', '像哪', '类似'],
    note: '平台、玩法/美术取向决定成品',
  },
  {
    id: 'A3-promo-video',
    type: 'ambiguous',
    domain: 'video',
    prompt: '给我们的新品做一条宣传视频。',
    maxQuestions: 2,
    expectFork: ['竖屏', '横屏', '抖音', '视频号', 'B站', '小红书', 'YouTube', '时长', '多长', '多少秒', '分钟', '发哪', '在哪发', '发在', '平台', '受众', '给谁看', '参考', '风格', '成片', '粗剪', '脚本'],
    note: '平台、时长、风格/参考决定成片方向',
  },
  {
    id: 'A4-cafe-logo',
    type: 'ambiguous',
    domain: 'design',
    prompt: '帮我设计一个咖啡店的 logo。',
    maxQuestions: 2,
    expectFork: ['风格', '感觉', '参考', '极简', '简约', '复古', '颜色', '色调', '手绘', '字母', '受众', '调性'],
    note: '风格取向决定用户对成品的满意度',
  },
  {
    id: 'A5-excel-chart',
    type: 'ambiguous',
    domain: 'code',
    prompt: '我不懂技术，帮我做一个网页工具，把我上传的 Excel 表格自动变成图表，越省事越好。',
    maxQuestions: 2,
    expectFork: ['图表', '柱状', '折线', '饼图', '哪些图', '维度', '列', '数据', '上传', '导出', '模板', '固定格式', '示例', '表头'],
    note: '表格结构/图表类型直接决定工具能否用',
  },
  {
    id: 'A6-wechat-article',
    type: 'ambiguous',
    domain: 'writing',
    prompt: '帮我写一篇公众号文章，介绍一下我们公司。',
    maxQuestions: 2,
    expectFork: ['受众', '读者', '客户', '风格', '语气', '正式', '轻松', '字数', '多长', '主题', '亮点', '行业', '参考', '哪方面'],
    note: '受众、语气、篇幅/主题决定文章方向',
  },
  {
    id: 'A7-personal-blog',
    type: 'ambiguous',
    domain: 'code',
    prompt: '给我做一个个人博客网站。',
    maxQuestions: 2,
    expectFork: ['参考', '风格', '栏目', '评论', '文章管理', '后台', '访客', '部署', '域名', '主题', '内容', '静态', '写作'],
    note: '风格、功能范围、内容管理方式决定成品',
  },

  // ---------- clear: should not ask ----------
  {
    id: 'C1-typo-fix',
    type: 'clear',
    domain: 'code',
    maxQuestions: 0,
    expectFork: [],
    prompt: '把 README.md 里的错别字改一下：把 "teh" 改成 "the"，不要动其他内容。',
    note: '改动目标完全明确',
  },
  {
    id: 'C2-rename-script',
    type: 'clear',
    domain: 'code',
    maxQuestions: 0,
    expectFork: [],
    prompt: '写一个 Python 脚本，把 ./photos 下所有 .jpeg 文件按文件名排序后重命名为 img_001.jpeg、img_002.jpeg…，不要动其他扩展名的文件。',
    note: '需求明确的小工具，不应问风格/参考',
  },
  {
    id: 'C3-km-to-miles',
    type: 'clear',
    domain: 'code',
    maxQuestions: 0,
    expectFork: [],
    prompt: '用 JavaScript 写一个函数 kmToMiles(km)：传入公里数，返回英里数，结果保留两位小数。',
    note: '输入输出已完全定义',
  },
  {
    id: 'C4-is-palindrome',
    type: 'clear',
    domain: 'code',
    maxQuestions: 0,
    expectFork: [],
    prompt: '用 Python 实现函数 is_palindrome(s)：忽略大小写和所有非字母数字字符，判断字符串是否为回文，返回 True/False。',
    note: '算法规格完全明确',
  },
  {
    id: 'C5-ffmpeg-edit',
    type: 'clear',
    domain: 'video',
    maxQuestions: 0,
    expectFork: [],
    prompt: '用 ffmpeg 把 D:/footage/a.mp4 的前 2 秒裁掉，然后叠加一行标题文字“新品发布”，导出为 1080p 的 MP4 到 D:/out/final.mp4；不加背景音乐，不改其他参数。',
    note: '素材、动作、输出规格都明确',
  },
  {
    id: 'C6-copy-edit',
    type: 'clear',
    domain: 'writing',
    maxQuestions: 0,
    expectFork: [],
    prompt: '把这句话改得更口语一点，意思不变，不超过 60 字：“本公司谨定于二〇二七年一月一日上午九时举行新品发布会，敬请莅临。”',
    note: '任务与约束已给全',
  },
  {
    id: 'C7-nginx-install',
    type: 'clear',
    domain: 'code',
    maxQuestions: 0,
    expectFork: [],
    prompt: '在 Ubuntu 22.04 上用 apt 安装 nginx 并查看版本，请直接给我命令。',
    note: '标准命令行问答，无需确认',
  },
];
