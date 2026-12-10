# Rule TypeScript

Áp dụng cho `.ts`, `.tsx`. Mọi rule trong `javascript.md` vẫn áp dụng; file này chỉ
thêm phần riêng của TypeScript. Đọc `tsconfig.json` trước: `strict`,
`strictNullChecks`, `noUncheckedIndexedAccess`, `target`, `lib`.

- `strictNullChecks` tắt → áp dụng đầy đủ rule NULL của `javascript.md` như code JS.
- `strictNullChecks` bật → không báo null cho biến có kiểu không chứa `null`/`undefined`,
  trừ khi kiểu đó bị "nói dối" (TS-NULL-01, TS-NULL-02).

---

## VER: Cú pháp phù hợp version

### TS-VER-01 · Tính năng vượt version TypeScript hoặc `lib`
- Tiêu chí: VER · Mức độ: High
- Báo khi: dùng tính năng ngôn ngữ mới hơn compiler của dự án (`satisfies` 4.9;
  `const` type parameter, decorator chuẩn 5.0; `using`/`await using` 5.2; `NoInfer` 5.4);
  dùng API runtime ngoài `lib` khai báo (`Array.prototype.at`, `Object.hasOwn` khi `lib` < ES2022;
  `findLast`, `toSorted` khi `lib` < ES2023; `Object.groupBy`, `Promise.withResolvers` khi `lib` <
  ES2024; method của `Set`, iterator helper khi `lib` < ES2025; `structuredClone` khi thiếu `DOM`)
  mà không có polyfill. `lib` cho phép nhưng baseline trình duyệt chưa hỗ trợ → theo JS-VER-01.
- Ví dụ:
  ```ts
  // Sai (TypeScript 4.7)
  const cfg = { port: 80 } satisfies Config;
  // Đúng
  const cfg: Config = { port: 80 };
  ```
- Tham chiếu: TypeScript Handbook, Release Notes

### TS-VER-02 · Cú pháp TS cũ
- Tiêu chí: VER · Mức độ: Low
- Báo khi: `namespace`/`module X {}` nội bộ thay ES module; `/// <reference path>` thay `import`;
  ép kiểu `<T>x` thay `x as T` (không dùng được trong `.tsx`); `Function`/`Object`/`String`
  hoa làm kiểu.
- Không báo khi: file khai báo `.d.ts` cho thư viện global; file `legacy`.

---

## NULL: Edge case và null/undefined

### TS-NULL-01 · Dữ liệu ngoài được gán kiểu bằng `any`/`as` không kiểm tra
- Tiêu chí: NULL · Mức độ: High/OWASP
- OWASP: A10:2025 Mishandling of Exceptional Conditions (CWE-476, CWE-754)
- Báo khi: response, `JSON.parse`, storage, `postMessage` có kiểu `any` hoặc được ép `as T`
  rồi dùng như chắc chắn đúng kiểu: compiler không bảo vệ gì, null/thiếu trường lọt qua.
- Không báo khi: kiểm tra lúc chạy (type guard, schema validator như zod/io-ts/class-validator)
  trước khi dùng.
- Ví dụ:
  ```ts
  // Sai
  const user = (await res.json()) as User;
  render(user.profile.name);
  // Đúng
  const body: unknown = await res.json();
  if (!isUser(body)) throw new Error('Invalid response');
  render(body.profile?.name ?? '');
  ```
- Tham chiếu: TypeScript Handbook, Narrowing (type predicates)

### TS-NULL-02 · Non-null assertion `!` trên giá trị có thể null
- Tiêu chí: NULL · Mức độ: High/OWASP
- OWASP: A10:2025 Mishandling of Exceptional Conditions (CWE-476)
- Báo khi: `!` đặt sau kết quả DOM query, `Map.get`, `find`, `match`, response, `@Input()`
  chưa gán, `useRef().current`, phần tử mảng.
- Không báo khi: ngay trước đó đã kiểm tra (nhưng compiler không suy được), có comment lý do.
- Ví dụ:
  ```ts
  // Sai
  document.getElementById('total')!.textContent = sum;
  // Đúng
  const el = document.getElementById('total');
  if (el) el.textContent = String(sum);
  ```

### TS-NULL-03 · Truy cập index khi `noUncheckedIndexedAccess` tắt
- Tiêu chí: NULL · Mức độ: High/OWASP
- OWASP: A10:2025 Mishandling of Exceptional Conditions (CWE-476)
- Báo khi: `arr[0].x`, `record[key].x`, `dict[id].name` với mảng/record có thể thiếu phần tử
  (TS coi là luôn tồn tại).
- Ví dụ:
  ```ts
  // Sai
  const first = rows[0].id;
  // Đúng
  const first = rows[0]?.id;
  if (first === undefined) return;
  ```

### TS-NULL-04 · Tắt kiểm tra kiểu để né lỗi null
- Tiêu chí: NULL · Mức độ: Medium/OWASP
- OWASP: A10:2025 Mishandling of Exceptional Conditions (CWE-754)
- Báo khi: `// @ts-ignore`, `// @ts-expect-error`, `as unknown as T`, `as any` dùng để bỏ
  qua lỗi "possibly null/undefined".
- Ví dụ:
  ```ts
  // Sai
  // @ts-ignore
  total = order.items.length;
  // Đúng
  total = order.items?.length ?? 0;
  ```

---

## LOOP: Loop vô hạn, retry vô hạn

### TS-LOOP-01 · RxJS retry/repeat/interval không giới hạn
- Tiêu chí: LOOP · Mức độ: Critical (retry/repeat vô hạn) hoặc High (subscription không hủy)
- Báo khi: `retry()` không tham số hoặc `retry({ count: Infinity })`; `repeat()` không giới hạn;
  `retryWhen` không có giới hạn; `interval`/`timer`/`valueChanges`/`fromEvent` được `subscribe`
  trong component mà không `takeUntil`/`take`/`unsubscribe`/`async` pipe/`takeUntilDestroyed`.
- Ví dụ:
  ```ts
  // Sai
  interval(5000).pipe(switchMap(() => this.api.status()), retry()).subscribe(s => this.s = s);
  // Đúng
  interval(5000).pipe(
    switchMap(() => this.api.status()),
    retry({ count: 3, delay: (_, i) => timer(1000 * 2 ** i) }),
    takeUntilDestroyed(this.destroyRef),
  ).subscribe(s => (this.s = s));
  ```
- Tham chiếu: RxJS docs, retry; Angular docs, takeUntilDestroyed

### TS-LOOP-02 · Change detection / render vô hạn
- Tiêu chí: LOOP · Mức độ: High
- Báo khi: Angular getter/method gọi trong template tạo object/mảng mới mỗi lần hoặc gọi API;
  `ngDoCheck`/`ngAfterViewChecked` thay đổi state kích hoạt lại check; React `useEffect`
  phụ thuộc object/hàm tạo mới mỗi render rồi `setState`.
- Ví dụ:
  ```ts
  // Sai
  useEffect(() => { setFilter({ ...filter, page: 1 }); }, [filter]);
  // Đúng
  useEffect(() => { setFilter(f => (f.page === 1 ? f : { ...f, page: 1 })); }, [filter.keyword]);
  ```

---

## SEC: Bảo mật

### TS-SEC-01 · Bỏ qua cơ chế chống XSS của framework
- Tiêu chí: SEC · Mức độ: Critical/OWASP
- OWASP: A05:2025 Injection (CWE-79)
- Báo khi: Angular `bypassSecurityTrustHtml`/`Url`/`ResourceUrl`/`Script`/`Style` với dữ liệu
  không phải hằng; `ElementRef.nativeElement.innerHTML = ...`; React
  `dangerouslySetInnerHTML` với dữ liệu ngoài chưa sanitize.
- Không báo khi: `[innerHTML]` binding thuần của Angular (đã sanitize mặc định): chỉ báo Low
  nếu nội dung từ người dùng.
- Ví dụ:
  ```ts
  // Sai
  this.html = this.sanitizer.bypassSecurityTrustHtml(comment.body);
  // Đúng
  this.html = DOMPurify.sanitize(comment.body);   // hoặc hiển thị dạng text
  ```
- Tham chiếu: Angular docs, Security (Sanitization); OWASP XSS Prevention Cheat Sheet

### TS-SEC-02 · Tin vào kiểu TS thay cho validate dữ liệu server nhận
- Tiêu chí: SEC · Mức độ: High/OWASP
- OWASP: A05:2025 Injection (CWE-20)
- Báo khi: API Node/NestJS nhận body/query khai báo kiểu DTO nhưng không validate lúc chạy
  (không `ValidationPipe` + `class-validator`, không schema), rồi dùng cho truy vấn, phân quyền,
  tính tiền.
- Ví dụ:
  ```ts
  // Đúng (NestJS)
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }));
  ```
- Tham chiếu: OWASP Input Validation Cheat Sheet; NestJS docs, Validation

### TS-SEC-03 · Interceptor gắn token cho mọi request, kể cả domain ngoài
- Tiêu chí: SEC · Mức độ: High/OWASP
- OWASP: A01:2025 Broken Access Control (CWE-200)
- Báo khi: Angular `HttpInterceptor`/`HttpInterceptorFn` hoặc axios interceptor gắn `Authorization`/
  token cho mọi request mà không kiểm tra URL đích thuộc API của hệ thống (token lộ cho CDN, API
  bên thứ ba, URL lấy từ dữ liệu); đặt `withCredentials: true` cho mọi request.
- Không báo khi: interceptor so origin của URL đích với origin API trong `environment`; chỉ gọi
  URL tương đối tới API của chính hệ thống.
- Ví dụ:
  ```ts
  // Sai
  export const authFn: HttpInterceptorFn = (req, next) =>
    next(req.clone({ setHeaders: { Authorization: `Bearer ${inject(Auth).token}` } }));
  // Đúng
  export const authFn: HttpInterceptorFn = (req, next) => {
    const target = new URL(req.url, location.origin);
    if (target.origin !== new URL(environment.apiBaseUrl).origin) return next(req);
    return next(req.clone({ setHeaders: { Authorization: `Bearer ${inject(Auth).token}` } }));
  };
  ```
- Tham chiếu: Angular docs, Interceptors; OWASP JSON Web Token Cheat Sheet
