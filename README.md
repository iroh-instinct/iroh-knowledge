# موقع إيروه — معرفة بناء وتسويق الـ SaaS

موقع ثابت (static) بالعربي: 510 نقطة عملية من 38 فيديو، و93 قانون، و31 قناة.
كل نقطة مصنّفة «صح» أو «فيه خلاف». النقط المصنّفة «غلط» (11 نقطة) متشالة من الموقع،
وهي لسه موجودة زي ما هي في جدول درايف.

الموقع المنشور: https://iroh-instinct.github.io/iroh-knowledge/

## الملفات

```
index.html      الرئيسية: بحث + فلترة + كروت النقط
laws.html       الـ93 قانون بطبقات ملوّنة
videos.html     الـ38 فيديو
channels.html   الـ31 قناة
data.js         كل البيانات (نقط، فيديوهات، قنوات، قوانين)
assets/style.css
assets/app.js
assets/thumbs/  صورة كل فيديو (640×360)
assets/channels/ لوجو كل قناة (200×200)
```

## المصدر

- النقط (521 في الجدول، 510 على الموقع): جدول «نقاط الفيديوهات 521» في درايف (وصول المالك فقط) — https://docs.google.com/spreadsheets/d/1lL3GeRv938fRWVNI6KUYQ_5EJv2BHW-2RyBZEcyJsSo/edit
- القوانين الـ93: مستند «قوانين بناء وتسويق الـ SaaS» في درايف (وصول المالك فقط) — https://docs.google.com/document/d/1BctcmW5gwAXjC6_r4dgx95u4ODrkaTCGq-N8YEn6b5g/edit

## تحديث المعرفة

كل المحتوى في `data.js` وحده. لو عايز تحدّث النقط أو القوانين، استبدل الملف ده بملف
بنفس الشكل، وخلاص. مفيش build ولا تثبيت حاجات.

شكل الملف:

```js
window.IROH_DATA = {
  meta: { points: 510, videos: 38, channels: 31, laws: 93 },
  verdicts: { ok: "صح", mixed: "فيه خلاف" },
  videos: [{ id, n, title, channel, url, count, img }],
  channels: [{ name, logo, videos: [id], count }],
  points: [{ id, v: <video id>, s: "ok" | "mixed" | "wrong", t: <النقطة>, r: <السبب> }],
  laws: [{ n, text }]
};
```

## التشغيل

افتح `index.html` من الجهاز على طول، أو شوف الموقع على GitHub Pages.
مفيش أي مصدر خارجي، ولا خطوط من CDN.
