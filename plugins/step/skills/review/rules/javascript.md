# Rule JavaScript / jQuery

Áp dụng cho `.js`, `.jsx`, `.mjs`, `.cjs` và `<script>` nội tuyến trong mọi file markup.
File `.ts`/`.tsx` dùng các rule này cộng thêm `typescript.md`.

---

## VER: Cú pháp phù hợp version

### JS-VER-01 · Cú pháp/API mới hơn baseline trình duyệt
- Tiêu chí: VER · Mức độ: High
- Báo khi: script chạy trên baseline cũ hơn tính năng (cú pháp: khi không qua Babel/bundler;
  API runtime: khi không có polyfill, kể cả code qua bundler vì bundler chỉ hạ cú pháp):
  - ES2015: `let`/`const`, arrow `=>`, template literal, `class`, destructuring, spread,
    default param, `Promise`, `Map`/`Set`, `for...of`.
  - ES2016–ES2022: `Array.prototype.includes`, `**`, `async`/`await`, `Object.entries`/`values`,
    `padStart`, `?.`, `??`, `??=`, `Array.prototype.flat`, class field `#x`, static block,
    top-level `await`, `at()`, `Object.hasOwn`.
  - ES2023+: `findLast`/`findLastIndex`, `toSorted`/`toReversed`/`toSpliced`/`with` (2023);
    `Object.groupBy`/`Map.groupBy`, `Promise.withResolvers`, regex flag `v` (2024); method của
    `Set` (`union`, `intersection`…), iterator helper, `Promise.try`, `RegExp.escape` (2025).
  - Web API: `fetch`, `URLSearchParams`, `IntersectionObserver`, `Element.closest` (IE), `structuredClone`.
  - Baseline có `Safari >= 15`: `at()`, `Object.hasOwn`, `structuredClone`, `findLast` cần Safari
    15.4; class static block cần 16.4; `Object.groupBy`/`Promise.withResolvers` cần 17.4.
  Một lỗi cú pháp làm **cả file** script không chạy trên trình duyệt cũ.
- Không báo khi: cú pháp đã được Babel/bundler hạ cấp và API có polyfill (core-js) cho file đó;
  baseline chưa rõ (ghi Giới hạn).
- Ví dụ:
  ```js
  // Sai (baseline ES5 / IE11)
  const total = items.reduce((s, x) => s + x.price, 0);
  // Đúng
  var total = items.reduce(function (s, x) { return s + x.price; }, 0);
  ```
- Tham chiếu: MDN, Browser compatibility tables

### JS-VER-02 · Style ES5 trong dự án chuẩn ES6+
- Tiêu chí: VER · Mức độ: Low
- Báo khi: `style.javascript` là ES6+ (hoặc đa số code dự án là ES6+) mà code dùng `var`,
  `var self = this`/`.bind(this)` thay arrow, nối chuỗi thay template literal, class kiểu
  `prototype`, callback lồng nhau thay `Promise`/`async`, `arguments` thay rest param.
- Không báo khi: file trong `legacy`; file vốn hoàn toàn ES5 và thay đổi nhỏ giữ style file (BRANCH).
- Ví dụ:
  ```js
  // Sai
  var self = this; $.get(url, function (d) { self.render('Tên: ' + d.name); });
  // Đúng
  const d = await (await fetch(url)).json(); this.render(`Tên: ${d.name}`);
  ```

### JS-VER-03 · jQuery trong dự án chuẩn JS thuần/framework
- Tiêu chí: VER · Mức độ: Medium
- Báo khi: `style.javascript` là `es6`/framework mà code mới dùng `$.ajax`, `$(document).ready`,
  thao tác DOM bằng jQuery; component React/Vue/Angular sửa DOM trực tiếp bằng jQuery.
- Không báo khi: `style.javascript` là `jquery`; file legacy vốn viết bằng jQuery.
- Ví dụ:
  ```js
  // Sai
  $('#save').click(function () { $.post('/api/save', data); });
  // Đúng
  document.getElementById('save').addEventListener('click', () => api.save(data));
  ```

### JS-VER-04 · API jQuery đã gỡ/khai tử ở version đang dùng
- Tiêu chí: VER · Mức độ: High (đã gỡ) hoặc Medium (khai tử)
- Báo khi (theo version jQuery của dự án):
  - Gỡ ở 1.9: `.live()`, `.die()`, `$.browser`, `.toggle(fn, fn)`, `.selector`.
  - Gỡ ở 3.0: `.size()`, `.andSelf()`, `.load(fn)`/`.unload(fn)`/`.error(fn)` (sự kiện),
    jqXHR `.success()`/`.error()`/`.complete()`, `$(document).on('ready', ...)`.
  - Khai tử ở 3.x: `.bind()`/`.unbind()`, `.delegate()`/`.undelegate()`, `$.parseJSON`,
    `$.isArray`, `$.trim`, `$.type`, `$.isFunction`, `$.isNumeric`, `$.isWindow`, `$.camelCase`,
    `$.now`, `$.proxy`, `.hover()`, các shorthand `.click()`, `.change()`... (3.3+).
  - Gỡ ở 4.0: các hàm tiện ích đã khai tử ở 3.x (`$.trim`, `$.isArray`, `$.parseJSON`, `$.type`,
    `$.isFunction`, `$.isNumeric`, `$.isWindow`, `$.camelCase`, `$.now`, `$.nodeName`); bỏ hỗ trợ IE < 11.
- Ví dụ:
  ```js
  // Sai
  $('.row').live('click', handler); $.ajax(opts).success(done);
  // Đúng
  $(document).on('click', '.row', handler); $.ajax(opts).done(done);
  ```
- Tham chiếu: jQuery API docs, Deprecated / Removed; jQuery Core 3.0 Upgrade Guide

### JS-VER-05 · API JS/DOM khai tử hoặc gây chặn
- Tiêu chí: VER · Mức độ: Medium
- Báo khi: `$.ajax({ async: false })`/XHR đồng bộ; `document.write` sau khi trang tải;
  `escape`/`unescape`; `with`; `arguments.callee`; `String.prototype.substr`;
  `event.keyCode`/`which` (dùng `event.key`); `__proto__`.
- Ví dụ:
  ```js
  // Sai
  $.ajax({ url, async: false, success: fill });
  // Đúng
  $.ajax({ url }).done(fill).fail(showError);
  ```
- Tham chiếu: MDN, Deprecated and obsolete features

---

## NULL: Edge case và null/undefined

### JS-NULL-01 · Dùng response AJAX/fetch khi chưa kiểm tra
- Tiêu chí: NULL · Mức độ: High/OWASP
- OWASP: A10:2025 Mishandling of Exceptional Conditions (CWE-252, CWE-476)
- Báo khi: trong `success`/`.done`/`.then` dùng `data.x.y`, `data.items.length`,
  `data[0]` mà không kiểm tra `data`/thuộc tính tồn tại; `fetch` gọi `.json()` khi chưa kiểm
  tra `response.ok`; `JSON.parse(text)` không `try/catch`.
- Không báo khi: đã có guard (`if (!data || !data.items) return;`, `data?.items ?? []`).
- Ví dụ:
  ```js
  // Sai
  $.getJSON(url, function (data) { $('#name').text(data.patient.name); });
  // Đúng
  $.getJSON(url, function (data) {
    if (!data || !data.patient) { showEmpty(); return; }
    $('#name').text(data.patient.name);
  });
  ```

### JS-NULL-02 · Request không xử lý lỗi
- Tiêu chí: NULL · Mức độ: High/OWASP
- OWASP: A10:2025 Mishandling of Exceptional Conditions (CWE-248, CWE-755)
- Báo khi: `$.ajax`/`$.get`/`$.post` không có `error`/`.fail`; `fetch(...).then(...)` không
  có `.catch`; `await` request không nằm trong `try/catch`; Promise bị bỏ rơi (không
  `await`, không `.catch`) ở chỗ lỗi phải báo cho người dùng.
- Không báo khi: có handler lỗi toàn cục (`$(document).ajaxError`, `$.ajaxSetup({ error })`,
  `unhandledrejection`) và nó thông báo lỗi.
- Ví dụ:
  ```js
  // Sai
  fetch(url).then(r => r.json()).then(render);
  // Đúng
  fetch(url)
    .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(render)
    .catch(showError);
  ```
- Tham chiếu: MDN, Using the Fetch API

### JS-NULL-03 · Kết quả DOM query dùng ngay
- Tiêu chí: NULL · Mức độ: High/OWASP
- OWASP: A10:2025 Mishandling of Exceptional Conditions (CWE-476)
- Báo khi: kết quả `getElementById`, `querySelector`, `closest`, `$(sel)[0]`, `$(sel).get(0)`
  được truy cập thuộc tính/gắn sự kiện ngay khi phần tử có thể không tồn tại (render có
  điều kiện, trang dùng chung script, partial view).
- Không báo khi: jQuery collection dùng qua method jQuery (an toàn khi rỗng), trừ khi logic
  cần phần tử tồn tại (`.val()` trả `undefined` rồi đem gửi đi) → kiểm tra `.length`.
- Ví dụ:
  ```js
  // Sai
  document.querySelector('#btnSave').addEventListener('click', save);
  // Đúng
  const btn = document.querySelector('#btnSave');
  if (btn) btn.addEventListener('click', save);
  ```

### JS-NULL-04 · Truy cập index/kết quả tìm kiếm có thể rỗng
- Tiêu chí: NULL · Mức độ: High/OWASP
- OWASP: A10:2025 Mishandling of Exceptional Conditions (CWE-476, CWE-754)
- Báo khi: `arr[0].x` khi mảng có thể rỗng; `str.split('-')[1].trim()`; kết quả
  `match()`/`exec()` (null khi không khớp), `find()` (undefined) dùng ngay.
- Ví dụ:
  ```js
  // Sai
  const year = text.match(/(\d{4})/)[1];
  // Đúng
  const m = text.match(/(\d{4})/); const year = m ? m[1] : null;
  ```

### JS-NULL-05 · Loop trên dữ liệu có thể null
- Tiêu chí: NULL · Mức độ: High/OWASP
- OWASP: A10:2025 Mishandling of Exceptional Conditions (CWE-476)
- Báo khi: `for (i < x.length)`, `.forEach`, `.map`, `$.each(x, ...)`, `for...of` trên giá trị
  đến từ response, storage, tham số hàm public, kết quả hàm có thể trả null/undefined.
- Ví dụ:
  ```js
  // Sai
  res.list.forEach(addRow);
  // Đúng
  (res && Array.isArray(res.list) ? res.list : []).forEach(addRow);
  ```

### JS-NULL-06 · Dữ liệu từ storage/URL/input chưa kiểm tra
- Tiêu chí: NULL · Mức độ: Medium/OWASP
- OWASP: A10:2025 Mishandling of Exceptional Conditions (CWE-754)
- Báo khi: `JSON.parse(localStorage.getItem(k))` rồi dùng thuộc tính (null/chuỗi hỏng);
  `parseInt` không radix hoặc không kiểm tra `NaN`; `new URLSearchParams(...).get(k)` dùng
  như chuỗi chắc chắn có; `Number(x)` không kiểm tra `Number.isNaN`.
- Ví dụ:
  ```js
  // Sai
  const page = parseInt(params.get('page'));
  // Đúng
  const page = Number.parseInt(params.get('page') ?? '1', 10) || 1;
  ```

---

## LOOP: Loop vô hạn, retry vô hạn

### JS-LOOP-01 · Vòng lặp không có điểm thoát
- Tiêu chí: LOOP · Mức độ: Critical
- Báo khi: `while (true)`, `for (;;)`, `do...while(true)` không có `break`/`return`/`throw`
  đi tới được; điều kiện không đổi trong thân vòng lặp; biến đếm không tăng ở mọi nhánh
  (`continue` nhảy qua bước tăng).
- Ví dụ:
  ```js
  // Sai
  let i = 0; while (i < n) { if (skip(i)) continue; i++; }
  // Đúng
  for (let i = 0; i < n; i++) { if (skip(i)) continue; ... }
  ```

### JS-LOOP-02 · Retry request không giới hạn
- Tiêu chí: LOOP · Mức độ: Critical (không giới hạn) hoặc High (có giới hạn, không delay)
- Báo khi: gọi lại chính hàm request trong `.fail`/`error`/`catch` không có bộ đếm; retry
  bằng `setTimeout` đệ quy không có số lần tối đa; retry không có delay/backoff.
- Ví dụ:
  ```js
  // Sai
  function load() { $.get(url).done(render).fail(load); }
  // Đúng
  function load(attempt = 1) {
    return $.get(url).done(render).fail(() => {
      if (attempt >= 3) return showError();
      setTimeout(() => load(attempt + 1), 1000 * 2 ** attempt);
    });
  }
  ```

### JS-LOOP-03 · `setInterval`/polling không dừng
- Tiêu chí: LOOP · Mức độ: High
- Báo khi: `setInterval` không có `clearInterval` khi xong/lỗi/rời trang/unmount;
  `setInterval` gọi request bất đồng bộ (request chồng nhau khi chậm); polling không có
  thời hạn tối đa.
- Ví dụ:
  ```js
  // Sai
  setInterval(() => $.get('/status').done(update), 1000);
  // Đúng
  let stop = false; const deadline = Date.now() + 120000;
  (function poll() {
    if (stop || Date.now() > deadline) return;
    $.get('/status').done(s => { update(s); if (!s.done) setTimeout(poll, 2000); })
      .fail(showError);
  })();
  ```

### JS-LOOP-04 · Đệ quy/sự kiện tự kích hoạt lại
- Tiêu chí: LOOP · Mức độ: Critical
- Báo khi: hàm đệ quy không có điều kiện dừng; handler `change`/`input` gọi
  `.trigger('change')`/`dispatchEvent` cùng sự kiện trên cùng phần tử; `MutationObserver`
  sửa chính node đang quan sát; React `useEffect` đặt state nằm trong dependency của
  chính nó không có điều kiện (render vô hạn); setter tự gán chính nó.
- Ví dụ:
  ```js
  // Sai
  $('#qty').on('change', function () { $(this).val(fix(this.value)).trigger('change'); });
  // Đúng
  $('#qty').on('change', function () { const v = fix(this.value); if (v !== this.value) this.value = v; });
  ```

### JS-LOOP-05 · Sửa mảng đang duyệt
- Tiêu chí: LOOP · Mức độ: High
- Báo khi: `splice` trong `for` tăng dần (bỏ sót phần tử); `push` vào mảng đang `for...of`
  / `forEach` (có thể không dừng).
- Ví dụ:
  ```js
  // Sai
  for (let i = 0; i < rows.length; i++) if (rows[i].del) rows.splice(i, 1);
  // Đúng
  rows = rows.filter(r => !r.del);
  ```

### JS-LOOP-06 · Gắn event handler lặp lại
- Tiêu chí: LOOP · Mức độ: Medium
- Báo khi: `.on('click', ...)`/`addEventListener` nằm trong hàm được gọi nhiều lần (sau mỗi
  AJAX, mỗi lần mở modal) không `.off` trước hoặc không dùng delegation → handler chạy N lần.
- Ví dụ:
  ```js
  // Sai
  function openModal() { $('#ok').on('click', submit); }
  // Đúng
  $(document).on('click', '#ok', submit);   // gắn một lần
  ```

---

## SEC: Bảo mật

### JS-SEC-01 · Chèn dữ liệu vào HTML không encode (DOM XSS)
- Tiêu chí: SEC · Mức độ: Critical/OWASP
- OWASP: A05:2025 Injection (CWE-79)
- Báo khi: dữ liệu từ response, URL (`location`, `URLSearchParams`, `hash`), input,
  storage đi vào `.html()`, `.append()`/`.prepend()`/`.after()`/`.before()` với chuỗi HTML,
  `$('<div>' + x + '</div>')`, `innerHTML`, `outerHTML`, `insertAdjacentHTML`,
  `document.write`, React `dangerouslySetInnerHTML`, Vue `v-html`.
- Không báo khi: dùng `.text()`, `textContent`, `createElement`, template engine tự encode;
  nội dung qua sanitizer (DOMPurify). Nguồn dữ liệu chưa rõ → `Cần xác minh`.
- Ví dụ:
  ```js
  // Sai
  $('#list').append('<li>' + item.name + '</li>');
  // Đúng
  $('<li>').text(item.name).appendTo('#list');
  ```
- Tham chiếu: OWASP DOM based XSS Prevention Cheat Sheet

### JS-SEC-02 · Thực thi code động
- Tiêu chí: SEC · Mức độ: Critical/OWASP
- OWASP: A05:2025 Injection (CWE-95)
- Báo khi: `eval`, `new Function`, `setTimeout`/`setInterval` với tham số chuỗi,
  `$.globalEval`, gán `on*` bằng chuỗi; jQuery `$(x)` với `x` từ input/URL (jQuery < 3 hiểu
  chuỗi có `<` là HTML).
- Ví dụ:
  ```js
  // Sai
  setTimeout('refresh(' + id + ')', 1000); $(location.hash).show();
  // Đúng
  setTimeout(() => refresh(id), 1000); $(document.getElementById(location.hash.slice(1))).show();
  ```
- Tham chiếu: MDN, eval() – Never use eval()!

### JS-SEC-03 · Redirect / URL từ dữ liệu ngoài
- Tiêu chí: SEC · Mức độ: High/OWASP
- OWASP: A01:2025 Broken Access Control (CWE-601)
- Báo khi: `location.href`/`location.assign`/`window.open`/`a.href`/`iframe.src` nhận URL từ
  query string, hash, response, `postMessage` mà không kiểm tra; cho phép `javascript:` URL.
- Ví dụ:
  ```js
  // Sai
  location.href = new URLSearchParams(location.search).get('next');
  // Đúng
  const next = new URLSearchParams(location.search).get('next') || '/';
  location.href = next.startsWith('/') && !next.startsWith('//') ? next : '/';
  ```
- Tham chiếu: OWASP Unvalidated Redirects and Forwards Cheat Sheet

### JS-SEC-04 · Bí mật trong code phía client
- Tiêu chí: SEC · Mức độ: Critical/OWASP (credential thật) hoặc Medium/OWASP (token lưu `localStorage`)
- OWASP: A07:2025 Authentication Failures (CWE-798); A01:2025 Broken Access Control (CWE-922)
- Báo khi: API key bí mật, password, connection string, private key nằm trong JS gửi xuống
  trình duyệt; token đăng nhập lưu `localStorage`/`sessionStorage` (đọc được khi có XSS).
- Không báo khi: key công khai theo thiết kế (Google Maps key có giới hạn domain, publishable key).
- Tham chiếu: OWASP HTML5 Security Cheat Sheet (Local Storage)

### JS-SEC-05 · `postMessage` không kiểm tra origin
- Tiêu chí: SEC · Mức độ: High/OWASP
- OWASP: A07:2025 Authentication Failures (CWE-346)
- Báo khi: listener `message` dùng `event.data` mà không kiểm tra `event.origin`;
  `postMessage(dataNhạyCảm, '*')`.
- Ví dụ:
  ```js
  // Đúng
  window.addEventListener('message', e => { if (e.origin !== TRUSTED) return; handle(e.data); });
  ```
- Tham chiếu: MDN, Window.postMessage() – Security concerns

### JS-SEC-06 · Kiểm tra quyền/validate chỉ ở client
- Tiêu chí: SEC · Mức độ: Medium/OWASP
- OWASP: A06:2025 Insecure Design (CWE-602)
- Báo khi: quyền thể hiện bằng ẩn nút/menu, validate giá/số lượng/role chỉ trong JS, giá trị
  quan trọng (giá, quyền, ID chủ sở hữu) gửi từ hidden field/JS mà phía server không thấy kiểm tra lại.
  Thường là `Cần xác minh` khi không thấy code server.
- Tham chiếu: OWASP Input Validation Cheat Sheet

### JS-SEC-07 · Node.js: lệnh, đường dẫn, SQL từ input
- Tiêu chí: SEC · Mức độ: Critical/OWASP
- OWASP: A05:2025 Injection (CWE-78, CWE-89); A01:2025 Broken Access Control (CWE-22)
- Báo khi: `child_process.exec`/`execSync` với chuỗi có input; `fs.*` với đường dẫn từ request
  không chuẩn hóa/giới hạn; câu SQL ghép chuỗi trong `mysql`/`pg`/`mssql`.
- Ví dụ:
  ```js
  // Sai
  pool.query(`SELECT * FROM users WHERE id = ${req.params.id}`);
  // Đúng
  pool.query('SELECT * FROM users WHERE id = $1', [req.params.id]);
  ```
- Tham chiếu: OWASP Node.js Security Cheat Sheet

### JS-SEC-08 · Prototype pollution
- Tiêu chí: SEC · Mức độ: High/OWASP
- OWASP: A08:2025 Software or Data Integrity Failures (CWE-1321, thuộc CWE-915)
- Báo khi: deep merge object từ input (`$.extend(true, {}, input)` với jQuery < 3.4, hàm merge tự
  viết); gán `obj[key] = value` với `key` từ input mà không chặn `__proto__`/`constructor`/`prototype`.
- Tham chiếu: OWASP Prototype Pollution Prevention Cheat Sheet

### JS-SEC-09 · Log dữ liệu nhạy cảm ra console
- Tiêu chí: SEC · Mức độ: Low/OWASP (Medium/OWASP nếu là dữ liệu cá nhân/sức khỏe/token)
- OWASP: A09:2025 Security Logging and Alerting Failures (CWE-532)
- Báo khi: `console.log` token, password, response chứa dữ liệu cá nhân trong code phát hành.

### JS-SEC-10 · Node.js: server gọi URL lấy từ dữ liệu ngoài (SSRF)
- Tiêu chí: SEC · Mức độ: Critical/OWASP
- OWASP: A01:2025 Broken Access Control (CWE-918)
- Báo khi: code chạy phía server (`fetch`, `axios`, `got`, `http.get`, headless browser
  `page.goto`) nhận URL/host từ `req.query`, `req.body`, DB do người dùng nhập mà không kiểm tra
  scheme, whitelist host, chặn địa chỉ nội bộ (`localhost`, dải IP private, `169.254.169.254`)
  và redirect.
- Không báo khi: code chạy trên trình duyệt (gọi từ client không phải SSRF, xem JS-SEC-03); URL
  ghép từ base cố định, input chỉ là path/ID đã kiểm tra.
- Ví dụ:
  ```js
  // Sai
  const r = await axios.get(req.query.url);
  // Đúng
  const u = new URL(req.query.url);
  if (u.protocol !== 'https:' || !ALLOWED_HOSTS.has(u.hostname)) return res.sendStatus(400);
  const r = await axios.get(u.href, { maxRedirects: 0 });
  ```
- Tham chiếu: OWASP Server-Side Request Forgery Prevention Cheat Sheet

### JS-SEC-11 · Node.js: JWT, CORS, cookie phiên cấu hình yếu
- Tiêu chí: SEC · Mức độ: Critical/OWASP (JWT không kiểm tra chữ ký/hạn) hoặc High/OWASP (CORS, cookie phiên)
- OWASP: A07:2025 Authentication Failures (CWE-287); A04:2025 Cryptographic Failures (CWE-347); A02:2025 Security Misconfiguration (CWE-942, CWE-614, CWE-1004)
- Báo khi: dùng `jwt.decode()` thay `jwt.verify()` để xác thực; `jwt.verify` không giới hạn
  `algorithms` hoặc cho `'none'`; `ignoreExpiration: true`; secret JWT/session viết cứng hoặc ngắn;
  `cors({ origin: true, credentials: true })`, `origin: '*'` cùng credentials, hoặc trả lại nguyên
  `req.headers.origin`; `express-session`/`cookie-session` có `cookie.secure: false` hay
  `httpOnly: false` trên production.
- Không báo khi: môi trường dev tách riêng có điều kiện `NODE_ENV !== 'production'`; API công khai
  không xác thực.
- Ví dụ:
  ```js
  // Sai
  const user = jwt.decode(req.headers.authorization.split(' ')[1]);
  // Đúng
  const user = jwt.verify(token, publicKey, { algorithms: ['RS256'], issuer: ISS, audience: AUD });
  ```
- Tham chiếu: OWASP JSON Web Token Cheat Sheet; OWASP Node.js Security Cheat Sheet

### JS-SEC-12 · Thư viện JS có lỗ hổng đã công bố hoặc hết hỗ trợ
- Tiêu chí: SEC · Mức độ: High/OWASP (version có lỗ hổng đã công bố) hoặc Medium/OWASP (hết hỗ trợ, chưa thấy lỗ hổng cụ thể)
- OWASP: A03:2025 Software Supply Chain Failures (CWE-1104, CWE-1395)
- Báo khi: `package.json`/lock file, `<script src>`, tên/comment đầu file trong `Scripts/`,
  `wwwroot/lib`, `vendor/` cho thấy version trong dải lỗ hổng đã công bố: jQuery < 3.5.0 (XSS khi
  chèn HTML), jQuery UI < 1.13.0 (XSS), Bootstrap 3 < 3.4.1 hoặc 4 < 4.3.1 (XSS qua tooltip/
  `data-template`), lodash < 4.17.21 (prototype pollution, command injection), moment < 2.29.4
  (ReDoS), axios < 0.21.1 (SSRF); thư viện hết hỗ trợ: AngularJS 1.x, Angular major đã hết hỗ trợ,
  Bootstrap 3/4, jQuery 1.x/2.x.
- Không báo khi: `devDependencies` chỉ dùng lúc build/test → hạ một bậc. Version nằm trong dải ghi
  ở rule → `Chắc chắn`; thư viện khác → `Cần xác minh: đối chiếu version với advisory (GitHub
  Advisory Database, NVD)`.
- Ví dụ:
  ```html
  <!-- Sai -->
  <script src="~/Scripts/jquery-1.12.4.min.js"></script>
  <!-- Đúng -->
  <script src="~/Scripts/jquery-3.7.1.min.js"></script>
  ```
- Tham chiếu: OWASP Vulnerable Dependency Management Cheat Sheet

### JS-SEC-13 · Token/dữ liệu nhạy cảm trên URL
- Tiêu chí: SEC · Mức độ: Medium/OWASP
- OWASP: A06:2025 Insecure Design (CWE-598)
- Báo khi: JS đặt token, mật khẩu, OTP, mã định danh cá nhân vào query string
  (`location.href = '/x?token=' + t`, `fetch('/api?password=' + p)`, `$.get(url, { password })`);
  đọc token từ `location.search`/`hash` mà không xóa khỏi URL (`history.replaceState`) sau khi dùng.
- Không báo khi: token một lần, hết hạn ngắn của luồng đặt lại mật khẩu, bị xóa khỏi URL ngay.
- Ví dụ:
  ```js
  // Sai
  location.href = `/report?token=${token}`;
  // Đúng
  await fetch('/report', { method: 'POST', headers: { Authorization: `Bearer ${token}` } });
  ```
- Tham chiếu: OWASP REST Security Cheat Sheet (Sensitive information in HTTP requests)
