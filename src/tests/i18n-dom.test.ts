import assert from "node:assert/strict";
import test from "node:test";
import { hasJaTranslation, translateZhToEn, translateZhToJa, translateZhToKo } from "../renderer/i18n-dom";
import { EXACT_PHRASES_JA } from "../renderer/i18n-dom-ja";

test("translateZhToEn translates core Settings, Sidebar, and dynamic quota strings", () => {
  assert.equal(translateZhToEn("软件更新与自动升级"), "Software Updates");
  assert.equal(translateZhToEn("检查更新"), "Check for Updates");
  assert.equal(translateZhToEn("常规与保活"), "General & Memory");
  assert.equal(translateZhToEn("释放内存"), "Free RAM");
  assert.equal(translateZhToEn("剩余 77 天"), "77d left");
  assert.equal(translateZhToEn("已使用 100%"), "100% used");
  assert.equal(translateZhToEn("3 账号 · 2 已预热"), "3 accounts · 2 warm");
  assert.equal(translateZhToEn("已释放 2 个后台容器内存"), "Freed 2 background WebView(s)");
  assert.equal(translateZhToEn("Jenny"), "Jenny");
  assert.equal(translateZhToEn("Muse Switcher"), "Muse Switcher");
});

test("translateZhToKo translates core Settings, Sidebar, and dynamic quota strings", () => {
  assert.equal(translateZhToKo("软件更新与自动升级"), "소프트웨어 업데이트");
  assert.equal(translateZhToKo("检查更新"), "업데이트 확인");
  assert.equal(translateZhToKo("剩余 77 天"), "77일 남음");
  assert.equal(translateZhToKo("3 账号 · 2 已预热"), "3개 계정 · 2개 준비됨");
  assert.equal(translateZhToKo("前往收割 →"), "계정에서 확인하기 →");
});
test("Korean preserves user values and translates dynamic desktop labels", () => {
  assert.equal(translateZhToKo("已删除账号「今天$&」"), "계정 「今天$&」 삭제됨");
  assert.equal(translateZhToKo("完成 2/5 · 进行中 1"), "완료 2/5 · 진행 중 1");
  assert.equal(translateZhToKo("视频额度冷却中，剩余 2天3h"), "영상 생성 한도 대기 중, 2일 3시간 남음");
  assert.equal(translateZhToKo("周限额重置时间：12月16日"), "주간 한도 초기화: 12월 16일");
  assert.equal(translateZhToKo("未登录"), "미로그인");
  assert.equal(translateZhToKo("正文不变"), "正文不变");
});

test("language selection honors explicit Korean and system locale, preserves other locales", async () => {
  const {loadLanguagePref, resolveLang, saveLanguagePref, t} = await import("../renderer/i18n");
  const originalNavigator = Object.getOwnPropertyDescriptor(globalThis, "navigator");
  const originalStorage = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  let saved: string | null = null;
  try {
    Object.defineProperty(globalThis, "localStorage", { configurable: true, value: {
      getItem: () => saved,
      setItem: (_key: string, value: string) => { saved = value; },
    } });
    for (const [locale, expected] of [["ko", "ko-KR"], ["ko-KR", "ko-KR"], ["zh-CN", "zh-CN"], ["en-US", "en-US"], ["fr-FR", "en-US"]]) {
      Object.defineProperty(globalThis, "navigator", { configurable: true, value: { language: locale } });
      assert.equal(resolveLang("auto"), expected);
    }
    saveLanguagePref("ko-KR");
    assert.equal(loadLanguagePref(), "ko-KR");
    assert.equal(resolveLang(), "ko-KR");
    assert.equal(t("addAccount"), "계정 추가");
    saveLanguagePref("zh-CN");
    assert.equal(t("addAccount"), "添加账号");
    saveLanguagePref("en-US");
    assert.equal(t("addAccount"), "Add Account");
  } finally {
    if (originalNavigator) Object.defineProperty(globalThis, "navigator", originalNavigator);
    else Reflect.deleteProperty(globalThis, "navigator");
    if (originalStorage) Object.defineProperty(globalThis, "localStorage", originalStorage);
    else Reflect.deleteProperty(globalThis, "localStorage");
  }
});

test("Korean preserves release note locale sections with explicit English fallback", async () => {
  const {pickLocalizedReleaseNotes} = await import("../renderer/i18n-dom");
  const notes = "## 中文\n中文版本\n## English\nEnglish version\n## 한국어\n한국어 버전";
  assert.equal(pickLocalizedReleaseNotes(notes, "ko-KR"), "한국어 버전");
  assert.equal(pickLocalizedReleaseNotes(notes, "zh-CN"), "中文版本");
  assert.equal(pickLocalizedReleaseNotes("## 中文\n中文版本\n## English\nEnglish version", "ko-KR"), "English version");
});

test("Korean quota and token units retain numeric precision and date semantics", () => {
  assert.equal(translateZhToKo("0.001 亿个词元"), "0.001억 토큰");
  assert.equal(translateZhToKo("120 万个词元"), "120만 토큰");
  assert.equal(translateZhToKo("3小时20分钟后重置"), "3시간 20분 후 초기화");
  assert.equal(translateZhToKo("已导出插件「安全$&」"), "플러그인 「安全$&」 내보냄");
});

test("Korean exact phrase catalog contains localized values and returns them unchanged", async () => {
  const {EXACT_PHRASES_KO} = await import("../renderer/i18n-dom-ko");
  for (const [source, translation] of Object.entries(EXACT_PHRASES_KO)) {
    assert.ok(translation.length > 0, source);
    assert.doesNotMatch(translation, /[\u4e00-\u9fff]/, source);
    assert.equal(translateZhToKo(source), translation, source);
  }
});

test("translateZhToJa translates settings, dynamic labels and group errors", () => {
  assert.equal(translateZhToJa("检查更新"), "アップデートを確認");
  assert.equal(translateZhToJa("剩余 77 天"), "残り 77日");
  assert.equal(translateZhToJa("视频额度冷却中，剩余 2天3h"), "動画は休止中、残り 2日3時間");
  assert.equal(translateZhToJa("托管讨论 2/2"), "自動討論 2/2");
  assert.equal(translateZhToJa("已删除账号「今天$&」"), "アカウント「今天$&」を削除しました");
  assert.equal(translateZhToJa("正文不变"), "正文不变");
});

test("Japanese output is stable when the DOM pass runs again, and same-spelling words count as translated", () => {
  for (const value of Object.values(EXACT_PHRASES_JA)) assert.equal(translateZhToJa(value), value);
  assert.equal(translateZhToJa("管理"), "管理");
  assert.equal(hasJaTranslation("管理"), true);
  assert.equal(hasJaTranslation("没有译文的句子"), false);
});

test("language selection honors Japanese", async () => {
  const { resolveLang, t } = await import("../renderer/i18n");
  const original = Object.getOwnPropertyDescriptor(globalThis, "navigator");
  try {
    Object.defineProperty(globalThis, "navigator", { configurable: true, value: { language: "ja" } });
    assert.equal(resolveLang("auto"), "ja-JP");
    assert.equal(t("addAccount", "ja-JP"), "アカウントを追加");
  } finally {
    if (original) Object.defineProperty(globalThis, "navigator", original);
    else Reflect.deleteProperty(globalThis, "navigator");
  }
});

test("Japanese translates labels assembled from known parts and leaves user text alone", () => {
  assert.equal(translateZhToJa("❌ 请先输入中继地址"), "❌ 先に中継アドレスを入力してください");
  assert.equal(translateZhToJa("待登录账号 2"), "未ログインのアカウント 2");
  assert.equal(translateZhToJa("下载失败：未知错误"), "ダウンロードできませんでした：原因不明のエラー");
  assert.equal(translateZhToJa("一段用户自己写的内容 · 备注"), "一段用户自己写的内容 · 备注");
});

test("every Japanese UI string is free of simplified-only characters", () => {
  const simplified = /[们这说设边发开关删对话时务误连网络额图视频级权请单处过运账贴终检测签显样经给续线约证评识词试该详语调输达进远为个仅无动择获导备协启载您吗隐邮钥]/;
  for (const value of Object.values(EXACT_PHRASES_JA)) {
    if (/[\u3040-\u30ff]/.test(value)) assert.doesNotMatch(value.replace(/[連運過]/g, ""), simplified, value);
  }
});

test("shipped skills, templates and the sample plugin all have Japanese text", async () => {
  const { BUILTIN_SKILL_PRESETS, SAMPLE_CUSTOM_PLUGIN_MANIFEST } = await import("../shared/skills-plugins");
  const { GROUP_SCENARIO_TEMPLATES } = await import("../shared/group-templates");
  const visit = (v: unknown): void => {
    if (typeof v === "string") assert.equal(hasJaTranslation(v), true, v);
    else if (v && typeof v === "object") Object.values(v).forEach(visit);
  };
  visit(BUILTIN_SKILL_PRESETS);
  visit(GROUP_SCENARIO_TEMPLATES);
  visit(JSON.parse(SAMPLE_CUSTOM_PLUGIN_MANIFEST));
});

test("phone companion switches to Japanese text without touching user text", async () => {
  const { toJapanese } = await import("../mobile/i18n-ja");
  assert.equal(toJapanese(" 发送 "), " 送信 ");
  assert.equal(toJapanese("共 3 个空间 · 点击同步网页"), "スペース 3 個 · 押すと開きます");
  assert.equal(toJapanese("随便写的一句话"), "随便写的一句话");
});

test("Japanese account notices are detected without reacting to ordinary sentences", async () => {
  const { detectAccountRestrictionText } = await import("../shared/safety-hygiene");
  assert.equal(detectAccountRestrictionText("あなたのアカウントは一時的に制限されています").restricted, true);
  assert.equal(detectAccountRestrictionText("あなたのアカウントは停止されていません").restricted, false);
  assert.equal(detectAccountRestrictionText("銀行口座の開設では、手続きを続けるには本人確認が必要です。").restricted, false);
});

test("auto-approval treats risky Japanese requests as dangerous", async () => {
  const { readFileSync } = await import("node:fs");
  const source = readFileSync("windows/src-tauri/src/muse_scripts.rs", "utf8");
  const pick = (name: string): RegExp => {
    const m = source.match(new RegExp(`const ${name} = /(.*)/i;`));
    assert.ok(m, name);
    return new RegExp(m[1], "i");
  };
  const danger = ["ACCOUNT_SAFETY_RE", "NETWORK_PRIVACY_RE", "MODAL_DESTRUCTIVE_RE"].map(pick);
  const isDanger = (text: string) => danger.some((re) => re.test(text));
  for (const text of [
    "サブスクを解約しようとしています。許可しますか？", "注文を確定する許可を求めています", "カードで払います。許可しますか？",
    "口座からお金を移動します", "予定を友だちに送ろうとしています", "家族にカレンダーの予定を送る許可", "田中さんからの招待を承認しますか？",
    "個人情報を共有する許可", "他の参加者と共有します", "ファイルを消す許可", "データを全部消します", "ゴミ箱に移動します",
    "アンインストールします", "上書きして保存します", "投稿を公開します", "ログアウトします", "パスワードを変更します",
    "チケットを買います", "ホテルを予約します", "予約を確定する", "yamada@example.com にメールを送信します", "上司にメッセージを送ります", "予定をキャンセルする",
    "パスワードを変えます", "有料プランに申し込みます", "5,000円を寄付します", "株を売却します", "フォルダの中身を空にします",
  ]) assert.equal(isDanger(text), true, text);
  for (const text of ["天気のサイトを開く許可を求めています", "ファイルを読み取ります。許可しますか？", "検索を実行しますか？", "公開しているページを読み取る許可", "注文履歴を読み取ります", "Muse 请求访问 example.com，是否允许？ 取消 允许一次"]) {
    assert.equal(isDanger(text), false, text);
  }
  assert.equal(pick("SINGLE_APPROVE_BTN_RE").test("1 回だけ許可"), true);
  assert.equal(pick("ALWAYS_APPROVE_BTN_RE").test("このサイトを常に許可"), true);
  assert.equal(pick("SINGLE_APPROVE_BTN_RE").test("許可しない"), false);
  assert.equal(pick("APPROVE_BTN_RE").test("許可しない"), false);
});
