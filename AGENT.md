# AGENT.md — تعليمات الوكيل في مشروع vlc-web

## نظرة عامة

- **VLC Web**: مشغّل وسائط ويب بسيط (أبيض وأسود) مستوحى من VLC، يعمل كصفحة ثابتة مباشرة (GitHub Pages).
- المصدر بلا بناء (no-build) وبلا اعتمادات وقت تشغيل: `index.html` يحمّل `src/js/main.js` كمدخل ES modules، وهو جذر التركيب (composition root) الذي يربط الخدمات وأحداث DOM وواجهة المستخدم. يوجد بناء اختياري (`npm run build`) يولّد `app.html` مستقلًا (JS/CSS مضمّنان) ليعمل بفتح الملف مباشرة (`file://`).
- بنية الملفات: `src/js/` (الخدمات والمساعدات)، `src/css/` (مقسّم: `main.css` نقطة الدخول + مجلدات `base/`, `design-system/`, `layout/`, `components/`, `utilities/`)، `tests/` (اختبارات Node المدمجة)، `assets/` (الشعار والأيقونة ولقطة الشاشة).

## قواعد العمل الملزمة

1. **npm فقط — لا تستخدم `npx` أبدًا** في هذا المشروع. كل التشغيل عبر سكربتات `package.json` أو `npm exec` عند الضرورة.
2. **Shell الوحيد هو Windows PowerShell 5.1**: ممنوع `&&` و`||`. عند تسلسل الأوامر استخدم `cmd1; if ($?) { cmd2 }`.
3. **ترميز UTF-8 (مهم للعربية والرموز)** في PowerShell 5.1:
   - PowerShell 5.1 افتراضيًا قد يفسد النصوص غير ASCII (العربية تظهر `????` أو رموزًا مشوّهة/بديلة)، وأحيانًا تتشوّه رموز الرسم الصندوقي/الـ emoji في المخرجات.
   - كل أمر يُنفَّذ في عملية PowerShell جديدة (لا تعتمد على حالة جلسة سابقة)، وقد لا يُحمَّل Profile.
   - عند قراءة/كتابة الملفات: مرّر دائمًا `-Encoding UTF8` مع أوامر PowerShell، أو استخدم .NET مباشرة:
     - `[System.IO.File]::ReadAllText($path, [System.Text.UTF8Encoding]::new($false))`
     - `[System.IO.File]::WriteAllText($path, $text, [System.Text.UTF8Encoding]::new($false))`
   - عند طباعة/عرض العربية في الطرفية: اضبط الترميز أولًا في نفس الأمر:
     - `[Console]::OutputEncoding = $OutputEncoding = [System.Text.Encoding]::UTF8`
   - تجنّب تحليل/استبدال نص عربي اعتمادًا على مخرجات الطرفية المشوّهة؛ اعمل على الملف نفسه (قراءة/كتابة UTF-8) بدل نسخ النص من الـ console.
4. **لا تشغّل خادمًا محليًا ولا متصفحًا** للتحقق البصري. صف للمستخدم التغيير والأوامر الدقيقة ليشغّلها بنفسه ويتحقق.
5. **أقل تغيير ممكن (KISS)**: نفّذ المطلوب فقط دون خطوات إضافية أو إعادة هيكلة غير مطلوبة. تثبيت الحزم أو حذف الملفات أو commit يحتاج طلبًا صريحًا.
6. **لا تحذف ملفات أبدًا — انقلها فقط** عند الحاجة لإخفائها أو استبدالها.
7. **أعد التسمية بحذر**: `node_modules` يجب أن يبقى بهذا الاسم في الجذر (Node/npm لا يبحثان في `.node_modules`)، و`package.json`/`package-lock.json` في الجذر كذلك. ملفات `eslint.config.js` و`prettier.config.js` و`stylelint.config.js` في الجذر حتى تكتشفها الأدوات والمحررات تلقائيًا.
8. **التواصل بالعربية الفصحى**، باختصار ووضوح، دون مجاملة زائدة. اعترض بلطف عندما يكون الحل المطلوب مكسورًا تقنيًا واشرح السبب والبديل.
9. **Git**: رسائل Conventional Commits بالإنجليزية (مثل `fix: ...`، `chore: ...`)، وcommit فقط عندما يُطلب صراحة. لا ترفع (push) ما لم يُطلب. رقم إصدار الإصدارات يختاره المستخدم.

## الأوامر

من جذر المشروع (PowerShell 5.1، كل أمر على حدة):

```powershell
npm install        # تثبيت أدوات التطوير فقط (وقت التشغيل بلا اعتمادات)
npm test           # اختبارات Node المدمجة: node --test tests/*.test.mjs
npm run lint       # ESLint على src/js وtests
npm run lint:css   # Stylelint على src/css
npm run format     # Prettier --write على src وtests وملفات الجذر js/json
npm run format:check
npm run build      # توليد app.html مستقل (يعمل بفتح الملف مباشرة)
```

## أدوات الجودة الحالية

- **ESLint** (`eslint.config.js`): إعداد مسطّح، بيئة متصفح لملفات `src/js/**/*.js` وبيئة Node لملفات `tests/**/*.mjs`.
- **Prettier** (`prettier.config.js`): مطابق لأسلوب الكود الحالي (`singleQuote`، `printWidth: 100`، `trailingComma: 'all'`).
- **Stylelint** (`stylelint.config.js`): يمتد من `stylelint-config-standard` مع استثناءات مقصودة للبادئات `-webkit-`/`-moz-` اللازمة (عناصر range sliders) ولأسماء camelCase الحالية (مثل `.seekRow`).

## التحقق قبل الإنهاء

- شغّل الفحوص ذات الصلة بالتغيير (`npm run lint` و/أو `npm run lint:css` و`npm run format:check` و`npm test`) واذكر نتيجتها الفعلية.
- لتشغيل الموقع محليًا (يدويًا من المستخدم فقط): `python -m http.server 8000` ثم فتح `http://localhost:8000/`. لا تفتح `index.html` عبر `file://` لأن ES modules تتطلب HTTP.
