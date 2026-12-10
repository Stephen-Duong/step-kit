# Rule SQL (T-SQL / SQL Server)

Áp dụng cho `.sql`, stored procedure, function, trigger, view, và câu SQL nằm trong chuỗi
C#/JS. SQL injection ở phía C# (ghép chuỗi khi gọi) theo `CS-SEC-01`; file này xét câu SQL
bên trong database.

---

## VER: Cú pháp phù hợp version

### SQL-VER-01 · Cú pháp mới hơn version SQL Server chuẩn
- Tiêu chí: VER · Mức độ: High
- Báo khi: dùng tính năng vượt version chuẩn (`common.md`):
  - 2012: `IIF`, `CHOOSE`, `TRY_CONVERT`/`TRY_CAST`/`TRY_PARSE`, `FORMAT`, `CONCAT`,
    `EOMONTH`, `OFFSET ... FETCH`, `THROW`, `SEQUENCE`, `LAG`/`LEAD`.
  - 2016: `STRING_SPLIT`, `DROP ... IF EXISTS`, `OPENJSON`/`JSON_VALUE`/`FOR JSON`,
    `CREATE OR ALTER` (2016 SP1), `AT TIME ZONE`.
  - 2017: `STRING_AGG`, `TRIM`, `CONCAT_WS`, `TRANSLATE`.
  - 2019: `APPROX_COUNT_DISTINCT`. 2022: `GREATEST`/`LEAST`, `GENERATE_SERIES`,
    `DATE_BUCKET`, `STRING_SPLIT(..., 1)` có ordinal, `IS [NOT] DISTINCT FROM`.
  - 2025: `REGEXP_LIKE`/`REGEXP_REPLACE`/`REGEXP_SUBSTR`…, kiểu `json`, kiểu `vector`, toán tử
    nối chuỗi `||`, `UNISTR`, `PRODUCT`, `BASE64_ENCODE`/`BASE64_DECODE`, `CURRENT_DATE`.
  Lưu ý: compatibility level của database cũng giới hạn (ví dụ `STRING_SPLIT` cần level ≥ 130).
- Không báo khi: baseline chưa rõ (ghi Giới hạn).
- Ví dụ:
  ```sql
  -- Sai (chuẩn SQL Server 2016)
  SELECT STRING_AGG(Name, ', ') FROM Staff;
  -- Đúng
  SELECT STUFF((SELECT ', ' + Name FROM Staff FOR XML PATH(''), TYPE).value('.', 'nvarchar(max)'), 1, 2, '');
  ```
- Tham chiếu: Microsoft Learn, What's new in SQL Server

### SQL-VER-02 · Cú pháp/kiểu dữ liệu khai tử
- Tiêu chí: VER · Mức độ: Medium (High với `*=`/`=*`)
- Báo khi: outer join kiểu cũ `*=`/`=*` (đã gỡ); kiểu `TEXT`/`NTEXT`/`IMAGE`; `SET ROWCOUNT`
  để giới hạn `INSERT`/`UPDATE`/`DELETE`; `RAISERROR` cú pháp cũ không ngoặc;
  `@@IDENTITY` (sai khi có trigger, dùng `SCOPE_IDENTITY()`/`OUTPUT`); `timestamp` (dùng
  `rowversion`); `ORDER BY` theo số thứ tự cột; thiếu `;` trước `WITH`/`THROW`/`MERGE`.
- Ví dụ:
  ```sql
  -- Sai
  INSERT INTO Orders(...) VALUES (...); SELECT @id = @@IDENTITY;
  -- Đúng
  INSERT INTO Orders(...) VALUES (...); SET @id = SCOPE_IDENTITY();
  ```
- Tham chiếu: Microsoft Learn, Deprecated Database Engine features

### SQL-VER-03 · Cách viết cũ khi version đã có cách chuẩn
- Tiêu chí: VER · Mức độ: Low
- Báo khi: cursor/`WHILE` duyệt từng dòng cho việc làm được bằng một câu set-based; phân
  trang bằng `ROW_NUMBER()` lồng khi có `OFFSET ... FETCH` (2012+); hàm tách chuỗi tự viết
  khi có `STRING_SPLIT` (2016+); `CONVERT` bọc `TRY/CATCH` khi có `TRY_CONVERT`.
- Không báo khi: file legacy; version chuẩn chưa có cách mới.

---

## NULL: Edge case và null

### SQL-NULL-01 · So sánh với NULL bằng `=`/`<>`
- Tiêu chí: NULL · Mức độ: High
- Báo khi: `WHERE col = NULL`, `col <> NULL`, `@p = NULL`, `IF @x = NULL` (luôn UNKNOWN);
  `WHERE col <> @value` khi `col` nullable mà logic muốn lấy cả dòng NULL.
- Ví dụ:
  ```sql
  -- Sai
  SELECT * FROM Patients WHERE DeletedAt = NULL;
  -- Đúng
  SELECT * FROM Patients WHERE DeletedAt IS NULL;
  ```
- Tham chiếu: Microsoft Learn, NULL and UNKNOWN (Transact-SQL)

### SQL-NULL-02 · `NOT IN` với subquery có thể trả NULL
- Tiêu chí: NULL · Mức độ: High
- Báo khi: `WHERE x NOT IN (SELECT col FROM ...)` với `col` nullable → không trả dòng nào khi
  có một NULL.
- Ví dụ:
  ```sql
  -- Sai
  SELECT * FROM Users WHERE Id NOT IN (SELECT ManagerId FROM Teams);
  -- Đúng
  SELECT * FROM Users u WHERE NOT EXISTS (SELECT 1 FROM Teams t WHERE t.ManagerId = u.Id);
  ```

### SQL-NULL-03 · NULL lan truyền trong biểu thức và gán biến
- Tiêu chí: NULL · Mức độ: High/OWASP
- OWASP: A10:2025 Mishandling of Exceptional Conditions (CWE-252, CWE-754)
- Báo khi: nối chuỗi `@a + @b` với giá trị nullable (cả chuỗi thành NULL); `SUM`/`MAX`
  trên tập rỗng gán vào biến rồi dùng tính toán; `SELECT @x = col FROM ... WHERE ...` khi có
  thể không có dòng (biến giữ giá trị cũ) mà không kiểm tra `@@ROWCOUNT`/khởi tạo lại;
  `SELECT @x = col` khi có thể nhiều dòng (lấy dòng bất kỳ).
- Ví dụ:
  ```sql
  -- Sai
  SELECT @total = SUM(Amount) FROM Payments WHERE OrderId = @id;
  SET @remain = @price - @total;
  -- Đúng
  SELECT @total = ISNULL(SUM(Amount), 0) FROM Payments WHERE OrderId = @id;
  ```

### SQL-NULL-04 · Tham số NULL làm UPDATE/DELETE ảnh hưởng toàn bảng
- Tiêu chí: NULL · Mức độ: Critical/OWASP
- OWASP: A10:2025 Mishandling of Exceptional Conditions (CWE-234)
- Báo khi: điều kiện "tùy chọn" `WHERE (@id IS NULL OR Id = @id)` trong `UPDATE`/`DELETE`;
  proc ghi/xóa không kiểm tra tham số khóa bắt buộc khác NULL/rỗng trước khi chạy.
- Ví dụ:
  ```sql
  -- Sai
  DELETE FROM Schedules WHERE (@StaffId IS NULL OR StaffId = @StaffId);
  -- Đúng
  IF @StaffId IS NULL THROW 50001, N'StaffId is required', 1;
  DELETE FROM Schedules WHERE StaffId = @StaffId;
  ```

### SQL-NULL-05 · `UPDATE`/`DELETE` thiếu `WHERE` hoặc `WHERE` luôn đúng
- Tiêu chí: NULL · Mức độ: Critical
- Báo khi: `UPDATE`/`DELETE` trên bảng thật không có `WHERE` (không phải bảng tạm/biến bảng);
  `WHERE 1 = 1` không có điều kiện thêm; `UPDATE ... FROM` join thiếu điều kiện làm nhân dòng.
- Không báo khi: bảng tạm `#t`, biến bảng `@t`, script dọn dữ liệu có chủ đích và có comment.

### SQL-NULL-06 · Chia cho 0 và chuyển kiểu lỗi
- Tiêu chí: NULL · Mức độ: Medium/OWASP
- OWASP: A10:2025 Mishandling of Exceptional Conditions (CWE-369)
- Báo khi: chia cho biến/cột có thể bằng 0 không `NULLIF`; `CONVERT`/`CAST` chuỗi từ input sang
  số/ngày khi có thể sai định dạng (dùng `TRY_CONVERT` nếu version cho phép).
- Ví dụ:
  ```sql
  -- Đúng
  SELECT Done * 100.0 / NULLIF(Total, 0) AS Rate FROM Progress;
  ```

### SQL-NULL-07 · Thiếu xử lý lỗi/transaction cho thao tác nhiều bước
- Tiêu chí: NULL · Mức độ: High/OWASP
- OWASP: A10:2025 Mishandling of Exceptional Conditions (CWE-390, CWE-460)
- Báo khi: proc ghi nhiều bảng không có `BEGIN TRAN` + `TRY/CATCH` + `ROLLBACK`; `CATCH` không
  `ROLLBACK` khi `@@TRANCOUNT > 0` hoặc nuốt lỗi không `THROW`; thiếu `SET XACT_ABORT ON`.
- Ví dụ:
  ```sql
  SET XACT_ABORT ON;
  BEGIN TRY
      BEGIN TRAN; ...; COMMIT;
  END TRY
  BEGIN CATCH
      IF @@TRANCOUNT > 0 ROLLBACK;
      THROW;
  END CATCH
  ```
- Tham chiếu: Microsoft Learn, TRY...CATCH (Transact-SQL)

---

## LOOP: Loop vô hạn, retry vô hạn

### SQL-LOOP-01 · `WHILE` không tiến hoặc không có điểm thoát
- Tiêu chí: LOOP · Mức độ: Critical
- Báo khi: `WHILE 1 = 1` không có `BREAK`/`RETURN` đi tới được; biến đếm không tăng ở mọi
  nhánh (`CONTINUE` nhảy qua `SET @i += 1`); `WHILE EXISTS (SELECT ...)` mà thân vòng lặp
  không làm điều kiện thay đổi.
- Ví dụ:
  ```sql
  -- Sai
  WHILE @i <= @n BEGIN IF @skip = 1 CONTINUE; SET @i = @i + 1; END
  -- Đúng
  WHILE @i <= @n BEGIN SET @i = @i + 1; IF @skip = 1 CONTINUE; ... END
  ```

### SQL-LOOP-02 · Cursor thiếu `FETCH NEXT` hoặc không đóng
- Tiêu chí: LOOP · Mức độ: Critical (thiếu FETCH) hoặc Medium (thiếu CLOSE/DEALLOCATE)
- Báo khi: `WHILE @@FETCH_STATUS = 0` mà không có `FETCH NEXT` ở cuối thân vòng lặp trên mọi
  nhánh (`CONTINUE` trước FETCH); thiếu `CLOSE`/`DEALLOCATE`; cursor không khai báo
  `LOCAL FAST_FORWARD` khi chỉ đọc.
- Ví dụ:
  ```sql
  DECLARE c CURSOR LOCAL FAST_FORWARD FOR SELECT Id FROM Orders WHERE Status = 1;
  OPEN c; FETCH NEXT FROM c INTO @id;
  WHILE @@FETCH_STATUS = 0
  BEGIN
      EXEC dbo.ProcessOrder @id;
      FETCH NEXT FROM c INTO @id;
  END
  CLOSE c; DEALLOCATE c;
  ```

### SQL-LOOP-03 · Retry deadlock/timeout không giới hạn
- Tiêu chí: LOOP · Mức độ: Critical
- Báo khi: vòng `WHILE` + `TRY/CATCH` thử lại khi lỗi 1205 (deadlock) hoặc lỗi khác mà không có
  số lần tối đa; thử lại không có `WAITFOR DELAY`.
- Ví dụ:
  ```sql
  DECLARE @retry int = 0;
  WHILE @retry < 3
  BEGIN
      BEGIN TRY ...; BREAK; END TRY
      BEGIN CATCH
          IF ERROR_NUMBER() <> 1205 OR @retry = 2 THROW;
          SET @retry += 1; WAITFOR DELAY '00:00:01';
      END CATCH
  END
  ```

### SQL-LOOP-04 · Trigger/CTE đệ quy không giới hạn
- Tiêu chí: LOOP · Mức độ: High
- Báo khi: trigger cập nhật chính bảng của nó (hoặc hai trigger gọi chéo) không có chặn
  (`TRIGGER_NESTLEVEL()`, `IF NOT UPDATE(col)`); CTE đệ quy không có điều kiện dừng hoặc dùng
  `OPTION (MAXRECURSION 0)` trên dữ liệu có thể có vòng (cha–con trỏ ngược).
- Ví dụ:
  ```sql
  -- Đúng: chặn đệ quy trong trigger
  IF TRIGGER_NESTLEVEL(@@PROCID) > 1 RETURN;
  ```

---

## SEC: Bảo mật

### SQL-SEC-01 · SQL động ghép chuỗi tham số (SQL injection)
- Tiêu chí: SEC · Mức độ: Critical/OWASP
- OWASP: A05:2025 Injection (CWE-89)
- Báo khi: `EXEC('...' + @input)`, `EXEC(@sql)` hoặc `sp_executesql @sql` mà `@sql` ghép giá trị
  tham số thay vì truyền qua danh sách tham số; tên bảng/cột động không bọc `QUOTENAME`
  và không kiểm tra với `sys.objects`/`sys.columns` hoặc danh sách cố định.
- Ví dụ:
  ```sql
  -- Sai
  SET @sql = N'SELECT * FROM Patients WHERE Name LIKE ''%' + @kw + '%''';
  EXEC (@sql);
  -- Đúng
  SET @sql = N'SELECT * FROM Patients WHERE Name LIKE @kw';
  EXEC sp_executesql @sql, N'@kw nvarchar(100)', @kw = N'%' + @kw + N'%';
  ```
- Tham chiếu: OWASP SQL Injection Prevention Cheat Sheet; Microsoft Learn, sp_executesql

### SQL-SEC-02 · Quyền quá rộng / tính năng nguy hiểm
- Tiêu chí: SEC · Mức độ: Critical/OWASP
- OWASP: A01:2025 Broken Access Control (CWE-732); A06:2025 Insecure Design (CWE-269)
- Báo khi: dùng `xp_cmdshell`, `sp_configure 'xp_cmdshell'`, `OPENROWSET`/`OPENDATASOURCE` ad hoc;
  `EXECUTE AS OWNER`/`'dbo'` trong proc có SQL động; `GRANT ... TO public`; `ALTER DATABASE ...
  SET TRUSTWORTHY ON`; ứng dụng đăng nhập bằng `sa`.
- Tham chiếu: Microsoft Learn, SQL Server security best practices

### SQL-SEC-03 · Lưu mật khẩu/dữ liệu nhạy cảm không an toàn
- Tiêu chí: SEC · Mức độ: High/OWASP
- OWASP: A04:2025 Cryptographic Failures (CWE-759, CWE-916); A06:2025 Insecure Design (CWE-256)
- Báo khi: cột mật khẩu lưu dạng rõ; `HASHBYTES('MD5'|'SHA1', @password)` hoặc SHA2 không salt
  cho mật khẩu; `ENCRYPTBYPASSPHRASE` với passphrase viết cứng; dữ liệu cá nhân/sức khỏe
  trả ra từ proc nhiều hơn mức cần.
- Không báo khi: hash mật khẩu ở tầng ứng dụng bằng thuật toán chuyên dụng (PBKDF2/bcrypt/Argon2).
- Tham chiếu: OWASP Password Storage Cheat Sheet

### SQL-SEC-04 · Mật khẩu/credential trong script
- Tiêu chí: SEC · Mức độ: Critical/OWASP
- OWASP: A07:2025 Authentication Failures (CWE-259, CWE-798)
- Báo khi: `CREATE LOGIN ... WITH PASSWORD = '...'`, `sp_addlinkedsrvlogin` có password,
  `CREATE DATABASE SCOPED CREDENTIAL ... SECRET = '...'`, connection string có password trong
  file `.sql` được commit.
- Không báo khi: giá trị là biến SQLCMD (`$(Password)`) được truyền lúc deploy.
- Tham chiếu: OWASP Secrets Management Cheat Sheet

### SQL-SEC-05 · Proc truy cập dữ liệu theo ID không lọc theo người dùng/tổ chức (IDOR ở tầng DB)
- Tiêu chí: SEC · Mức độ: Critical/OWASP
- OWASP: A01:2025 Broken Access Control (CWE-639)
- Báo khi: proc/function nhận `@Id` bản ghi (bệnh nhân, hồ sơ, lịch…) rồi `SELECT`/`UPDATE`/`DELETE`
  chỉ theo `@Id`, trong khi bảng có cột sở hữu (`FacilityId`, `TenantId`, `OwnerId`, `CompanyId`);
  proc có tham số `@FacilityId`/`@UserId` nhưng không dùng trong `WHERE`.
- Không báo khi: caller C# trên cùng luồng đã kiểm tra quyền sở hữu (CS-SEC-05) và đã đọc được;
  bảng có Row-Level Security (`CREATE SECURITY POLICY`). Không thấy caller → `Cần xác minh`.
- Ví dụ:
  ```sql
  -- Sai
  UPDATE dbo.CareRecords SET Note = @Note WHERE Id = @Id;
  -- Đúng
  UPDATE dbo.CareRecords SET Note = @Note WHERE Id = @Id AND FacilityId = @FacilityId;
  IF @@ROWCOUNT = 0 THROW 50003, N'Record not found or access denied', 1;
  ```
- Tham chiếu: OWASP Authorization Cheat Sheet; Microsoft Learn, Row-level security
