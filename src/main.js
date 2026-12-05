import './index.css';
import { createMorph } from 'morphicons/dom';
import { svgToIcon } from 'morphicons/adapters';
import person from 'eva-icons/outline/svg/person-outline.svg?raw';
import briefcase from 'eva-icons/outline/svg/briefcase-outline.svg?raw';
import message from 'eva-icons/outline/svg/message-circle-outline.svg?raw';
import arrow from 'eva-icons/outline/svg/arrow-forward-outline.svg?raw';
import { mountGlass } from './glass.js';
import { mountSculpture } from './sculpture.js';

const asset = name => import.meta.env.BASE_URL + 'media/' + name;
const cases = {
  whitebeard: {
    title: 'WhiteBeard',
    url: 'https://whitebeard.online/',
    image: 'whitebeard.webp',
    ru: {
      kind: 'Сайт студии разработки',
      description: 'Сайт собирает услуги студии в одном месте, от разработки сайтов и ИИ-ботов до рекламы и автоматизации. Посетитель может посмотреть кейсы, сравнить условия и обратиться в студию.',
      facts: ['Разделы с услугами, проектами, новостями и тарифами.', 'Админ-панель для обновления контента, кейсов и задач.', 'Сервер на Node.js и Express, данные в SQLite.'],
      alt: 'Главная страница студии WhiteBeard',
    },
    en: {
      kind: 'Development studio website',
      description: 'The site brings the studio’s web development, AI bots, advertising, and automation services together. Visitors can browse past work, compare plans, and get in touch with the studio.',
      facts: ['Services, case studies, news, and pricing sections.', 'An admin panel for editing content, projects, and tasks.', 'Node.js and Express backend with SQLite storage.'],
      alt: 'WhiteBeard studio homepage',
    },
  },
  habitat: {
    title: 'Habitat',
    url: 'https://whitebeard.online/habitat',
    ru: {
      kind: 'Планировщик дома и участка',
      description: 'Habitat помогает собрать концепцию загородного дома и участка перед обсуждением с архитектором. Можно начать с фотографии участка или наброска по размерам.',
      facts: ['Настройка фасада, кровли и окон, размещение посадок и дорожек.', 'Сравнение утреннего и ночного вида.', 'Сохранение визуализаций, плана и параметров проекта.'],
      alt: { morning: 'Загородный дом и сад утром', night: 'Загородный дом и сад с вечерним освещением' },
    },
    en: {
      kind: 'Home and landscape planner',
      description: 'Habitat helps you put together a concept for a country house and its grounds before talking to an architect. Start with a photo of the plot or sketch it from measurements.',
      facts: ['Customize the façade, roof, and windows, then lay out plants and paths.', 'Compare morning and night views.', 'Save visualizations, the site plan, and project settings.'],
      alt: { morning: 'Country house and garden in morning light', night: 'Country house and garden with evening lighting' },
    },
  },
};

const translatedText = [...document.querySelectorAll('[data-en]')].map(element => [element, element.innerHTML]);
const translatedLabels = [...document.querySelectorAll('[data-en-label]')].map(element => [element, element.getAttribute('aria-label')]);
const languageControls = document.querySelectorAll('[data-lang]');
const dialog = document.querySelector('#case-dialog');
const caseImage = document.querySelector('#case-image');
const sceneSwitch = document.querySelector('.scene-switch');
const motion = document.querySelector('#motion');
let language = 'ru';
let currentCase = 'whitebeard';
let scene = 'night';
let motionPaused = false;

function setMotionLabel(paused) {
  motionPaused = paused;
  motion.querySelector('[data-motion-label]').textContent = language === 'ru'
    ? (paused ? 'Продолжить' : 'Пауза')
    : (paused ? 'Resume' : 'Pause');
}

function setScene(value) {
  scene = value;
  const item = cases[currentCase];
  caseImage.src = asset(item.image || 'habitat-' + scene + '.webp');
  caseImage.alt = item.image ? item[language].alt : item[language].alt[scene];
  for (const button of sceneSwitch.querySelectorAll('button')) {
    button.setAttribute('aria-pressed', String(button.dataset.scene === scene));
  }
}

function renderCase() {
  const item = cases[currentCase];
  const text = item[language];
  document.querySelector('#case-title').textContent = item.title;
  document.querySelector('#case-kind').textContent = text.kind;
  document.querySelector('#case-description').textContent = text.description;
  document.querySelector('#case-facts').replaceChildren(...text.facts.map(fact => {
    const row = document.createElement('li');
    row.textContent = fact;
    return row;
  }));
  document.querySelector('#case-site').href = item.url;
  sceneSwitch.hidden = currentCase !== 'habitat';
  caseImage.parentElement.dataset.case = currentCase;
  setScene(scene);
}

function setLanguage(value) {
  language = value === 'en' ? 'en' : 'ru';
  document.documentElement.lang = language;
  document.title = language === 'en' ? 'Blake — Web developer portfolio' : 'Blake — портфолио веб-разработчика';
  for (const [element, original] of translatedText) {
    if (language === 'en') element.textContent = element.dataset.en;
    else element.innerHTML = original;
  }
  for (const [element, original] of translatedLabels) {
    element.setAttribute('aria-label', language === 'ru' ? original : element.dataset.enLabel);
  }
  for (const button of languageControls) button.setAttribute('aria-pressed', String(button.dataset.lang === language));
  setMotionLabel(motionPaused);
  if (dialog.open) renderCase();
  try { localStorage.setItem('portfolio-language', language); } catch { /* Storage is optional. */ }
}

for (const button of languageControls) button.addEventListener('click', () => setLanguage(button.dataset.lang));
for (const button of document.querySelectorAll('[data-case]')) {
  button.addEventListener('click', () => {
    currentCase = button.dataset.case;
    scene = 'night';
    renderCase();
    dialog.showModal();
  });
}
for (const button of sceneSwitch.querySelectorAll('button')) button.addEventListener('click', () => setScene(button.dataset.scene));
dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });

let savedLanguage;
try { savedLanguage = localStorage.getItem('portfolio-language'); } catch { /* Storage is optional. */ }
setLanguage(savedLanguage);
mountGlass();
mountSculpture(document.querySelector('#sculpture'), motion, setMotionLabel);

const momentsUrl = new URL(import.meta.env.BASE_URL + 'taste/moments/moments.js', document.baseURI);
import(/* @vite-ignore */ momentsUrl.href);
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

sceneSwitch.addEventListener('click', event => {
  if (!event.target.closest('button') || reducedMotion.matches) return;
  caseImage.getAnimations().forEach(animation => animation.cancel());
  caseImage.animate([{ opacity: .6 }, { opacity: 1 }], { duration: 450, easing: 'ease-out' });
});

const morphArrow = svgToIcon(arrow);
const morphPaths = [person, briefcase, message].map(svgToIcon);
document.querySelectorAll('.navigation a').forEach((link, index) => {
  const icon = link.querySelector('svg');
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  icon.replaceChildren(path);
  icon.setAttribute('fill', 'currentColor');
  icon.setAttribute('stroke', 'none');
  const morph = createMorph(path, morphPaths[index], { reducedMotion: 'user' });
  link.addEventListener('pointerenter', () => morph.morphTo(morphArrow));
  link.addEventListener('pointerleave', () => morph.morphTo(morphPaths[index]));
  link.addEventListener('focus', () => morph.morphTo(morphArrow));
  link.addEventListener('blur', () => morph.morphTo(morphPaths[index]));
});

const header = document.querySelector('.site-header');
let headerFrame = 0;
function updateHeaderTone() {
  headerFrame = 0;
  const bounds = header.getBoundingClientRect();
  const x = window.innerWidth / 2;
  const y = Math.min(window.innerHeight - 1, bounds.top + bounds.height / 2);
  const section = document.elementsFromPoint(x, y).find(element => element.matches('main > section'));
  header.classList.toggle('on-light', Boolean(section?.matches('.work, .stack')));
  const hero = document.querySelector('.hero');
  const progress = reducedMotion.matches ? (window.scrollY > 0 ? 1 : 0) : Math.min(1, Math.max(0, window.scrollY / (hero.offsetHeight / 2)));
  header.style.setProperty('--merge', progress.toFixed(4));
  const bar = header.querySelector('.header-inner');
  const brand = bar.querySelector('.wordmark');
  const languages = bar.querySelector('.languages');
  const targetWidth = Math.min(bar.clientWidth, 630);
  const targetLeft = (bar.clientWidth - targetWidth) / 2;
  const mobile = window.innerWidth <= 560;
  header.style.setProperty('--brand-travel', (mobile ? 0 : targetLeft + 5 - brand.offsetLeft) + 'px');
  header.style.setProperty('--languages-travel', (mobile ? 0 : targetLeft + targetWidth - 5 - languages.offsetWidth - languages.offsetLeft) + 'px');
  header.classList.toggle('is-merged', progress >= .99);


}
function scheduleHeaderTone() {
  if (!headerFrame) headerFrame = requestAnimationFrame(updateHeaderTone);
}
window.addEventListener('scroll', scheduleHeaderTone, { passive: true });
window.addEventListener('resize', scheduleHeaderTone);
reducedMotion.addEventListener('change', scheduleHeaderTone);
updateHeaderTone();
