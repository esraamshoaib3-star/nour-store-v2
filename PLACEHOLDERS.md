# الصور والبيانات المؤقتة — نور ستور (النسخة الجديدة)

## اللي جاي من شيت العميلة (حقيقي، مش مؤقت)

كل المنتجات والأسعار والخصومات والمقاسات والألوان والأوصاف والإعلان والشحن — كلها بتتقري من
شيت «نور ستور - منتجات» مباشرة، ومحدش عدّل فيها حاجة.

## اللي مؤقت (Placeholder)

كل الصور من Pexels (رخصة مجانية، مفيش حقوق على الاستخدام التجاري)، ومفيش عليها لوجو أي براند تاني.

| المكان | الملف | صورة Pexels |
|---|---|---|
| بلوزة كتان طبيعي - بيج | img/p1.webp | https://www.pexels.com/photo/10512920/ |
| قميص كتان أوفرسايز - أبيض | img/p2.webp | https://www.pexels.com/photo/12661575/ |
| هودي قطن ثقيل أوفرسايز - أسود | img/p3.webp | https://www.pexels.com/photo/14241847/ |
| بنطلون كارجو واسع - زيتي | img/p4.webp | https://www.pexels.com/photo/11716436/ |
| بلوفر تريكو مضلع - كامل | img/p5.webp | https://www.pexels.com/photo/5709914/ |
| فستان كتان ميدي - أخضر ساج | img/p6.webp | https://www.pexels.com/photo/11929688/ |
| كارديجان صوف - رمادي | img/p7.webp | https://www.pexels.com/photo/9603630/ |
| صورة الهيرو في الرئيسية | img/hero.webp | https://www.pexels.com/photo/6071508/ |
| قسم «حريمي» | img/cat-her.webp | https://www.pexels.com/photo/8749020/ |
| قسم «رجالي» | img/cat-men.webp | https://www.pexels.com/photo/6310980/ |
| قسم «كاجوال» | img/cat-casual.webp | https://www.pexels.com/photo/5365474/ |
| إطلالات (1) | img/look1.webp | https://www.pexels.com/photo/8217901/ |
| إطلالات (2) | img/look2.webp | https://www.pexels.com/photo/8759815/ |
| إطلالات (3) | img/look3.webp | https://www.pexels.com/photo/8154995/ |

## إزاي تبدّلي صورة منتج

أسهل طريقة: حطي رابط الصورة في عمود **«الصورة»** في الشيت جنب المنتج. الموقع بياخد الرابط
ده ويسيب الصورة المؤقتة. روابط جوجل درايف شغالة (لو الملف متشير «أي حد عنده اللينك»).

لو مفيش رابط، الموقع بيرجع للصورة المؤقتة المكتوبة في `CONFIG.placeholderImages` في `app-core.js`.

## إعدادات مهمة في `app-core.js`

- `demoRibbon`: شريط «نسخة تجريبية» فوق الصفحة. خليه `false` قبل ما المتجر يبقى حقيقي.
- `promo`: كود الخصم المذكور في إعلان الشيت (WELCOME10 = 10%). غيّريه أو سيبيه فاضي.
