//! Tracks which UI language the renderer is showing so native surfaces (tray menu,
//! notifications, file dialogs, shipped presets, prompts sent to members) can match it.
use crate::models::MuseStoreFile;
use std::path::Path;
use std::sync::atomic::{AtomicBool, Ordering};

static JAPANESE: AtomicBool = AtomicBool::new(false);
const FILE_NAME: &str = "ui-language.txt";

pub fn ja() -> bool {
  JAPANESE.load(Ordering::Relaxed)
}

/// Picks the Japanese or the original text for the current UI language.
pub fn l(zh: &'static str, ja_text: &'static str) -> &'static str {
  if ja() { ja_text } else { zh }
}

/// `format!` with a Japanese variant; both literals take the same arguments.
macro_rules! lfmt {
  ($zh:literal, $ja:literal $(, $a:expr)* $(,)?) => {
    if $crate::ui_lang::ja() { format!($ja $(, $a)*) } else { format!($zh $(, $a)*) }
  };
}

pub fn load(base: &Path) {
  let lang = std::fs::read_to_string(base.join(FILE_NAME)).unwrap_or_default();
  JAPANESE.store(lang.trim() == "ja-JP", Ordering::Relaxed);
}

/// Remembers the language for the next launch. Returns true when Japanese was switched on or off.
pub fn set(base: &Path, lang: &str) -> bool {
  let next = lang == "ja-JP";
  if JAPANESE.swap(next, Ordering::Relaxed) == next {
    return false;
  }
  let _ = std::fs::write(base.join(FILE_NAME), if next { "ja-JP" } else { "other" });
  true
}

/// Shipped presets as (original, Japanese). Only text that is still identical to the shipped
/// version is swapped, so anything the user has edited is left alone.
const PRESETS: &[(&str, &str)] = &[
  ("总结要点", "要点をまとめる"),
  ("请将上述内容提炼为 3~5 条核心结论，并列出下一步行动项：", "上の内容を3〜5個の要点にまとめ、次にやることも挙げてください："),
  ("核查来源", "出どころを確認"),
  ("请逐条核查上述结论中的关键事实与数据来源，标出不确定项：", "上の内容に出てくる重要な事実と数字の出どころを1つずつ確認し、確かでないものには印を付けてください："),
  ("转成表格", "表にする"),
  ("请把上述信息整理为结构化 Markdown 对比表格，突出差异与结论：", "上の内容を Markdown の比較表に整理し、違いと結論がわかるようにしてください："),
  ("继续深入", "さらに詳しく"),
  ("请顺着当前思路继续展开细节，补充可执行方案与潜在风险：", "今の流れのまま、さらに詳しく掘り下げてください。すぐ実行できる案と、考えられるリスクも加えてください："),
  ("深度调研简报", "詳しい調査レポート"),
  ("先给结论，再按事实、数据来源、竞品对比、风险与建议分节输出。", "結論を先に書き、事実・出どころ・競合との比較・リスク・提案に分けてまとめます。"),
  ("调研分析", "調査・分析"),
  (
    "# 深度调研简报规范\n- 开篇先给出 3 句以内的核心结论。\n- 区分【已核实事实】与【合理推断】，关键结论标注来源或依据。\n- 至少列出 2 条反面观点或潜在风险。\n- 结尾附带可执行的下一步行动清单。",
    "# 詳しい調査レポートの書き方\n- 最初に、結論を3文以内で書く。\n- 【確認済みの事実】と【推測】を分け、重要な結論には出どころか根拠を付ける。\n- 反対の見方やリスクを2つ以上挙げる。\n- 最後に、次にやることの一覧を付ける。",
  ),
  ("严格代码评审", "厳しめのコードレビュー"),
  ("按 P0/P1/P2 优先级定位安全漏洞、并发竞态与边界缺陷并给出最小修复补丁。", "セキュリティの穴、同時実行の競合、境界値の不具合を P0/P1/P2 の優先度で洗い出し、最小限の修正案を示します。"),
  ("研发工程", "開発"),
  (
    "# 严格代码评审清单\n- 按 P0（阻断/安全）、P1（逻辑缺陷/性能）、P2（可维护性）分级。\n- 重点核查空值边界、并发锁、鉴权越权、错误吞没与资源泄漏。\n- 每条问题给出具体代码位置与最小可行修复方案。",
    "# 厳しめのコードレビューの観点\n- P0（動作停止・セキュリティ）、P1（ロジックの誤り・性能）、P2（保守のしやすさ）に分ける。\n- 空の値、境界値、同時実行時のロック、権限の確認漏れ、エラーの握りつぶし、リソースの解放漏れを重点的に見る。\n- 問題ごとに、コードの場所と最小限の直し方を示す。",
  ),
  ("精炼中文表达", "簡潔な日本語"),
  ("去除空话与客套，直击要点，优先使用短句与结构化列表。", "前置きや社交辞令を省き、短い文と箇条書きで要点だけを伝えます。"),
  ("写作排版", "文章・体裁"),
  (
    "# 精炼表达约束\n- 禁止开场寒暄和复述问题。\n- 优先用编号列表与 Markdown 表格表达复杂信息。\n- 若问题存在关键前提缺失，先给最优默认答案，再补充 1~2 个澄清问题。",
    "# 簡潔に書くための決まり\n- 日本語で答える。\n- 最初のあいさつや、質問の言い直しはしない。\n- 込み入った内容は、番号付きの箇条書きか Markdown の表で示す。\n- 大事な前提が足りないときは、まず最も妥当と思う答えを出し、そのあとで確認したいことを1〜2個だけ聞く。",
  ),
  ("Muse 自动授权确认守护", "Muse の許可を自動で押す"),
  ("监听 Muse 工具/网页操作授权弹窗，自动点击「单次允许」；遇到删除、支付、登出等高危操作自动跳过。", "Muse がツールやWeb操作の許可を求めたとき、「1回許可」を自動で押します。削除・支払い・ログアウトなどの危険な操作では押しません。"),
  ("页内 Skill 快捷指令 (/slash)", "スキルの呼び出し（/ で入力）"),
  ("在 Muse 对话框中输入 / 触发全局 Skill 与插件快捷指令补全，一键展开技能模板，并支持顶栏快捷注入。", "Muse の入力欄で / を打つと、スキルやプラグインの指示文が候補に出て、選ぶだけで入力できます。画面上部のバーからも入れられます。"),
  ("将当前内容提炼为 3-5 条核心结论", "内容を3〜5個の要点にまとめます"),
  ("请将以下内容提炼为 3~5 条核心结论，并列出待办事项：\n\n{{input}}", "次の内容を3〜5個の要点にまとめ、やることも挙げてください：\n\n{{input}}"),
  ("中英互译（信达雅）", "日本語⇔英語の翻訳"),
  ("自动识别语言并给出自然流畅的译文", "言語を自動で見分けて、自然な文に訳します"),
  ("请将以下内容自然流畅地翻译（中文翻英文，其他语言翻简体中文），保留术语准确性：\n\n{{input}}", "次の内容を自然な文に訳してください（日本語は英語に、ほかの言語は日本語に）。専門用語は正確に訳してください：\n\n{{input}}"),
  ("Muse 对话导出 Markdown", "Muse の会話を Markdown で書き出し"),
  ("一键提取当前 Muse 会话的完整消息记录，导出为结构化 Markdown 文件。", "開いている Muse の会話をまるごと取り出し、Markdown ファイルに保存します。"),
  ("Muse 页面布局与样式增强", "Muse の画面の見た目を調整"),
  ("向 Muse 页面安全注入自定义 CSS（如宽屏对话、紧凑排版、隐藏冗余横幅等）。", "Muse の画面に CSS を足して、会話の幅を広げる、行間を詰める、不要なバナーを隠すなどの調整をします。"),
  (
    "/* Muse 宽屏阅读增强 */\nmain [class*='max-w-'] { max-width: 1080px !important; }",
    "/* Muse の会話の幅を広げる */\nmain [class*='max-w-'] { max-width: 1080px !important; }",
  ),
  ("后台保活与额度自动巡检", "裏での接続維持と残量の自動確認"),
  ("定时检测已登录 Muse 账号的会话有效性与订阅/额外额度，支持后台预热秒切与可选同代理隔离。", "ログイン中の Muse アカウントの接続状態と、プラン・追加分の残量を定期的に確認します。裏で読み込んでおき、すぐ切り替えられるようにします。"),
];

fn swap(text: &mut String, to_ja: bool) -> bool {
  for (zh, ja_text) in PRESETS {
    let (from, to) = if to_ja { (*zh, *ja_text) } else { (*ja_text, *zh) };
    if text == from {
      *text = to.to_string();
      return true;
    }
  }
  false
}

fn is_shipped(text: &str) -> bool {
  PRESETS.iter().any(|(zh, ja_text)| text == *zh || text == *ja_text)
}

/// Converts untouched presets to the current language. Settings, on/off switches and ids never change.
pub fn localize_presets(store: &mut MuseStoreFile) -> bool {
  localize_presets_to(store, ja())
}

fn localize_presets_to(store: &mut MuseStoreFile, to: bool) -> bool {
  let mut changed = false;
  let mut fix = |s: &mut String| changed |= swap(s, to);
  for q in store.quick_prompts.iter_mut().filter(|q| q.id.starts_with("qp-") && is_shipped(&q.content)) {
    fix(&mut q.label);
    fix(&mut q.content);
  }
  for s in store.skills.iter_mut().filter(|s| s.id.starts_with("skill-") && is_shipped(&s.content)) {
    fix(&mut s.name);
    fix(&mut s.description);
    fix(&mut s.category);
    fix(&mut s.content);
  }
  for p in store.plugins.iter_mut().filter(|p| p.builtin) {
    fix(&mut p.name);
    fix(&mut p.description);
    if let Some(css) = p.custom_css.as_mut() {
      fix(css);
    }
    for c in p.slash_commands.iter_mut().flatten() {
      fix(&mut c.title);
      fix(&mut c.description);
      fix(&mut c.template);
    }
  }
  for s in store.group_chats.iter_mut().flat_map(|g| g.shared_skills.iter_mut()).filter(|s| is_shipped(&s.content)) {
    fix(&mut s.name);
    fix(&mut s.description);
    fix(&mut s.content);
  }
  changed
}

#[cfg(test)]
mod tests {
  use super::*;

  #[test]
  fn presets_round_trip_and_leave_user_edits_alone() {
    let mut store = crate::models::create_default_store();
    let before = serde_json::to_string(&store).unwrap();
    store.quick_prompts[1].content = "my own text".into();
    let edited = serde_json::to_string(&store).unwrap();
    assert_ne!(before, edited);
    assert!(localize_presets_to(&mut store, true));
    assert_eq!(store.quick_prompts[0].label, "要点をまとめる");
    assert_eq!(store.quick_prompts[1].content, "my own text");
    let known = |t: &str| PRESETS.iter().any(|(_, j)| *j == t);
    for s in &store.skills {
      for t in [&s.name, &s.description, &s.category, &s.content] {
        assert!(known(t), "no Japanese for: {t}");
      }
    }
    for p in &store.plugins {
      assert!(known(&p.name) && known(&p.description), "no Japanese for: {}", p.name);
      for c in p.slash_commands.iter().flatten() {
        assert!(known(&c.title) && known(&c.description) && known(&c.template), "no Japanese for /{}", c.command);
      }
    }
    assert!(!localize_presets_to(&mut store, true));
    assert!(localize_presets_to(&mut store, false));
    assert_eq!(serde_json::to_string(&store).unwrap(), edited);
  }
}
