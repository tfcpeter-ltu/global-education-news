(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const { text: t, getPlan, plans } = window.BandLabPlanCatalog;
  const data = window.BandLabReviewData, engine = window.BandLabReviewEngine;
  const key = 'bandlab:review-v1';
  let saving = true;
  function read(k, fallback) { try { return JSON.parse(localStorage.getItem(k)) ?? fallback; } catch { return fallback; } }
  const saved = read(key, {});
  const state = { manual: typeof saved?.manual === 'string' ? saved.manual.slice(0, 2000) : '', words: saved?.words && typeof saved.words === 'object' && !Array.isArray(saved.words) ? saved.words : {}, done: saved?.done && typeof saved.done === 'object' && !Array.isArray(saved.done) ? saved.done : {}, startAt: Number.isFinite(saved?.startAt) && saved.startAt > 0 ? saved.startAt : Date.now() };
  let months = Number(new URLSearchParams(location.search).get('plan'));
  if (!getPlan(months)) months = 2;
  let topic = data.topics[0];
  function save() { try { localStorage.setItem(key, JSON.stringify(state)); saving = true; $('review-status').textContent = t('複習進度已存於此瀏覽器。', 'Review progress saved in this browser.'); } catch { saving = false; $('review-status').textContent = t('儲存失敗，請匯出複習摘要。', 'Save failed. Export your review summary.'); } }
  function node(tag, content, cls) { const el = document.createElement(tag); if (content !== undefined) el.textContent = content; if (cls) el.className = cls; return el; }
  function button(label, action) { const el = node('button', label); el.type = 'button'; el.addEventListener('click', action); return el; }
  function date(value) { return new Date(value).toLocaleDateString(window.BandLabPlanCatalog.english ? 'en-GB' : 'zh-TW', { timeZone: 'Asia/Taipei' }); }
  function topicName(value) { return t(value.zh, value.en); }
  function list() { return engine.priorities(read('weaknesses', []), state.manual); }
  $('review-tier').value = String(months);
  for (const item of data.topics) { const option = node('option', topicName(item)); option.value = item.id; $('review-topic').append(option); }
  $('manual-weakness').value = state.manual;
  const labels = {
    'review-title': ['複習，從真正需要的地方開始。', 'Focus your revision where it matters.'],
    'preview-label': ['目前是本機複習工具預覽', 'Local review tools — plan preview'],
    'preview-description': ['下方工具依本機規則整理弱點與單字；上方雲端 AI 使用學生會員帳號，只有按下產生時才呼叫。付費會員收款尚未啟用。草稿與單字進度仍只保留於此瀏覽器。', 'The tools below organise weaknesses and words using local rules. Cloud AI above uses your student account and runs only when you submit a review. Paid membership is not enabled. Drafts and vocabulary progress still stay in this browser.'],
    'priorities-heading': ['個人弱點與今日複習', 'Your weaknesses and review priorities'],
    'manual-label': ['補充想加強的地方（每行一項）', 'Add areas to improve (one per line)'],
    'build-review': ['重新整理複習清單', 'Update review priorities'],
    'vocab-heading': ['依主題整理重點單字', 'Key vocabulary by topic'],
    'vocab-description': ['顯示單字、搭配詞與原創例句。按「再複習」排到明天；按「已掌握」依間隔排入下次複習。尚未到期仍可自行複習。', 'Review words, collocations and original examples. Choose “Review again” for tomorrow or “Remembered” for spaced practice. You may also practise before the due date.'],
    'radar-heading': ['公開考題主題雷達', 'Public practice-topic radar'],
    'revision-heading': ['14 天考前總整理', '14-day revision plan'],
    'export-review': ['匯出個人複習摘要', 'Export your review summary'],
  };
  Object.entries(labels).forEach(([id, values]) => { $(id).textContent = t(...values); });
  function renderPriorities() {
    const root = $('priority-list'); root.replaceChildren();
    const items = list();
    $('weakness-note').textContent = items.length ? t('依出現次數與最近練習紀錄排序。這是複習建議，不是能力評分。', 'Sorted by frequency and recent practice. These are review suggestions, not ability scores.') : t('目前沒有個人錯題紀錄。完成練習或自行補充弱點後，才能產生個人清單。', 'No personal error records yet. Complete practice or add your own weaknesses to build a list.');
    for (const [i, item] of items.entries()) { const article = node('article', undefined, 'sentence'); article.append(node('b', `${i + 1}. ${item.module} · ${item.tag}`), node('p', t(`記錄 ${item.count} 次；先重看例子，再用自己的句子練一次。`, `${item.count} record(s). Review an example, then practise in your own words.`))); root.append(article); }
  }
  function renderWords() {
    const root = $('vocab-list'); root.replaceChildren();
    for (const [word, meaning, phrase, example] of topic.words) {
      const id = topic.id + ':' + word, progress = state.words[id];
      const article = node('article', undefined, 'review-word');
      article.append(node('h3', word), node('b', phrase), node('p', example));
      const definition = node('p', meaning); definition.translate = false; definition.hidden = true;
      const reveal = button(t('查看中文詞義', 'Show Chinese meaning'), () => { definition.hidden = !definition.hidden; reveal.textContent = definition.hidden ? t('查看中文詞義', 'Show Chinese meaning') : t('隱藏詞義', 'Hide meaning'); });
      const due = Number(progress?.dueAt);
      article.append(reveal, definition, node('p', Number.isFinite(due) ? t(`下次複習：${date(due)}${due <= Date.now() ? ' · 已到期' : ''}`, `Next review: ${date(due)}${due <= Date.now() ? ' · Due' : ''}`) : t('尚未複習 · 今天開始', 'Not reviewed · Start today'), 'muted'));
      const mark = mastered => { state.words[id] = engine.nextReview(progress, mastered, months); save(); renderWords(); };
      article.append(button(t('再複習', 'Review again'), () => mark(false)), button(t('已掌握', 'Remembered'), () => mark(true)));
      root.append(article);
    }
  }
  function renderRadar() {
    const root = $('radar-content'); root.replaceChildren();
    if (months < 3) { root.append(node('p', t('三個月方案加上公開考題主題整理、來源查核日期與原創延伸練習。可在上方切換預覽。', 'The three-month plan adds public practice topics, dated sources and original follow-up tasks. Switch plans above to preview.'))); return; }
    root.append(node('p', t(`來源查核：${data.checkedAt}。先提供公開資源的主題分類與本站原創練習；下方另收錄近期第三方考生回報摘要，逐則標示回報期間與來源更新日。回報未經官方核實，也不是熱門頻率排行或押題保證。`, `Sources checked: ${data.checkedAt}. General categories and original practice are followed by recent third-party learner-report summaries with report periods and source update dates. Reports are not officially verified and are not a popularity ranking or a prediction guarantee.`)));
    root.append(node('h3', topicName(topic)), node('p', topic.prompt), node('p', t('練習方式：列出兩個觀點，各選一個具體例子；再從上方單字挑兩個，檢查是否能自然用於回答。', 'Practice: outline two points with a concrete example for each. Choose two words above and check whether they fit your response naturally.')));
    const link = node('a', t('開始限時寫作 →', 'Start timed writing →')); link.href = 'studio.html'; root.append(link);
    for (const source of data.sources) { const p = node('p', undefined, 'review-source'); const a = node('a', source.name); a.href = source.url; a.target = '_blank'; a.rel = 'noopener noreferrer'; p.append(a, node('small', source.type === 'official' ? t(' · 官方練習', ' · Official practice') : t(' · 第三方教學', ' · Third-party teaching'))); root.append(p); }
    root.append(node('h3', t('本期近期回報選題', 'Recent learner-report selections')));
    for (const item of data.recentSignals || []) {
      const article = node('article', undefined, 'review-word');
      article.append(node('h4', t(item.zh, item.en)), node('p', `${item.module} · ${t('回報期間', 'Reported period')}: ${item.reportedPeriod} · ${t('來源更新', 'Source updated')}: ${item.sourceUpdatedAt}`), node('p', t(item.zhTask, item.enTask)));
      const source = node('a', item.source); source.href = item.url; source.target = '_blank'; source.rel = 'noopener noreferrer'; article.append(source);
      article.append(button(t('搭配此主題單字複習', 'Review vocabulary for this topic'), () => { topic = data.topics.find(x => x.id === item.topicId) || data.topics[0]; $('review-topic').value = topic.id; render(); $('vocabulary').scrollIntoView({ behavior: 'smooth' }); }));
      root.append(article);
    }
  }
  function revisionTasks() {
    const priorities = list();
    return Array.from({ length: 14 }, (_, i) => {
      const focus = priorities.length ? priorities[i % priorities.length].tag : topicName(topic);
      const activity = i % 7 === 6 ? t('回顧本週錯題與單字', 'Review this week’s mistakes and vocabulary') : i % 3 === 2 ? t('原創主題寫作／口說＋自查', 'Original topic writing / speaking and self-check') : t('弱點重練＋到期單字複習', 'Targeted practice and due vocabulary');
      return { id: `${topic.id}:${i}`, day: i + 1, date: date(state.startAt + i * 86400000), focus, activity };
    });
  }
  function renderRevision() {
    const root = $('revision-content'); root.replaceChildren();
    if (months < 3) { root.append(node('p', t('三個月方案提供 14 天考前安排及總整理匯出。', 'The three-month plan includes a 14-day revision plan and summary export.'))); $('export-review').hidden = true; return; }
    $('export-review').hidden = false;
    for (const task of revisionTasks()) { const card = node('label', undefined, 'review-word'); const done = document.createElement('input'); done.type = 'checkbox'; done.checked = state.done[task.id] === true; done.addEventListener('change', () => { state.done[task.id] = done.checked; save(); }); card.append(done, document.createTextNode(` Day ${task.day} · ${task.date} — ${task.focus} · ${task.activity}`)); root.append(card); }
  }
  function render() {
    const plan = getPlan(months);
    $('review-plan').textContent = t(`${plan.months} 個月 · ${plan.name} · 方案總價 NT$${plan.price.toLocaleString('zh-TW')}`, `${plan.months} month(s) · ${plan.name} · Total NT$${plan.price.toLocaleString('en-GB')}`);
    $('foundation-message').hidden = months > 1;
    $('foundation-message').textContent = t('一個月方案提供基礎練習。個人弱點自動彙整與主題單字間隔複習從兩個月方案開始；可切換上方選單預覽。', 'Foundation includes basic practice. Automatic weakness summaries and topic vocabulary with spaced review start with the two-month plan. Switch plans above to preview.');
    $('priorities').hidden = $('vocabulary').hidden = $('radar').hidden = $('revision').hidden = months === 1;
    renderPriorities(); renderWords(); renderRadar(); renderRevision();
  }
  document.querySelectorAll('[data-review-section]').forEach(link => link.addEventListener('click', event => { event.preventDefault(); document.getElementById(link.dataset.reviewSection)?.scrollIntoView({ behavior: 'smooth' }); }));
  $('review-tier').addEventListener('change', () => { const chosen = Number($('review-tier').value); if (getPlan(chosen)) { months = chosen; if (typeof history !== 'undefined') { const url = new URL(location.href); url.searchParams.set('plan', String(months)); history.replaceState(null, '', url); } render(); } });
  $('review-topic').addEventListener('change', () => { topic = data.topics.find(x => x.id === $('review-topic').value) || data.topics[0]; render(); });
  $('manual-weakness').addEventListener('input', () => { state.manual = $('manual-weakness').value; save(); });
  $('build-review').addEventListener('click', () => { const combined = list().map(x => x.tag.toLowerCase()).join(' '); const matched = data.topics.find(x => x.keywords.some(k => combined.includes(k))); if (matched) { topic = matched; $('review-topic').value = matched.id; } render(); save(); });
  $('export-review').addEventListener('click', () => {
    if (months !== 3) return;
    const summary = ['LTU IELTS AI Learning · ' + getPlan(months).name, t('本機複習摘要；非 AI 評分。', 'Local review summary; not an AI assessment.'), ...list().map(x => `${x.module}: ${x.tag} (${x.count})`), '', topicName(topic), ...topic.words.map(([word, meaning, phrase]) => `${word} — ${meaning} — ${phrase}`), '', ...revisionTasks().map(x => `${state.done[x.id] ? '[x]' : '[ ]'} Day ${x.day} (${x.date}) ${x.focus}: ${x.activity}`), '', 'Sources checked: ' + data.checkedAt, ...data.sources.map(x => x.url), ...(data.recentSignals || []).map(x => `${t(x.zh, x.en)} | ${x.reportedPeriod} | ${x.sourceUpdatedAt} | ${x.url}`)].join('\n');
    const url = URL.createObjectURL(new Blob([summary], { type: 'text/plain;charset=utf-8' })); const a = document.createElement('a'); a.href = url; a.download = 'LTU-IELTS-review-summary.txt'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
    if (!saving) $('review-status').textContent = t('已準備匯出；請確認下載成功。', 'Export prepared. Check that the file downloaded.');
  });
  render();
  // Query-string plans are previews. Paid membership comes only from the server.
  (async () => {
    let session; try { session = JSON.parse(localStorage.getItem('studyNavigatorMemberSession') || 'null'); } catch {}
    if (!session?.access_token) return;
    try {
      const response = await fetch('https://amaslsruxvgwpruykhmp.supabase.co/functions/v1/ielts-payment?action=access', { headers: { apikey: 'sb_publishable_pt7RTkDPNp9SN1coiDoPnQ_pOVVkHOV', Authorization: 'Bearer ' + session.access_token }, signal: AbortSignal.timeout(12000) });
      if (!response.ok) return;
      const result = await response.json();
      if (!result.access?.active || !getPlan(result.access.plan_months)) return;
      months = Number(result.access.plan_months);
      $('review-tier').value = String(months); $('review-tier').disabled = true; render();
      $('preview-label').textContent = t('已驗證的付費會員方案', 'Verified paid membership');
      $('preview-description').textContent = t('伺服器確認：' + months + ' 個月方案，有效至 ' + date(result.access.ends_at) + '。本機複習工具依此方案顯示；雲端 AI 另受免費額度及期限限制。', 'Your server-verified membership determines the tools shown. Cloud AI remains subject to the free credit allowance and deadline.');
    } catch {}
  })();
})();
