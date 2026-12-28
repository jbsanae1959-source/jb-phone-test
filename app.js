(function () {
  // 専用URLの # の後ろに、受付口の番号と専用の文字列があります。画面の置き場所のサーバーには送られません
  const parts = location.hash.slice(1).split('.');
  const api = /^AKfycb[\w-]{20,120}$/.test(parts[0]) ? 'https://script.google.com/macros/s/' + parts[0] + '/exec' : '';
  const token = parts[1] || '';
  const app = document.getElementById('app');
  const yen = function (n) { return '¥' + n.toLocaleString('ja-JP'); };
  const el = function (tag, text, cls) {
    const e = document.createElement(tag);
    if (text) e.textContent = text;
    if (cls) e.className = cls;
    return e;
  };
  const message = function (text) { app.replaceChildren(el('section', text)); };

  function call(body) {
    // text/plain にすると、別の場所にあるApps Scriptへ事前確認なしで送れます
    return fetch(api, {
      method: 'POST', credentials: 'omit', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(Object.assign({ token: token }, body))
    }).then(function (r) { return r.json(); });
  }

  function show(c) {
    document.getElementById('who').textContent = c.name + '専用｜架空データ';
    const s1 = el('section');
    s1.append(el('h2', '1. ご契約内容（' + c.items.length + '件）'));
    c.items.forEach(function (i) {
      const d = el('div', '', 'item');
      d.append(el('strong', i.name), el('p', '月額 ' + yen(i.price) + (i.taxMode === 'in' ? '（税込）' : '（税抜）')), el('p', '開始日 ' + i.start + '　終了日 ' + (i.end || '指定なし')), el('small', i.note));
      s1.append(d);
    });
    s1.append(el('p', '税抜合計 ' + yen(c.totals.subtotal)), el('p', '消費税（10%） ' + yen(c.totals.tax)), el('p', '月額お支払額（税込）'), el('p', yen(c.totals.total), 'total'));

    const s2 = el('section');
    s2.append(el('h2', '2. お支払い方法を選ぶ'));
    [['paypal', 'PayPal（ペイパル）'], ['bank', '銀行振込']].forEach(function (m) {
      const l = el('label'), r = el('input');
      r.type = 'radio'; r.name = 'method'; r.value = m[0];
      l.append(r, ' ' + m[1]);
      s2.append(l);
    });
    const l = el('label', '', 'check'), box = el('input');
    box.type = 'checkbox'; box.id = 'confirmed';
    l.append(box, ' 契約内容とお支払い方法を確認しました');
    const b = el('button', '確認した内容を送る');
    b.disabled = true;
    const picked = function () { return document.querySelector('input[name=method]:checked'); };
    app.replaceChildren(s1, s2, l, b);
    app.onchange = function () { b.disabled = !(picked() && box.checked); };
    b.onclick = function () {
      b.disabled = true;
      call({ action: 'answer', method: picked().value, confirmed: box.checked }).then(function (r) {
        if (r.ok) message('確認完了！ ご回答ありがとうございます。');
        else if (r.error === 'already_answered') message('すでにご回答をいただいています。');
        else message('送信できませんでした。J&Bへご連絡ください。');
      }).catch(function () { message('通信できませんでした。画面を開き直して、ご回答の状況をご確認ください。'); });
    };
  }

  if (!api || !token) { message('このURLは使えません。J&Bへご連絡ください。'); return; }
  call({ action: 'get' }).then(function (r) {
    if (!r.ok) message('このURLは使えません。J&Bへご連絡ください。');
    else if (r.answered) message('すでにご回答をいただいています。');
    else show(r.contract);
  }).catch(function () { message('通信できませんでした。時間をおいて開き直してください。'); });
})();
