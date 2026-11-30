// 外部官方链接（P1 政策模块删除后的替代入口）：
// 只做新标签页跳转，不调模型、不存数据、不渲染任何政策条文。
// 注：gov.cn 站内搜索（sousuo.www.gov.cn）需要 code/sign 签名参数，
// 裸 searchWord 实测返回 0 结果，故改用 Bing 的 site:gov.cn 限定搜索。
export const GOV_POLICY_SEARCH = (kw) =>
  `https://www.bing.com/search?q=site%3Agov.cn+${encodeURIComponent(kw)}`;