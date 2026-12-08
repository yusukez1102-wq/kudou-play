"use strict";
(() => {
  const EN = {
  "もう一度": "Play again",
  "本編 KUDOU（PLiCy で無料公開中）：": "Main game KUDOU (free on PLiCy): ",
  "得点": "Score",
  "足跡": "Tracks",
  "歩": "T",
  "KUDOU / 小さな探索": "KUDOU / MINI EXPLORATION",
  "歩獣の灯り道": "Trailglow",
  "探索記録 01": "TRAIL LOG 01",
  "三つの環境 ・ 3分間": "THREE AREAS · THREE MINUTES",
  "足跡をたどり、": "Follow the tracks,",
  "灯りをともす。": "light the beacons.",
  "歩獣が残した足跡を集めて、各エリアの灯台へ。灯りをともした後も、光のかけらで得点を伸ばせます。": "Collect the tracks in each area and find its beacon. Once it lights up, gather sparks for extra points.",
  "探索を始める": "Start exploring",
  "矢印キー / WASD ・ となりのマスをクリックまたはタップ": "Arrow keys / WASD · click or tap an adjacent tile",
  "エリア": "Area",
  "全体の残り": "Time left",
  "探索盤": "Trail board",
  "となりのマスを選ぶと移動": "Select an adjacent tile to move",
  "次へ 1:00": "Next area in 1:00",
  "足跡 0 / 3": "Tracks 0 / 3",
  "地図の記号": "Map symbols",
  "灯台": "Beacon",
  "光のかけら": "Spark",
  "方向ボタン": "Direction buttons",
  "上": "Up",
  "下": "Down",
  "左": "Left",
  "右": "Right",
  "探索記録 ・ 結果": "TRAIL LOG · RESULTS",
  "三分間の足跡": "Your trail in three minutes",
  "総得点": "Total score",
  "戦闘なしの小さな探索": "A short exploration without combat",
  "得点はこのプレイの中だけ": "Score is for this run only",
  "苔の小径": "Mossy Path",
  "水鏡の回廊": "Mirrorwater Hall",
  "巨木の根もと": "Giant Tree Roots",
  "このエリアの足跡がすべてそろいました。灯台を目指そう。": "All tracks found. Head for the beacon.",
  "足跡を見つけました。100点。": "Track found. 100 points.",
  "灯台に灯りをともしました。光のかけらが現れました。": "Beacon lit. Sparks have appeared.",
  "光のかけらを集めました。25点。": "Spark collected. 25 points.",
  "現在地": "You are here",
  "通れない地形": "Blocked tile",
  "点灯済みの灯台": "Lit beacon",
  "通路": "Path",
  "三つの灯台すべてに灯りがともりました。": "You lit all three beacons.",
  "まだ灯りを待つ灯台があります。もう一度、違う道を試してみましょう。": "Some beacons are still dark. Try a different path next time."
};

  let lang = /^ja/i.test(navigator.language || '') ? 'ja' : 'en';
  const staticNodes = [];
  const liveText = new Map(), liveLabel = new Map();
  const t = (ja, en = EN[ja] ?? ja) => lang === 'ja' ? ja : en;
  const walker = document.createTreeWalker(document.documentElement, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const n = walker.currentNode, src = n.nodeValue;
    const match = /^(\s*)(.*?)(\s*)$/s.exec(src), key = match?.[2];
    if (key && Object.hasOwn(EN, key)) staticNodes.push(() => {
      n.nodeValue = t(src, match[1] + EN[key] + match[3]);
    });
  }
  for (const el of document.querySelectorAll('[aria-label]')) {
    const ja = el.getAttribute('aria-label');
    if (Object.hasOwn(EN, ja)) staticNodes.push(() => el.setAttribute('aria-label', t(ja)));
  }
  const picker = document.createElement('div');
  picker.className = 'language-switch';
  picker.setAttribute('role', 'group');
  const buttons = new Map();
  const renderText = (n, values) => { const v = t(...values);if (n.textContent !== v) n.textContent = v; };
  const renderLabel = (n, values) => { const v = t(...values);if (n.getAttribute('aria-label') !== v) n.setAttribute('aria-label', v); };
  function apply() {
    document.documentElement.lang = lang;
    picker.setAttribute('aria-label', t('表示言語', 'Display language'));
    for (const fn of staticNodes) fn();
    for (const [node, values] of liveText) renderText(node, values);
    for (const [node, values] of liveLabel) renderLabel(node, values);
    for (const [code, b] of buttons) b.setAttribute('aria-pressed', String(code === lang));
  }
  for (const [code, label] of [['ja','日本語'],['en','English']]) {
    const b = document.createElement('button');
    b.type = 'button';b.lang = code;b.textContent = label;b.dataset.language = code;
    b.addEventListener('click', () => { lang = code;apply(); });
    // Space on a focused language control is not a gameplay grapple.
    let pickerSpace = false;
    b.addEventListener('keydown', e => {
      if (e.code === 'Space' && !e.repeat) { pickerSpace = true; e.stopPropagation(); }
    });
    b.addEventListener('keyup', e => {
      if (e.code === 'Space' && pickerSpace) { pickerSpace = false; e.stopPropagation(); }
    });
    b.addEventListener('blur', () => { pickerSpace = false; });
    picker.append(b);buttons.set(code, b);
  }
  document.querySelector('header').append(picker);
  apply();
  window.KudouLocale = Object.freeze({
    t,
    en: ja => EN[ja] ?? ja,
    text(node, ja, en = EN[ja] ?? ja) { const values = [ja, en];liveText.set(node, values);renderText(node, values); },
    label(node, ja, en) { const values = [ja, en];liveLabel.set(node, values);renderLabel(node, values); }
  });
})();
