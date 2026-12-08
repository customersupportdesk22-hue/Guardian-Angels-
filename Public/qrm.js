var QRM = (function () {
  var ECC = [-1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24], BLK = [-1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9];
  function utf8(s) { var o = [], e = unescape(encodeURIComponent(String(s))); for (var i = 0; i < e.length; i++) o.push(e.charCodeAt(i)); return o; }
  function raw(v) { var r = (16 * v + 128) * v + 64; if (v >= 2) { var n = Math.floor(v / 7) + 2; r -= (25 * n - 10) * n - 55; if (v >= 7) r -= 36; } return r; }
  function mul(x, y) { var z = 0; for (var i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11D); z ^= ((y >>> i) & 1) * x; } return z; }
  function rsDiv(d) { var r = [], i, j, root = 1; for (i = 0; i < d; i++) r.push(0); r[d - 1] = 1; for (i = 0; i < d; i++) { for (j = 0; j < d; j++) { r[j] = mul(r[j], root); if (j + 1 < d) r[j] ^= r[j + 1]; } root = mul(root, 2); } return r; }
  function rsRem(data, div) { var r = div.map(function () { return 0; }); data.forEach(function (b) { var f = b ^ r.shift(); r.push(0); div.forEach(function (c, i) { r[i] ^= mul(c, f); }); }); return r; }
  function codewords(bytes) {
    var v, cap, nb = bytes.length;
    for (v = 1; v <= 14; v++) { cap = Math.floor(raw(v) / 8) - ECC[v] * BLK[v]; if (4 + (v < 10 ? 8 : 16) + 8 * nb <= cap * 8) break; }
    if (v > 14) throw new Error('QR text too long');
    var bits = []; function put(val, n) { for (var i = n - 1; i >= 0; i--) bits.push((val >>> i) & 1); }
    put(4, 4); put(nb, v < 10 ? 8 : 16); bytes.forEach(function (b) { put(b, 8); });
    put(0, Math.min(4, cap * 8 - bits.length)); while (bits.length % 8) bits.push(0);
    for (var pad = 0xEC; bits.length < cap * 8; pad ^= 0xEC ^ 0x11) put(pad, 8);
    var data = []; for (var i = 0; i < bits.length; i += 8) { var b = 0; for (var k = 0; k < 8; k++) b = (b << 1) | bits[i + k]; data.push(b); }
    var nbk = BLK[v], blockEcc = ECC[v], rawCw = Math.floor(raw(v) / 8), short = nbk - rawCw % nbk, shortLen = Math.floor(rawCw / nbk), div = rsDiv(blockEcc), blocks = [], k2 = 0;
    for (i = 0; i < nbk; i++) { var dat = data.slice(k2, k2 + shortLen - blockEcc + (i < short ? 0 : 1)); k2 += dat.length; var ecc = rsRem(dat, div); if (i < short) dat.push(0); blocks.push(dat.concat(ecc)); }
    var out = []; for (i = 0; i < blocks[0].length; i++) blocks.forEach(function (bl, j) { if (i !== shortLen - blockEcc || j >= short) out.push(bl[i]); });
    return { v: v, cw: out };
  }
  function build(v, cw) {
    var size = v * 4 + 17, m = [], fn = [], y, x;
    for (y = 0; y < size; y++) { m.push(new Array(size).fill(false)); fn.push(new Array(size).fill(false)); }
    function set(x, y, c) { m[y][x] = c; fn[y][x] = true; }
    for (var i = 0; i < size; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
    function finder(cx, cy) { for (var dy = -4; dy <= 4; dy++) for (var dx = -4; dx <= 4; dx++) { var d = Math.max(Math.abs(dx), Math.abs(dy)), xx = cx + dx, yy = cy + dy; if (xx >= 0 && xx < size && yy >= 0 && yy < size) set(xx, yy, d !== 2 && d !== 4); } }
    finder(3, 3); finder(size - 4, 3); finder(3, size - 4);
    var ap = []; if (v > 1) { var na = Math.floor(v / 7) + 2, step = Math.ceil((v * 4 + 4) / (na * 2 - 2)) * 2; ap = [6]; for (var pos = size - 7; ap.length < na; pos -= step) ap.splice(1, 0, pos); }
    ap.forEach(function (cy, a) { ap.forEach(function (cx, b) { if ((a === 0 && b === 0) || (a === 0 && b === ap.length - 1) || (a === ap.length - 1 && b === 0)) return; for (var dy = -2; dy <= 2; dy++) for (var dx = -2; dx <= 2; dx++) set(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1); }); });
    function format(mask) {
      var d = (0 << 3) | mask, r = d; for (var i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537);
      var bits = ((d << 10) | r) ^ 0x5412; function bit(i) { return ((bits >>> i) & 1) !== 0; }
      for (i = 0; i <= 5; i++) set(8, i, bit(i)); set(8, 7, bit(6)); set(8, 8, bit(7)); set(7, 8, bit(8)); for (i = 9; i < 15; i++) set(14 - i, 8, bit(i));
      for (i = 0; i < 8; i++) set(size - 1 - i, 8, bit(i)); for (i = 8; i < 15; i++) set(8, size - 15 + i, bit(i)); set(8, size - 8, true);
    }
    format(0);
    if (v >= 7) { var r = v; for (i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1F25); var vb = (v << 12) | r; for (i = 0; i < 18; i++) { var c = ((vb >>> i) & 1) !== 0, a = size - 11 + i % 3, b = Math.floor(i / 3); set(a, b, c); set(b, a, c); } }
    var k = 0; for (var right = size - 1; right >= 1; right -= 2) { if (right === 6) right = 5; for (var vert = 0; vert < size; vert++) for (var j = 0; j < 2; j++) { x = right - j; y = ((right + 1) & 2) === 0 ? size - 1 - vert : vert; if (!fn[y][x] && k < cw.length * 8) { m[y][x] = ((cw[k >>> 3] >>> (7 - (k & 7))) & 1) !== 0; k++; } } }
    function mask(mk) { for (var y = 0; y < size; y++) for (var x = 0; x < size; x++) { if (fn[y][x]) continue; var inv; switch (mk) { case 0: inv = (x + y) % 2 === 0; break; case 1: inv = y % 2 === 0; break; case 2: inv = x % 3 === 0; break; case 3: inv = (x + y) % 3 === 0; break; case 4: inv = (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0; break; case 5: inv = x * y % 2 + x * y % 3 === 0; break; case 6: inv = (x * y % 2 + x * y % 3) % 2 === 0; break; default: inv = ((x + y) % 2 + x * y % 3) % 2 === 0; } if (inv) m[y][x] = !m[y][x]; } }
    function penalty() {
      var p = 0, y, x, dark = 0, lines = [];
      for (y = 0; y < size; y++) { var row = '', col = ''; for (x = 0; x < size; x++) { row += m[y][x] ? '1' : '0'; col += m[x][y] ? '1' : '0'; if (m[y][x]) dark++; } lines.push(row, col); }
      lines.forEach(function (s) { var run = 1; for (var i = 1; i <= s.length; i++) { if (s[i] === s[i - 1]) run++; else { if (run >= 5) p += 3 + run - 5; run = 1; } } p += 40 * ((s.match(/10111010000/g) || []).length + (s.match(/00001011101/g) || []).length); });
      for (y = 0; y < size - 1; y++) for (x = 0; x < size - 1; x++) { var c = m[y][x]; if (c === m[y][x + 1] && c === m[y + 1][x] && c === m[y + 1][x + 1]) p += 3; }
      p += (Math.ceil(Math.abs(dark * 20 - size * size * 10) / (size * size)) - 1) * 10; return p;
    }
    var best = 0, bp = Infinity; for (var mk = 0; mk < 8; mk++) { mask(mk); format(mk); var pn = penalty(); if (pn < bp) { bp = pn; best = mk; } mask(mk); }
    mask(best); format(best); return m;
  }
  function matrix(text) { var c = codewords(utf8(text)); return build(c.v, c.cw); }
  function svg(text, px, fg) {
    var m = matrix(text), n = m.length, q = 4, d = '';
    for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) if (m[y][x]) { var x0 = x; while (x + 1 < n && m[y][x + 1]) x++; d += 'M' + (x0 + q) + ' ' + (y + q) + 'h' + (x - x0 + 1) + 'v1h-' + (x - x0 + 1) + 'z'; }
    var s = n + q * 2; return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + s + ' ' + s + '" width="' + (px || 140) + '" height="' + (px || 140) + '" shape-rendering="crispEdges" role="img" aria-label="Ticket QR code"><rect width="' + s + '" height="' + s + '" fill="#fff"/><path d="' + d + '" fill="' + (fg || '#000') + '"/></svg>';
  }
  return { matrix: matrix, svg: svg };
})();
