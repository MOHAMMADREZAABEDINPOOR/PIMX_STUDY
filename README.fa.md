<div align="center">

<img src="assets/readme/hero.gif" width="1200" alt="PIMX STUDY: فضای مطالعهٔ سه‌بعدی با کارت‌های ریاضی گسسته، فیزیک ۱، ریاضی ۱، جزوهٔ PDF و اتم چرخان" />

**[English](README.md) · [🇮🇷 فارسی](README.fa.md)**

</div>

<div dir="rtl">

# 📚 PIMX STUDY

<!-- pimx-live-site:start -->
## وب‌سایت زنده

**[ورود به PIMXSTUDY ↗](https://pimxstudy.pages.dev/)**
<!-- pimx-live-site:end -->

وب‌اپ و PWA فارسی مطالعهٔ هوشمند با Next.js برای **ریاضی گسسته**، **فیزیک ۱** و **ریاضی ۱** (متکی به نمایهٔ همراهِ جزوهٔ فرشته میزانی)، همراه با اتصال چندمدله (BYOK)، تیم سه‌نقلهٔ حل مسئله، حافظهٔ محلی مجزا برای هر درس و پشتیبانی از Cloudflare Pages و D1.

[GitHub](https://github.com/MOHAMMADREZAABEDINPOOR/PIMX_STUDY) · [PIMX / Profile](https://github.com/MOHAMMADREZAABEDINPOOR) · [بنر ثابت](assets/readme/hero.png)

![LEARNING / PERSIAN STEM STUDY WORKSPACE](assets/readme/identity.svg)

| نمای کلی | جزئیات |
|:---|:---|
| 📚 تجربه | وب‌اپ و PWA فارسی مطالعهٔ دروس پایه |
| 🧮 درس‌ها | ریاضی گسسته · فیزیک ۱ · ریاضی ۱ (جزوه‌محور) |
| 🧰 فناوری | `React` · `Next.js` · `TypeScript` · `Tailwind CSS` · `Three.js` · `Motion` · `KaTeX` |
| ☁️ میزبانی | Cloudflare Pages (`out/` + `functions/`) و D1 (`DB`) یا Node.js مستقل |
| 🌐 زبان راهنما | [English](README.md) · [فارسی](README.fa.md) |

[✨ امکانات](#امکانات) · [🧰 پشته فنی](#پشته-فنی) · [🚀 شروع کار](#شروع-کار) · [⚙️ تنظیمات](#تنظیمات) · [🌍 استقرار](#استقرار)

---

<a id="امکانات"></a>

## ✨ امکانات

| بخش | قابلیت موجود |
|:---|:---|
| 📐 سه دستیار درسی مجزا | فضای کاری اختصاصی برای **ریاضی گسسته**، **فیزیک ۱** و **ریاضی ۱** (دستیار ریاضی ۱ فقط از نمایهٔ همراه جزوهٔ PDF فرشته میزانی پاسخ می‌دهد؛ بدون نیاز به آپلود دوباره) |
| 🔌 اتصال چندمدله (BYOK) | پشتیبانی از سرویس‌های آماده یا API سفارشی سازگار با OpenAI/Anthropic، مدل‌های محلی، تشخیص خودکار آدرس پایه، چرخش کلید و زنجیرهٔ جایگزین |
| 🧠 تیم سه‌نقلهٔ حل مسئله | حالت اختیاری «تیم و تفکر» برای هر درس: حل‌گر و بازبین هم‌زمان اجرا می‌شوند و سپس جمع‌بندی نهایی انجام می‌شود (حداکثر ۳ درخواست در هر نوبت) |
| 📎 پیوست و فرمول‌نویسی | پشتیبانی از تا ۴ پیوست (مجموعاً ۷ مگابایت در هر پیام)، رندر فرمول‌های ریاضی با KaTeX و Markdown |
| 💾 حافظه و تاریخچهٔ محلی | ذخیرهٔ گفت‌وگوها، حافظهٔ درسی و آمار مصرف/هزینه به‌صورت جداگانه در مرورگر برای هر حساب همراه با خروجی/ورودی پشتیبان |
| 👤 حساب کاربری و امنیت | حساب سرور اختیاری روی SQLite یا Cloudflare D1، ارسال کد یک‌بارمصرف و هشدار ورود با Gmail SMTP، پنل مدیر (`/admin`) و تأییدیهٔ Turnstile |

<a id="پشته-فنی"></a>

## 🧰 پشته فنی

| ابزار | نسخه یا منبع |
|---|---|
| React | `^19.2.1` |
| Next.js | `^15.4.9` |
| TypeScript | `5.9.3` |
| Tailwind CSS | `4.1.11` |
| Three.js | `^0.187.0` |
| Motion | `^14.14.0` |
| KaTeX | `^0.19.1` |
| GSAP | `^3.15.1` |

<a id="شروع-کار"></a>

## 🚀 شروع کار

نیازمند **Node.js 22.13+** (مطابق `package.json`).

<div dir="ltr">

```bash
git clone https://github.com/MOHAMMADREZAABEDINPOOR/PIMX_STUDY.git
cd PIMX_STUDY

npm ci
npm run dev
```

</div>

صفحهٔ اصلی روی `http://localhost:3000/` و فضای مطالعه روی `http://localhost:3000/chat` در دسترس است.

برای بررسی و ساخت نسخهٔ انتشار Node.js:

<div dir="ltr">

```bash
npm test
npx tsc --noEmit
npm run build
npm start
```

</div>

> در اجرای خروجی مستقل `.next/standalone/server.js`، پوشه‌های `public` و `.next/static` را پیش از اجرا به مسیر standalone کپی کنید.

<a id="تنظیمات"></a>

## ⚙️ تنظیمات

متغیرهای زیر در `.env.example` و `wrangler.jsonc` تعریف شده‌اند. مقادیر محرمانه را فقط در `.env.local` یا تنظیمات میزبان قرار دهید.

| نام | کاربرد |
|---|---|
| `SITE_URL` | نشانی اصلی HTTPS سایت (مثل `https://pimxstudy.pages.dev`) |
| `CONTACT_EMAIL` | ایمیل تماس عمومی و Reply-To |
| `ENABLE_ANALYTICS` | با مقدار `1` شمارش بازدید مسیرهای عمومی را فعال می‌کند (پیش‌فرض خاموش) |
| `PROXY_ALLOWED_HOSTS` | فهرست میزبان‌های مجاز سرویس مدل برای پراکسی سرور |
| `NEXT_PUBLIC_TURNSTILE_SITEKEY` | کلید عمومی Cloudflare Turnstile |
| `TURNSTILE_SECRET` | کلید محرمانهٔ Cloudflare Turnstile |
| `TURNSTILE_HOSTNAMES` | دامنه‌های مجاز برای اعتبارسنجی Turnstile |
| `DARSAI_DB_PATH` | مسیر فایل SQLite در میزبانی مستقل Node.js (`.data/accounts.sqlite`) |
| `DARSAI_ACCOUNT_KEY` | کلید ۶۴ کاراکتری هگز برای رمزنگاری AES-256-GCM و کدهای ایمیل |
| `DARSAI_ADMIN_EMAIL` | ایمیل مدیر سامانه |
| `DARSAI_SMTP_USER` | نام کاربری فرستندهٔ SMTP (مثل آدرس Gmail) |
| `DARSAI_SMTP_APP_PASSWORD` | رمز برنامهٔ Gmail (محرمانه نگه دارید) |
| `DARSAI_SMTP_HOST` | سرور SMTP (`smtp.gmail.com`) |
| `DARSAI_SMTP_PORT` | پورت TLS سرور SMTP (`465`) |
| `TRUSTED_CLIENT_IP_HEADER` | هدر مورد اعتماد برای IP کاربر پشت پراکسی |
| `DARSAI_TRUSTED_REGION_HEADER` | هدر مورد اعتماد برای تشخیص منطقه در هشدار ورود |

اتصال Cloudflare Pages: `DB` (پایگاه دادهٔ D1 با نام `pimxstudy-db`).

<a id="ساختار-پروژه"></a>

## 🗂️ ساختار پروژه

| مسیر | نقش |
|---|---|
| [`app/`](app/) | صفحات App Router و مسیرهای API در Next.js |
| [`assets/`](assets/) | تصاویر و انیمیشن README (`hero.gif`، `hero.png`، `identity.svg`) |
| [`components/`](components/) | رابط فضای مطالعه، چت، تنظیمات و صفحهٔ معرفی |
| [`db/`](db/) | اسکیمای Cloudflare D1 (`d1-schema.sql`) و مایگریشن‌ها |
| [`functions/`](functions/) | توابع Cloudflare Pages (`/api/*`، `/chat`، `/account`) و اتصال D1/SMTP |
| [`hooks/`](hooks/) | هوک‌های مشترک React |
| [`lib/`](lib/) | پروفایل درس‌ها (`discrete`، `physics`، `general1`)، مسیریابی، حافظه و تست‌ها |
| [`public/`](public/) | فایل‌های عمومی، آیکن‌های PWA و Service Worker (`sw.js`) |
| [`scripts/`](scripts/) | اسکریپت ساخت Cloudflare Pages (`build-cf-pages.mjs`) و مقداردهی D1 |
| [`workers/`](workers/) | Worker همراه برای گزارش فعالیت (`activity-digest`) |
| [`wrangler.jsonc`](wrangler.jsonc) | پیکربندی Cloudflare Pages و D1 |
| [`package.json`](package.json) | وابستگی‌ها و اسکریپت‌های پروژه |

<a id="فرمان‌ها-و-بررسی"></a>

## 🧪 فرمان‌ها و بررسی‌ها

| فرمان | کاربرد |
|:---|:---|
| `npm run dev` | اجرای سرور توسعهٔ Next.js |
| `npm run build` | ساخت نسخهٔ انتشار Node.js (`.next`) |
| `npm run build:pages` | بسته‌بندی پروفایل درس‌ها و خروجی استاتیک در `out/` برای Cloudflare Pages |
| `npm run start` | اجرای سرور تولیدی Node.js |
| `npm run lint` | بررسی کد با ESLint |
| `npm test` | اجرای تست‌های واحد با `tsx --test` |
| `npx tsc --noEmit` | بررسی تایپ‌های TypeScript |

<a id="استقرار"></a>

## 🌍 استقرار

### Cloudflare Pages (اتصال خودکار به GitHub)

این مخزن برای استقرار خودکار از شاخهٔ `main` روی Cloudflare Pages پیکربندی شده است:

- **دستور ساخت (Build command):** `npm run build:pages`
- **پوشهٔ خروجی (Output directory):** `out`
- **تنظیمات و اتصال‌ها:** در [`wrangler.jsonc`](wrangler.jsonc) تعریف شده‌اند (`DB` برای D1 و متغیرهای عمومی).
- **اسرار (Secrets):** مقادیر `DARSAI_ACCOUNT_KEY`، `DARSAI_SMTP_USER`، `DARSAI_SMTP_APP_PASSWORD`، `DARSAI_SMTP_HOST`، `DARSAI_SMTP_PORT`، `CONTACT_EMAIL` و `TURNSTILE_SECRET` را در تنظیمات پروژهٔ Cloudflare Pages وارد کنید.

---

بخشی از مجموعهٔ **PIMX** · مستندات به انگلیسی و فارسی.

<div align="center">

📚 **PIMX STUDY** · [English](README.md) · [فارسی](README.fa.md)

</div>

</div>
