# AGENT.md - تعليمات المشروع (vlc-web)

## نظرة عامة

- **VLC Web**: مشغّل وسائط ويب بسيط (أسود/أبيض) مستوحى من VLC، يعمل كصفحة ثابتة (GitHub Pages).
- المشروع يعمل بدون خطوة بناء للتشغيل: `index.html` يحمّل `src/js/main.js` كوحدة ES module، و`main.js` هو نقطة التجميع (composition root) التي تربط الخدمات وDOM والأحداث.
- يوجد أمر بناء اختياري (`npm run build`) يولّد `app.html` كملف مستقل (JS/CSS مضمّنان) يمكن فتحه مباشرة عبر `file://`.
- هيكل المصدر: `src/js/` (منطق ووحدات JS)، `src/css/` (نقطة الدخول `main.css` وتفرعات `base/`, `design-system/`, `layout/`, `components/`, `utilities/`)، `tests/` (اختبارات Node المدمجة)، `assets/` (أيقونات وصور).

## قواعد العمل في هذا المشروع

1. **npm فقط - لا تستخدم `npx` أبدًا.** إذا احتجت تشغيل أداة، استخدم سكربتًا من `package.json` أو `npm exec` عند الضرورة.
2. **الصدفة المعتمدة هي Windows PowerShell 5.1**: لا تستخدم `&&` أو `||`. عند الحاجة لسلسلة أوامر يعتمد التالي على نجاح السابق استخدم: `cmd1; if ($?) { cmd2 }`.
3. **ترميز UTF-8 (خصوصًا للنص العربي) في PowerShell 5.1**:
   - PowerShell 5.1 قد يفسد النصوص غير ASCII (العربية قد تظهر `????` أو رموزًا مشوّهة) عند القراءة/الكتابة بالترميز الافتراضي.
   - عند قراءة/كتابة الملفات النصية مرّر `-Encoding UTF8` في أوامر PowerShell، أو استخدم .NET مباشرة:
     - `[System.IO.File]::ReadAllText($path, [System.Text.UTF8Encoding]::new($false))`
     - `[System.IO.File]::WriteAllText($path, $text, [System.Text.UTF8Encoding]::new($false))`
   - إذا كان لابد من طباعة نص عربي في الطرفية، اضبط الترميز أولًا:
     - `[Console]::OutputEncoding = $OutputEncoding = [System.Text.Encoding]::UTF8`
   - تجنّب إنشاء/إعادة كتابة ملفات تحتوي عربيًا أو emoji بترميز خاطئ؛ تحقق من الناتج بعد التعديل.
4. **لا تحذف ملفات أو مجلدات نهائيًا.** عند الحاجة إلى الإزالة انقل العنصر إلى `_backup/` أو مجلد أرشفة واضح.
5. **التزم بالبساطة (KISS):** عدّل أقل قدر يلزم، ولا توسّع النطاق أو تعيد هيكلة دون حاجة.
6. **لا تغيّر بنية المشروع دون داعٍ:** `node_modules/` و`package.json` و`package-lock.json` مُدارة محليًا؛ وملفات الإعداد (`eslint.config.js`, `prettier.config.js`, `stylelint.config.js`) جزء من مصدر المشروع.
7. **لا تشغّل خادمًا محليًا ولا متصفحًا من طرف الوكيل.** المشروع يحتاج HTTP لتشغيل المصدر محليًا بسبب ES modules؛ قدّم للمستخدم الأمر/الخطوات ليتحقق بنفسه.
8. **Git**: استخدم Conventional Commits عندما يُطلب commit (مثل `fix: ...` أو `chore: ...`). اجعل كل commit صغيرًا وواضحًا. لا تنفّذ push إلا إذا طُلب ذلك صراحة.

## الأوامر

نفّذ الأوامر من جذر المشروع (PowerShell 5.1):

```powershell
npm install          # تثبيت أدوات التطوير (مرة واحدة)
npm test             # اختبارات Node: node --test tests/*.test.mjs
npm run lint         # ESLint على src/js وtests
npm run lint:css     # Stylelint على src/css
npm run format       # Prettier --write على src وtests وملفات js/json في الجذر
npm run format:check
npm run build        # توليد app.html المستقل (فتح مباشر عبر file://)
```

## أدوات الفحص والتهيئة

- **ESLint** (`eslint.config.js`): إعداد مسطّح (flat config) يستهدف `src/js/**/*.js` ببيئة المتصفح و`tests/**/*.mjs` ببيئة Node.
- **Prettier** (`prettier.config.js`): تنسيق موحّد (`singleQuote`, `printWidth: 100`, `trailingComma: 'all'`).
- **Stylelint** (`stylelint.config.js`): يعتمد `stylelint-config-standard` مع استثناءات ضرورية للتوافق مع الكود الحالي (بادئات vendor لبعض الخصائص، وأنماط أسماء محددات camelCase/kebab-case).

## ملاحظات التحقق

- شغّل الفحوصات المناسبة بعد أي تغيير في الكود (`npm run lint` و/أو `npm run lint:css` و`npm run format:check` و`npm test`).
- عند تعديل المصدر، يمكن إعادة بناء `app.html` بالأمر `npm run build` للتأكد من تطابق الملف المستقل مع المصدر.
- للتشغيل المحلي (من طرف المستخدم): تشغيل خادم HTTP بسيط من جذر المشروع ثم فتح `http://localhost:8000/`. لا تفتح `index.html` مباشرة عبر `file://` لأن ES modules تتطلب HTTP.
