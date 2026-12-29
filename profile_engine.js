// Вставь сюда свои настройки из Firebase Console (шаг 1):
const FIREBASE_CONFIG = {
  apiKey: "AIzaSyC2P3wXY0hqvLsQh9fxNeXZXoSwdKJPmik",
  authDomain: "chem-ege-book.firebaseapp.com",
  projectId: "chem-ege-book",
};

let dbCloud = null;
if (window.firebase && FIREBASE_CONFIG.apiKey !== "ВСТАВЬ_API_KEY") {
  firebase.initializeApp(FIREBASE_CONFIG);
  dbCloud = firebase.firestore();
}

let currentUser = JSON.parse(localStorage.getItem('chem_cloud_user') || 'null');

function pfEl(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined) n.textContent = text;
  return n;
}

// Загрузка официального портрета Д. И. Менделеева
function loadMendeleevPortrait() {
  const img = document.getElementById('mendeleevImg');
  if (!img) return;
  fetch('https://wikipedia.org')
    .then(function(res) { return res.json(); })
    .then(function(data) {
      if (data && data.thumbnail && data.thumbnail.source) {
        img.src = data.thumbnail.source;
      }
    })
    .catch(function() {});
}

// Выгрузка всего прогресса ученика в облако Firebase
function syncProgressToCloud() {
  if (!dbCloud || !currentUser) return;
  const payload = {
    password: currentUser.password,
    goal: currentUser.goal,
    created: currentUser.created,
    done: JSON.parse(localStorage.getItem('chembook_v3_done') || '[]'),
    diary: JSON.parse(localStorage.getItem('chem_mock_diary') || '[]'),
    num: Number(localStorage.getItem('chem_mock_num') || '1'),
    updatedAt: new Date().toISOString()
  };
  dbCloud.collection('chem_users').doc(currentUser.login.toLowerCase()).set(payload)
    .catch(function(err) { console.error('Ошибка облачной синхронизации:', err); });
}
function clearLocalProgressData() {
  localStorage.removeItem('chembook_v3_done');
  localStorage.removeItem('chem_mock_diary');
  localStorage.setItem('chem_mock_num', '1');

  if (typeof doneItems !== 'undefined') doneItems = new Array();
  if (typeof mockDiary !== 'undefined') mockDiary = new Array();
  if (typeof mockVariantNum !== 'undefined') mockVariantNum = 1;

  renderHomeDiaryWidget();
  if (typeof renderMockDiary === 'function') renderMockDiary();
  if (typeof renderBookTOC === 'function') renderBookTOC();
}

function handleCloudAuth(isRegister) {
  const login = (document.getElementById('authLoginInput').value || '').trim();
  const pass = (document.getElementById('authPassInput').value || '').trim();
  const goal = Number((document.getElementById('authGoalInput') || {}).value) || 90;
  const statusEl = document.getElementById('authStatusMsg');

  if (!login || !pass) {
    if (statusEl) statusEl.textContent = 'Введите логин и пароль.';
    return;
  }

  if (!dbCloud) {
    if (isRegister) clearLocalProgressData();
    currentUser = { login: login, password: pass, goal: goal, created: new Date().toLocaleDateString('ru-RU') };
    localStorage.setItem('chem_cloud_user', JSON.stringify(currentUser));
    renderProfileCard();
    return;
  }

  if (statusEl) statusEl.textContent = 'Подключение к облаку...';
  const docRef = dbCloud.collection('chem_users').doc(login.toLowerCase());

  docRef.get().then(function(doc) {
    if (isRegister) {
      if (doc.exists) {
        statusEl.textContent = 'Этот логин уже занят. Выберите другой или нажмите «Войти».';
        return;
      }
      clearLocalProgressData();
      currentUser = { login: login, password: pass, goal: goal, created: new Date().toLocaleDateString('ru-RU') };
      localStorage.setItem('chem_cloud_user', JSON.stringify(currentUser));
      syncProgressToCloud();
      renderProfileCard();
    } else {
      if (!doc.exists) {
        statusEl.textContent = 'Пользователь с таким логином не найден.';
        return;
      }
      const data = doc.data();
      if (data.password !== pass) {
        statusEl.textContent = 'Неверный пароль.';
        return;
      }
      currentUser = { login: login, password: pass, goal: data.goal || 90, created: data.created || '' };
      localStorage.setItem('chem_cloud_user', JSON.stringify(currentUser));
      localStorage.setItem('chembook_v3_done', JSON.stringify(data.done || new Array()));
      localStorage.setItem('chem_mock_diary', JSON.stringify(data.diary || new Array()));
      localStorage.setItem('chem_mock_num', String(data.num || 1));

      if (typeof doneItems !== 'undefined') doneItems = data.done || new Array();
      if (typeof mockDiary !== 'undefined') mockDiary = data.diary || new Array();
      if (typeof mockVariantNum !== 'undefined') mockVariantNum = Number(data.num || 1);

      renderProfileCard();
      renderHomeDiaryWidget();
      if (typeof renderMockDiary === 'function') renderMockDiary();
      if (typeof renderBookTOC === 'function') renderBookTOC();
    }
  }).catch(function() {
    if (statusEl) statusEl.textContent = 'Ошибка соединения с базой данных.';
  });
}

function logoutCloudUser() {
  currentUser = null;
  localStorage.removeItem('chem_cloud_user');
  clearLocalProgressData();
  renderProfileCard();
}

function renderProfileCard() {
  const box = document.getElementById('profileBox');
  if (!box) return;
  box.innerHTML = '';

  const navBadge = document.getElementById('navProfileBadge');

  if (!currentUser) {
    if (navBadge) navBadge.textContent = '📓 Дневник и Вход';
    const title = pfEl('h3', '', 'Вход или регистрация');
    title.style.fontSize = '1.45rem';
    title.style.marginBottom = '6px';
    box.appendChild(title);

    const sub = pfEl('p', 'muted', 'Один аккаунт для всех устройств: ваш прогресс по учебнику и дневник пробников будут сохраняться автоматически.');
    sub.style.marginBottom = '20px';
    box.appendChild(sub);

    const f1 = pfEl('div', 'profile-field');
    f1.appendChild(pfEl('label', '', 'Логин или никнейм'));
    const i1 = pfEl('input', 'profile-input');
    i1.id = 'authLoginInput';
    i1.placeholder = 'Например: timur_chem';
    f1.appendChild(i1);

    const f2 = pfEl('div', 'profile-field');
    f2.appendChild(pfEl('label', '', 'Пароль'));
    const i2 = pfEl('input', 'profile-input');
    i2.id = 'authPassInput';
    i2.type = 'password';
    i2.placeholder = 'Введите пароль';
    f2.appendChild(i2);

    const f3 = pfEl('div', 'profile-field');
    f3.appendChild(pfEl('label', '', 'Целевой балл на ЕГЭ (при регистрации)'));
    const i3 = pfEl('input', 'profile-input');
    i3.id = 'authGoalInput';
    i3.type = 'number';
    i3.value = '90';
    f3.appendChild(i3);

    const btns = pfEl('div', 'profile-actions');
    const loginBtn = pfEl('button', 'btn-solid', 'Войти');
    loginBtn.onclick = function() { handleCloudAuth(false); };

    const regBtn = pfEl('button', 'btn-ghost', 'Регистрация');
    regBtn.onclick = function() { handleCloudAuth(true); };

    btns.appendChild(loginBtn);
    btns.appendChild(regBtn);

    const status = pfEl('div', '', '');
    status.id = 'authStatusMsg';
    status.style.marginTop = '12px';
    status.style.fontSize = '0.86rem';
    status.style.fontWeight = '600';
    status.style.color = '#dc2626';
    status.style.textAlign = 'center';

    box.appendChild(f1);
    box.appendChild(f2);
    box.appendChild(f3);
    box.appendChild(btns);
    box.appendChild(status);
  } else {
    if (navBadge) navBadge.textContent = '📓 Дневник (' + currentUser.login + ')';
    const doneLessons = JSON.parse(localStorage.getItem('chembook_v3_done') || '[]').length;
    const diaryCount = JSON.parse(localStorage.getItem('chem_mock_diary') || '[]').length;

    const title = pfEl('h3', '', 'Профиль: ' + currentUser.login);
    title.style.fontSize = '1.4rem';
    title.style.marginBottom = '4px';
    box.appendChild(title);

    const cloudBadge = dbCloud ? '🟢 Облачная синхронизация активна' : 'Прогресс сохраняется в этом браузере';
    const info = pfEl('p', 'muted', 'Цель: ' + currentUser.goal + ' баллов • ' + cloudBadge);
    info.style.marginBottom = '18px';
    box.appendChild(info);

    const stats = pfEl('div', 'el-specs');
    const s1 = pfEl('div', 'spec-item');
    s1.appendChild(pfEl('small', '', 'Изучено тем'));
    s1.appendChild(pfEl('strong', '', doneLessons + ' уроков'));

    const s2 = pfEl('div', 'spec-item');
    s2.appendChild(pfEl('small', '', 'Решено пробников'));
    s2.appendChild(pfEl('strong', '', diaryCount + ' вар.'));

    stats.appendChild(s1);
    stats.appendChild(s2);
    box.appendChild(stats);

    const outBtn = pfEl('button', 'btn-ghost', 'Выйти из аккаунта');
    outBtn.style.width = '100%';
    outBtn.style.marginTop = '8px';
    outBtn.onclick = function() { logoutCloudUser(); };
    box.appendChild(outBtn);
  }
}

function renderHomeDiaryWidget() {
  const box = document.getElementById('homeDiaryRecent');
  if (!box) return;
  box.innerHTML = '';

  const diary = JSON.parse(localStorage.getItem('chem_mock_diary') || '[]');
  if (!diary.length) {
    box.appendChild(pfEl('p', 'muted', 'Вы ещё не решали полные пробники ЕГЭ. Перейдите во вкладку «Пробники ЕГЭ (№1–34)», чтобы пройти первый вариант.'));
    return;
  }

  const grid = pfEl('div', 'home-diary-grid');
  diary.slice(0, 3).forEach(function(item) {
    const pill = pfEl('div', 'home-attempt-pill');

    const left = pfEl('div');
    left.appendChild(pfEl('strong', '', item.variant));
    const sub = pfEl('div', 'muted', item.date + ' • ' + item.time);
    sub.style.fontSize = '0.8rem';
    left.appendChild(sub);

    const right = pfEl('div');
    right.style.textAlign = 'right';
    const col = item.score100 >= 80 ? 'var(--emerald)' : (item.score100 >= 55 ? 'var(--amber)' : '#dc2626');
    const sc = pfEl('strong', '', item.score100 + ' / 100');
    sc.style.color = col;
    sc.style.fontSize = '1.1rem';
    right.appendChild(sc);

    const prim = pfEl('div', 'muted', item.primary + ' перв.');
    prim.style.fontSize = '0.78rem';
    right.appendChild(prim);

    pill.appendChild(left);
    pill.appendChild(right);
    grid.appendChild(pill);
  });

  box.appendChild(grid);
}

loadMendeleevPortrait();
renderProfileCard();
renderHomeDiaryWidget();
