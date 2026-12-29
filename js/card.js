// SPDX-License-Identifier: GPL-3.0-only
'use strict';

// 画面只在浏览器内合成。草稿按节日分别保存在当前页内存。
const canvas = document.querySelector('canvas');
const pen = canvas.getContext('2d');
const themes = [...document.querySelectorAll('[data-theme]')];
const formats = [...document.querySelectorAll('[data-size]')];
const words = document.querySelector('#words');
const sign = document.querySelector('#sign');
const message = document.querySelector('#message');
const download = document.querySelector('#download');
const proof = document.querySelector('#proof');
const enlarge = document.querySelector('#enlarge');
const rewrite = document.querySelector('.rewrite');
const counter = document.querySelector('.counter');
const brush = 'STXingkai, STKaiti, KaiTi, "Kaiti SC", serif';
const song = 'STZhongsong, "Songti SC", SimSun, serif';
const drafts = new Map();
const examples = new Map();
const segmenter = typeof Intl.Segmenter === 'function'
  ? new Intl.Segmenter('zh', {granularity:'grapheme'}) : null;
let theme;
let artwork;
let tall = false;

function feedback(text, error = false) {
  message.textContent = text;
  message.classList.toggle('error', error);
}

function wrapLines(text, width) {
  const lines = [];
  const units = segmenter ? [...segmenter.segment(text)].map(item => item.segment) : Array.from(text);
  let line = '';
  for (const unit of units) {
    if (unit === '\n') {
      if (line.trim()) lines.push(line.trim());
      line = '';
    } else if (line && pen.measureText(line + unit).width > width) {
      // 尽量不让标点出现在下一行开头。
      if ('，。！？、；：”）》…'.includes(unit)) {
        lines.push(line + unit);
        line = '';
      } else {
        lines.push(line);
        line = unit;
      }
    } else {
      line += unit;
    }
  }
  if (line.trim()) lines.push(line.trim());
  if (lines.length === 2 && !text.includes('\n')) {
    // 优先在逗号处分行，避免最后几个字孤零零落在下一行。
    let best = Infinity;
    for (let n = 1; n < units.length; n++) {
      if ('，。！？、；：”）》…'.includes(units[n])) continue;
      const left = units.slice(0, n).join('');
      const right = units.slice(n).join('');
      const a = pen.measureText(left).width;
      const b = pen.measureText(right).width;
      if (Math.max(a, b) > width) continue;
      const score = Math.abs(a - b) + (/[，。、！？； ]$/.test(left) ? 0 : width * .36);
      if (score < best) {
        best = score;
        lines[0] = left.trim();
        lines[1] = right.trim();
      }
    }
  }
  return lines;
}

function write(text, x, y, font, color, max, align = 'left') {
  pen.fillStyle = color;
  pen.font = font;
  pen.textAlign = align;
  pen.fillText(text, x, y, max);
}

function seal(x, y, label) {
  pen.fillStyle = '#a53621';
  pen.fillRect(x, y, 76, 76);
  pen.strokeStyle = '#ffe3ab';
  pen.lineWidth = 2;
  pen.strokeRect(x + 5, y + 5, 66, 66);
  write(label, x + 38, y + 49, '34px ' + brush, '#fff2ce', 59, 'center');
}

function render() {
  counter.textContent = words.value.length + ' / 48';
  if (!artwork || !artwork.naturalWidth) return;
  const width = tall ? 1080 : 1800;
  const height = tall ? 1620 : 1080;
  const horizon = tall ? 1000 : 720;
  const title = theme.textContent.trim();
  const label = theme.dataset.date;
  const greeting = words.value.trim().replace(/[ \t]+/g, ' ');
  canvas.width = width;
  canvas.height = height;
  canvas.classList.toggle('portrait', tall);
  canvas.setAttribute('aria-label', title + '小笺预览。' + greeting + ' ' + sign.value.trim());
  pen.fillStyle = '#fcf6e8';
  pen.fillRect(0, 0, width, height);

  if (tall) {
    // 竖幅保留画卷右侧主体，标题落在纸面留白处。
    const crop = artwork.naturalHeight * width / horizon;
    const focus = theme.dataset.theme === 'boat' ? 1 : .94;
    pen.drawImage(artwork, (artwork.naturalWidth - crop) * focus, 0, crop,
      artwork.naturalHeight, 0, 0, width, horizon);
    write(title, 72, 1164, '122px ' + brush, '#132d36', 300);
    write('农历 · ' + label, 349, 1147, '38px ' + song, '#93612b', 400);
  } else {
    pen.drawImage(artwork, 0, 0, width, horizon);
    const shade = pen.createLinearGradient(0, 0, width * .5, 0);
    shade.addColorStop(0, '#09192455');
    shade.addColorStop(1, '#09192400');
    pen.fillStyle = shade;
    pen.fillRect(0, 0, width, horizon);
    write('农历 · ' + label, 112, 255, '43px ' + song, '#ffdc9d', 600);
    write(title, 96, 453, '188px ' + brush, '#fff9e9', 600);
  }
  pen.strokeStyle = '#c6a063';
  pen.lineWidth = 3;
  pen.strokeRect(22, 22, width - 44, height - 44);
  const size = tall ? 52 : 56;
  const start = tall ? 1260 : 820;
  const maxLines = tall ? 4 : 3;
  const paragraphs = greeting.split('\n').filter(line => line.trim()).length;
  const text = paragraphs > maxLines ? greeting.replace(/\n+/g, ' ') : greeting;
  let fontSize = size;
  let lines;
  do {
    pen.font = fontSize + 'px ' + song;
    lines = wrapLines(text, width - 214);
    if (lines.length <= maxLines || fontSize <= 27) break;
    fontSize -= 2;
  } while (fontSize > 0);
  lines.forEach((line, i) => write(line, tall ? 75 : 94, start + i * (fontSize + 14),
    pen.font, '#163843', width - 152));
  write('岁 时 小 笺', tall ? 77 : 94, height - 78, '31px ' + song, '#80603c', 260);
  write(sign.value.trim(), width - 193, height - 78, '43px ' + brush, '#5d3829', width - 532, 'right');
  seal(width - 165, height - 131, theme.dataset.seal);
  feedback('仅在本机绘制，内容不会上传。');
}

function chooseTheme(button) {
  if (theme) drafts.set(theme.dataset.theme, words.value);
  theme = button;
  const key = button.dataset.theme;
  themes.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
  words.value = drafts.get(key) ?? button.dataset.wishes.split('|')[0];
  download.disabled = enlarge.disabled = true;
  feedback('正在展开画卷…');
  const pending = new Image();
  artwork = pending;
  pending.onload = () => {
    if (pending !== artwork) return;
    render();
    download.disabled = enlarge.disabled = false;
  };
  pending.onerror = () => {
    if (pending !== artwork) return;
    feedback('画卷加载失败，请检查图片资源后再试。', true);
  };
  pending.src = posters[key];
}

themes.forEach(button => button.addEventListener('click', () => chooseTheme(button)));
formats.forEach(button => button.addEventListener('click', () => {
  tall = button.dataset.size === 'tall';
  formats.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
  render();
}));
rewrite.addEventListener('click', () => {
  const key = theme.dataset.theme;
  const wishes = theme.dataset.wishes.split('|');
  const next = ((examples.get(key) || 0) + 1) % wishes.length;
  examples.set(key, next);
  words.value = wishes[next];
  render();
});
words.addEventListener('input', render);
sign.addEventListener('input', render);
enlarge.addEventListener('click', () => {
  const preview = proof.querySelector('img');
  preview.src = canvas.toDataURL('image/png');
  preview.alt = canvas.getAttribute('aria-label');
  proof.showModal();
});
proof.querySelector('button').addEventListener('click', () => proof.close());
proof.addEventListener('click', event => {
  if (event.target === proof) proof.close();
});
proof.addEventListener('close', () => {
  proof.querySelector('img').removeAttribute('src');
});

download.addEventListener('click', () => {
  if (!words.value.trim()) {
    feedback('请先写一句祝福，或点“换一句”挑选。', true);
    words.focus();
    return;
  }
  render();
  const filename = theme.dataset.theme + (tall ? 'poster' : 'card') + '.png';
  canvas.toBlob(blob => {
    if (!blob) {
      feedback('请点“看大图”，长按或右键保存图片。', true);
      return;
    }
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.href = url;
    link.download = filename;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    feedback('已生成 ' + filename + '。未下载时，可点“看大图”另存。');
  }, 'image/png');
});
const initial = new URLSearchParams(location.search).get('theme');
chooseTheme(themes.find(button => button.dataset.theme === initial) || themes[2]);
