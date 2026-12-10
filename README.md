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
Khi KiOnCloud ra bản mới, kéo về, chạy thử với `step`, ổn thì push:

```text
git subtree pull --prefix=plugins/zukai https://github.com/KiOnCloud/zukai-kobo.git main
```

Nếu repo gốc không còn truy cập được, bản trong `plugins/zukai` vẫn dùng bình thường.
Bản sao đầy đủ của repo gốc (mọi nhánh) nằm ở `~/.claude/mirrors/zukai-kobo.git` trên máy chính;
có thể thay URL ở lệnh trên bằng đường dẫn đó.

## Giấy phép

- `plugins/zukai`: MIT, Copyright (c) 2026 KiOnCloud. Xem `plugins/zukai/LICENSE` và
  `plugins/zukai/THIRD_PARTY_NOTICES.md` (elkjs EPL-2.0, ajv/marked MIT, font OFL). Giữ nguyên các file này.
- `plugins/step`: của Stephen Duong.
