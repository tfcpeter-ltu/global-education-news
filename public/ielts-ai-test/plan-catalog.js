(function () {
  'use strict';
  const english = typeof location !== 'undefined' && location.pathname.startsWith('/en/');
  const text = (zh, en) => english ? en : zh;
  const common = [
    text('原創閱讀診斷與限時理解訓練', 'Original reading diagnosis and timed comprehension'),
    text('每日 10 組原創會話跟讀與錄音', 'Ten original conversation shadowing exercises and recording'),
    text('Writing／Speaking 練習與弱點筆記', 'Writing / Speaking practice and weakness notes'),
    text('寫作工作台、草稿與基本單字複習', 'Writing studio, drafts and basic vocabulary review'),
  ];
  const plans = [
    { months: 1, days: 30, price: 3500, name: text('基礎練習', 'Foundation'), features: [...common, text('30 天個人化課表', '30-day study plan')] },
    { months: 2, days: 60, price: 6000, name: text('進階複習', 'Review Plus'), features: [text('包含一個月方案的全部練習功能', 'All Foundation practice tools'), text('60 天個人化課表', '60-day study plan'), text('個人弱點自動彙整與複習優先序', 'Automatic weakness summary and review priorities'), text('主題重點單字、搭配詞與原創例句', 'Topic vocabulary, collocations and original examples'), text('1／3／7 天單字間隔複習', 'Vocabulary review after 1, 3 and 7 days')] },
    { months: 3, days: 90, price: 8000, name: text('考前衝刺', 'Exam Focus'), features: [text('包含兩個月方案的全部複習功能', 'All Review Plus tools'), text('90 天個人化課表', '90-day study plan'), text('公開考題主題雷達與來源查核日期', 'Public practice-topic radar with sources and check dates'), text('考題主題 × 重點單字整合練習', 'Practice topics matched with key vocabulary'), text('14 天考前複習安排與總整理匯出', '14-day revision plan and summary export'), text('延伸至 14／30 天的長期單字複習', 'Extended vocabulary review after 14 and 30 days')] },
  ];
  const getPlan = months => plans.find(plan => plan.months === Number(months));
  window.BandLabPlanCatalog = { plans, getPlan, text, english };
})();
