import fs from 'fs';
import { topics } from '../src/data/topics.js';

const templates = [
  { title: '校园教室环境监测与展示系统', desc: '使用温湿度传感器采集教室环境数据，通过Web页面展示实时数据和历史趋势，适合物联网入门。', innovations: ['传感器数据采集与上传', 'Web可视化展示', '阈值告警通知'], competitions: ['大创项目', '物联网大赛'], skills: ['Arduino', '传感器', 'Python', 'Web'], major: '物联网工程', fields: ['物联网IoT'] },
  { title: '学生成绩可视化分析工具', desc: '读取Excel成绩表，用图表展示班级成绩分布、排名变化和学科对比，帮助教师快速了解学情。', innovations: ['多维度成绩统计', '交互式图表展示', '成绩趋势对比分析'], competitions: ['软件杯', '大创项目'], skills: ['Python', '数据处理', '可视化'], major: '数据科学', fields: ['大数据'] },
  { title: '简易聊天机器人问答系统', desc: '基于规则匹配和关键词检索，实现校园常见问题自动回答，如校历、选课、食堂菜单查询。', innovations: ['关键词意图识别', 'FAQ知识库匹配', '多轮对话引导'], competitions: ['大创项目', '互联网+'], skills: ['Python', 'Web', '数据库'], major: '软件工程', fields: ['AI人工智能'] },
  { title: '校园失物招领小程序', desc: '开发微信小程序，支持失物信息发布、图片上传、关键词搜索和匹配通知，解决校园失物难题。', innovations: ['图文信息发布与检索', '失物匹配推荐', '消息通知推送'], competitions: ['互联网+', '大创项目'], skills: ['小程序', 'JavaScript', '数据库'], major: '软件工程', fields: ['大数据'] },
  { title: '基于RFID的图书借阅管理原型系统', desc: '使用RFID标签标识图书，通过读写器快速完成借还书操作，并用数据库记录借阅信息。', innovations: ['RFID批量识别', '借还书自动化', '逾期提醒功能'], competitions: ['物联网大赛', '大创项目'], skills: ['RFID', 'Python', '数据库'], major: '物联网工程', fields: ['物联网IoT'] },
  { title: '教室 occupancy 人数统计原型', desc: '通过红外传感器统计教室进出人数，实时显示教室占用情况，辅助学生找空闲自习室。', innovations: ['红外进出检测', '实时人数更新', '空教室地图展示'], competitions: ['物联网大赛', '大创项目'], skills: ['传感器', 'Arduino', 'Web'], major: '电子信息工程', fields: ['物联网IoT'] },
  { title: '课程表管理与提醒Web应用', desc: '开发课程表管理网页应用，支持手动录入课程、周课表视图、上课前提醒和考试日期标注。', innovations: ['周课表可视化', '课前推送提醒', '考试倒计时'], competitions: ['软件杯', '大创项目'], skills: ['HTML/CSS', 'JavaScript', '数据库'], major: '软件工程', fields: ['大数据'] },
  { title: '校园二手交易信息发布平台', desc: '搭建校园二手物品交易信息发布网站，支持图片上传、分类浏览、联系方式留档和搜索。', innovations: ['分类信息管理', '图片上传展示', '关键词搜索'], competitions: ['互联网+', '大创项目'], skills: ['Web开发', '数据库', 'JavaScript'], major: '软件工程', fields: ['大数据'] },
  { title: '简易气象数据采集与展示站', desc: '用温湿度、气压传感器搭建小型气象站，数据上传至云平台并展示实时曲线和日统计。', innovations: ['多传感器数据采集', '云平台数据上传', '实时曲线展示'], competitions: ['物联网大赛', '大创项目'], skills: ['Arduino', '传感器', '云平台'], major: '物联网工程', fields: ['物联网IoT'] },
  { title: '基于Excel的学生考勤统计工具', desc: '导入学生签到Excel数据，自动统计出勤率、缺勤名单和趋势图表，导出考勤报告。', innovations: ['考勤数据自动汇总', '出勤率可视化', '异常缺勤预警'], competitions: ['软件杯', '大创项目'], skills: ['Python', 'Excel', '数据处理'], major: '数据科学', fields: ['大数据'] },
  { title: '校园活动报名登记小程序', desc: '开发活动报名小程序，支持活动发布、名额限制、在线报名和签到码验证。', innovations: ['名额限制与防超报', '签到码核验', '报名数据导出'], competitions: ['互联网+', '大创项目'], skills: ['小程序', 'JavaScript', '数据库'], major: '软件工程', fields: ['大数据'] },
  { title: '简易LED点阵信息显示屏', desc: '使用LED点阵模块和Arduino制作可滚动文字显示屏，用于教室通知或实验室公告展示。', innovations: ['LED点阵驱动', '滚动文字显示', '串口信息更新'], competitions: ['物联网大赛', '大创项目'], skills: ['Arduino', 'C语言', '电子电路'], major: '电子信息工程', fields: ['物联网IoT'] },
  { title: '个人记账与预算管理Web应用', desc: '开发个人记账网页应用，支持收支录入、分类统计、月度预算设置和超支提醒。', innovations: ['收支分类管理', '预算超支预警', '月度报表生成'], competitions: ['软件杯', '大创项目'], skills: ['Web开发', 'JavaScript', '数据库'], major: '软件工程', fields: ['大数据'] },
  { title: '校园食堂菜单展示与评价小程序', desc: '展示每日食堂菜单，支持学生评价打分和菜品推荐，为食堂改进提供参考。', innovations: ['每日菜单更新', '评价打分系统', '菜品推荐排序'], competitions: ['互联网+', '大创项目'], skills: ['小程序', 'JavaScript', '数据库'], major: '软件工程', fields: ['大数据'] },
  { title: '基于超声波传感器的距离测量与报警器', desc: '使用超声波传感器测量距离，当低于安全距离时蜂鸣器报警，可用于倒车辅助或安全距离提醒。', innovations: ['超声波测距', '阈值报警', '实时距离显示'], competitions: ['物联网大赛', '大创项目'], skills: ['Arduino', '传感器', 'C语言'], major: '电子信息工程', fields: ['物联网IoT'] },
  { title: '课程笔记分享与讨论Web平台', desc: '搭建课程笔记分享网站，支持笔记上传、按课程分类、在线讨论和点赞收藏。', innovations: ['笔记分类管理', '在线讨论互动', '点赞收藏功能'], competitions: ['互联网+', '大创项目'], skills: ['Web开发', '数据库', 'JavaScript'], major: '软件工程', fields: ['大数据'] },
  { title: '简易邮件提醒定时任务脚本', desc: '编写Python脚本定时检查数据库中的待办事项，到截止日期前发送邮件提醒。', innovations: ['定时任务调度', '邮件自动发送', '待办到期提醒'], competitions: ['软件杯', '大创项目'], skills: ['Python', '定时任务', '邮件'], major: '数据科学', fields: ['大数据'] },
  { title: '校园停车位状态展示原型系统', desc: '通过地磁传感器检测停车位占用状态，在Web地图上实时展示空位位置和数量。', innovations: ['地磁车位检测', '实时状态更新', '空位地图展示'], competitions: ['物联网大赛', '大创项目'], skills: ['传感器', 'Arduino', 'Web'], major: '物联网工程', fields: ['物联网IoT'] },
  { title: '学生社团成员管理Web系统', desc: '开发社团成员管理网站，支持成员录入、活动记录、缴费管理和数据导出。', innovations: ['成员信息管理', '活动缴费记录', '数据统计导出'], competitions: ['软件杯', '大创项目'], skills: ['Web开发', '数据库', 'JavaScript'], major: '软件工程', fields: ['大数据'] },
  { title: '基于光敏传感器的智能路灯控制原型', desc: '根据环境光照强度自动开关LED路灯，并支持手动 override 和定时调节亮度。', innovations: ['光敏自动控制', '手动/自动切换', '亮度调节功能'], competitions: ['物联网大赛', '大创项目'], skills: ['Arduino', '传感器', 'C语言'], major: '电气工程及其自动化', fields: ['物联网IoT', '新能源'] },
  { title: '简易人脸考勤签到原型系统', desc: '使用开源人脸识别库完成签到打卡，记录考勤时间并与名单比对生成报表。', innovations: ['人脸检测与识别', '考勤记录生成', '异常签到标记'], competitions: ['互联网+', '大创项目'], skills: ['Python', 'OpenCV', '人脸识别'], major: '计算机科学与技术', fields: ['AI人工智能'] },
  { title: '校园地图导航与地点标注Web应用', desc: '基于开源地图API展示校园建筑分布，支持地点搜索、自定义标注和路线规划。', innovations: ['校园地图集成', '自定义标注管理', '路线规划功能'], competitions: ['互联网+', '大创项目'], skills: ['Web开发', '地图API', 'JavaScript'], major: '软件工程', fields: ['大数据'] },
  { title: '简易语音控制智能家居灯控原型', desc: '通过语音模块识别开关灯指令，控制继电器开关LED灯，实现简易语音智能家居体验。', innovations: ['语音指令识别', '继电器灯控', '串口通信控制'], competitions: ['物联网大赛', '大创项目'], skills: ['Arduino', '语音模块', 'C语言'], major: '物联网工程', fields: ['物联网IoT'] },
  { title: '学生问卷调查与统计可视化工具', desc: '开发问卷创建和填写Web应用，自动统计各选项人数和比例并生成图表报告。', innovations: ['问卷创建与分发', '自动统计汇总', '图表报告生成'], competitions: ['软件杯', '大创项目'], skills: ['Web开发', 'JavaScript', '可视化'], major: '数据科学', fields: ['大数据'] },
  { title: '基于温度传感器的电脑温度监控小工具', desc: '读取电脑CPU温度传感器数据，实时显示温度曲线并在过热时弹出告警通知。', innovations: ['CPU温度读取', '实时曲线展示', '过热告警通知'], competitions: ['软件杯', '大创项目'], skills: ['Python', '系统监控', '可视化'], major: '计算机科学与技术', fields: ['物联网IoT'] },
];

let nextId = Math.max(...topics.map(t => t.id)) + 1;
const entries = templates.map(t => {
  const entry = `  { id: ${nextId}, title: '${t.title}', description: '${t.desc}', innovations: ${JSON.stringify(t.innovations)}, competitions: ${JSON.stringify(t.competitions)}, difficulty: '入门级', skills: ${JSON.stringify(t.skills)}, major: '${t.major}', fields: ${JSON.stringify(t.fields)} },`;
  nextId++;
  return entry;
});

fs.writeFileSync('new_topics.txt', entries.join('\n') + '\n');
console.log('Generated', entries.length, '入门级 topics (id starting from', Math.max(...topics.map(t => t.id)) + 1, ')');