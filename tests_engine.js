let quickTestList = new Array();

function qtEl(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined) n.textContent = text;
  return n;
}

function runQuickTest(mode) {
  const bank = window.EXAM_STATIC_BANK || new Array();
  const dyn = window.generateDynamicTasks ? window.generateDynamicTasks() : new Array();
  const fullPool = bank.concat(dyn);

  if (mode === 'part1') {
    quickTestList = fullPool.slice(0, 12);
  } else if (mode === 'part2') {
    quickTestList = fullPool.slice(12);
  } else {
    quickTestList = fullPool.slice().sort(function() { return Math.random() - 0.5; }).slice(0, 15);
  }

  const scoreEl = document.getElementById('quickTestScore');
  if (scoreEl) scoreEl.textContent = 'Не проверено';
  renderQuickTest();
}

function renderQuickTest() {
  const box = document.getElementById('quickTestBox');
  if (!box) return;
  box.innerHTML = '';

  quickTestList.forEach(function(q, idx) {
    const item = qtEl('div', 'quiz-item');

    const tag = qtEl('div', '', q.tag);
    tag.style.fontSize = '0.78rem';
    tag.style.fontWeight = '700';
    tag.style.color = 'var(--cobalt)';
    tag.style.marginBottom = '4px';
    item.appendChild(tag);

    item.appendChild(qtEl('div', 'quiz-q', (idx + 1) + '. ' + q.q));

    if (q.type === 'multi') {
      const wrap = qtEl('div');
      q.opts.forEach(function(o, i) {
        const lbl = qtEl('label', 'quiz-opt');
        lbl.id = 'qt-opt-' + idx + '-' + i;

        const cb = qtEl('input');
        cb.type = 'checkbox';
        cb.name = 'qt-' + idx;
        cb.value = i;

        lbl.appendChild(cb);
        lbl.appendChild(qtEl('span', '', (i + 1) + ') ' + o));
        wrap.appendChild(lbl);
      });
      item.appendChild(wrap);
    } else {
      const inp = qtEl('input');
      inp.type = 'text';
      inp.id = 'qt-inp-' + idx;
      inp.placeholder = 'Введите числовой ответ...';
      inp.className = 'exam-num-input';
      item.appendChild(inp);
    }

    const exp = qtEl('div', 'quiz-exp hidden', 'Разбор: ' + q.exp);
    exp.id = 'qt-exp-' + idx;
    item.appendChild(exp);

    box.appendChild(item);
  });
}

function checkQuickTest() {
  let ok = 0;
  quickTestList.forEach(function(q, idx) {
    if (q.type === 'multi') {
      const ans = q.ans.split(',').map(Number);
      const ch = Array.from(document.querySelectorAll('input[name="qt-' + idx + '"]:checked')).map(function(e) { return Number(e.value); });
      if (ch.length === ans.length && ans.every(function(v) { return ch.indexOf(v) !== -1; })) ok++;

      q.opts.forEach(function(_, i) {
        const lbl = document.getElementById('qt-opt-' + idx + '-' + i);
        lbl.classList.remove('is-right', 'is-wrong');
        if (ans.indexOf(i) !== -1) lbl.classList.add('is-right');
        else if (ch.indexOf(i) !== -1) lbl.classList.add('is-wrong');
      });
    } else {
      const inp = document.getElementById('qt-inp-' + idx);
      const u = inp.value.trim().replace(',', '.');
      const r = q.ansNum.replace(',', '.');
      if (u !== '' && Math.abs(Number(u) - Number(r)) < 0.05) {
        ok++;
        inp.style.borderColor = 'var(--emerald)';
        inp.style.backgroundColor = 'var(--emerald-soft)';
      } else {
        inp.style.borderColor = '#dc2626';
        inp.style.backgroundColor = '#fee2e2';
      }
    }
    document.getElementById('qt-exp-' + idx).classList.remove('hidden');
  });

  const scoreEl = document.getElementById('quickTestScore');
  if (scoreEl) scoreEl.textContent = 'Результат тренировки: ' + ok + ' из ' + quickTestList.length;
}

runQuickTest('random');