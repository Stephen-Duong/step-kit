# Rule C# / ASP.NET

Áp dụng cho `.cs`, code server trong `.cshtml`/`.razor`/`.aspx`/`.ascx`/`.ashx`/`.asmx`,
và `web.config`/`app.config` (phần SEC). SQL nằm trong chuỗi C# còn được review
thêm bằng `sql.md`. Markup và output template (`@Html.Raw`, `<%= %>`) theo
`html-css.md`.

---

## VER: Cú pháp phù hợp version

### CS-VER-01 · Cú pháp mới hơn version C# chuẩn
- Tiêu chí: VER · Mức độ: High
- Báo khi: dùng tính năng vượt version chuẩn (xem `common.md`), ví dụ:
  - C# 6: `$"..."`, `?.`, `nameof`, expression-bodied member, `using static`.
  - C# 7.x: `out var`, tuple `(a, b)`, pattern `is T x`, local function, `default` literal.
  - C# 8: switch expression, `??=`, `using var`, index/range `^1`, `a..b`, nullable reference `string?`.
  - C# 9: `record`, `init`, `is not null`, target-typed `new()`, top-level statements.
  - C# 10: file-scoped `namespace X;`, `global using`, record struct.
  - C# 11: raw string `"""`, `required`, list pattern. C# 12: collection expression `[1, 2]`, primary constructor của class.
  - C# 13: `params` collection (`params ReadOnlySpan<T>`, `params List<T>`), kiểu `System.Threading.Lock`,
    escape `\e`, index `^` trong object initializer, partial property.
  - C# 14: extension member (khối `extension(...)`), từ khóa `field` trong property, gán
    null-conditional `a?.B = x`, `nameof(List<>)`, partial constructor/event.
  - View `.aspx`/`.cshtml` biên dịch lúc chạy với C# 5: bất kỳ cú pháp C# 6+ nào. Lỗi chỉ lộ khi mở trang.
- Không báo khi: `LangVersion` cho phép; file thuộc project có version khác (kiểm tra `.csproj` chứa file).
- Ví dụ:
  ```csharp
  // Sai (chuẩn C# 7.3)
  var name = user?.Name ?? "";          // OK ở 7.3
  if (order is not null) { ... }        // C# 9
  // Đúng
  if (order != null) { ... }
  ```
- Tham chiếu: Microsoft Learn, C# language versioning

### CS-VER-02 · Cú pháp/API cũ khi version đã có cách chuẩn
- Tiêu chí: VER · Mức độ: Low
- Báo khi: code mới (BRANCH) hoặc file theo style mới (BUSINESS, gộp theo file) dùng:
  `ArrayList`/`Hashtable` thay vì generic; `string.Format`/nối chuỗi dài thay vì `$""`
  (C# 6+); `x != null ? x.Y : null` thay vì `?.`; khai báo `out` tách dòng (C# 7+);
  `delegate { }` thay vì lambda.
- Không báo khi: file trong `legacy`; version chuẩn chưa có cú pháp mới.
- Ví dụ:
  ```csharp
  // Sai
  var list = new ArrayList(); string s = string.Format("{0}-{1}", a, b);
  // Đúng
  var list = new List<Order>(); var s = $"{a}-{b}";
  ```

### CS-VER-03 · HttpClient/WebClient dùng sai cách
- Tiêu chí: VER · Mức độ: Medium
- Báo khi: dùng `WebClient`, `HttpWebRequest` trong code mới (.NET 4.5+); tạo
  `new HttpClient()` trong `using` cho mỗi request (cạn socket).
- Không báo khi: `HttpClient` dùng chung (static/singleton) hoặc qua `IHttpClientFactory`.
- Ví dụ:
  ```csharp
  // Sai
  using (var c = new HttpClient()) { var r = await c.GetAsync(url); }
  // Đúng
  private static readonly HttpClient Http = new HttpClient();
  var r = await Http.GetAsync(url);
  ```
- Tham chiếu: Microsoft Learn, HttpClient guidelines for .NET

### CS-VER-04 · Chặn async (deadlock) và `async void`
- Tiêu chí: VER · Mức độ: High
- Báo khi: `.Result`, `.Wait()`, `.GetAwaiter().GetResult()` trên Task trong ASP.NET
  (.NET Framework có SynchronizationContext → deadlock); `async void` ngoài event handler;
  `Thread.Sleep` trong method `async`.
- Không báo khi: Console app / `Main` không có SynchronizationContext; Task đã hoàn tất (`Task.FromResult`).
- Ví dụ:
  ```csharp
  // Sai
  var data = client.GetStringAsync(url).Result;
  // Đúng
  var data = await client.GetStringAsync(url);
  ```
- Tham chiếu: Microsoft Learn, Async/Await best practices

---

## NULL: Edge case và null

### CS-NULL-01 · Dùng kết quả `*OrDefault`/`Find` khi chưa kiểm tra null
- Tiêu chí: NULL · Mức độ: High/OWASP
- OWASP: A10:2025 Mishandling of Exceptional Conditions (CWE-476)
- Báo khi: kết quả `FirstOrDefault`, `SingleOrDefault`, `LastOrDefault`,
  `ElementAtOrDefault`, `Find`, `DbSet.Find`, `Dictionary` qua `TryGetValue` bị bỏ
  qua kết quả, được truy cập thành viên ngay.
- Không báo khi: kiểu giá trị (struct) dùng default có chủ đích; đã kiểm tra null.
- Ví dụ:
  ```csharp
  // Sai
  var user = db.Users.FirstOrDefault(u => u.Id == id);
  var name = user.Name;
  // Đúng
  var user = db.Users.FirstOrDefault(u => u.Id == id);
  if (user == null) return HttpNotFound();
  ```

### CS-NULL-02 · Giá trị DB null/DBNull chưa kiểm tra
- Tiêu chí: NULL · Mức độ: High/OWASP
- OWASP: A10:2025 Mishandling of Exceptional Conditions (CWE-476, CWE-754)
- Báo khi: ép kiểu thẳng `(int)cmd.ExecuteScalar()`; `reader["Col"].ToString()`,
  `(DateTime)row["Col"]`, `Convert.ToInt32(row["Col"])` với cột cho phép NULL;
  `ds.Tables[0].Rows[0]` khi chưa kiểm tra có bảng/có dòng.
- Không báo khi: cột NOT NULL đã xác nhận trong schema; đã có `IsDBNull`/`== DBNull.Value`.
- Ví dụ:
  ```csharp
  // Sai
  int count = (int)cmd.ExecuteScalar();
  var row = ds.Tables[0].Rows[0];
  // Đúng
  var o = cmd.ExecuteScalar();
  int count = (o == null || o == DBNull.Value) ? 0 : Convert.ToInt32(o);
  if (ds.Tables.Count == 0 || ds.Tables[0].Rows.Count == 0) return null;
  ```
- Tham chiếu: Microsoft Learn, Handling Null Values (ADO.NET)

### CS-NULL-03 · Response HTTP/API dùng khi chưa kiểm tra
- Tiêu chí: NULL · Mức độ: High/OWASP
- OWASP: A10:2025 Mishandling of Exceptional Conditions (CWE-252, CWE-394, CWE-754)
- Báo khi: đọc `Content` khi chưa kiểm tra `IsSuccessStatusCode`/`EnsureSuccessStatusCode`;
  dùng kết quả `JsonConvert.DeserializeObject<T>` / `ReadAsAsync<T>` /
  `JsonSerializer.Deserialize<T>` (có thể null) và thuộc tính lồng nhau mà không kiểm tra;
  thiếu `try/catch` cho `HttpRequestException`/timeout ở chỗ lỗi phải được xử lý.
- Không báo khi: đã kiểm tra status và null trước khi dùng.
- Ví dụ:
  ```csharp
  // Sai
  var res = await Http.GetAsync(url);
  var dto = JsonConvert.DeserializeObject<OrderDto>(await res.Content.ReadAsStringAsync());
  foreach (var i in dto.Items) { ... }
  // Đúng
  if (!res.IsSuccessStatusCode) return Fail(res.StatusCode);
  var dto = JsonConvert.DeserializeObject<OrderDto>(await res.Content.ReadAsStringAsync());
  if (dto?.Items == null) return Fail("empty");
  ```

### CS-NULL-04 · Input request/Session/config dùng khi chưa kiểm tra
- Tiêu chí: NULL · Mức độ: High/OWASP
- OWASP: A10:2025 Mishandling of Exceptional Conditions (CWE-234, CWE-476)
- Báo khi: `Request.QueryString["x"]`, `Request.Form["x"]`, `Request["x"]`, `Session["x"]`,
  `ViewState["x"]`, `Cache["x"]`, `ConfigurationManager.AppSettings["x"]`,
  `HttpContext.Current` được `.ToString()`, ép kiểu, `int.Parse`, `Convert.ToXxx` hoặc
  truy cập thành viên ngay.
- Không báo khi: đã có `string.IsNullOrEmpty` / `TryParse` / kiểm tra null; model binding
  với `[Required]` và đã kiểm tra `ModelState.IsValid`.
- Ví dụ:
  ```csharp
  // Sai
  int id = int.Parse(Request.QueryString["id"]);
  var user = (User)Session["User"]; var name = user.Name;
  // Đúng
  if (!int.TryParse(Request.QueryString["id"], out var id)) return BadRequest();
  if (!(Session["User"] is User user)) return RedirectToLogin();
  ```

### CS-NULL-05 · Loop/index trên collection có thể null hoặc rỗng
- Tiêu chí: NULL · Mức độ: High/OWASP
- OWASP: A10:2025 Mishandling of Exceptional Conditions (CWE-476, CWE-754)
- Báo khi: `foreach`/LINQ trên collection đến từ điểm nhận dữ liệu hoặc từ method có
  `return null`; `[0]`, `.First()`, `.Single()`, `.Last()`, `Split(..)[i]`, `Max()`/`Min()`
  trên tập có thể rỗng.
- Không báo khi: collection khởi tạo trong cùng method; đã kiểm tra `Count`/`Any()`/null.
- Ví dụ:
  ```csharp
  // Sai
  var code = input.Split('-')[1];
  foreach (var x in service.GetItems()) { ... }   // GetItems có return null
  // Đúng
  var parts = input?.Split('-');
  if (parts == null || parts.Length < 2) return Invalid();
  foreach (var x in service.GetItems() ?? Enumerable.Empty<Item>()) { ... }
  ```

### CS-NULL-06 · `Nullable<T>.Value`, cast `as` chưa kiểm tra
- Tiêu chí: NULL · Mức độ: High/OWASP
- OWASP: A10:2025 Mishandling of Exceptional Conditions (CWE-476)
- Báo khi: `x.Value` trên `int?`/`DateTime?` không có `HasValue`; kết quả `obj as T`
  dùng ngay; `FindControl(...)` (WebForms) dùng ngay.
- Không báo khi: đã kiểm tra `HasValue`/null; dùng `GetValueOrDefault()` có chủ đích.
- Ví dụ:
  ```csharp
  // Sai
  var d = order.ShipDate.Value.ToString("yyyy/MM/dd");
  ((TextBox)row.FindControl("txtQty")).Text = "1";
  // Đúng
  var d = order.ShipDate?.ToString("yyyy/MM/dd") ?? "";
  if (row.FindControl("txtQty") is TextBox txt) txt.Text = "1";
  ```

### CS-NULL-07 · Method trả `Task` trả về `null`
- Tiêu chí: NULL · Mức độ: High/OWASP
- OWASP: A10:2025 Mishandling of Exceptional Conditions (CWE-476)
- Báo khi: method không `async` có kiểu `Task`/`Task<T>` mà `return null;` → `await` ném NullReferenceException.
- Ví dụ:
  ```csharp
  // Sai
  public Task<Order> GetAsync(int id) { if (id <= 0) return null; ... }
  // Đúng
  public Task<Order> GetAsync(int id) { if (id <= 0) return Task.FromResult<Order>(null); ... }
  ```

### CS-NULL-08 · Nuốt exception hoặc catch rỗng ở chỗ nhận dữ liệu
- Tiêu chí: NULL · Mức độ: Medium/OWASP
- OWASP: A10:2025 Mishandling of Exceptional Conditions (CWE-390, CWE-396)
- Báo khi: `catch { }` / `catch (Exception) { }` không log, không trả lỗi, rồi code
  phía sau dùng biến lẽ ra được gán trong `try`.
- Không báo khi: bỏ qua có chủ đích và có comment/ghi log.
- Ví dụ:
  ```csharp
  // Sai
  Order o = null; try { o = Load(id); } catch { } o.Total = 0;
  // Đúng
  try { o = Load(id); } catch (SqlException ex) { _log.Error(ex); return Error(); }
  ```

---

## LOOP: Loop vô hạn, retry vô hạn

### CS-LOOP-01 · Vòng lặp không có điểm thoát
- Tiêu chí: LOOP · Mức độ: Critical
- Báo khi: `while (true)`, `for (;;)`, `do { } while (true)` không có `break`/`return`/`throw`
  đi tới được; điều kiện `while` dựa trên biến không đổi trong thân vòng lặp; biến đếm
  bị gán lại trong thân `for` làm vòng lặp không tiến.
- Không báo khi: worker nền có `CancellationToken` được kiểm tra mỗi vòng.
- Ví dụ:
  ```csharp
  // Sai
  while (!done) { Process(); }      // done không bao giờ đổi
  // Đúng
  while (!done && !ct.IsCancellationRequested) { done = Process(); }
  ```

### CS-LOOP-02 · Retry không giới hạn hoặc không có độ trễ
- Tiêu chí: LOOP · Mức độ: Critical (không giới hạn) hoặc High (có giới hạn, không delay)
- Báo khi: vòng lặp `try/catch` thử lại tới khi thành công; `goto retry`; tự gọi lại
  trong `catch`; Polly `RetryForever`/`WaitAndRetryForever`; retry không có delay/backoff.
- Không báo khi: có số lần tối đa và delay tăng dần, hết lần thì ném lỗi/log.
- Ví dụ:
  ```csharp
  // Sai
  while (true) { try { Send(); break; } catch { } }
  // Đúng
  for (var attempt = 1; ; attempt++) {
      try { Send(); break; }
      catch (Exception ex) when (attempt < 3) {
          _log.Warn(ex); await Task.Delay(TimeSpan.FromSeconds(Math.Pow(2, attempt)));
      }
  }
  ```
- Tham chiếu: Microsoft Learn, Implement retries with exponential backoff

### CS-LOOP-03 · Đệ quy không có điểm dừng
- Tiêu chí: LOOP · Mức độ: Critical
- Báo khi: method gọi lại chính nó không có điều kiện dừng đi tới được; property
  getter/setter tự gọi chính nó (`get { return Name; }`); đệ quy duyệt cây/đồ thị không
  có tập "đã thăm" khi dữ liệu có thể có vòng (cha–con trỏ ngược).
- Ví dụ:
  ```csharp
  // Sai
  public string Name { get { return Name; } set { Name = value; } }
  // Đúng
  private string _name;
  public string Name { get { return _name; } set { _name = value; } }
  ```

### CS-LOOP-04 · Sửa collection đang duyệt
- Tiêu chí: LOOP · Mức độ: High
- Báo khi: `Add`/`Remove` trên collection trong `foreach` của chính nó
  (InvalidOperationException); `for` xóa phần tử theo chiều tăng mà không lùi chỉ số
  (bỏ sót phần tử).
- Ví dụ:
  ```csharp
  // Sai
  foreach (var x in items) if (x.Deleted) items.Remove(x);
  // Đúng
  items.RemoveAll(x => x.Deleted);
  ```

### CS-LOOP-05 · Polling/chờ không có timeout
- Tiêu chí: LOOP · Mức độ: High
- Báo khi: `while (!ready) { Thread.Sleep(..); }`/`await Task.Delay` chờ trạng thái không
  có hạn thời gian; `Timer`/`System.Threading.Timer` chạy định kỳ không bao giờ dừng
  hoặc callback chồng lên nhau; thread nền lặp không có `CancellationToken`.
- Ví dụ:
  ```csharp
  // Sai
  while (!job.IsDone) Thread.Sleep(1000);
  // Đúng
  var deadline = DateTime.UtcNow.AddMinutes(2);
  while (!job.IsDone) {
      if (DateTime.UtcNow > deadline) throw new TimeoutException();
      await Task.Delay(1000, ct);
  }
  ```

---

## SEC: Bảo mật

### CS-SEC-01 · Ghép chuỗi vào câu SQL (SQL injection)
- Tiêu chí: SEC · Mức độ: Critical/OWASP
- OWASP: A05:2025 Injection (CWE-89)
- Báo khi: câu SQL tạo bằng `+`, `$""`, `string.Format`, `StringBuilder` có giá trị không
  phải hằng rồi đưa vào `SqlCommand`, `SqlDataAdapter`, `ExecuteSqlRaw`, `FromSqlRaw`,
  `Database.SqlQuery`, Dapper `Query`/`Execute`.
- Không báo khi: chỉ ghép hằng số; tên cột/bảng lấy từ danh sách cố định (switch/whitelist);
  `FromSqlInterpolated` (EF Core tự tham số hóa).
- Ví dụ:
  ```csharp
  // Sai
  var sql = $"SELECT * FROM Patients WHERE Name LIKE '%{keyword}%'";
  // Đúng
  var cmd = new SqlCommand("SELECT * FROM Patients WHERE Name LIKE @kw", conn);
  cmd.Parameters.Add("@kw", SqlDbType.NVarChar, 100).Value = "%" + keyword + "%";
  ```
- Tham chiếu: OWASP SQL Injection Prevention Cheat Sheet

### CS-SEC-02 · Thực thi lệnh hệ điều hành với dữ liệu ngoài (command injection)
- Tiêu chí: SEC · Mức độ: Critical/OWASP
- OWASP: A05:2025 Injection (CWE-78)
- Báo khi: `Process.Start` / `ProcessStartInfo.Arguments` / `FileName` chứa dữ liệu từ
  request, DB, file upload.
- Không báo khi: tham số là hằng hoặc đã whitelist chặt.
- Ví dụ:
  ```csharp
  // Sai
  Process.Start("cmd.exe", "/c convert " + Request["file"]);
  // Đúng: không gọi shell; dùng thư viện, hoặc whitelist tên file và ArgumentList
  ```
- Tham chiếu: OWASP OS Command Injection Defense Cheat Sheet

### CS-SEC-03 · Đường dẫn file từ dữ liệu ngoài (path traversal, zip slip)
- Tiêu chí: SEC · Mức độ: Critical/OWASP
- OWASP: A01:2025 Broken Access Control (CWE-22)
- Báo khi: `Path.Combine`, `Server.MapPath`, `File.*`, `FileStream`, `Response.WriteFile`,
  `File(...)` (MVC) dùng tên/đường dẫn từ request; giải nén zip dùng `entry.FullName`
  không kiểm tra đường dẫn cuối nằm trong thư mục đích.
- Không báo khi: chỉ dùng `Path.GetFileName` + kiểm tra đường dẫn đầy đủ bắt đầu bằng thư mục gốc;
  file tra theo ID trong DB.
- Ví dụ:
  ```csharp
  // Sai
  return File(Path.Combine(root, Request["name"]), "application/pdf");
  // Đúng
  var full = Path.GetFullPath(Path.Combine(root, Path.GetFileName(name)));
  if (!full.StartsWith(root, StringComparison.OrdinalIgnoreCase)) return HttpNotFound();
  ```
- Tham chiếu: OWASP Path Traversal

### CS-SEC-04 · Ghi dữ liệu ngoài ra HTML không encode (XSS phía server)
- Tiêu chí: SEC · Mức độ: Critical/OWASP
- OWASP: A05:2025 Injection (CWE-79)
- Báo khi: `Response.Write(input)`, `Literal.Text`/`Label.Text`/`LiteralControl` với dữ
  liệu ngoài (WebForms không encode `Text`), `new HtmlString(input)`, `MvcHtmlString.Create`;
  tắt kiểm tra: `ValidateRequest="false"`, `[ValidateInput(false)]`, `[AllowHtml]`,
  `requestValidationMode="2.0"` mà không encode/sanitize lúc xuất.
- Không báo khi: đã `HttpUtility.HtmlEncode`/`AntiXssEncoder`; nội dung qua thư viện sanitize HTML.
- Ví dụ:
  ```csharp
  // Sai
  lblName.Text = Request.QueryString["name"];
  // Đúng
  lblName.Text = HttpUtility.HtmlEncode(Request.QueryString["name"]);
  ```
- Tham chiếu: OWASP Cross Site Scripting Prevention Cheat Sheet

### CS-SEC-05 · Thiếu phân quyền / truy cập dữ liệu người khác (IDOR)
- Tiêu chí: SEC · Mức độ: Critical/OWASP
- OWASP: A01:2025 Broken Access Control (CWE-862, CWE-639)
- Báo khi: Controller/action, `ApiController`, `[WebMethod]`, `.ashx`, page xử lý dữ liệu
  không có `[Authorize]` (hoặc filter toàn cục, hoặc kiểm tra quyền trong code) và không
  ghi rõ `[AllowAnonymous]`; lấy/sửa/xóa bản ghi theo ID từ request mà không kiểm tra
  bản ghi thuộc user/tổ chức/cơ sở hiện tại.
- Không báo khi: có filter toàn cục đã thấy trong `FilterConfig`/`Global.asax`/`web.config`
  `<authorization>`; truy vấn có điều kiện sở hữu (`WHERE OwnerId = @currentUser`).
  Không thấy được tầng phân quyền → `Cần xác minh`.
- Ví dụ:
  ```csharp
  // Sai
  public ActionResult Delete(int id) { db.Records.Remove(db.Records.Find(id)); ... }
  // Đúng
  [Authorize, HttpPost, ValidateAntiForgeryToken]
  public ActionResult Delete(int id) {
      var r = db.Records.SingleOrDefault(x => x.Id == id && x.FacilityId == CurrentFacilityId);
      if (r == null) return HttpNotFound();
      ...
  }
  ```
- Tham chiếu: OWASP Authorization Cheat Sheet; OWASP IDOR Prevention Cheat Sheet

### CS-SEC-06 · Thiếu chống CSRF
- Tiêu chí: SEC · Mức độ: High/OWASP
- OWASP: A01:2025 Broken Access Control (CWE-352)
- Báo khi: action `[HttpPost]`/`[HttpPut]`/`[HttpDelete]` dùng cookie auth mà không có
  `[ValidateAntiForgeryToken]` (hoặc filter toàn cục); `[IgnoreAntiforgeryToken]`;
  WebForms không đặt `ViewStateUserKey`; thay đổi dữ liệu qua `GET`.
- Không báo khi: API chỉ dùng token Bearer (không cookie).
- Ví dụ:
  ```csharp
  // Sai
  [HttpPost] public ActionResult Save(Model m) { ... }
  // Đúng
  [HttpPost, ValidateAntiForgeryToken] public ActionResult Save(Model m) { ... }
  ```
- Tham chiếu: OWASP Cross-Site Request Forgery Prevention Cheat Sheet

### CS-SEC-07 · Redirect theo URL từ request (open redirect)
- Tiêu chí: SEC · Mức độ: High/OWASP
- OWASP: A01:2025 Broken Access Control (CWE-601)
- Báo khi: `Redirect(...)`, `Response.Redirect(...)`, `RedirectPermanent` với
  `returnUrl`/`url`/`next` lấy từ request.
- Không báo khi: đã kiểm tra `Url.IsLocalUrl(...)` hoặc whitelist host.
- Ví dụ:
  ```csharp
  // Sai
  return Redirect(returnUrl);
  // Đúng
  return Url.IsLocalUrl(returnUrl) ? Redirect(returnUrl) : RedirectToAction("Index");
  ```
- Tham chiếu: OWASP Unvalidated Redirects and Forwards Cheat Sheet

### CS-SEC-08 · Bí mật viết cứng (password, connection string, key)
- Tiêu chí: SEC · Mức độ: Critical/OWASP
- OWASP: A07:2025 Authentication Failures (CWE-798); A04:2025 Cryptographic Failures (CWE-321)
- Báo khi: password, `Password=`/`Pwd=` trong connection string, API key, token, khóa mã
  hóa, private key nằm trong `.cs` hoặc `web.config`/`appsettings.json` được commit.
- Không báo khi: giá trị mẫu rõ ràng (`<your-password>`), `Integrated Security=True`,
  đọc từ biến môi trường/secret store/config transform không commit.
- Ví dụ:
  ```csharp
  // Sai
  const string ApiKey = "sk_live_51H...";
  // Đúng
  var apiKey = ConfigurationManager.AppSettings["PaymentApiKey"]; // giá trị nằm ngoài repo
  ```
- Tham chiếu: OWASP Secrets Management Cheat Sheet

### CS-SEC-09 · Deserialize không an toàn
- Tiêu chí: SEC · Mức độ: Critical/OWASP
- OWASP: A08:2025 Software or Data Integrity Failures (CWE-502)
- Báo khi: `BinaryFormatter`, `SoapFormatter`, `NetDataContractSerializer`, `LosFormatter`,
  `ObjectStateFormatter` với dữ liệu ngoài; Json.NET `TypeNameHandling` khác `None`;
  `JavaScriptSerializer` với `SimpleTypeResolver`; ViewState không bật MAC
  (`enableViewStateMac="false"`).
- Ví dụ:
  ```csharp
  // Sai
  var s = new JsonSerializerSettings { TypeNameHandling = TypeNameHandling.All };
  // Đúng
  var s = new JsonSerializerSettings { TypeNameHandling = TypeNameHandling.None };
  ```
- Tham chiếu: OWASP Deserialization Cheat Sheet

### CS-SEC-10 · XML cho phép entity ngoài (XXE)
- Tiêu chí: SEC · Mức độ: High/OWASP
- OWASP: A02:2025 Security Misconfiguration (CWE-611)
- Báo khi: `XmlReaderSettings.DtdProcessing = DtdProcessing.Parse`; `XmlDocument` có
  `XmlResolver` khác null; `XmlTextReader` trên .NET < 4.5.2 không tắt DTD; xử lý XML từ
  upload/request.
- Ví dụ:
  ```csharp
  // Đúng
  var settings = new XmlReaderSettings { DtdProcessing = DtdProcessing.Prohibit, XmlResolver = null };
  ```
- Tham chiếu: OWASP XML External Entity Prevention Cheat Sheet

### CS-SEC-11 · Hash/mã hóa/ngẫu nhiên yếu
- Tiêu chí: SEC · Mức độ: High/OWASP
- OWASP: A04:2025 Cryptographic Failures (CWE-327, CWE-338, CWE-916)
- Báo khi: `MD5`/`SHA1` (hoặc SHA-256 không salt, một vòng) cho mật khẩu; `DES`,
  `TripleDES`, `RC2`, `CipherMode.ECB`; key/IV viết cứng; `new Random()` để tạo token,
  mã OTP, mật khẩu tạm.
- Không báo khi: MD5/SHA1 chỉ dùng checksum không bảo mật (ETag, tên cache).
- Ví dụ:
  ```csharp
  // Sai
  var hash = MD5.Create().ComputeHash(Encoding.UTF8.GetBytes(password));
  // Đúng (.NET Framework 4.7.2+ / .NET Core): PBKDF2-HMAC-SHA256, 600.000 vòng
  using (var kdf = new Rfc2898DeriveBytes(password, salt, 600000, HashAlgorithmName.SHA256))
      hash = kdf.GetBytes(32);
  var token = Convert.ToBase64String(RandomNumberGenerator.GetBytes(32)); // .NET 6+
  // Đúng (.NET Framework 4.6.2: chưa có overload HashAlgorithmName, chỉ có PBKDF2-HMAC-SHA1)
  using (var kdf = new Rfc2898DeriveBytes(password, salt, 1300000)) hash = kdf.GetBytes(32);
  var buf = new byte[32];
  using (var rng = RandomNumberGenerator.Create()) rng.GetBytes(buf);
  ```
- Tham chiếu: OWASP Password Storage Cheat Sheet; OWASP Cryptographic Storage Cheat Sheet

### CS-SEC-12 · Tắt kiểm tra chứng chỉ / TLS yếu
- Tiêu chí: SEC · Mức độ: Critical/OWASP
- OWASP: A07:2025 Authentication Failures (CWE-295); A04:2025 Cryptographic Failures (CWE-327)
- Báo khi: `ServicePointManager.ServerCertificateValidationCallback` hoặc
  `HttpClientHandler.ServerCertificateCustomValidationCallback` luôn trả `true`;
  `SecurityProtocol` đặt `Ssl3`/`Tls`/`Tls11`.
- Ví dụ:
  ```csharp
  // Sai
  ServicePointManager.ServerCertificateValidationCallback = (s, c, ch, e) => true;
  // Đúng: bỏ callback; để hệ điều hành chọn TLS (.NET 4.7+) hoặc đặt Tls12 | Tls13
  ```
- Tham chiếu: Microsoft Learn, Transport Layer Security best practices with .NET Framework

### CS-SEC-13 · Lộ thông tin lỗi và dữ liệu nhạy cảm
- Tiêu chí: SEC · Mức độ: Medium/OWASP (High/OWASP nếu lộ dữ liệu cá nhân/sức khỏe)
- OWASP: A10:2025 Mishandling of Exceptional Conditions (CWE-209, CWE-550); A09:2025 Security Logging and Alerting Failures (CWE-532); A02:2025 Security Misconfiguration (CWE-489)
- Báo khi: trả `ex.ToString()`/`ex.StackTrace`/`ex.Message` của SQL cho client;
  `customErrors mode="Off"`, `<compilation debug="true">`, `httpErrors errorMode="Detailed"`
  trong config phát hành; ghi log password, token, số thẻ, dữ liệu cá nhân/sức khỏe;
  trả nguyên entity có password hash/thông tin nội bộ ra JSON.
- Ví dụ:
  ```csharp
  // Sai
  catch (Exception ex) { return Json(new { error = ex.ToString() }); }
  // Đúng
  catch (Exception ex) { _log.Error(ex); return Json(new { error = "Đã có lỗi xảy ra" }); }
  ```
- Tham chiếu: OWASP Error Handling Cheat Sheet; OWASP Logging Cheat Sheet

### CS-SEC-14 · Cookie/session thiếu bảo vệ
- Tiêu chí: SEC · Mức độ: Medium/OWASP
- OWASP: A02:2025 Security Misconfiguration (CWE-614, CWE-1004); A07:2025 Authentication Failures (CWE-384)
- Báo khi: cookie đăng nhập/phiên thiếu `HttpOnly`/`Secure`; `httpCookies requireSSL="false"`
  trên site HTTPS; `sessionState cookieless="true"` (session ID trên URL); không đổi
  session sau đăng nhập (session fixation).
- Tham chiếu: OWASP Session Management Cheat Sheet

### CS-SEC-15 · Bind nguyên entity từ request (over-posting)
- Tiêu chí: SEC · Mức độ: Medium/OWASP
- OWASP: A08:2025 Software or Data Integrity Failures (CWE-915)
- Báo khi: action nhận thẳng entity EF làm tham số rồi `SaveChanges`; `UpdateModel`/
  `TryUpdateModel` không giới hạn thuộc tính, cho phép sửa `Role`, `IsAdmin`, `OwnerId`, giá.
- Không báo khi: dùng ViewModel/DTO chỉ chứa trường được sửa, hoặc `[Bind(Include=...)]`.
- Tham chiếu: OWASP Mass Assignment Cheat Sheet

### CS-SEC-16 · Upload file không kiểm tra
- Tiêu chí: SEC · Mức độ: High/OWASP
- OWASP: A06:2025 Insecure Design (CWE-434)
- Báo khi: lưu file upload dùng tên file client gửi; không giới hạn đuôi/kích thước/kiểu nội
  dung; lưu vào thư mục web có thể thực thi (`.aspx`, `.ashx` chạy được).
- Ví dụ:
  ```csharp
  // Sai
  file.SaveAs(Server.MapPath("~/Uploads/" + file.FileName));
  // Đúng
  var ext = Path.GetExtension(file.FileName).ToLowerInvariant();
  if (!Allowed.Contains(ext) || file.ContentLength > MaxSize) return BadRequest();
  file.SaveAs(Path.Combine(storageRootOutsideWeb, Guid.NewGuid() + ext));
  ```
- Tham chiếu: OWASP File Upload Cheat Sheet

### CS-SEC-17 · Regex với input không có timeout (ReDoS)
- Tiêu chí: SEC · Mức độ: Medium
- Báo khi: `new Regex(pattern)` với pattern từ input, hoặc pattern có lượng từ lồng nhau
  (`(a+)+`, `(.*)*`) chạy trên input dài mà không truyền `matchTimeout`.
- Ví dụ:
  ```csharp
  // Đúng
  var re = new Regex(pattern, RegexOptions.None, TimeSpan.FromMilliseconds(200));
  ```
- Tham chiếu: OWASP Regular expression Denial of Service

### CS-SEC-18 · Server gọi URL lấy từ dữ liệu ngoài (SSRF)
- Tiêu chí: SEC · Mức độ: Critical/OWASP
- OWASP: A01:2025 Broken Access Control (CWE-918)
- Báo khi: `HttpClient.GetAsync`/`SendAsync`, `WebClient`, `WebRequest.Create`, `XmlDocument.Load(url)`,
  tải ảnh/tài liệu theo URL, webhook/callback URL nhận URL hoặc host từ request, từ DB do người
  dùng nhập, hoặc từ file upload (SVG/XML) mà không kiểm tra; cho phép scheme khác `https`;
  không chặn địa chỉ nội bộ (`localhost`, `127.0.0.0/8`, `10.0.0.0/8`, `172.16.0.0/12`,
  `192.168.0.0/16`, `169.254.169.254`); tự động theo redirect sau khi đã kiểm tra URL đầu.
- Không báo khi: URL ghép từ base cố định trong config, input chỉ là path/ID đã kiểm tra; host
  so khớp chính xác với whitelist.
- Ví dụ:
  ```csharp
  // Sai
  var html = await Http.GetStringAsync(Request.QueryString["url"]);
  // Đúng
  if (!Uri.TryCreate(input, UriKind.Absolute, out var uri) || uri.Scheme != Uri.UriSchemeHttps
      || !AllowedHosts.Contains(uri.Host)) return BadRequest();
  var html = await Http.GetStringAsync(uri);   // handler đặt AllowAutoRedirect = false
  ```
- Tham chiếu: OWASP Server-Side Request Forgery Prevention Cheat Sheet

### CS-SEC-19 · Kiểm tra JWT/token bị tắt hoặc thiếu
- Tiêu chí: SEC · Mức độ: Critical/OWASP
- OWASP: A07:2025 Authentication Failures (CWE-287); A04:2025 Cryptographic Failures (CWE-347)
- Báo khi: `TokenValidationParameters` đặt `ValidateIssuerSigningKey = false`,
  `RequireSignedTokens = false`, `ValidateLifetime = false`, `ValidateIssuer = false`,
  `ValidateAudience = false`; `SignatureValidator` trả token mà không kiểm tra chữ ký; đọc claim
  bằng `ReadJwtToken`/giải base64 rồi tin luôn mà không `ValidateToken`; khóa ký HMAC viết cứng
  hoặc ngắn hơn 32 byte; `ClockSkew` tính bằng giờ; chấp nhận `alg: none`.
- Không báo khi: chỉ đọc claim để hiển thị sau khi middleware `JwtBearer`/OWIN đã xác thực token.
  `ValidateIssuer`/`ValidateAudience = false` cho token chỉ do chính hệ thống phát → `Cần xác minh`.
- Ví dụ:
  ```csharp
  // Sai
  options.TokenValidationParameters = new TokenValidationParameters {
      ValidateIssuer = false, ValidateAudience = false, ValidateLifetime = false,
      IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes("secret")) };
  // Đúng
  options.TokenValidationParameters = new TokenValidationParameters {
      ValidateIssuer = true, ValidIssuer = cfg["Jwt:Issuer"],
      ValidateAudience = true, ValidAudience = cfg["Jwt:Audience"],
      ValidateLifetime = true, ClockSkew = TimeSpan.FromMinutes(2),
      ValidateIssuerSigningKey = true, IssuerSigningKey = keyFromSecretStore };
  ```
- Tham chiếu: OWASP JSON Web Token Cheat Sheet; Microsoft Learn, Configure JWT bearer authentication in ASP.NET Core

### CS-SEC-20 · CORS cho phép origin quá rộng
- Tiêu chí: SEC · Mức độ: High/OWASP (có credentials hoặc phản chiếu origin) hoặc Medium/OWASP (`*` không credentials, API trả dữ liệu nhạy cảm)
- OWASP: A02:2025 Security Misconfiguration (CWE-942)
- Báo khi: ASP.NET Core `SetIsOriginAllowed(_ => true)` hoặc trả lại nguyên `Origin` của request
  cùng `AllowCredentials()`; `AllowAnyOrigin()`/`WithOrigins("*")` trên API trả dữ liệu cá nhân;
  Web API 2 `[EnableCors("*", "*", "*")]`/`EnableCorsAttribute` có `SupportsCredentials = true`;
  `web.config`/code tự thêm `Access-Control-Allow-Origin: *` hoặc chép header `Origin`; so khớp
  origin lỏng (`Contains`, `EndsWith("example.com")` khớp cả `evilexample.com`).
- Không báo khi: API công khai, không xác thực, dữ liệu không nhạy cảm; danh sách origin cố định
  từ config, so khớp chính xác.
- Ví dụ:
  ```csharp
  // Sai
  p.SetIsOriginAllowed(_ => true).AllowAnyHeader().AllowAnyMethod().AllowCredentials();
  // Đúng
  p.WithOrigins(cfg.GetSection("Cors:Origins").Get<string[]>()).AllowAnyHeader().AllowAnyMethod();
  ```
- Tham chiếu: OWASP HTML5 Security Cheat Sheet (Cross Origin Resource Sharing); Microsoft Learn, Enable CORS in ASP.NET Core

### CS-SEC-21 · Xác thực yếu: brute-force, lộ tài khoản, reset mật khẩu, phiên
- Tiêu chí: SEC · Mức độ: High/OWASP
- OWASP: A07:2025 Authentication Failures (CWE-307, CWE-521, CWE-613, CWE-640)
- Báo khi: đăng nhập/OTP/quên mật khẩu không giới hạn số lần sai (lockout, rate limit, CAPTCHA),
  ví dụ `PasswordSignInAsync(..., lockoutOnFailure: false)`, tự so mật khẩu mà không đếm lần sai;
  thông báo khác nhau cho "sai tài khoản" và "sai mật khẩu"; token reset mật khẩu/OTP không hết
  hạn, dùng được nhiều lần hoặc quá ngắn; đổi mật khẩu/email không hỏi mật khẩu cũ; logout không
  hủy phiên/token phía server (`FormsAuthentication.SignOut()` mà không `Session.Abandon()`);
  phiên không có timeout; tạo/đổi mật khẩu không có độ dài tối thiểu.
- Không báo khi: lockout/rate limit đã thấy ở tầng khác (`AddRateLimiter`, filter, cấu hình
  Identity `Lockout`). Không thấy tầng đó (có thể ở gateway/WAF) → `Cần xác minh`.
- Ví dụ:
  ```csharp
  // Sai
  if (user == null) return Error("Email không tồn tại");
  var r = await _signIn.PasswordSignInAsync(m.Email, m.Password, false, lockoutOnFailure: false);
  // Đúng
  var r = await _signIn.PasswordSignInAsync(m.Email, m.Password, false, lockoutOnFailure: true);
  if (!r.Succeeded) return Error("Email hoặc mật khẩu không đúng");
  ```
- Tham chiếu: OWASP Authentication Cheat Sheet; OWASP Forgot Password Cheat Sheet

### CS-SEC-22 · Lỗi thì cho qua (fail-open)
- Tiêu chí: SEC · Mức độ: Critical/OWASP
- OWASP: A10:2025 Mishandling of Exceptional Conditions (CWE-636)
- Báo khi: `catch` trong kiểm tra quyền, xác thực token, kiểm tra chữ ký, kiểm tra hạn mức trả
  `true`/cho đi tiếp; biến quyền khởi tạo là "được phép" và chỉ đổi khi kiểm tra chạy xong;
  `switch`/`if-else` trên vai trò, trạng thái có nhánh `default`/`else` cho phép; lỗi gọi dịch vụ
  phân quyền/xác thực bên ngoài thì bỏ qua bước kiểm tra.
- Không báo khi: fallback cho chức năng không liên quan bảo mật (hiển thị, cache, thống kê).
- Ví dụ:
  ```csharp
  // Sai
  bool CanEdit(int id) { try { return _auth.Check(User, id); } catch { return true; } }
  // Đúng
  bool CanEdit(int id) { try { return _auth.Check(User, id); } catch (Exception ex) { _log.Error(ex); return false; } }
  ```
- Tham chiếu: OWASP Error Handling Cheat Sheet

### CS-SEC-23 · Thiếu bắt buộc HTTPS, HSTS và header bảo mật
- Tiêu chí: SEC · Mức độ: Medium/OWASP
- OWASP: A02:2025 Security Misconfiguration (CWE-16); A04:2025 Cryptographic Failures (CWE-319)
- Báo khi: ASP.NET Core môi trường production không có `UseHttpsRedirection()`/`UseHsts()`;
  .NET Framework không có `[RequireHttps]`/filter toàn cục hoặc rule rewrite HTTP → HTTPS trong
  `web.config`; thiếu `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`,
  `Content-Security-Policy` trong middleware/`customHeaders`; còn header lộ phiên bản
  (`X-Powered-By`, `X-AspNet-Version`), chưa đặt `enableVersionHeader="false"`.
- Không báo khi: HTTPS/HSTS/header đặt ở IIS, reverse proxy hoặc gateway và đã thấy cấu hình.
  Không thấy tầng nào → `Cần xác minh: cấu hình IIS/gateway`.
- Ví dụ:
  ```csharp
  // Đúng (ASP.NET Core)
  if (!app.Environment.IsDevelopment()) app.UseHsts();
  app.UseHttpsRedirection();
  ```
  ```xml
  <!-- Đúng (web.config) -->
  <httpRuntime enableVersionHeader="false" />
  <httpProtocol><customHeaders>
    <remove name="X-Powered-By" />
    <add name="X-Content-Type-Options" value="nosniff" />
  </customHeaders></httpProtocol>
  ```
- Tham chiếu: OWASP HTTP Strict Transport Security Cheat Sheet; OWASP HTTP Headers Cheat Sheet

### CS-SEC-24 · Chèn CR/LF vào header hoặc log (header/log injection)
- Tiêu chí: SEC · Mức độ: Medium/OWASP
- OWASP: A05:2025 Injection (CWE-113); A09:2025 Security Logging and Alerting Failures (CWE-117)
- Báo khi: dữ liệu từ request đi vào `Response.AddHeader`/`AppendHeader`/`Response.Headers[...]`,
  tên/giá trị cookie khi `enableHeaderChecking="false"` hoặc header được ghi thô; tên file tải
  xuống ghép thẳng vào `Content-Disposition`; ghi log chuỗi từ request bằng nối chuỗi mà không
  loại `\r`/`\n` (giả mạo dòng log).
- Không báo khi: phần header khi `enableHeaderChecking` để mặc định (true) hoặc chạy trên
  ASP.NET Core (đều chặn CR/LF); log có cấu trúc (`LogInformation("User {User}", user)`) ra sink JSON.
- Ví dụ:
  ```csharp
  // Sai
  Response.AddHeader("Content-Disposition", "attachment; filename=" + Request["name"]);
  _log.Info("Login failed: " + Request["user"]);
  // Đúng
  var cd = new System.Net.Mime.ContentDisposition { FileName = Path.GetFileName(name) };
  Response.AddHeader("Content-Disposition", cd.ToString());
  _log.Info("Login failed: " + user.Replace("\r", "").Replace("\n", ""));
  ```
- Tham chiếu: OWASP Logging Cheat Sheet; OWASP HTTP Response Splitting

### CS-SEC-25 · Thư viện/framework có lỗ hổng đã công bố hoặc hết hỗ trợ
- Tiêu chí: SEC · Mức độ: High/OWASP (version có lỗ hổng đã công bố) hoặc Medium/OWASP (hết hỗ trợ, chưa thấy lỗ hổng cụ thể)
- OWASP: A03:2025 Software Supply Chain Failures (CWE-1104, CWE-1395)
- Báo khi: `packages.config`, `<PackageReference>` trong `.csproj`, `Directory.Packages.props`
  hoặc DLL trong `lib/` có version trong dải lỗ hổng đã công bố, ví dụ `Newtonsoft.Json` < 13.0.1,
  `log4net` < 2.0.10 (XXE), `SharpZipLib` < 1.3.3 (zip slip), `System.Text.Encodings.Web` < 4.5.1,
  `DotNetZip` (zip slip, không còn bảo trì); `TargetFramework` đã hết hỗ trợ: `netcoreapp3.1`,
  `net5.0`, `net6.0`, `net7.0`, `net8.0`, `net9.0` (hai bản cuối hết hỗ trợ 10/11/2026), .NET
  Framework < 4.6.2.
- Không báo khi: package chỉ dùng lúc build/test (`PrivateAssets="all"`, test project) → hạ một bậc.
  .NET Framework 4.6.2 (hết hỗ trợ 12/01/2027) chưa báo, chỉ ghi ở Giới hạn cho tới hạn đó.
  Version nằm trong dải ghi ở rule → `Chắc chắn`; package khác → `Cần xác minh: đối chiếu version
  với advisory (GitHub Advisory Database, NVD)`.
- Ví dụ:
  ```xml
  <!-- Sai -->
  <package id="Newtonsoft.Json" version="9.0.1" targetFramework="net462" />
  <!-- Đúng -->
  <package id="Newtonsoft.Json" version="13.0.3" targetFramework="net462" />
  ```
- Tham chiếu: OWASP Vulnerable Dependency Management Cheat Sheet; Microsoft Learn, .NET support policy

### CS-SEC-26 · Không ghi log sự kiện bảo mật
- Tiêu chí: SEC · Mức độ: Medium/OWASP
- OWASP: A09:2025 Security Logging and Alerting Failures (CWE-223, CWE-778)
- Báo khi: dự án đã có logger (`ILogger`, log4net, NLog, Serilog) nhưng không ghi log ở: đăng nhập
  thất bại/khóa tài khoản, từ chối quyền (403, kiểm tra quyền trả false), token không hợp lệ,
  đổi mật khẩu/email/vai trò, xóa hoặc xuất hàng loạt dữ liệu cá nhân/sức khỏe; log có nhưng
  thiếu ai làm (user id), lúc nào, trên đối tượng nào.
- Không báo khi: có audit filter/middleware toàn cục đã thấy. Dự án không có logger nào → ghi một
  dòng ở Giới hạn thay vì từng finding.
- Ví dụ:
  ```csharp
  // Đúng
  if (!r.Succeeded) _log.LogWarning("Login failed {Account} from {Ip}", Mask(m.Email), ip);
  ```
- Tham chiếu: OWASP Logging Cheat Sheet; OWASP Logging Vocabulary Cheat Sheet

### CS-SEC-27 · Dữ liệu nhạy cảm trên URL (query string)
- Tiêu chí: SEC · Mức độ: Medium/OWASP
- OWASP: A06:2025 Insecure Design (CWE-598)
- Báo khi: token, mật khẩu, OTP, session ID, mã định danh cá nhân đặt trong query string:
  `Redirect("...?token=" + t)`, `Url.Action(..., new { password = ... })`, API nhận mật khẩu qua
  `[FromQuery]`/`GET` (URL nằm lại trong log IIS, lịch sử trình duyệt, header `Referer`).
- Không báo khi: token một lần, hết hạn ngắn trong link email đặt lại mật khẩu và bị hủy sau khi
  dùng; ID nội bộ không nhạy cảm và có kiểm tra quyền (CS-SEC-05).
- Ví dụ:
  ```csharp
  // Sai
  return Redirect("/Report/View?token=" + accessToken);
  // Đúng: gửi token qua header Authorization hoặc body POST; URL chỉ chứa mã tham chiếu ngắn hạn
  ```
- Tham chiếu: OWASP REST Security Cheat Sheet (Sensitive information in HTTP requests)
