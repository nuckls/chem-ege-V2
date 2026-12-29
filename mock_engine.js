let mockPart1 = new Array();
let mockPart2 = new Array();
let mockPart2Scores = new Array();
let mockPart1Score = 0;

let mockSeconds = 0;
let mockTimerId = null;
let mockVariantNum = Number(localStorage.getItem('chem_mock_num') || '1');
let mockDiary = JSON.parse(localStorage.getItem('chem_mock_diary') || '[]');
let pendingDiaryEntry = null;

function mkEl(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined) node.textContent = text;
  return node;
}

function shuffleArr(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const t = a[i];
    a[i] = a[j];
    a[j] = t;
  }
  return a;
}

function fmtTime(s) {
  const h = Math.floor(s / 3600);
  const m = String(Math.floor((s % 3600) / 60)).padStart(2, '0');
  const sec = String(s % 60).padStart(2, '0');
  return (h > 0 ? h + ':' : '') + m + ':' + sec;
}

function startMockTimer() {
  if (mockTimerId) clearInterval(mockTimerId);
  mockSeconds = 0;
  const elT = document.getElementById('mockTimerDisplay');
  if (elT) elT.textContent = '⏱ 00:00';
  mockTimerId = setInterval(function() {
    mockSeconds++;
    if (elT) elT.textContent = '⏱ ' + fmtTime(mockSeconds);
  }, 1000);
}

function stopMockTimer() {
  if (mockTimerId) {
    clearInterval(mockTimerId);
    mockTimerId = null;
  }
}

function primaryToSecondary(pts) {
  if (pts <= 0) return 0;
  if (pts >= 56) return 100;
  return Math.min(100, Math.round((pts / 56) * 100));
}

function generateFullMockVariant() {
  const staticBank = window.EXAM_STATIC_BANK || new Array();
  const dynTasks = window.generateDynamicTasks ? window.generateDynamicTasks() : new Array();
  const p2Pool = window.MOCK_PART2_POOL || {};

  const p1Static = shuffleArr(staticBank).slice(0, 24).map(function(q, index) {
    const rightIdx = q.ans.split(',').map(Number);
    const paired = q.opts.map(function(txt, i) {
      return { txt: txt, ok: rightIdx.indexOf(i) !== -1 };
    });
    const sh = shuffleArr(paired);
    const newAns = new Array();
    sh.forEach(function(item, i) { if (item.ok) newAns.push(i); });

    return {
      num: index + 1,
      tag: 'Задание №' + (index + 1) + ' • Часть 1',
      type: 'multi',
      q: q.q,
      opts: sh.map(function(item) { return item.txt; }),
      ans: newAns.join(','),
      exp: q.exp,
      userChecked: new Array()
    };
  });

  const p1Dyn = dynTasks.map(function(q, idx) {
    return {
      num: 25 + idx,
      tag: 'Задание №' + (25 + idx) + ' • Расчёт (Часть 1)',
      type: 'input',
      q: q.q,
      ansNum: q.ansNum,
      exp: q.exp,
      userText: ''
    };
  });

  mockPart1 = p1Static.concat(p1Dyn);

  const keys = ['t29', 't30', 't31', 't32', 't33', 't34'];
  mockPart2 = new Array();
  keys.forEach(function(k) {
    const arr = p2Pool[k] || new Array();
    if (arr.length) {
      const pick = arr[Math.floor(Math.random() * arr.length)];
      mockPart2.push({
        num: pick.num,
        maxPts: pick.maxPts,
        tag: pick.tag,
        q: pick.q,
        sol: pick.sol.slice(),
        userText: '',
        userPts: 0
      });
    }
  });

  mockPart2Scores = mockPart2.map(function() { return 0; });
  mockPart1Score = 0;
  pendingDiaryEntry = null;

  const titleEl = document.getElementById('mockVariantTitle');
  if (titleEl) titleEl.textContent = 'Полный пробник ЕГЭ №' + mockVariantNum + ' (Задания №1–34)';

  const promptEl = document.getElementById('mockSavePrompt');
  if (promptEl) promptEl.classList.add('hidden');

  const finBtn = document.getElementById('finishMockBtn');
  if (finBtn) {
    finBtn.disabled = false;
    finBtn.classList.remove('hidden');
  }

  renderFullMock(false);
  startMockTimer();
}

function renderFullMock(reviewMode) {
  const box = document.getElementById('mockQuestionsBox');
  if (!box) return;
  box.innerHTML = '';

  if (reviewMode) {
    const banner = mkEl('div', 'trap-callout');
    banner.style.display = 'flex';
    banner.style.justifyContent = 'space-between';
    banner.style.alignItems = 'center';
    banner.style.flexWrap = 'wrap';
    banner.style.gap = '10px';

    const info = mkEl('span', '', 'Режим разбора сохранённого варианта: зелёным отмечены верные ответы, красным — ваши ошибки.');
    info.style.fontWeight = '700';

    const exitBtn = mkEl('button', 'btn-solid', '← Начать новый пробник');
    exitBtn.onclick = function() { generateFullMockVariant(); };

    banner.appendChild(info);
    banner.appendChild(exitBtn);
    box.appendChild(banner);
  }

  const hPart1 = mkEl('h3', '', reviewMode ? 'Часть 1 (Задания №1–28 • Разбор ответов)' : 'Часть 1 (Задания №1–28)');
  hPart1.style.margin = '14px 0';
  box.appendChild(hPart1);

  mockPart1.forEach(function(q, idx) {
    const card = mkEl('div', 'quiz-item');

    const tag = mkEl('div', '', q.tag);
    tag.style.fontSize = '0.78rem';
    tag.style.fontWeight = '700';
    tag.style.color = 'var(--cobalt)';
    tag.style.marginBottom = '4px';
    card.appendChild(tag);

    card.appendChild(mkEl('div', 'quiz-q', q.q));

    if (q.type === 'multi') {
      const wrap = mkEl('div');
      const correct = q.ans.split(',').map(Number);
      const savedChecked = q.userChecked || new Array();

      q.opts.forEach(function(o, i) {
        const lbl = mkEl('label', 'quiz-opt');
        lbl.id = 'mk1-opt-' + idx + '-' + i;

        const cb = mkEl('input');
        cb.type = 'checkbox';
        cb.name = 'mk1-' + idx;
        cb.value = i;

        if (reviewMode) {
          cb.disabled = true;
          if (savedChecked.indexOf(i) !== -1) cb.checked = true;
          if (correct.indexOf(i) !== -1) lbl.classList.add('is-right');
          else if (savedChecked.indexOf(i) !== -1) lbl.classList.add('is-wrong');
        }

        lbl.appendChild(cb);
        lbl.appendChild(mkEl('span', '', (i + 1) + ') ' + o));
        wrap.appendChild(lbl);
      });
      card.appendChild(wrap);
    } else {
      const inp = mkEl('input');
      inp.type = 'text';
      inp.id = 'mk1-inp-' + idx;
      inp.placeholder = 'Введите числовой ответ...';
      inp.className = 'exam-num-input';

      if (reviewMode) {
        inp.disabled = true;
        inp.value = q.userText || '';
        const u = (q.userText || '').trim().replace(',', '.');
        const r = q.ansNum.replace(',', '.');
        if (u !== '' && Math.abs(Number(u) - Number(r)) < 0.05) {
          inp.style.borderColor = 'var(--emerald)';
          inp.style.backgroundColor = 'var(--emerald-soft)';
        } else {
          inp.style.borderColor = '#dc2626';
          inp.style.backgroundColor = '#fee2e2';
        }
      }
      card.appendChild(inp);
    }

    const exp = mkEl('div', 'quiz-exp' + (reviewMode ? '' : ' hidden'));
    exp.id = 'mk1-exp-' + idx;
    exp.textContent = 'Правильный ответ и разбор: ' + q.exp;
    card.appendChild(exp);

    box.appendChild(card);
  });

  const hPart2 = mkEl('h3', '', reviewMode ? 'Часть 2 (Задания №29–34 • Ваши записи и эталон)' : 'Часть 2 (Задания №29–34 • Развёрнутый ответ)');
  hPart2.style.margin = '28px 0 14px';
  box.appendChild(hPart2);

  mockPart2.forEach(function(t, idx) {
    const card = mkEl('div', 'task-box');

    const tag = mkEl('div', '', t.tag);
    tag.style.fontSize = '0.8rem';
    tag.style.fontWeight = '700';
    tag.style.color = 'var(--emerald)';
    tag.style.marginBottom = '6px';
    card.appendChild(tag);

    const qt = mkEl('p', '', t.q);
    qt.style.fontWeight = '600';
    qt.style.marginBottom = '10px';
    card.appendChild(qt);

    const ta = mkEl('textarea');
    ta.id = 'mk2-ta-' + idx;
    ta.rows = 3;
    ta.placeholder = 'Запишите сюда ход решения или уравнения реакций...';
    ta.style.width = '100%';
    ta.style.padding = '10px';
    ta.style.borderRadius = '8px';
    ta.style.border = '1px solid var(--line-strong)';
    ta.style.fontFamily = 'inherit';
    ta.style.marginBottom = '10px';

    if (reviewMode) {
      ta.disabled = true;
      ta.value = t.userText || '(Ответ не был вписан)';
    }
    card.appendChild(ta);

    const solWrap = mkEl('div', 'task-sol' + (reviewMode ? '' : ' hidden'));
    solWrap.id = 'mk2-sol-' + idx;
    t.sol.forEach(function(line) {
      solWrap.appendChild(mkEl('p', '', line));
    });

    if (reviewMode) {
      const savedScoreNote = mkEl('div', '', 'Ваша самооценка за это задание: ' + (t.userPts || 0) + ' из ' + t.maxPts + ' б.');
      savedScoreNote.style.marginTop = '10px';
      savedScoreNote.style.fontWeight = '700';
      savedScoreNote.style.color = 'var(--cobalt)';
      solWrap.appendChild(savedScoreNote);
    } else {
      const gradeBar = mkEl('div');
      gradeBar.style.marginTop = '12px';
      gradeBar.style.paddingTop = '10px';
      gradeBar.style.borderTop = '1px solid var(--line)';
      gradeBar.style.display = 'flex';
      gradeBar.style.alignItems = 'center';
      gradeBar.style.gap = '6px';
      gradeBar.style.flexWrap = 'wrap';

      const gLabel = mkEl('span', '', 'Оцените свой ответ по критериям (макс. ' + t.maxPts + ' б.): ');
      gLabel.style.fontWeight = '700';
      gLabel.style.fontSize = '0.85rem';
      gradeBar.appendChild(gLabel);

      for (let pts = 0; pts <= t.maxPts; pts++) {
        const b = mkEl('button', 'btn-ghost mk2-pts-btn-' + idx, pts + ' б.');
        b.style.padding = '4px 10px';
        b.style.fontSize = '0.82rem';
        b.onclick = function() { setPart2Score(idx, pts, b); };
        gradeBar.appendChild(b);
      }
      solWrap.appendChild(gradeBar);
    }

    card.appendChild(solWrap);
    box.appendChild(card);
  });
}

function setPart2Score(taskIdx, pts, btnEl) {
  mockPart2Scores[taskIdx] = pts;
  mockPart2[taskIdx].userPts = pts;

  document.querySelectorAll('.mk2-pts-btn-' + taskIdx).forEach(function(b) {
    b.style.backgroundColor = '';
    b.style.color = '';
  });
  btnEl.style.backgroundColor = 'var(--emerald)';
  btnEl.style.color = '#fff';
updateMockSummary();
}
function finishFullMock() {
stopMockTimer();
let p1Pts = 0;
mockPart1.forEach(function(q, idx) {
if (q.type === 'multi') {
const ans = q.ans.split(',').map(Number);
const ch = Array.from(document.querySelectorAll('input[name="mk1-' + idx + '"]:checked')).map(function(e) { return Number(e.value); });
q.userChecked = ch;
if (ch.length === ans.length && ans.every(function(v) { return ch.indexOf(v) !== -1; })) {
p1Pts++;
}
q.opts.forEach(function(_, i) {
const lbl = document.getElementById('mk1-opt-' + idx + '-' + i);
lbl.classList.remove('is-right', 'is-wrong');
if (ans.indexOf(i) !== -1) lbl.classList.add('is-right');
else if (ch.indexOf(i) !== -1) lbl.classList.add('is-wrong');
});
} else {
const inp = document.getElementById('mk1-inp-' + idx);
q.userText = inp.value;
const u = inp.value.trim().replace(',', '.');
const r = q.ansNum.replace(',', '.');
if (u !== '' && Math.abs(Number(u) - Number(r)) < 0.05) {
p1Pts++;
inp.style.borderColor = 'var(--emerald)';
inp.style.backgroundColor = 'var(--emerald-soft)';
} else {
inp.style.borderColor = '#dc2626';
inp.style.backgroundColor = '#fee2e2';
}
}
document.getElementById('mk1-exp-' + idx).classList.remove('hidden');
});
mockPart2.forEach(function(t, idx) {
const ta = document.getElementById('mk2-ta-' + idx);
if (ta) t.userText = ta.value;
const sol = document.getElementById('mk2-sol-' + idx);
if (sol) sol.classList.remove('hidden');
});
mockPart1Score = Math.round((p1Pts / mockPart1.length) * 36);
const finBtn = document.getElementById('finishMockBtn');
if (finBtn) finBtn.disabled = true;
updateMockSummary();
const promptEl = document.getElementById('mockSavePrompt');
if (promptEl) {
promptEl.classList.remove('hidden');
promptEl.scrollIntoView({ behavior: 'smooth' });
}
}
function updateMockSummary() {
const p2Sum = mockPart2Scores.reduce(function(acc, v) { return acc + v; }, 0);
const totalPrimary = mockPart1Score + p2Sum;
const testScore100 = primaryToSecondary(totalPrimary);
const timeStr = fmtTime(mockSeconds);
pendingDiaryEntry = {
id: Date.now(),
variant: 'Пробник №' + mockVariantNum,
date: new Date().toLocaleDateString('ru-RU') + ' ' + new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }),
primary: totalPrimary + ' / 56',
score100: testScore100,
time: timeStr,
savedPart1: JSON.parse(JSON.stringify(mockPart1)),
savedPart2: JSON.parse(JSON.stringify(mockPart2))
};
const sumEl = document.getElementById('mockResultSummary');
if (sumEl) {
sumEl.textContent = 'Первичный балл: ' + totalPrimary + ' из 56 (Часть 1: ' + mockPart1Score + '/36, Часть 2: ' + p2Sum + '/20) • Итоговый балл ЕГЭ: ' + testScore100 + ' из 100 • Время: ' + timeStr;
}
}
function saveMockToDiary() {
  if (!pendingDiaryEntry) return;
  mockDiary.unshift(pendingDiaryEntry);
  localStorage.setItem('chem_mock_diary', JSON.stringify(mockDiary));

  mockVariantNum++;
  localStorage.setItem('chem_mock_num', String(mockVariantNum));
  pendingDiaryEntry = null;

  const promptEl = document.getElementById('mockSavePrompt');
  if (promptEl) promptEl.classList.add('hidden');
  renderMockDiary();
  if (typeof renderHomeDiaryWidget === 'function') renderHomeDiaryWidget();
  if (typeof syncProgressToCloud === 'function') syncProgressToCloud();
}
function skipMockSave() {
mockVariantNum++;
localStorage.setItem('chem_mock_num', String(mockVariantNum));
pendingDiaryEntry = null;
const promptEl = document.getElementById('mockSavePrompt');
if (promptEl) promptEl.classList.add('hidden');
}
function reviewMockFromDiary(id) {
const entry = mockDiary.find(function(item) { return item.id === id; });
if (!entry || !entry.savedPart1) return;
stopMockTimer();
mockPart1 = entry.savedPart1;
mockPart2 = entry.savedPart2 || new Array();
const titleEl = document.getElementById('mockVariantTitle');
if (titleEl) {
titleEl.textContent = 'Разбор: ' + entry.variant + ' (' + entry.score100 + ' из 100 баллов • ' + entry.date + ')';
}
const timerEl = document.getElementById('mockTimerDisplay');
if (timerEl) timerEl.textContent = '⏱ ' + entry.time;
const promptEl = document.getElementById('mockSavePrompt');
if (promptEl) promptEl.classList.add('hidden');
const finBtn = document.getElementById('finishMockBtn');
if (finBtn) finBtn.classList.add('hidden');
renderFullMock(true);
document.getElementById('sec-mock').scrollIntoView({ behavior: 'smooth' });
}
function deleteMockDiaryRow(id) {
mockDiary = mockDiary.filter(function(item) { return item.id !== id; });
localStorage.setItem('chem_mock_diary', JSON.stringify(mockDiary));
renderMockDiary();
if (typeof syncProgressToCloud === 'function') syncProgressToCloud();
}
function renderMockDiary() {
const box = document.getElementById('mockDiaryContainer');
if (!box) return;
box.innerHTML = '';
if (!mockDiary.length) {
box.appendChild(mkEl('p', 'muted', 'Дневник пробников пока пуст. Решите полный вариант ЕГЭ (№1–34) и сохраните результат.'));
return;
}
const tbl = mkEl('table', 'diary-table');
const thead = mkEl('thead');
const headRow = mkEl('tr');
['Вариант', 'Дата', 'Первичный балл', 'Балл ЕГЭ', 'Время', 'Разбор', ''].forEach(function(hText) {
headRow.appendChild(mkEl('th', '', hText));
});
thead.appendChild(headRow);
tbl.appendChild(thead);
const tb = mkEl('tbody');
mockDiary.forEach(function(r) {
const tr = mkEl('tr');
const col = r.score100 >= 80 ? 'var(--emerald)' : (r.score100 >= 55 ? 'var(--amber)' : '#dc2626');
const tdVar = mkEl('td');
tdVar.appendChild(mkEl('strong', '', r.variant));
tr.appendChild(tdVar);
tr.appendChild(mkEl('td', 'muted', r.date));
tr.appendChild(mkEl('td', '', r.primary));
const tdScore = mkEl('td');
const scoreBadge = mkEl('strong', '', r.score100 + ' / 100');
scoreBadge.style.color = col;
tdScore.appendChild(scoreBadge);
tr.appendChild(tdScore);
const tdTime = mkEl('td');
tdTime.appendChild(mkEl('code', '', r.time));
tr.appendChild(tdTime);
const tdReview = mkEl('td');
if (r.savedPart1) {
const revBtn = mkEl('button', 'btn-ghost', 'Открыть разбор');
revBtn.style.padding = '4px 10px';
revBtn.style.fontSize = '0.8rem';
revBtn.onclick = function() { reviewMockFromDiary(r.id); };
tdReview.appendChild(revBtn);
}
tr.appendChild(tdReview);
const tdDel = mkEl('td');
tdDel.style.textAlign = 'right';
const delBtn = mkEl('button', 'diary-del-btn', '✕');
delBtn.title = 'Удалить запись';
delBtn.onclick = function() { deleteMockDiaryRow(r.id); };
tdDel.appendChild(delBtn);
tr.appendChild(tdDel);
tb.appendChild(tr);
});
tbl.appendChild
(tb);
box.appendChild(tbl);
}
renderMockDiary();
generateFullMockVariant();