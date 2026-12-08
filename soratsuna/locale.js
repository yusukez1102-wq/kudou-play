"use strict";
(() => {
  const EN = {
  "もう一度": "Play again",
  "本編 KUDOU（PLiCy で無料公開中）：": "Main game KUDOU (free on PLiCy): ",
  "得点": "Score",
  "足跡": "Tracks",
  "空綱の渡り": "Skyline Swing",
  "KUDOU 小作品 03": "KUDOU MINI 03",
  "グラップルのプレイ画面": "Grappling playground",
  "振り子で渡る / 全18区間": "SWING ACROSS · 18 SECTIONS",
  "フックで浮島をつなぐ、3分ほどの空中アクション。": "Grapple between floating islands in a short, three-minute run.",
  "進む方向へ振れ、": "Swing forward. Release when you see ",
  "「今だ」": "“Release now”",
  "が出たらキーを離そう。": ".",
  "PC：スペースを押して掛け、離して飛ぶ。": "Keyboard: Hold Space to hook, release to fly.",
  "マウス・タッチ：下のボタンを長押しして離す。": "Mouse or touch: Hold the button below, then release.",
  "渡りを始める": "Start crossing",
  "航路記録": "FLIGHT LOG",
  "振り子の先で手を離す": "Release near the end of the swing",
  "押してフックを掛け、離して飛ぶ": "Hold to hook, release to fly",
  "押して掛ける": "Hold to hook",
  "薄明の谷": "Twilight Valley",
  "紫雲の列": "Violet Clouds",
  "残照の崖": "Afterglow Cliffs",
  "押し続けてフックを掛ける": "Keep holding to hook",
  "18の浮島を踏破": "All 18 islands crossed",
  "ここまでの記録": "Your flight log so far",
  "結果を記録しました": "Result recorded",
  "フック支点": "Hook anchor",
  "次の浮島": "Next island",
  "今だ：離す": "Release now",
  "押し続ける": "Keep holding",
  "着地を待つ": "Wait for landing",
  "落下：もう一度フックを掛けよう": "You fell. Hook again.",
  "着地へ": "Landing",
  "角度が外れました": "Release angle missed",
  "今だ：キー・ボタンを離す": "Release the key or button now",
  "振れを待ち、合図で離す": "Wait for the cue, then release"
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
