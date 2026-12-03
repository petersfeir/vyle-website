# Builds portal/ar/index.html (Arabic, RTL) from portal/index.html. Re-run after editing the English portal.
import os, re
s = open('portal/index.html', encoding='utf-8').read()
R = [
 ('<a class="back" href="/portal/ar/" lang="ar" style="font-family:Tajawal,Montserrat,sans-serif;font-size:14px;letter-spacing:0">عربي</a>','<a class="back" href="/portal/" lang="en">EN</a>'),
 ('family=Montserrat:wght@400;500;600;700;800&family=Tajawal:wght@700&display=swap','family=Montserrat:wght@400;500;600;700;800&display=swap'),
 ('<html lang="en">','<html lang="ar" dir="rtl">'),
 ('<title>Client portal | VYLE</title>','<title>بوابة العملاء | VYLE</title>'),
 ('family=Montserrat:wght@400;500;600;700;800&display=swap','family=Montserrat:wght@400;500;600;700;800&family=Tajawal:wght@400;500;700;800&display=swap'),
 ('aria-label="VYLE home"','aria-label="الصفحة الرئيسية لـ VYLE"'),
 ('<a class="logo" href="/"','<a class="logo" href="/ar"'),
 ('>Client portal<','>بوابة العملاء<'),
 ('<h1>Your work,<br>in one place.</h1>','<h1>كل أعمالك<br>في مكان واحد.</h1>'),
 ('Track your package, watch your finished work and send us your footage.','تابع باقتك، وشاهد أعمالك الجاهزة، وأرسل لنا لقطاتك.'),
 ('<span>Your email</span>','<span>بريدك الإلكتروني</span>'),
 ('placeholder="you@yourbrand.com"','placeholder="you@yourbrand.com" dir="ltr"'),
 ('>Send my login code<','>أرسل رمز الدخول<'),
 ('Use the email you gave VYLE. Not a client yet? <a href="/packages"','استخدم البريد الإلكتروني الذي أعطيته لـ VYLE. لست عميلاً بعد؟ <a href="/ar#packages"'),
 ('>See packages<','>شاهد الباقات<'),
 ('>Check your inbox<','>تحقّق من بريدك<'),
 ('<h1>Enter your<br>code.</h1>','<h1>أدخل<br>الرمز.</h1>'),
 ('We sent a 6-digit code to <b id="sent-to" style="color:var(--cream)"></b>. It works for 10 minutes.','أرسلنا رمزاً من 6 أرقام إلى <b id="sent-to" dir="ltr" style="color:var(--cream)"></b>. الرمز صالح لمدة 10 دقائق.'),
 ('<span>Login code</span>','<span>رمز الدخول</span>'),
 ('placeholder="••••••"','placeholder="••••••" dir="ltr"'),
 ('>Open my portal<','>افتح بوابتي<'),
 ('Didn\'t get it? Check spam, or <button type="button" id="resend">send a new code</button>.','لم يصلك؟ تحقّق من البريد غير المرغوب فيه، أو <button type="button" id="resend">أرسل رمزاً جديداً</button>.'),
 ('>Welcome back<','>أهلاً بعودتك<'),
 ('>Delivered this month<','>تم التسليم هذا الشهر<'),
 ('<small> / <span id="d-incl"></span> <span id="d-word">used</span></small>','<small> / <span id="d-incl"></span> <span id="d-word">مستخدمة</span></small>'),
 ('>Package<','>الباقة<'),
 ('Renews on <b','تتجدّد في <b'),
 ('Revisions used: <b','التعديلات المستخدمة: <b'),
 ('>Payments<','>المدفوعات<'),
 ('">Deposit <','">الدفعة الأولى <'),
 ('">Balance <','">الرصيد المتبقي <'),
 ('">Nothing to pay <','">لا شيء للدفع <'),
 ('>Free<','>مجاني<'),
 ('Package price:','سعر الباقة:'),
 ('>Message VYLE<','>راسل VYLE<'),
 ('Hi%20VYLE%2C%20I%27m%20writing%20from%20my%20client%20portal.','%D9%85%D8%B1%D8%AD%D8%A8%D8%A7%D9%8B%20VYLE%D8%8C%20%D8%A3%D8%B1%D8%A7%D8%B3%D9%84%D9%83%D9%85%20%D9%85%D9%86%20%D8%A8%D9%88%D8%A7%D8%A8%D8%A9%20%D8%A7%D9%84%D8%B9%D9%85%D9%84%D8%A7%D8%A1.'),
 ("""const V_TXT={lang:'en-GB',vids:n=>n+' video'+(n===1?'':'s'),pics:n=>n+' photo'+(n===1?'':'s'),isNew:'New',delivered:'Delivered',love:'Love',share:'Share',download:'Save',
  copied:'Link copied',change:'Ask for a change',changeMsg:n=>'Hi VYLE, about "'+n+'": ',hintPhone:'Swipe up for the next one',hintDesk:'Scroll or use the arrows',
  play:'Play',view:'View',close:'Close',soundOn:'Sound on',soundOff:'Sound off'};""",
  """const V_TXT={lang:'ar-LB-u-nu-latn',vids:n=>n===1?'فيديو واحد':n===2?'فيديوهان':n<=10?n+' فيديوهات':n+' فيديو',pics:n=>n===1?'صورة واحدة':n===2?'صورتان':n<=10?n+' صور':n+' صورة',isNew:'جديد',delivered:'تم التسليم في',love:'أعجبني',share:'مشاركة',download:'حفظ',
  copied:'تم نسخ الرابط',change:'اطلب تعديلاً',changeMsg:n=>'مرحباً VYLE، بخصوص «'+n+'»: ',hintPhone:'اسحب للأعلى للعمل التالي',hintDesk:'مرّر أو استخدم الأسهم',
  play:'تشغيل',view:'عرض',close:'إغلاق',soundOn:'الصوت مفعّل',soundOff:'الصوت مكتوم'};"""),
 ('<h2 id="up-h">Send footage</h2>','<h2 id="up-h">أرسل اللقطات</h2>'),
 ('>Send us your raw videos and photos. They reach us in full original quality.<','>أرسل لنا فيديوهاتك وصورك الخام. تصلنا بجودتها الأصلية الكاملة.<'),
 ('<span>Choose files</span>','<span>اختر الملفات</span>'),
 ('iPhone: if it asks, pick <b>Actual Size</b> so nothing gets shrunk. Keep this page open until every file says Sent.','على الآيفون: إذا ظهر السؤال، اختر <b dir="ltr">Actual Size</b> حتى لا يُصغَّر أي ملف. أبقِ هذه الصفحة مفتوحة حتى يظهر «تم الإرسال» بجانب كل ملف.'),
 ("""const UP_TXT={wait:'Waiting',sending:'Sending',sent:'Sent',fail:'Failed · tap to retry',signedOut:'Session ended · sign in again',noFolder:'Upload is not set up yet · message VYLE',
  total:(d,n)=>d+' of '+n+' sent',allDone:n=>(n===1?'Your file is':'All '+n+' files are')+' with VYLE. Thank you!',leave:'Files are still sending. Leave anyway?'};""",
  """const UP_TXT={wait:'بالانتظار',sending:'جارٍ الإرسال',sent:'تم الإرسال',fail:'فشل · اضغط لإعادة المحاولة',signedOut:'انتهت الجلسة · سجّل الدخول مجدداً',noFolder:'الرفع غير مفعّل بعد · راسل VYLE',
  total:(d,n)=>'تم إرسال '+d+' من '+n,allDone:n=>(n===1?'وصل ملفك':'وصلت كل الملفات ('+n+')')+' إلى VYLE. شكراً لك!',leave:'لا تزال الملفات قيد الإرسال. هل تريد المغادرة؟'};"""),
 ('<button type="button" id="ref-copy">Copy</button>','<button type="button" id="ref-copy">نسخ</button>'),
 ('<span>Refer &amp; earn</span><b class="pct">40%</b>','<span>رشّح واربح</span><b class="pct">40%</b>'),
 ('<p class="label">Refer &amp; earn</p>','<p class="label">رشّح واربح</p>'),
 ('<h2 id="ref-h">Know a business that needs content?</h2>','<h2 id="ref-h">تعرف نشاطاً تجارياً يحتاج إلى محتوى؟</h2>'),
 ('Send them your link. When they start a paid package with VYLE, you get <b>40% off</b> your next package.','أرسل لهم رابطك. عندما يبدأون باقة مدفوعة مع VYLE، تحصل على <b>خصم <bdi dir="ltr">40%</bdi></b> على باقتك التالية.'),
 ('<li>Copy or share your link</li><li>A business starts with VYLE through it</li><li>You get 40% off your next package</li>','<li>انسخ رابطك أو شاركه</li><li>يبدأ نشاط تجاري مع VYLE من خلاله</li><li>تحصل على خصم <bdi dir="ltr">40%</bdi> على باقتك التالية</li>'),
 ('id="ref-close" aria-label="Close"','id="ref-close" aria-label="إغلاق"'),
 ('rel="noopener">Share on WhatsApp</a>','rel="noopener">شارك عبر واتساب</a>'),
 ("""const REF_TXT={site:'https://vylelb.com/',copy:'Copy',copied:'Copied',none:'No referrals yet',stat:n=>n+(n===1?' business joined':' businesses joined')+' · '+n+(n===1?' reward':' rewards'),
  msg:u=>'I work with VYLE for my brand\\'s content. Check them out: '+u};""",
  """const REF_TXT={site:'https://vylelb.com/ar',copy:'نسخ',copied:'تم النسخ',none:'لا إحالات بعد',stat:n=>(n===1?'انضمّ نشاط واحد':n===2?'انضمّ نشاطان':'انضمّ '+n+' نشاطات')+' · '+(n===1?'مكافأة واحدة':n===2?'مكافأتان':n+' مكافآت'),
  msg:u=>'أتعامل مع VYLE لمحتوى علامتي التجارية. تعرّف عليهم: '+u};"""),
 ('<h2 id="v-h">Your work</h2>','<h2 id="v-h">أعمالك</h2>'),
 (">Your videos and photos will appear here when they're ready.<",">ستظهر فيديوهاتك وصورك هنا عندما تصبح جاهزة.<"),
 ('aria-label="Your work">','aria-label="أعمالك">'),
 ('id="feed-sound" aria-label="Sound off"','id="feed-sound" aria-label="الصوت مكتوم"'),
 ('id="feed-close" aria-label="Close"','id="feed-close" aria-label="إغلاق"'),
 ('aria-label="Previous video">&uarr;','aria-label="الفيديو السابق">&uarr;'),
 ('aria-label="Next video">&darr;','aria-label="الفيديو التالي">&darr;'),
 ('<nav class="nav" id="nav" aria-label="Menu">','<nav class="nav" id="nav" aria-label="القائمة">'),
 ('<span>Close</span> <i','<span>إغلاق</span> <i'),
 ('aria-label="Open menu" hidden><b>Menu</b>','aria-label="فتح القائمة" hidden><b>القائمة</b>'),
 ('<a href="/#services">Services</a>','<a href="/ar#services">الخدمات</a>'),
 ('<a href="/#portfolio">Portfolio</a>','<a href="/ar#portfolio">أعمالنا</a>'),
 ('<a href="/#packages">Packages</a>','<a href="/ar#packages">الباقات</a>'),
 ('<a href="/#shop">Shop</a>','<a href="/ar#shop">المتجر</a>'),
 ('<a href="/#about">About</a>','<a href="/ar#about">من نحن</a>'),
 ('<a href="/#contact">Contact</a>','<a href="/ar#contact">تواصل معنا</a>'),
 ('<a href="mailto:info.vyle.lb@gmail.com">Email</a>','<a href="mailto:info.vyle.lb@gmail.com">البريد الإلكتروني</a>'),
 ('>Sign out<','>تسجيل الخروج<'),
 # JS strings
 ("toLocaleDateString('en-GB'","toLocaleDateString('ar-LB-u-nu-latn'"),
 ("c.name||'Your brand'","c.name||'علامتك التجارية'"),
 ("c.status||'Active'","tr(ST,c.status)||'نشط'"),
 ("oneOff?(many?'Your videos':'Your video'):'Delivered this month'","oneOff?(many?'فيديوهاتك':'الفيديو الخاص بك'):'تم التسليم هذا الشهر'"),
 ("oneOff?'delivered':'used'","oneOff?'تم تسليمها':'مستخدمة'"),
 ("oneOff?(left?left+' video'+(left>1?'s':'')+' in progress':(many?'Your videos are ready':'Your video is ready')):(left?left+' video'+(left>1?'s':'')+' left this month':'All videos used this month')",
  "oneOff?(left?vids(left)+' قيد التنفيذ':(many?'فيديوهاتك جاهزة':'الفيديو الخاص بك جاهز')):(left?'تبقّى '+vids(left)+' هذا الشهر':'استخدمت كل فيديوهات هذا الشهر')"),
 ("$('d-pack').textContent=c.package||'—'","$('d-pack').textContent=tr(PK,c.package)||'—'"),
 ("el.textContent=yes?'Paid':'Pending'","el.textContent=yes?'مدفوع':'قيد الانتظار'"),
 ("busy(b,true,'Sending…')","busy(b,true,'جارٍ الإرسال…')"),
 ("'This email isn\\'t linked to a VYLE client account, so it can\\'t log in.'","'هذا البريد غير مرتبط بحساب عميل لدى VYLE، لذا لا يمكنه تسجيل الدخول.'"),
 ("'Too many codes requested. Try again in an hour.':'Something went wrong. Please try again.'","'طلبت رموزاً كثيرة. حاول مجدداً بعد ساعة.':'حدث خطأ. يرجى المحاولة مجدداً.'"),
 ("busy(b,false,'Send my login code')","busy(b,false,'أرسل رمز الدخول')"),
 ("busy(b,true,'Checking…')","busy(b,true,'جارٍ التحقّق…')"),
 ("'That code is not right. Check it and try again.':'This code has expired. Send a new one.'","'الرمز غير صحيح. تحقّق منه وحاول مجدداً.':'انتهت صلاحية الرمز. اطلب رمزاً جديداً.'"),
 ("busy(b,false,'Open my portal')","busy(b,false,'افتح بوابتي')"),
 ("'Sending a new code…'","'جارٍ إرسال رمز جديد…'"),
 ("r.ok?'A new code is on its way.':'Too many codes requested. Try again in an hour.'","r.ok?'رمز جديد في الطريق إليك.':'طلبت رموزاً كثيرة. حاول مجدداً بعد ساعة.'"),
 ("'Could not connect.'","'تعذّر الاتصال.'"),
]
for a,b in R:
    n = s.count(a); assert n, 'missing: '+a
    s = s.replace(a,b)
s = s.replace("'Could not connect. Check your internet and try again.'","'تعذّر الاتصال. تحقّق من الإنترنت وحاول مجدداً.'")
helpers = """
const ST={'contacted':'تم التواصل','negotiating':'قيد التفاوض','deposit paid':'تم دفع العربون','in progress':'قيد التنفيذ','delivered':'تم التسليم','complete':'مكتمل','active':'نشط'};
const PK={'single video':'فيديو واحد','starter':'البداية','growth':'النمو','pro':'الاحترافية'};
function tr(m,v){if(!v)return v;return m[String(v).trim().toLowerCase()]||v}
function vids(n){return n===1?'فيديو واحد':n===2?'فيديوهان':n<=10?n+' فيديوهات':n+' فيديو'}
"""
s = s.replace("const $=id=>document.getElementById(id);","const $=id=>document.getElementById(id);"+helpers,1)
s = s.replace('</head>','''<style>
body,button,input{font-family:'Montserrat','Tajawal',system-ui,sans-serif}
:lang(ar) *{letter-spacing:0!important}
h1{line-height:1.25}
</style>
</head>''',1)
# English toggle next to "back" link
os.makedirs('portal/ar', exist_ok=True)
open('portal/ar/index.html','w',encoding='utf-8').write(s)
body=re.sub(r'<script.*?</script>|<style.*?</style>','',s,flags=re.S)
print('english left:',sorted({x.strip() for x in re.findall(r'>([^<]+)<',body) if re.search('[A-Za-z]{3}',x)}))
