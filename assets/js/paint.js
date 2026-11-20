// "banner-ad.jpg - Paint": a tiny paint program in the home page's sidebar, sized like a
// real 160 x 600 banner ad.
// Works on any element with data-paint. The canvas is drawn at low resolution and
// scaled up with chunky pixels. The drawing is kept in this visitor's browser
// (localStorage), and Save downloads it as banner-ad.jpg.
(function () {
  var COLORS = [
    ['Black', '#000000'], ['Gray', '#808080'], ['White', '#ffffff'],
    ['Red', '#ff0000'], ['Yellow', '#ffff00'], ['Lime', '#00ff00'],
    ['Aqua', '#00ffff'], ['Blue', '#0000ff'], ['Magenta', '#ff00ff'],
    ['Maroon', '#800000'], ['Green', '#008000'], ['Navy', '#000080']
  ];
  var PAPER = '#ffffff';
  var ERASER_SIZE = 4;
  var STORE_KEY = 'banner-ad-160x600'; // new key, so drawings from the old smaller canvas aren't loaded
  var SAVE_SCALE = 2; // the 80 x 300 drawing grid downloads at banner size, 160 x 600

  document.querySelectorAll('[data-paint]').forEach(function (root) {
    var canvas = root.querySelector('[data-paint-canvas]');
    var palette = root.querySelector('[data-paint-palette]');
    if (!canvas || !palette || !canvas.getContext) return;

    var ctx = canvas.getContext('2d');
    var W = canvas.width, H = canvas.height;
    var color = COLORS[0][1];
    var tool = 'pencil';
    var last = null;

    // ---------- Paper, and any drawing saved from an earlier visit ----------
    ctx.fillStyle = PAPER;
    ctx.fillRect(0, 0, W, H);
    try {
      var saved = localStorage.getItem(STORE_KEY);
      if (saved && saved.indexOf('data:image/png') === 0) {
        var img = new Image();
        img.onload = function () { if (img.width === W && img.height === H) ctx.drawImage(img, 0, 0); };
        img.src = saved;
      }
    } catch (err) { /* storage blocked: start blank */ }

    function remember() {
      try { localStorage.setItem(STORE_KEY, canvas.toDataURL('image/png')); } catch (err) { /* ignore */ }
    }

    // ---------- Palette ----------
    COLORS.forEach(function (c, i) {
      var swatch = document.createElement('button');
      swatch.type = 'button';
      swatch.className = 'paint-swatch';
      swatch.style.background = c[1];
      swatch.setAttribute('aria-label', c[0]);
      swatch.setAttribute('aria-pressed', i === 0 ? 'true' : 'false');
      swatch.addEventListener('click', function () {
        color = c[1];
        palette.querySelectorAll('.paint-swatch').forEach(function (s) {
          s.setAttribute('aria-pressed', s === swatch ? 'true' : 'false');
        });
        setTool('pencil'); // picking a colour goes back to drawing
      });
      palette.appendChild(swatch);
    });

    // ---------- Tools ----------
    var toolButtons = root.querySelectorAll('[data-paint-tool]');
    function setTool(name) {
      tool = name;
      toolButtons.forEach(function (b) {
        b.setAttribute('aria-pressed', b.getAttribute('data-paint-tool') === name ? 'true' : 'false');
      });
    }
    toolButtons.forEach(function (b) {
      b.addEventListener('click', function () { setTool(b.getAttribute('data-paint-tool')); });
    });

    root.querySelector('[data-paint-clear]').addEventListener('click', function () {
      if (!window.confirm('Clear your banner ad?')) return;
      ctx.fillStyle = PAPER;
      ctx.fillRect(0, 0, W, H);
      remember();
    });

    root.querySelector('[data-paint-save]').addEventListener('click', function () {
      var big = document.createElement('canvas');
      big.width = W * SAVE_SCALE;
      big.height = H * SAVE_SCALE;
      var g = big.getContext('2d');
      g.imageSmoothingEnabled = false;
      g.drawImage(canvas, 0, 0, big.width, big.height);
      var link = document.createElement('a');
      link.download = 'banner-ad.jpg';
      link.href = big.toDataURL('image/jpeg', 0.92);
      document.body.appendChild(link);
      link.click();
      link.remove();
    });

    // ---------- Drawing ----------
    function plot(x, y) {
      if (tool === 'eraser') {
        var h = ERASER_SIZE / 2;
        ctx.fillStyle = PAPER;
        ctx.fillRect(x - h, y - h, ERASER_SIZE, ERASER_SIZE);
      } else {
        ctx.fillStyle = color;
        ctx.fillRect(x, y, 1, 1);
      }
    }

    // Solid, hard-edged line between two canvas pixels (Bresenham)
    function line(x0, y0, x1, y1) {
      var dx = Math.abs(x1 - x0), sx = x0 < x1 ? 1 : -1;
      var dy = -Math.abs(y1 - y0), sy = y0 < y1 ? 1 : -1;
      var err = dx + dy;
      for (;;) {
        plot(x0, y0);
        if (x0 === x1 && y0 === y1) break;
        var e2 = 2 * err;
        if (e2 >= dy) { err += dy; x0 += sx; }
        if (e2 <= dx) { err += dx; y0 += sy; }
      }
    }

    function toCanvas(e) {
      var r = canvas.getBoundingClientRect();
      return {
        x: Math.min(W - 1, Math.max(0, Math.floor((e.clientX - r.left) / r.width * W))),
        y: Math.min(H - 1, Math.max(0, Math.floor((e.clientY - r.top) / r.height * H)))
      };
    }

    canvas.addEventListener('pointerdown', function (e) {
      if (e.button !== 0) return;
      e.preventDefault();
      canvas.setPointerCapture(e.pointerId);
      last = toCanvas(e);
      plot(last.x, last.y);
    });
    canvas.addEventListener('pointermove', function (e) {
      if (!last) return;
      var p = toCanvas(e);
      line(last.x, last.y, p.x, p.y);
      last = p;
    });
    function stop() {
      if (!last) return;
      last = null;
      remember();
    }
    canvas.addEventListener('pointerup', stop);
    canvas.addEventListener('pointercancel', stop);

    root.hidden = false;
  });
})();
