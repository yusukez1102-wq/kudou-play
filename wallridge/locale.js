"use strict";
(() => {
  const EN = {
  "もう一度": "Play again",
  "本編 KUDOU（PLiCy で無料公開中）：": "Main game KUDOU (free on PLiCy): ",
  "得点": "Score",
  "足跡": "Tracks",
  "壁継ぎの稜線": "Wallridge",
  "壁走り / 3:03": "Wall run / 3:03",
  "プレイ状況": "Run status",
  "区間": "Section",
  "残り": "Time left",
  "点数": "Score",
  "連続": "Streak",
  "壁走りのコース": "Wall-running course",
  "左右の壁と走者、切替目標を描画": "Left and right walls, runner and switch cues",
  "左右の操作は下のボタンで行えます。": "Use the buttons below to switch walls.",
  "架空の峡谷を登る / 1プレイ 3分03秒": "CLIMB A FANTASY CANYON · 3:03",
  "壁を蹴って、次の壁へ": "Kick off. Switch walls.",
  "光る合図が中央の白線に重なったら、表示された方向へ壁を渡る。遅れても次の合図から戻れます。": "When the glowing cue reaches the white line, switch to the wall it points to. If you miss, try the next cue.",
  "← / →・A / D / ボタンをクリック・タップ": "← / → · A / D · click or tap the buttons",
  "壁走りを始める": "Start the wall run",
  "RESULT / 3区間走破": "RESULTS / THREE SECTIONS",
  "稜線に到着": "You reached the ridge",
  "合図を待つ": "Wait for the cue",
  "壁を選ぶ": "Choose a wall",
  "←　左の壁": "← Left wall",
  "右の壁　→": "Right wall →",
  "風の谷": "Wind Valley",
  "青い壁": "Blue Walls",
  "星の稜線": "Star Ridge",
  "あと少し": "Almost there",
  "白い線まで合図を待つ": "Wait for the cue to reach the white line",
  "合図をもう少し待つ": "Wait a little longer",
  "ぴたり！": "Perfect!",
  "壁継ぎ成功": "Wall switched",
  "反対の壁。次の合図へ": "Wrong wall. Try the next cue.",
  "走破": "Run complete",
  "合図を通過。次から戻れます": "Missed a cue. Try the next one."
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
