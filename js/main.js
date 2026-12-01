/* ===========================================================
   main.js - інтерактивність сайту «Клінінг сім'ї Борисенків»
   Лабораторна робота 4: DOM, події, валідація форми, LocalStorage
   =========================================================== */

// Безпечна робота з localStorage: у приватному режимі браузер може його заборонити
const storage = {
  get(key) {
    try { return localStorage.getItem(key); } catch (e) { return null; }
  },
  set(key, value) {
    try { localStorage.setItem(key, value); } catch (e) { /* не зберігаємо */ }
  },
};

/* ---------- 2.1 Маніпуляція елементами ---------- */

// Картки послуг (.service-card) робимо білими з тінню, щоб вони виділялись на фоні секції
function styleServiceCards() {
  const cards = document.querySelectorAll('.service-card');
  cards.forEach((card) => {
    card.style.backgroundColor = 'var(--color-surface)';
    card.style.boxShadow = '0 4px 14px rgba(31, 111, 99, 0.12)';
  });
}

// Новий блок у кінці <main>: чи працюємо ми зараз (Пн-Сб, 8:00-20:00)
function addWorkStatus() {
  const main = document.querySelector('main');
  if (!main) return;

  const now = new Date();
  const day = now.getDay();       // 0 - неділя, 6 - субота
  const hour = now.getHours();
  const isOpen = day !== 0 && hour >= 8 && hour < 20;

  const wrapper = document.createElement('div');
  wrapper.className = 'container';

  const p = document.createElement('p');
  p.className = 'work-status ' + (isOpen ? 'work-status--open' : 'work-status--closed');
  p.textContent = isOpen
    ? 'Зараз ми працюємо - телефонуйте, відповімо одразу.'
    : 'Зараз ми не працюємо. Залиште заявку, і ми зателефонуємо в робочий час (Пн-Сб, 8:00-20:00).';

  // Якщо користувач уже залишав заявку, вітаємо його на ім'я (ім'я з localStorage)
  const name = storage.get('userName');
  if (name) {
    const hello = document.createElement('strong');
    hello.textContent = 'Вітаємо знову, ' + name + '! ';
    p.prepend(hello);
  }

  wrapper.append(p);
  main.append(wrapper);
}

/* ---------- 2.2 Динамічна зміна контенту ---------- */

// Поточна дата у футері
function showDateInFooter() {
  const footerBottom = document.querySelector('.footer-bottom');
  if (!footerBottom) return;

  const today = new Date();
  const dateText = today.toLocaleDateString('uk-UA', { day: 'numeric', month: 'long', year: 'numeric' });

  const dateEl = document.createElement('span');
  dateEl.className = 'footer-date';
  dateEl.textContent = 'Сьогодні: ' + dateText;
  footerBottom.append(dateEl);
}

// Кнопка «Показати більше» (акордеон) на сторінці «Про нас»
function initShowMore() {
  document.querySelectorAll('.more-toggle').forEach((button) => {
    const block = document.getElementById(button.getAttribute('aria-controls'));
    if (!block) return;

    // Ховаємо текст тільки тоді, коли працює JavaScript
    block.hidden = true;
    button.hidden = false;
    button.setAttribute('aria-expanded', 'false');

    button.addEventListener('click', () => {
      const isOpen = button.getAttribute('aria-expanded') === 'true';
      block.hidden = isOpen;
      button.setAttribute('aria-expanded', String(!isOpen));
      button.textContent = isOpen ? 'Показати більше' : 'Згорнути';
    });
  });
}

/* ---------- 3.1 Зміна теми (клік) + 5. збереження в localStorage ---------- */

function applyTheme(theme) {
  const isDark = theme === 'dark';
  document.body.classList.toggle('dark-theme', isDark);

  const button = document.getElementById('theme-toggle');
  if (button) {
    button.setAttribute('aria-pressed', String(isDark));
    button.querySelector('.theme-toggle-icon').textContent = isDark ? '☀' : '☾';
  }
}

function initThemeToggle() {
  applyTheme(storage.get('theme') || 'light');

  const button = document.getElementById('theme-toggle');
  if (!button) return;

  button.addEventListener('click', () => {
    const newTheme = document.body.classList.contains('dark-theme') ? 'light' : 'dark';
    applyTheme(newTheme);
    storage.set('theme', newTheme);
  });
}

/* ---------- 3.2 Події миші та клавіатури ---------- */

// Підсвітка пунктів меню при наведенні: додаємо і прибираємо клас через JS
function initMenuHover() {
  document.querySelectorAll('.main-nav a').forEach((link) => {
    link.addEventListener('mouseenter', () => link.classList.add('is-hovered'));
    link.addEventListener('mouseleave', () => link.classList.remove('is-hovered'));
  });
}

// ArrowUp - більший шрифт, ArrowDown - менший (від 80% до 150%)
let fontScale = 100;

function showToast(text) {
  let toast = document.querySelector('.toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.className = 'toast';
    toast.setAttribute('role', 'status');
    document.body.append(toast);
  }
  toast.textContent = text;
  toast.classList.add('toast--visible');
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove('toast--visible'), 1500);
}

function initFontKeys() {
  document.addEventListener('keydown', (event) => {
    // У полях форми стрілки потрібні для тексту і списку, тому там не реагуємо
    const tag = event.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

    if (event.key === 'ArrowUp' && fontScale < 150) {
      fontScale += 10;
    } else if (event.key === 'ArrowDown' && fontScale > 80) {
      fontScale -= 10;
    } else {
      return;
    }
    document.documentElement.style.fontSize = fontScale + '%';
    showToast('Розмір шрифту: ' + fontScale + '%');
  });
}

/* ---------- 4. Форма заявки: submit і власна валідація ---------- */

// Правила перевірки для кожного поля: функція повертає текст помилки або '' якщо все добре
const rules = {
  name(value) {
    if (value.length < 3) return 'Ім\'я має містити щонайменше 3 символи.';
    return '';
  },
  phone(value) {
    const digits = value.replace(/\D/g, '');
    if (!/^\+?[0-9\s\-()]+$/.test(value) || digits.length < 10 || digits.length > 12) {
      return 'Введіть номер телефону, наприклад +38 097 123 45 67.';
    }
    return '';
  },
  email(value) {
    if (value === '') return '';   // email необов'язковий
    if (!value.includes('@')) return 'Email має містити символ @.';
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(value)) return 'Після @ має бути домен, наприклад name@example.com.';
    return '';
  },
  message(value) {
    if (value.length < 10) return 'Повідомлення має містити щонайменше 10 символів.';
    return '';
  },
};

// Перевіряє одне поле, підсвічує його і показує текст помилки під ним
function validateField(field) {
  const check = rules[field.name];
  if (!check) return true;

  const error = check(field.value.trim());
  const wrapper = field.closest('.form-field');
  const errorEl = wrapper.querySelector('.field-error');

  wrapper.classList.toggle('has-error', error !== '');
  wrapper.classList.toggle('is-valid', error === '' && field.value.trim() !== '');
  field.setAttribute('aria-invalid', String(error !== ''));
  if (errorEl) errorEl.textContent = error;
  return error === '';
}

function initContactForm() {
  const form = document.querySelector('.contact-form form');
  if (!form) return;

  const status = document.getElementById('form-status');
  const fields = Array.from(form.querySelectorAll('input, textarea'));

  // Вимикаємо стандартні підказки браузера: перевіряє наш код
  form.noValidate = true;
  form.classList.add('js-validation');

  // Підставляємо збережене ім'я
  const savedName = storage.get('userName');
  if (savedName && form.elements.name) form.elements.name.value = savedName;

  // Перевірка поля, коли користувач з нього вийшов, і повторна - під час виправлення
  fields.forEach((field) => {
    field.addEventListener('blur', () => {
      if (field.value.trim() !== '') validateField(field);
    });
    field.addEventListener('input', () => {
      if (field.closest('.form-field').classList.contains('has-error')) validateField(field);
    });
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();   // не відправляємо форму і не перезавантажуємо сторінку

    // Зчитуємо всі поля форми
    const data = Object.fromEntries(new FormData(form));
    console.log('Дані форми:', data);

    // Перевіряємо всі поля (не зупиняємось на першій помилці)
    const results = fields.map(validateField);
    const isValid = results.every(Boolean);

    if (!isValid) {
      status.className = 'form-status form-status--error';
      status.textContent = 'Перевірте поля, позначені червоним.';
      form.querySelector('.has-error input, .has-error textarea').focus();
      return;
    }

    storage.set('userName', data.name.trim());

    const serviceText = form.elements.service.selectedOptions[0].textContent;
    status.className = 'form-status form-status--success';
    status.innerHTML = '';
    const title = document.createElement('strong');
    title.textContent = 'Форма успішно надіслана!';
    const details = document.createElement('p');
    details.textContent = 'Ми отримали: ' + data.name.trim() + ', ' + data.phone.trim() +
      (data.email ? ', ' + data.email.trim() : '') + ', ' + serviceText.toLowerCase() + '.';
    status.append(title, details);

    form.reset();
    form.querySelectorAll('.form-field').forEach((w) => w.classList.remove('is-valid', 'has-error'));
  });
}

/* ---------- Запуск ---------- */
// Скрипт підключено з defer, тому DOM уже готовий
initThemeToggle();
styleServiceCards();
addWorkStatus();
showDateInFooter();
initShowMore();
initMenuHover();
initFontKeys();
initContactForm();
