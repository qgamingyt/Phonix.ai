# Phoenix Artificial Intelligence — v0.2.1

رابط گفت‌وگوی فارسی Phoenix به‌همراه نمونهٔ اولیهٔ موتور زبانی و API.

> **وضعیت فعلی:** رابط وب قابل انتشار است؛ اما Phoenix هنوز یک دستیار آمادهٔ استفاده نیست. برای پاسخ‌گویی واقعی باید مدل با دادهٔ مناسب آموزش داده شود، فایل checkpoint تولید شود و API روی یک سرور جداگانه اجرا شود. GitHub Pages فقط فایل‌های ایستا را میزبانی می‌کند.

## وب‌سایت GitHub Pages

مخزن را در GitHub باز کن و در **Settings → Pages**، گزینهٔ **GitHub Actions** را به‌عنوان Source انتخاب کن. گردش‌کار موجود در `.github/workflows/pages.yml` بعد از هر push به `main` سایت را منتشر می‌کند.

نشانی پروژه: <https://qgamingyt.github.io/Phonix.ai/>

## اجرای محلی رابط

برای آزمایش سریع رابط ایستا، از ریشهٔ مخزن اجرا کن:

```bash
python -m http.server 8000
```

سپس `http://localhost:8000` را باز کن. برای دریافت پاسخ، علاوه بر رابط باید API و checkpoint معتبر داشته باشی.

## راه‌اندازی API

نیازمندی‌ها: Python 3.11+ و محیطی که PyTorch را اجرا کند.

```bash
python -m venv .venv
source .venv/bin/activate  # در Windows: .venv\\Scripts\\activate
pip install -r requirements.txt
cp .env.example .env
```

متغیرهای محیطی را در محیط اجرا تنظیم کن؛ فایل `.env` را هرگز به GitHub نفرست:

- `PHOENIX_CHECKPOINT=checkpoints/phoenix-small.pt`
- `PHOENIX_API_KEY` یک کلید تصادفی و محرمانه؛ برای endpoint چت اجباری است.
- `PHOENIX_ALLOWED_ORIGINS=https://qgamingyt.github.io,http://localhost:8000`

سپس API را اجرا کن:

```bash
uvicorn phoenix.api:app --host 0.0.0.0 --port 8000
```

آدرس پایهٔ API را در **تنظیمات اتصال** رابط وارد کن. مسیرهای `/health` و `/chat` به‌صورت خودکار اضافه می‌شوند.

## آموزش نمونهٔ اولیه

یک فایل متنی UTF-8 آماده کن و فقط از داده‌هایی استفاده کن که حق استفاده از آن‌ها را داری. نمونه:

```bash
python -m phoenix.train --data data/train.txt --steps 2000
```

این دستور checkpoint نمونه را در `checkpoints/phoenix-small.pt` می‌سازد. این معماری و tokenizer فقط یک نمونهٔ آزمایشی کوچک هستند؛ آموزش کوتاه یا دادهٔ کم، کیفیت یک دستیار مکالمه‌ای قابل اتکا ایجاد نمی‌کند. قبل از استفادهٔ عمومی باید کیفیت، ایمنی، سرعت و مقاومت مدل جداگانه ارزیابی شود.

## Docker

```bash
docker build -t phoenix-api .
docker run --rm -p 8000:8000 \\
  -e PHOENIX_API_KEY='یک-کلید-قوی-و-محرمانه' \\
  -e PHOENIX_ALLOWED_ORIGINS='https://qgamingyt.github.io' \\
  -v "$(pwd)/checkpoints:/app/checkpoints:ro" \\
  phoenix-api
```

## API

- `GET /health` وضعیت API و بارگذاری مدل را گزارش می‌کند.
- `POST /chat` بدنهٔ JSON مانند `{"message":"سلام","max_new_tokens":120}` می‌پذیرد و به `Authorization: Bearer ...` نیاز دارد.

کلید API در رابط فقط در `sessionStorage` نشست مرورگر نگهداری می‌شود و در مخزن قرار نمی‌گیرد. برای استفادهٔ واقعی چندکاربره، به‌جای قرار دادن یک کلید مشترک در مرورگر کاربران، یک backend proxy با احراز هویت کاربر، محدودسازی نرخ درخواست و ثبت رویدادهای امن راه‌اندازی کن.

## چک‌لیست پیش از عرضهٔ عمومی

- [ ] در Settings → Pages، منبع GitHub Actions را انتخاب کن.
- [ ] برای API یک سرور HTTPS راه‌اندازی کن.
- [ ] یک checkpoint آموزش‌دیده و ارزیابی‌شده تهیه کن.
- [ ] `PHOENIX_API_KEY` و CORS را در محیط سرور تنظیم کن.
- [ ] محدودسازی نرخ، پایش مصرف و سیاست نگهداری داده را در لایهٔ میزبانی API فعال کن.
- [ ] endpoint چت را پیش از در دسترس عموم قرار گرفتن آزمایش کن.

**هیچ checkpoint، کلید API، فایل `.env` یا دادهٔ آموزشی خصوصی نباید در مخزن عمومی commit شود.**
