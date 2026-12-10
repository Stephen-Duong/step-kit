# Quy ước chung của bộ rule

Bộ rule riêng dùng cho `step:review`. Mỗi ngôn ngữ một file; file này định nghĩa
tiêu chí, mức độ, trạng thái, mã rule, version chuẩn và cách thêm rule.

## Bốn tiêu chí

| Mã | Tiêu chí | Câu hỏi khi review |
|---|---|---|
| VER | Cú pháp phù hợp version | Code có dùng cú pháp/API **mới hơn** version chuẩn (chạy lỗi) hoặc **cũ hơn** chuẩn dự án (style ES5/jQuery trong dự án ES6, API đã khai tử) không? |
| NULL | Edge case, null/undefined | Mọi dữ liệu đi vào từ ngoài (response, DB, input, DOM, storage, config) và mọi collection trước khi loop/index có được kiểm tra null/rỗng/lỗi chưa? |
| LOOP | Loop vô hạn, retry vô hạn | Mọi vòng lặp, đệ quy, retry, polling có điểm dừng, giới hạn số lần và độ trễ không? |
| SEC | Bảo mật | Dữ liệu không tin cậy có đi tới chỗ nguy hiểm (SQL, HTML, lệnh, đường dẫn, redirect) không? Có thiếu phân quyền, lộ bí mật, mã hóa yếu không? |

### Điểm nhận dữ liệu (dùng cho NULL và SEC)

Dữ liệu **không tin cậy / có thể null** khi đến từ:

- Request: query string, form, route, header, cookie, body, file upload.
- Response: HTTP/API/AJAX/fetch, web service, message queue.
- Database: kết quả truy vấn, `ExecuteScalar`, `DataReader`, `DataRow`, `*OrDefault`.
- Deserialize: JSON, XML, `JSON.parse`, `JsonConvert`.
- Môi trường: Session, Cache, ViewState, cấu hình, biến môi trường,
  `localStorage`/`sessionStorage`, URL, `postMessage`.
- DOM: `getElementById`, `querySelector`, kết quả `[0]`/`.get(0)`.
- Thao tác chuỗi/mảng: `Split(...)[i]`, `match()`, `find()`, phần tử `[0]`.

**Không báo** khi compiler đã bảo đảm không null (C# bật `<Nullable>enable</Nullable>`
và kiểu không có `?`; TS bật `strictNullChecks` và kiểu không gồm
`null`/`undefined`), khi giá trị vừa được tạo bằng `new`, hoặc khi đã có kiểm tra
trước đó trên cùng luồng.

## Mức độ

| Mức | Khi nào |
|---|---|
| Critical | Khai thác được từ bên ngoài; mất hoặc hỏng dữ liệu; treo tiến trình/vòng lặp vô hạn; cập nhật/xóa hàng loạt ngoài ý muốn |
| High | Exception/crash có khả năng xảy ra thực tế; lỗ hổng cần thêm điều kiện; cú pháp mới hơn chuẩn làm hỏng cả file khi chạy |
| Medium | Edge case ít gặp; API khai tử còn chạy; cấu hình bảo mật yếu chưa khai thác được ngay |
| Low | Style/cú pháp cũ vẫn chạy đúng, chỉ lệch chuẩn dự án |

Mức trong rule là mức mặc định. Được hạ một bậc khi bằng chứng cho thấy tác động
nhỏ hơn (ví dụ trang chỉ admin nội bộ truy cập) và phải ghi lý do trong "Vi phạm".

Rule có mức phụ thuộc điều kiện ghi dạng `Critical (điều kiện) hoặc High (điều kiện)`.
Dấu `/` chỉ dùng cho hậu tố OWASP bên dưới.

## Hậu tố `/OWASP` (OWASP Top 10:2025)

Rule có điểm yếu chính thuộc danh sách CWE của một hạng mục OWASP Top 10:2025 ghi mức kèm
hậu tố `/OWASP` (ví dụ `Critical/OWASP`, `Medium/OWASP`) và thêm một dòng `- OWASP:` nêu
hạng mục cùng CWE. Rule không thuộc Top 10 giữ mức thường (`Critical`, `High`...). Mức
nghiêm trọng không đổi vì hậu tố; hạ bậc vẫn giữ hậu tố (`High/OWASP` → `Medium/OWASP`).

| Mã | Hạng mục OWASP Top 10:2025 | Rule tiêu biểu |
|---|---|---|
| A01 | Broken Access Control | IDOR, thiếu phân quyền, CSRF, open redirect, path traversal, SSRF |
| A02 | Security Misconfiguration | XXE, CORS quá rộng, cookie thiếu cờ, header/HTTPS |
| A03 | Software Supply Chain Failures | Thư viện có lỗ hổng đã công bố hoặc hết hỗ trợ |
| A04 | Cryptographic Failures | Hash/mã hóa yếu, truyền dữ liệu không mã hóa, chữ ký không kiểm tra |
| A05 | Injection | SQL, lệnh OS, XSS, code động, header CR/LF |
| A06 | Insecure Design | Upload không kiểm tra, kiểm tra chỉ ở client, dữ liệu nhạy cảm trên URL, clickjacking |
| A07 | Authentication Failures | Credential viết cứng, JWT, brute-force, phiên, chứng chỉ TLS |
| A08 | Software or Data Integrity Failures | Deserialize, over-posting, prototype pollution, SRI |
| A09 | Security Logging and Alerting Failures | Log dữ liệu nhạy cảm, log injection, thiếu log sự kiện bảo mật |
| A10 | Mishandling of Exceptional Conditions | Null dereference (CWE-476), giá trị trả về không kiểm tra, catch rỗng, chia cho 0, rollback, fail-open |

- Phần lớn rule NULL mang `/OWASP` vì A10:2025 gồm CWE-476 (NULL Pointer Dereference),
  CWE-252, CWE-369, CWE-390, CWE-754, CWE-755. Rule NULL thuần logic (so sánh NULL trong SQL,
  `UPDATE` thiếu `WHERE`) không thuộc Top 10.
- VER và LOOP không thuộc Top 10 (vòng lặp vô hạn CWE-835, ReDoS CWE-1333 không nằm trong danh
  sách 2025); thư viện có lỗ hổng thuộc A03 và nằm ở SEC.
- Nguồn đối chiếu: danh sách "List of Mapped CWEs" của từng hạng mục trên top10.owasp.org/2025.

## Trạng thái

- **Chắc chắn**: thấy đủ đường đi từ điểm nhận dữ liệu tới chỗ vi phạm trong code đã đọc.
- **Cần xác minh: \<thiếu gì\>**: thiếu một mắt xích (hàm ở file ngoài phạm vi,
  cấu hình server, phân quyền ở tầng khác). Không bao giờ viết như lỗi đã khẳng định.

## Mã rule

`<NGÔN NGỮ>-<TIÊU CHÍ>-<NN>`

| Tiền tố | File |
|---|---|
| `CS` | `csharp.md` |
| `JS` | `javascript.md` |
| `TS` | `typescript.md` |
| `HTML`, `CSS` | `html-css.md` |
| `SQL` | `sql.md` |

Ví dụ `CS-SEC-01`, `JS-NULL-02`, `SQL-LOOP-01`. Mã đã dùng thì không đổi nghĩa
và không dùng lại, kể cả khi rule bị bỏ (ghi "Đã bỏ" thay vì xóa).

## Version chuẩn (baseline)

### Thứ tự ưu tiên

1. `.step/review.json` ở gốc repo (nếu có): ghi đè từng khóa.
2. `baseline.json` của skill (cạnh `SKILL.md`): **baseline global**, dùng cho mọi repo.
3. Tự nhận diện (bảng bên dưới) cho khóa nào vẫn chưa có hoặc có giá trị `"auto"`.

Trong cùng một file, khóa trong `projects` (theo glob đường dẫn file) ghi đè `baseline`
cho các file khớp glob. Một repo có nhiều project C# (ví dụ .NET Framework 4.6.2 và
.NET 6) vì vậy mỗi project có version riêng. Đầu báo cáo ghi baseline đã dùng và nguồn
(repo / global / tự nhận diện).

### Định dạng (`baseline.json` global và `.step/review.json` của repo)

```json
{
  "baseline": {
    "csharp": "7.3",
    "csharp_views": "5",
    "javascript": "ES5",
    "jquery": "1.12",
    "typescript": "4.9",
    "browsers": "IE11, Chrome 100+",
    "sql": "SQL Server 2016"
  },
  "style": { "javascript": "jquery" },
  "projects": {
    "**/OldWebApp/**": { "dotnet": "net462", "csharp": "7.3", "csharp_views": "7.0", "nullable": false }
  },
  "legacy": ["Scripts/legacy/**", "OldPages/**"],
  "exclude": ["Scripts/vendor/**"]
}
```

- `baseline`: version cao nhất được phép dùng (VER "quá mới"). `"auto"` = tự nhận diện.
- `projects`: ghi đè theo glob đường dẫn; dùng cho repo có nhiều project/version.
  `nullable: true` tương đương `<Nullable>enable</Nullable>` (áp dụng quy tắc "Không báo"
  ở phần Điểm nhận dữ liệu).
- `legacy`, `exclude` của global và của repo được gộp lại.
- `style`: chuẩn viết code mới. Ví dụ `javascript: "es6"` thì code jQuery/ES5 mới là
  vi phạm "quá cũ"; `javascript: "jquery"` thì jQuery là chuẩn.
- `legacy`: thư mục được miễn VER "quá cũ"; NULL/LOOP/SEC vẫn áp dụng.
- `exclude`: không review.

Skill chỉ đọc hai file này, không tạo hay sửa. Thiếu cả hai thì đề xuất nội dung trong mục
Giới hạn của báo cáo.

### Tự nhận diện khi không có cấu hình

| Ngôn ngữ | Nguồn | Cách hiểu |
|---|---|---|
| C# | `<LangVersion>` trong `.csproj` | Ưu tiên cao nhất (`latest` = không giới hạn trên) |
| C# | `<TargetFramework>` / `<TargetFrameworkVersion>` | .NET Framework 4.x → 7.3; `netcoreapp3.x`/`netstandard2.1` → 8; `net5.0` → 9; `net6.0` → 10; `net7.0` → 11; `net8.0` → 12; `net9.0` → 13; `net10.0` → 14 |
| C# (view `.aspx`/`.cshtml` biên dịch lúc chạy, .NET Framework) | `web.config` → `system.codedom` `/langversion` | Không có provider Roslyn (`Microsoft.CodeDom.Providers.DotNetCompilerPlatform`) → coi như C# 5 |
| JS | `package.json` `browserslist`, `.browserslistrc`, preset Babel, `tsconfig` `target` | Có bundler/transpile → cú pháp ES2015+ được phép trong source |
| JS | Script tải thẳng bằng `<script src>`, không build | Chưa rõ → không báo "quá mới", ghi Giới hạn, trừ khi trang yêu cầu IE (`X-UA-Compatible`, comment IE) |
| jQuery | Tên file `jquery-x.y.z.js`, `packages.config`, `package.json` | Version dùng cho rule API jQuery |
| TS | `typescript` trong `package.json`; `tsconfig` `target`, `lib`, `strict` | Version compiler và lib được phép |
| CSS | Như JS (`browserslist`) | Chưa rõ → không báo "quá mới" |
| SQL | `.sqlproj` `<DSP>` (Sql130 = 2016, Sql140 = 2017, Sql150 = 2019, Sql160 = 2022, Sql170 = 2025) | Chưa rõ → không báo "quá mới" |

Baseline đã dùng và nguồn của nó ghi ở đầu báo cáo.

### Style chuẩn khi không có `style`

Lấy theo đa số code hiện có của cùng loại file trong dự án (ví dụ phần lớn JS dùng
`const`/arrow → chuẩn ES6). Không đủ rõ → không báo VER "quá cũ".

## Định dạng một rule

````markdown
### CS-NULL-01 · Tên rule bằng tiếng Việt (thuật ngữ gốc nếu có)
- Tiêu chí: NULL · Mức độ: High/OWASP
- OWASP: A10:2025 Mishandling of Exceptional Conditions (CWE-476)
- Báo khi: điều kiện cụ thể, nhận ra được trong code.
- Không báo khi: trường hợp loại trừ để tránh báo nhầm.
- Ví dụ:
  ```csharp
  // Sai
  ...
  // Đúng
  ...
  ```
- Tham chiếu: tài liệu chuẩn công khai (OWASP, Microsoft Learn, MDN, TypeScript Handbook, jQuery API)
````

`Tham chiếu` có thể bỏ nếu không có tài liệu chuẩn phù hợp. Không dẫn tên công cụ quét.
Dòng `- OWASP:` chỉ có ở rule mang hậu tố `/OWASP`; rule không thuộc Top 10 bỏ dòng này.

## Thêm rule mới

1. Chọn file theo ngôn ngữ, đặt rule vào đúng phần tiêu chí (VER/NULL/LOOP/SEC).
2. Lấy số tiếp theo của tiêu chí đó trong file (không chèn giữa, không dùng lại số cũ).
3. Viết đủ: tên, tiêu chí, mức độ, "Báo khi", "Không báo khi", ví dụ Sai/Đúng.
   Tra CWE chính của rule trong danh sách OWASP Top 10:2025: có thì thêm `/OWASP` vào mức và
   dòng `- OWASP:`; không có thì giữ mức thường.
4. Rule mới có hiệu lực ở lần chạy sau; không cần sửa `SKILL.md`.
