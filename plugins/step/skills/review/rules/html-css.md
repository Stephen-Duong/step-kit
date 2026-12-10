# Rule HTML / CSS

Áp dụng cho `.html`, `.htm`, phần markup của `.cshtml`/`.razor`/`.aspx`/`.ascx`/`.master`,
và `.css`/`.scss`/`.less`. Code C# trong view theo `csharp.md`; `<script>` nội tuyến theo
`javascript.md`.

HTML/CSS không có rule NULL và LOOP riêng: null trong view thuộc C#
(`@Model.X.Y` → `csharp.md`), vòng lặp trong script thuộc JS.

---

## VER: Cú pháp phù hợp version

### HTML-VER-01 · Thẻ/thuộc tính HTML đã khai tử
- Tiêu chí: VER · Mức độ: Low (Medium khi thiếu doctype)
- Báo khi: `<center>`, `<font>`, `<marquee>`, `<blink>`, `<big>`, `<strike>`, `<tt>`,
  `<frameset>`/`<frame>`, `<acronym>`, `<applet>`; thuộc tính trình bày `align`, `bgcolor`,
  `border`/`cellpadding`/`cellspacing` trên `<table>`, `width`/`height` trên `<td>`,
  `language="javascript"`; thiếu `<!DOCTYPE html>` (trang chạy quirks mode).
- Không báo khi: file trong `legacy`; template email HTML (vẫn cần thuộc tính bảng cũ).
- Ví dụ:
  ```html
  <!-- Sai -->
  <center><font color="red">Lỗi</font></center>
  <!-- Đúng -->
  <p class="text-center text-danger">Lỗi</p>
  ```
- Tham chiếu: MDN, Obsolete and deprecated HTML elements

### HTML-VER-02 · Script/style nội tuyến trong code chuẩn tách lớp
- Tiêu chí: VER · Mức độ: Low
- Báo khi: code mới dùng `onclick="..."`, `onchange="..."`, `href="javascript:..."`,
  `style="..."` dài trong dự án đã chuẩn gắn sự kiện bằng JS và class CSS (hoặc có CSP cấm
  inline script).
- Không báo khi: file legacy; style động một thuộc tính do server tính (ví dụ `width` thanh tiến độ).
- Ví dụ:
  ```html
  <!-- Sai -->
  <a href="javascript:void(0)" onclick="del(5)">Xóa</a>
  <!-- Đúng -->
  <button type="button" class="js-delete" data-id="5">Xóa</button>
  ```

### HTML-VER-03 · Hack riêng cho IE cũ
- Tiêu chí: VER · Mức độ: Low
- Báo khi: conditional comment `<!--[if IE]>`, `X-UA-Compatible` ép chế độ IE7/8/9,
  `behavior:`/`.htc` khi baseline không còn hỗ trợ IE.
- Không báo khi: baseline vẫn có IE.

### CSS-VER-01 · Thuộc tính CSS mới hơn baseline trình duyệt
- Tiêu chí: VER · Mức độ: High (baseline có IE11/trình duyệt cũ) hoặc Medium (còn lại)
- Báo khi: dùng mà không có fallback: biến `var(--x)` (IE11), `grid` (IE11 chỉ cú pháp cũ),
  `gap` cho flex, `aspect-ratio`, `inset`, `:is()`/`:where()`/`:has()`, container query,
  CSS nesting gốc, `@layer`, `clamp()`, `dvh`/`svh`, `color-mix()`.
- Không báo khi: có fallback khai báo trước; có PostCSS/Autoprefixer xử lý; baseline chưa rõ.
- Ví dụ:
  ```css
  /* Sai (baseline IE11) */
  .card { color: var(--primary); }
  /* Đúng */
  .card { color: #0d6efd; color: var(--primary); }
  ```
- Tham chiếu: MDN, Browser compatibility tables

### CSS-VER-02 · Hack/prefix CSS cũ
- Tiêu chí: VER · Mức độ: Low
- Báo khi: star/underscore hack (`*zoom`, `_height`), `filter: progid:DXImageTransform...`,
  prefix không còn cần (`-webkit-border-radius`, `-moz-box-shadow`) khi có Autoprefixer
  hoặc baseline hiện đại; `!important` dày đặc trong code mới để đè style.
- Không báo khi: file legacy; baseline có IE.

---

## SEC: Bảo mật

### HTML-SEC-01 · Xuất dữ liệu không encode trong template
- Tiêu chí: SEC · Mức độ: Critical/OWASP
- OWASP: A05:2025 Injection (CWE-79)
- Báo khi: Razor `@Html.Raw(x)`; ASPX `<%= x %>` (không encode) thay vì `<%: x %>`; Handlebars
  `{{{x}}}`; Vue `v-html`; dữ liệu server viết vào `<script>` không encode JS
  (`var name = '@Model.Name';`, `'<%= Name %>'`).
- Không báo khi: `x` là HTML do hệ thống sinh, không chứa dữ liệu người dùng; đã sanitize.
  Angular `[innerHTML]` được Angular tự sanitize: chỉ báo theo TS-SEC-01 (Low khi nội dung từ
  người dùng, Critical khi giá trị đã qua `bypassSecurityTrustHtml`).
  Nguồn chưa rõ → `Cần xác minh`.
- Ví dụ:
  ```cshtml
  @* Sai *@
  <div>@Html.Raw(Model.Comment)</div>
  <script>var name = '@Model.Name';</script>
  @* Đúng *@
  <div>@Model.Comment</div>
  <script>var name = @Html.Raw(Json.Encode(Model.Name));</script>
  ```
- Tham chiếu: OWASP Cross Site Scripting Prevention Cheat Sheet

### HTML-SEC-02 · Form POST thiếu anti-forgery token, form gửi dữ liệu nhạy cảm sai cách
- Tiêu chí: SEC · Mức độ: High/OWASP
- OWASP: A01:2025 Broken Access Control (CWE-352); A06:2025 Insecure Design (CWE-598); A04:2025 Cryptographic Failures (CWE-319)
- Báo khi: form `method="post"` trong MVC thiếu `@Html.AntiForgeryToken()`; form gửi
  password/dữ liệu cá nhân bằng `method="get"`; `action="http://..."` trên site HTTPS.
- Ví dụ:
  ```cshtml
  @using (Html.BeginForm("Save", "Patient", FormMethod.Post)) {
      @Html.AntiForgeryToken()
  }
  ```
- Tham chiếu: OWASP Cross-Site Request Forgery Prevention Cheat Sheet

### HTML-SEC-03 · Tài nguyên `http:` trên trang HTTPS, CDN không có SRI
- Tiêu chí: SEC · Mức độ: High/OWASP (script/style qua http) hoặc Medium/OWASP (thiếu SRI)
- OWASP: A04:2025 Cryptographic Failures (CWE-319); A08:2025 Software or Data Integrity Failures (CWE-829)
- Báo khi: `<script src="http://...">`, `<link href="http://...">`, `<iframe src="http://...">`;
  script/style từ CDN bên ngoài không có `integrity` + `crossorigin`.
- Ví dụ:
  ```html
  <script src="https://code.jquery.com/jquery-3.7.1.min.js"
          integrity="sha256-..." crossorigin="anonymous"></script>
  ```
- Tham chiếu: MDN, Mixed content; MDN, Subresource Integrity

### HTML-SEC-04 · `target="_blank"` thiếu `rel="noopener"`
- Tiêu chí: SEC · Mức độ: Medium/OWASP (Low/OWASP khi baseline chỉ gồm trình duyệt hiện đại)
- OWASP: A06:2025 Insecure Design (CWE-1022)
- Báo khi: liên kết `target="_blank"` tới URL ngoài/URL do người dùng nhập không có
  `rel="noopener noreferrer"`; `window.open(url)` không có `noopener`.
- Ví dụ:
  ```html
  <a href="@Model.Website" target="_blank" rel="noopener noreferrer">Website</a>
  ```
- Tham chiếu: MDN, rel=noopener

### HTML-SEC-05 · `iframe` nhúng nội dung ngoài không `sandbox`; trang cho phép bị nhúng
- Tiêu chí: SEC · Mức độ: Medium/OWASP
- OWASP: A06:2025 Insecure Design (CWE-1021)
- Báo khi: `<iframe>` tới nguồn ngoài/URL người dùng không có `sandbox`; trang có thao tác quan
  trọng (đăng nhập, xác nhận, thanh toán) không thấy `X-Frame-Options`/CSP `frame-ancestors`
  trong `web.config`/middleware (clickjacking) → `Cần xác minh` nếu không thấy cấu hình.
- Ví dụ:
  ```html
  <iframe src="@Model.PreviewUrl" sandbox="allow-scripts"></iframe>
  ```
- Tham chiếu: OWASP Clickjacking Defense Cheat Sheet

### HTML-SEC-06 · Dữ liệu nhạy cảm/tin cậy sai chỗ trong markup
- Tiêu chí: SEC · Mức độ: Medium/OWASP
- OWASP: A06:2025 Insecure Design (CWE-472); A01:2025 Broken Access Control (CWE-359, CWE-615)
- Báo khi: hidden field chứa giá, quyền, ID chủ sở hữu mà server dùng lại không kiểm tra;
  comment HTML chứa password, URL nội bộ, ghi chú debug; dữ liệu cá nhân/sức khỏe render
  vào `data-*` hoặc biến JS không cần thiết; ô nhập số thẻ/mật khẩu không có
  `autocomplete` phù hợp (`cc-number`, `new-password`).
- Tham chiếu: OWASP Web Security Testing Guide, Review webpage content for information leakage

### CSS-SEC-01 · CSS thực thi code hoặc tải từ nguồn không tin cậy
- Tiêu chí: SEC · Mức độ: Medium/OWASP
- OWASP: A05:2025 Injection (CWE-79); A08:2025 Software or Data Integrity Failures (CWE-829)
- Báo khi: `expression()`, `behavior: url(...)`, `-moz-binding`; `@import`/`url()` qua `http:` hoặc
  từ domain không kiểm soát; giá trị style ghép từ input người dùng (`style="color: @Model.Color"`).
- Ví dụ:
  ```cshtml
  @* Sai *@
  <span style="color: @Request["color"]">...</span>
  @* Đúng: chọn từ danh sách class cố định *@
  <span class="@(AllowedColors.Contains(color) ? "text-" + color : "")">...</span>
  ```
- Tham chiếu: OWASP XSS Prevention Cheat Sheet (CSS contexts)
