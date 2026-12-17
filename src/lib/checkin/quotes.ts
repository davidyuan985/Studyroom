export type DailyQuote = {
  text: string;
  author: string;
};

export const DAILY_QUOTES: DailyQuote[] = [
  { text: "学而不思则罔，思而不学则殆。", author: "《论语》" },
  { text: "不积跬步，无以至千里；不积小流，无以成江海。", author: "荀子" },
  { text: "读书有三到：谓心到、眼到、口到。", author: "朱熹" },
  { text: "知之者不如好之者，好之者不如乐之者。", author: "《论语》" },
  { text: "问渠那得清如许？为有源头活水来。", author: "朱熹" },
  { text: "纸上得来终觉浅，绝知此事要躬行。", author: "陆游" },
  { text: "读书百遍，其义自见。", author: "《三国志》" },
  { text: "温故而知新，可以为师矣。", author: "《论语》" },
  { text: "宝剑锋从磨砺出，梅花香自苦寒来。", author: "《警世贤文》" },
  { text: "业精于勤，荒于嬉；行成于思，毁于随。", author: "韩愈" },
  { text: "黑发不知勤学早，白首方悔读书迟。", author: "颜真卿" },
  { text: "少壮不努力，老大徒伤悲。", author: "《长歌行》" },
  { text: "路漫漫其修远兮，吾将上下而求索。", author: "屈原" },
  { text: "博学之，审问之，慎思之，明辨之，笃行之。", author: "《礼记·中庸》" },
  { text: "非学无以广才，非志无以成学。", author: "诸葛亮" },
  { text: "读万卷书，行万里路。", author: "董其昌" },
  { text: "书山有路勤为径，学海无涯苦作舟。", author: "韩愈" },
  { text: "光景不待人，须臾发成丝。", author: "李白" },
  { text: "旧书不厌百回读，熟读深思子自知。", author: "苏轼" },
  { text: "盛年不重来，一日难再晨。及时当勉励，岁月不待人。", author: "陶渊明" },
];

/** 按日期稳定选取每日学习赠语：同一天始终返回同一条 */
export function getDailyQuote(dateString: string): DailyQuote {
  let hash = 2166136261;
  for (let index = 0; index < dateString.length; index += 1) {
    hash ^= dateString.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  const normalized = Math.abs(hash);
  return DAILY_QUOTES[normalized % DAILY_QUOTES.length];
}
