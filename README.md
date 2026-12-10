# step-kit

Bộ kit Claude Code cá nhân: phân tích nghiệp vụ, QA, review code (plugin `step`),
vẽ sơ đồ và viết báo cáo (plugin `zukai`).

## Cấu trúc

```
step-kit/
├─ .claude-plugin/marketplace.json   ← marketplace "step-kit"
└─ plugins/
   ├─ step/    ← skill của mình (phụ thuộc zukai)
   └─ zukai/   ← Zukai của KiOnCloud (MIT), giữ nguyên lịch sử commit qua git subtree
```

| Plugin | Lệnh |
|---|---|
| `step` | `/step:brainstorming` · `/step:qa` · `/step:review` |
| `zukai` | `/zukai:draw` · `/zukai:revise` · `/zukai:sync` · `/zukai:recook` · `/zukai:report` · `/zukai:labs` |

## Cài đặt

```text
claude plugin marketplace add Stephen-Duong/step-kit
claude plugin install step@step-kit
```

`step` khai báo `zukai` là phụ thuộc trong cùng marketplace, nên `zukai@step-kit` được cài theo.
Repo public: không chứa thông tin dự án hay công ty. Cấu hình riêng từng dự án (ví dụ baseline
version cho `step:review`) đặt trong repo của dự án đó, file `.step/review.json`.

## Sửa skill

1. Sửa file trong `plugins/step/`.
2. Tăng `version` trong `plugins/step/.claude-plugin/plugin.json` (không tăng thì máy đã cài không nhận bản mới).
3. Commit, push, rồi trên máy dùng:

```text
claude plugin marketplace update step-kit
claude plugin update step@step-kit
```

## Cập nhật zukai từ repo gốc

`plugins/zukai` được thêm bằng `git subtree` (không squash), nên lịch sử của zukai nằm trong repo này.
Khi KiOnCloud ra bản mới, kéo về; hook `post-merge` tự chạy kiểm tra hợp đồng (mục dưới), ổn thì push:

```text
git subtree pull --prefix=plugins/zukai https://github.com/KiOnCloud/zukai-kobo.git main
```

Nếu repo gốc không còn truy cập được, bản trong `plugins/zukai` vẫn dùng bình thường.
Bản sao đầy đủ của repo gốc (mọi nhánh) nằm ở `~/.claude/mirrors/zukai-kobo.git` trên máy chính;
có thể thay URL ở lệnh trên bằng đường dẫn đó.

## Report của step

Từ `step` 1.11, ba skill lưu kết quả thành report zukai: một thư mục `reports/<yyyymmdd>_<slug>/`
gồm `report.md`, `report.html`, `report.json` và `step.json` (mode, subject, commit, hash các file
nguồn). zukai labs liệt kê và mở được các report này như report của chính zukai.

- Dàn ý cố định theo template trong `plugins/step/report-templates/`: `step-brainstorming-root`,
  `-domain`, `-trace`, `-change`, `step-qa`, `step-review`. Mỗi section có id cố định, không bao
  giờ bị bỏ, đổi tên hay đổi thứ tự (mục không mở rộng ghi một dòng "Không mở rộng (overview).").
- `plugins/step/scripts/step-report.mjs` là lệnh chung: `env`, `new`, `finish` (kiểm dàn ý,
  `report check`, `report render`, ghi hash nguồn), `list`, `check` (file nguồn nào đã đổi).
- Không chạy được zukai (thiếu plugin hoặc Node 22.13+) thì report ghi vào
  `docs/step/<skill>/` dưới dạng Markdown, cùng dàn ý. `STEP_REPORT_ZUKAI=off` ép dùng cách này.
- Report cũ trong `docs/step/index.md` vẫn được `list` đọc.

## Kiểm tra hợp đồng step ↔ zukai

Report của `step` dùng đúng thư mục report của zukai (`reports/<yyyymmdd>_<slug>/` với
`report.md`, `report.html`, `report.json`) để mở được trong zukai labs. Script
`scripts/zukai-contract/check.mjs` kiểm tra điều đó còn đúng với bản zukai trong repo:

- **Hành vi**: trong một dự án tạm, lưu template của step, tạo report bằng `report new`, điền nội dung,
  `report check`, `report render`, rồi mở labs console và xem report có được liệt kê không.
- **Nội dung hợp đồng**: schema report, quy ước template, phần help của các lệnh report/template/labs,
  so với bản chụp trong `scripts/zukai-contract/snapshot/`.

| Mã thoát | Nghĩa | Làm gì |
|---|---|---|
| 0 | Mọi thứ khớp | — |
| 1 | Hành vi hỏng, hoặc không chạy được zukai | Sửa step, hoặc chưa nhận bản zukai mới |
| 2 | Hành vi vẫn chạy, nhưng zukai đổi phần step dựa vào | Đọc khác biệt, sửa step nếu cần, rồi `--accept` và commit `snapshot/` |

Chạy tay:

```text
node scripts/zukai-contract/check.mjs            # đủ cả labs
node scripts/zukai-contract/check.mjs --no-labs  # nhanh hơn, bỏ phần labs
node scripts/zukai-contract/check.mjs --accept   # nhận nội dung hợp đồng mới
```

Tự chạy ở ba chỗ:

- `.githooks/post-merge`: sau `git pull` hoặc `git subtree pull` có đụng `plugins/zukai`, `plugins/step`
  hoặc script này; chỉ báo, không chặn.
- `.githooks/pre-push`: chặn push khi kiểm tra không đạt (bỏ qua một lần: `git push --no-verify`).
- GitHub Action `zukai contract`: chạy lại trên GitHub mỗi lần push hoặc mở PR.

Git hook chỉ chạy sau khi bật một lần trên mỗi bản clone:

```text
git config core.hooksPath .githooks
```

zukai CLI cần Node 22.13 trở lên. Script tự tìm bản phù hợp (`--node`, `ZUKAI_NODE`, `PATH`, rồi nvm),
nên Node mặc định cũ hơn vẫn chạy được kiểm tra.

## Giấy phép

- `plugins/zukai`: MIT, Copyright (c) 2026 KiOnCloud. Xem `plugins/zukai/LICENSE` và
  `plugins/zukai/THIRD_PARTY_NOTICES.md` (elkjs EPL-2.0, ajv/marked MIT, font OFL). Giữ nguyên các file này.
- `plugins/step`: của Stephen Duong.
