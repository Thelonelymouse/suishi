// SPDX-License-Identifier: GPL-3.0-only
'use strict';

// 手动翻页，给读者留出看画和读完文字的时间。
const gallery = document.querySelector('#gallery');
if (gallery) {
  const scenes = [...gallery.querySelectorAll('.scene')];
  const dots = [...gallery.querySelectorAll('.dots button')];
  const status = gallery.querySelector('[role="status"]');
  let current = scenes.findIndex(scene => !scene.hidden);
  let swipe;

  function showScene(index) {
    current = (index + scenes.length) % scenes.length;
    scenes.forEach((scene, i) => {
      scene.hidden = i !== current;
      dots[i].setAttribute('aria-pressed', String(i === current));
    });
    const title = scenes[current].querySelector('h1').firstChild.textContent;
    status.textContent = '第 ' + (current + 1) + ' 幅，共 ' + scenes.length + ' 幅。' + title;
  }

  dots.forEach((button, i) => button.addEventListener('click', () => showScene(i)));
  gallery.querySelector('.prev').addEventListener('click', () => showScene(current - 1));
  gallery.querySelector('.next').addEventListener('click', () => showScene(current + 1));
  gallery.addEventListener('keydown', event => {
    if (event.target.closest('dialog') || event.altKey || event.ctrlKey || event.metaKey) return;
    if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    const onScene = event.target.closest('.scene');
    showScene(current + (event.key === 'ArrowLeft' ? -1 : 1));
    if (onScene) scenes[current].querySelector('a').focus({preventScroll:true});
    if (event.target.closest('.dots')) dots[current].focus({preventScroll:true});
  });
  gallery.addEventListener('touchstart', event => {
    swipe = event.touches.length === 1 && !event.target.closest('button, a, dialog')
      ? event.touches[0] : null;
  }, {passive:true});
  gallery.addEventListener('touchcancel', () => { swipe = null; });
  gallery.addEventListener('touchend', event => {
    if (!swipe) return;
    const dx = event.changedTouches[0].clientX - swipe.clientX;
    const dy = event.changedTouches[0].clientY - swipe.clientY;
    if (Math.abs(dx) > 48 && Math.abs(dx) > 1.6 * Math.abs(dy)) {
      showScene(current + (dx < 0 ? 1 : -1));
    }
    swipe = null;
  });
}

const viewer = document.querySelector('#viewer');
if (viewer) {
  const open = document.querySelector('.openart');
  open.addEventListener('click', () => {
    const picture = document.querySelector('.scene:not([hidden]) img');
    const image = viewer.querySelector('img');
    image.src = picture.src;
    image.alt = picture.alt;
    viewer.querySelector('figcaption').textContent = image.alt;
    viewer.showModal();
  });
  viewer.querySelector('button').addEventListener('click', () => viewer.close());
  viewer.addEventListener('click', event => {
    if (event.target === viewer) viewer.close();
  });
}

const quiz = document.querySelector('#quiz');
if (quiz) {
  const answers = quiz.querySelectorAll('button');
  const [feedback, explanation] = quiz.querySelectorAll('p');
  for (const answer of answers) {
    answer.addEventListener('click', () => {
      for (const item of answers) item.setAttribute('aria-pressed', String(item === answer));
      const right = answer.dataset.answer === '1';
      feedback.textContent = right ? '答对了！' : '再试一次，读一读前面的故事。';
      explanation.hidden = !right;
    });
  }
}
