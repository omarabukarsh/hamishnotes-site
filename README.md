# موقع special notebooks

موقع ثابت (HTML و CSS و JS بلا أدوات بناء) منشور على GitHub Pages.

- `index.html` الرئيسية، `features/` المزايا، `support/` المساعدة، `licenses/` التراخيص.
- `privacy/` و `terms/` و `delete/` روابطها مسجّلة في التطبيق و Google Play: **لا تغيّر هذه العناوين**.
- كل صفحة فيها العربية والإنجليزية معًا (`data-lang`)، و `?lang=en` يفتح الإنجليزية.
- `assets/site.css` الألوان من `Theme.kt` في التطبيق، و `assets/site.js` التفاعل.

**يوم النشر في المتجر:** ضع الرابط في `PLAY_URL` (Google Play) أو `APP_STORE_URL` (App Store) أول `assets/site.js`، فتتحول عبارة «قريبًا» لذلك المتجر إلى زر تحميل. وحدّث جواب «متى يتوفر التطبيق؟» في `support/index.html`.

عند تعديل السياسة أو الشروط عدّل النص داخل الصفحة فقط، ولا تنسخ فوقها ملفات `site/` القديمة من مستودع التطبيق.
