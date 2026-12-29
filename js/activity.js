// SPDX-License-Identifier: GPL-3.0-only
'use strict';

const activity = document.querySelector('#activity');
const output = activity.querySelector('output');
const choices = activity.querySelectorAll('.choices button');
const door = activity.querySelector('.door');
const cake = activity.querySelector('.cake');
const question = activity.querySelector('blockquote');
const couplets = [
  ['春风入户千家暖', '细雨临窗万物新'],
  ['一院梅香迎远客', '满堂笑语庆团圆'],
  ['万里春风吹柳绿', '千家灯火映花红']
];
const questions = [
  '你小时候上学那条路上，哪家小店最热闹？',
  '小时候过节，最盼望谁来家里做客？',
  '要是今天能学会一道家里的菜，你想教我哪一道？'
];

choices.forEach((button, i) => {
  button.addEventListener('click', () => {
    choices.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
    if (door) {
      door.querySelector('b').textContent = button.textContent;
      door.querySelectorAll('span').forEach((line, n) => line.textContent = couplets[i][n]);
    } else if (cake) {
      const count = (i + 1) * 2;
      cake.style.setProperty('--cut', (360 / count) + 'deg');
      output.textContent = '每人一块，占整个月饼的' + '二四六八'[i] + '分之一。';
    } else if (question) {
      question.textContent = '“' + questions[i] + '”';
    }
  });
});

const drum = activity.querySelector('.drum button');
if (drum) {
  const boat = activity.querySelector('.crew');
  const strokes = 6;
  let step = 0;
  drum.addEventListener('click', () => {
    step = (step + 1) % (strokes + 1);
    boat.style.left = (step * 52 / strokes) + '%';
    boat.classList.remove('stroke');
    if (step) {
      // 强制完成前一桨的样式更新，连按时也能重新入水。
      void boat.offsetWidth;
      boat.classList.add('stroke');
    }
    drum.textContent = step === strokes ? '回到起点' : '击鼓';
    output.textContent = step === strokes ? '齐心合桨，到达终点！'
      : step ? '第 ' + step + ' 桨，共六桨' : '起点 · 共六桨';
  });
}
