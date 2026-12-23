/* PNG-фолбэк фавиконки: тот же знак (полосы + точка), отрисованный на canvas.
   Работает в Safari и любых браузерах без SVG-фавиконок, а также если хостинг
   отдаёт .svg с неверным Content-Type. Если canvas недоступен — остаётся SVG. */
(function () {
  'use strict';
  function roundRect(ctx, x, y, w, h, r) {
    if (typeof ctx.roundRect === 'function') {
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, r);
      return;
    }
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  try {
    var c = document.createElement('canvas');
    c.width = 64; c.height = 64;
    var x = c.getContext('2d');
    if (!x) return;
    x.fillStyle = '#FF5A36';
    roundRect(x, 0, 0, 64, 64, 20);
    x.fill();
    x.fillStyle = '#FFFFFF';
    var bars = [
      [11.5, 25.5, 13],
      [18.5, 20.5, 23],
      [25.5, 16.75, 30.5],
      [32.5, 20.5, 23],
      [39.5, 25.5, 13]
    ];
    for (var i = 0; i < bars.length; i++) {
      roundRect(x, bars[i][0], bars[i][1], 4, bars[i][2], 2);
      x.fill();
    }
    x.beginPath();
    x.arc(49.75, 32, 2.75, 0, Math.PI * 2);
    x.fill();
    var link = document.createElement('link');
    link.setAttribute('rel', 'icon');
    link.setAttribute('type', 'image/png');
    link.setAttribute('sizes', '64x64');
    link.setAttribute('href', c.toDataURL('image/png'));
    document.head.appendChild(link);
  } catch (e) { /* остаётся SVG-фавиконка */ }
})();