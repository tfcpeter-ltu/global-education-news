import { test } from "node:test";
import assert from "node:assert/strict";
import {
  aiRecipes,
  aiContext,
  newAiSession,
  promptFor,
  resultDrafts,
  validateAiSessions,
  CHATGPT_URL,
  type AiStudent,
} from "../lib/ai-application.ts";
import { newExperience } from "../lib/writing.ts";
function student(): AiStudent {
  const e = newExperience();
  e.title = "研究專題";
  e.evidence = "private://proof";
  e.followup = "私人追問";
  return {
    id: "S1",
    name: "真實姓名不帶出",
    major: "CS",
    applications: [{ id: "A1", university: "示範大學", program: "CS" }],
    experiences: [e],
    writingTasks: [],
  };
}
test("涵蓋背景、選校、全套及各文書任務", () =>
  assert.deepEqual(
    aiRecipes.map((r) => r.id),
    ["background", "schools", "suite", "ps", "essay", "cv", "portfolio", "motivation", "learning", "rl", "revise"],
  ));
test("預設不帶姓名與內部經歷，選取後仍排除私人追問與證據連結", () => {
  const s = student();
  const initial = aiContext(s, "A1");
  assert.ok(!initial.includes(s.name));
  assert.ok(!initial.includes("研究專題"));
  const selected = aiContext(s, "A1", [s.experiences![0].id]);
  assert.ok(selected.includes("研究專題"));
  assert.ok(!selected.includes("private://"));
  assert.ok(!selected.includes("私人追問"));
});
test("修改提示詞、原稿與背景會進入完整提示，網址不帶學生資料", () => {
  const a = newAiSession("ps", student(), "A1");
  a.instructions = "先問我三個問題";
  a.context = "我的背景";
  a.result = "現有稿件";
  const p = promptFor(a);
  for (const t of ["先問我三個問題", "我的背景", "現有稿件", "不得編造"])
    assert.ok(p.includes(t));
  assert.equal(CHATGPT_URL, "https://chatgpt.com/");
});
test("全套文書依標記拆分，策略保留原成果，不自動核准或提交", () => {
  const a = newAiSession("suite", student(), "A1");
  a.result =
    "<<<LTU:STRATEGY>>>\n策略\n<<<LTU:PS>>>\nPS正文\n<<<LTU:CV>>>\nCV正文\n<<<LTU:RL>>>\n推薦人素材\n<<<LTU:ESSAY>>>\nEssay正文";
  const tasks = resultDrafts(a);
  assert.equal(tasks.length, 4);
  for (const t of tasks) {
    assert.equal(t.applicationId, "A1");
    assert.equal(t.versions.length, 0);
    assert.equal(t.reviews.length, 0);
    assert.equal(t.submission, null);
  }
  assert.equal(tasks[0].draft, "PS正文");
});
test("沒有標記的全套回覆不盲目拆分；背景分析不轉成文書", () => {
  const a = newAiSession("suite", student(), "A1");
  a.result = "普通回覆";
  assert.equal(resultDrafts(a).length, 0);
  a.recipe = "background";
  assert.equal(resultDrafts(a).length, 0);
});
test("AI任務格式、申請歸屬與數量有驗證，舊資料相容", () => {
  const s = student();
  assert.equal(validateAiSessions(s), null);
  const a = newAiSession("cv", s, "A1");
  assert.equal(validateAiSessions({ ...s, aiSessions: [a] }), null);
  a.applicationId = "OTHER";
  assert.ok(validateAiSessions({ ...s, aiSessions: [a] }));
  assert.ok(validateAiSessions({ ...s, aiSessions: "bad" }));
});

test("寫作設定保存到提示詞，選取的文書限制實際拆分", () => {
  const a = newAiSession("suite", student(), "A1");
  a.settings = {
    degree: "大學本科",
    major: "CS",
    documents: ["PS"],
    length: 100,
    unit: "中文字元",
    language: "繁體中文",
    outlineOnly: true,
    essay: "官方題目",
    focus: "保留聲音",
    recommender: "",
    template: "精簡學術履歷",
  };
  a.result = "<<<LTU:PS>>>\nPS\n<<<LTU:CV>>>\n不應匯入的CV";
  assert.ok(promptFor(a).includes('"length": 100'));
  assert.ok(promptFor(a).includes('"outlineOnly": true'));
  assert.ok(promptFor(a).includes("官方題目"));
  assert.deepEqual(
    resultDrafts(a).map((t) => t.type),
    ["個人陳述"],
  );
  assert.equal(validateAiSessions({ ...student(), aiSessions: [a] }), null);
  const invalid = { ...a, settings: { ...a.settings, length: 999999 } };
  assert.ok(validateAiSessions({ ...student(), aiSessions: [invalid] }));
});

test("單篇提示不帶其他文書，匯入保留篇幅與計數方式", () => {
  const a = newAiSession("ps", student(), "A1");
  a.settings = {
    degree: "本科",
    major: "CS",
    documents: ["PS", "CV", "RL", "ESSAY"],
    length: 100,
    unit: "中文字元",
    language: "繁體中文",
    outlineOnly: false,
    essay: "",
    focus: "",
    recommender: "",
    template: "精簡學術履歷",
  };
  a.result = "虛構短稿";
  const p = promptFor(a);
  assert.ok(p.includes('"PS"'));
  assert.ok(!p.includes('"CV"'));
  const draft = resultDrafts(a)[0];
  assert.equal(draft.requirement.limit, 100);
  assert.equal(draft.requirement.unit, "字元");
});

test("作品集成果可回存為作品說明且保留申請歸屬", () => { const a = newAiSession("portfolio", student(), "A1"); a.result = "校園研究專題：我的角色是整理30份問卷，製作圖表並反思資料限制。"; assert.equal(validateAiSessions({ applications: [{id:"A1"}], aiSessions: [a] }), null); const drafts = resultDrafts(a); assert.equal(drafts.length,1); assert.equal(drafts[0].type,"作品說明"); assert.equal(drafts[0].applicationId,"A1"); assert.equal(drafts[0].draft,a.result); assert.ok(promptFor(a).includes("不虛構作品")); });

test("新文件可分別回存，七種全套文件保留正確分類與100字測試內容", () => {
 const a = newAiSession("suite", student(), "A1");
 a.settings={degree:"大學本科",major:"CS",documents:["PS","CV","RL","ESSAY","MOTIVATION","LEARNING","PORTFOLIO"],length:100,unit:"中文字元",language:"繁體中文",outlineOnly:false,essay:"官方題目待確認",focus:"",recommender:"",template:"精簡學術履歷",voiceSample:"我先把資料整理清楚。",englishLevel:"先用中文釐清內容",schoolFacts:"待查官方課程",evidenceNotes:"整理30份問卷"};
 a.coachingStage="draft";
 a.result=a.settings.documents.map(k=>"<<<LTU:"+k+">>>\n"+"虛構學生測試：我整理30份回覆並製作圖表，反思資料限制。").join("\n");
 const rows=resultDrafts(a);assert.equal(rows.length,7);assert.deepEqual(rows.map(x=>x.type),["個人陳述","簡歷 CV","推薦人素材","命題文書","動機信","學習歷程","作品說明"]);assert(rows.every(x=>x.draft.length<=100 && x.requirement.limit===100 && x.applicationId==="A1"));assert.equal(validateAiSessions({...student(),aiSessions:[a]}),null);
 for(const recipe of ["motivation","learning"] as const){const single=newAiSession(recipe,student(),"A1");single.result="虛構學生測試正文";assert.equal(resultDrafts(single).length,1);}
});
test("寫作階段控制追問或審閱，舊提示詞保留且錯誤階段被拒絕",()=>{
 const a=newAiSession("ps",student(),"A1");a.instructions="我的自訂要求，先用中文";assert(promptFor(a).includes("本輪只做資料盤點"));assert(promptFor(a).includes(a.instructions));a.coachingStage="review";assert(promptFor(a).includes("原稿空白時先請學生貼稿"));assert.ok(validateAiSessions({...student(),aiSessions:[{...a,coachingStage:"submit"}]}));
 delete a.coachingStage;assert.equal(validateAiSessions({...student(),aiSessions:[a]}),null);assert(promptFor(a).includes(a.instructions));
});
test("單篇動機信不要求其他文件，全套依選取套用對應教練",()=>{
 const a=newAiSession("motivation",student(),"A1");a.settings={degree:"本科",major:"CS",documents:["PS","CV"],length:100,unit:"中文字元",language:"繁體中文",outlineOnly:true,essay:"",focus:"",recommender:"",template:""};const p=promptFor(a);assert(p.includes('"MOTIVATION"'));assert(!p.includes('"documents": [\n    "PS"'));const suite={...a,recipe:"suite" as const,settings:{...a.settings,documents:["LEARNING" as const]}};const full=promptFor(suite);assert(full.includes("學習歷程／課程學習成果"));assert(!full.includes("求職ATS技巧"));
});
