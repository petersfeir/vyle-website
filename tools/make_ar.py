# Builds ar.html (Arabic, RTL) from index.html. Re-run after editing index.html.
import re, urllib.parse
s = open('index.html', encoding='utf-8').read()

T = {  # visible text: exact text-node matches
 "Client login":"دخول العملاء","Phone":"الهاتف","Brands":"علامات تجارية","growing":"تنمو","with us":"معنا",
 "Menu":"القائمة","Close":"إغلاق","Services":"الخدمات","Portfolio":"أعمالنا","Packages":"الباقات",
 "Shop":"المتجر","About":"من نحن","Contact":"تواصل معنا","Email":"البريد الإلكتروني",
 "Ideas into":"من الفكرة","impact.":"إلى الأثر.","Branding · Video editing · AI creative":"هوية بصرية · مونتاج فيديو · إبداع بالذكاء الاصطناعي",
 "Identity":"الهوية","Branding":"الهوية البصرية","Logos, colors and visuals that make you recognizable.":"شعارات وألوان وتصاميم تجعل علامتك مميّزة ومعروفة.",
 "Motion":"الحركة","Video Editing":"مونتاج الفيديو","Reels, ads and brand videos that keep people watching.":"ريلز وإعلانات وفيديوهات للعلامات التجارية تشدّ المشاهد حتى النهاية.",
 "AI":"ذكاء اصطناعي","AI Creative":"إبداع بالذكاء الاصطناعي","Realistic AI images and videos, directed by people.":"صور وفيديوهات واقعية بالذكاء الاصطناعي، بإخراج بشري.",
 "Start a project":"ابدأ مشروعك","See packages →":"شاهد الباقات ←","Noticed by":"لفتنا انتباه",
 "All":"الكل","Client work":"أعمال العملاء","Products":"منتجات","AI Worlds":"عوالم الذكاء الاصطناعي","Brand Ads":"إعلانات","Edits":"مونتاج",
 "Watch with sound":"شاهد مع الصوت","More on Instagram":"المزيد على إنستغرام",
 "Starter":"البداية","Growth":"النمو","Pro":"الاحترافية","Most popular":"الأكثر طلباً","videos / month":"فيديوهات / شهرياً",
 "First video free":"الفيديو الأول مجاناً","+ 20% off your first month":"+ خصم 20% على الشهر الأول",
 "Edited videos, AI videos or AI images: mix as you like":"فيديوهات مونتاج أو فيديوهات وصور بالذكاء الاصطناعي: اختر المزيج الذي يناسبك",
 "Cover image and caption for each":"صورة غلاف ونص منشور لكل فيديو","2 revision rounds per video":"جولتا تعديل لكل فيديو",
 "3 revision rounds per video":"3 جولات تعديل لكل فيديو","Unlimited revisions":"تعديلات غير محدودة","Monthly strategy call":"مكالمة استراتيجية شهرية",
 "24/7 support for any adjustment":"دعم على مدار الساعة لأي تعديل","More, tailored to your business":"والمزيد، حسب احتياجات عملك",
 "Ask about Starter":"اسأل عن باقة البداية","Ask about Growth":"اسأل عن باقة النمو","Ask about Pro":"اسأل عن الباقة الاحترافية",
 "Need something different?":"تحتاج شيئاً مختلفاً؟","Every business is different. Tell us what you need and we'll build your package around it.":"كل عمل مختلف. أخبرنا بما تحتاجه ونصمّم لك باقة على مقاسك.",
 "Build my package":"صمّم باقتي","Now open":"مفتوح الآن","Tools made by VYLE.":"أدوات من صنع VYLE.",
 "Editing assets for creators, editors and brands. Download instantly and drop them straight into your edits.":"مواد مونتاج لصنّاع المحتوى والمحرّرين والعلامات التجارية. حمّلها فوراً واستخدمها مباشرة في أعمالك.",
 "Visit the shop":"زر المتجر","We build the visual world behind modern brands.":"نبني العالم البصري خلف العلامات التجارية الحديثة.",
 "A human-run creative agency, based in Beirut and working worldwide.":"وكالة إبداعية يديرها فريق بشري، مقرّها بيروت ونعمل حول العالم.",
 "Let's make":"لنحقّق","it happen.":"ذلك معاً.","WhatsApp us":"راسلنا على واتساب","Worked with us? Leave a Google review":"عملت معنا؟ اترك تقييماً على Google",
 "Explore":"تصفّح","Follow":"تابعنا","Google reviews":"تقييمات Google","Based in":"مقرّنا","Beirut, Lebanon":"بيروت، لبنان",
 "Working worldwide":"نعمل حول العالم","Privacy":"الخصوصية","Terms":"الشروط","NEW CLIENT OFFER • FIRST VIDEO FREE •":"عرض العملاء الجدد • الفيديو الأول مجاناً •",
 "OFF":"خصم","WhatsApp":"واتساب","Instagram":"إنستغرام","TikTok":"تيك توك","LinkedIn":"لينكدإن",
}
def tx(m):
    raw=m.group(1); k=raw.strip()
    return '>'+raw.replace(k,T[k])+'<' if k in T else m.group(0)
head,body = s.split('<body',1)
# translate text nodes outside script/style
parts = re.split(r'(<script.*?</script>|<style.*?</style>)', body, flags=re.S)
parts = [p if p.startswith(('<script','<style')) else re.sub(r'>([^<]+)<', tx, p) for p in parts]
body = ''.join(parts)

for a,b in [('data-where="footer refer">Refer &amp; earn</a>','data-where="footer refer">رشّح واربح</a>'),
            ('aria-label="Refer and earn: 20% cash for every business you send us"','aria-label="رشّح واربح: 20% نقداً عن كل نشاط تجاري ترسله إلينا"'),
            ('<b>20%</b><span>Refer &amp; earn</span></button>','<b>20%</b><span>رشّح واربح</span></button>'),
            ('<div class="rf"><p class="label">Refer &amp; earn</p>','<div class="rf"><p class="label">رشّح واربح</p>'),
            ('<h2 id="viewer-title">Know a business that needs content?</h2>','<h2 id="viewer-title">تعرف نشاطاً تجارياً يحتاج إلى محتوى؟</h2>'),
            ('Send them our way. When they start with VYLE, you get rewarded.','أرسله إلينا. عندما يبدأ مع VYLE، تحصل على مكافأتك.'),
            ("<span>In cash</span><small>If you're not a VYLE client</small>","<span>نقداً</span><small>إذا لم تكن عميلاً لدى VYLE</small>"),
            ("<span>Off your next package</span><small>If you're a VYLE client</small>","<span>خصم على باقتك التالية</span><small>إذا كنت عميلاً لدى VYLE</small>"),
            ('<li>Get your personal link below</li><li>Send it to a business</li><li>They start a package, you get your reward</li>','<li>احصل على رابطك الخاص أدناه</li><li>أرسله إلى نشاط تجاري</li><li>يبدأ باقة، فتحصل على مكافأتك</li>'),
            ('<button class="btn" type="submit">Get my link</button>','<button class="btn" type="submit">احصل على رابطي</button>'),
            ('<div class="rf-done" hidden><p class="label">Your link</p>','<div class="rf-done" hidden><p class="label">رابطك</p>'),
            ("""const RF_TXT={name:'Your name',phone:'WhatsApp number',email:'Email (optional)',get:'Get my link',wait:'Creating your link…',yours:'Your link',copy:'Copy',copied:'Copied',share:'Share on WhatsApp',""","""const RF_TXT={name:'اسمك',phone:'رقم واتساب',email:'البريد الإلكتروني (اختياري)',get:'احصل على رابطي',wait:'جارٍ إنشاء رابطك…',yours:'رابطك',copy:'نسخ',copied:'تم النسخ',share:'شارك عبر واتساب',"""),
            ("""shareMsg:u=>'Need content for your business? VYLE makes Reels, video ads and branding: '+u,saved:"Save it. When a business you sent starts with VYLE, we'll contact you on WhatsApp.",""","""shareMsg:u=>'تحتاج محتوى لعملك؟ VYLE تصنع الريلز والإعلانات والهوية البصرية: '+u,saved:"احفظه. عندما يبدأ نشاط أرسلته مع VYLE، سنتواصل معك عبر واتساب.","""),
            ("""err:{name:'Please enter your name.',phone:'Please enter a valid WhatsApp number.',email:'That email looks wrong.',busy:'Too many sign-ups right now. Try again in a bit.',server:'Something went wrong. Try again or message us on WhatsApp.'}};""","""err:{name:'يرجى إدخال اسمك.',phone:'يرجى إدخال رقم واتساب صحيح.',email:'يبدو أن البريد الإلكتروني غير صحيح.',busy:'طلبات كثيرة حالياً. حاول بعد قليل.',server:'حدث خطأ. حاول مجدداً أو راسلنا على واتساب.'}};"""),
            ('Once per business, after they pay. VYLE clients: your link is in your client portal.','مرة واحدة لكل نشاط، بعد دفعه. عملاء VYLE: رابطكم موجود في بوابة العملاء.'),
            ("""const PK_TXT={unit:n=>n===1?'video / month':'videos / month',less:'Fewer videos',more:'More videos',plans:{4:'Starter',8:'Growth',12:'Pro'},match:p=>'Same as our '+p+' package',planLabel:p=>p+' package',types:['Edited videos','AI videos','AI images'],
  msg:(n,t)=>"Hi VYLE, I'd like to build my package: "+n+(n===1?' video':' videos')+' a month'+(t.length?' ('+t.join(', ')+')':'')+'. Can you send me the price?',
  planMsg:(p,n,t)=>"Hi VYLE, I'm interested in the "+p+' package: '+n+' videos a month'+(t.length?' ('+t.join(', ')+')':'')+'. Can you send me the details and price?'};""","""const PK_TXT={unit:n=>n===1?'فيديو / شهرياً':n===2?'فيديوهان / شهرياً':n<=10?'فيديوهات / شهرياً':'فيديو / شهرياً',less:'فيديوهات أقل',more:'فيديوهات أكثر',plans:{4:'البداية',8:'النمو',12:'الاحترافية'},match:p=>'مثل '+(p==='الاحترافية'?'الباقة الاحترافية':'باقة '+p),planLabel:p=>p==='الاحترافية'?'الباقة الاحترافية':'باقة '+p,types:['فيديوهات مونتاج','فيديوهات بالذكاء الاصطناعي','صور بالذكاء الاصطناعي'],
  msg:(n,t)=>'مرحباً VYLE، أودّ تصميم باقتي: '+(n===1?'فيديو واحد':n===2?'فيديوهان':n<=10?n+' فيديوهات':n+' فيديو')+' شهرياً'+(t.length?' ('+t.join('، ')+')':'')+'. هل يمكنكم إرسال السعر؟',
  planMsg:(p,n,t)=>'مرحباً VYLE، أنا مهتم '+(p==='الاحترافية'?'بالباقة الاحترافية':'بباقة '+p)+': '+(n<=10?n+' فيديوهات':n+' فيديو')+' شهرياً'+(t.length?' ('+t.join('، ')+')':'')+'. هل يمكنكم إرسال التفاصيل والسعر؟'};"""),
            ('<div class="rf pk"><p class="label">Build my package</p>','<div class="rf pk"><p class="label">صمّم باقتي</p>'),
            ('<h2 id="viewer-title">How many videos a month?</h2>','<h2 id="viewer-title">كم فيديو تحتاج شهرياً؟</h2>'),
            ('<p class="label pk-l">What do you need?</p>','<p class="label pk-l">ماذا تحتاج؟</p>'),
            ('data-where="package builder">Send on WhatsApp</a>','data-where="package builder">أرسل عبر واتساب</a>'),
            ("""<p class="rf-fine">We'll reply with your price.</p></div>`);""","""<p class="rf-fine">سنرد عليك بالسعر.</p></div>`);"""),
            (" Referral program: VYLE pays 20% of the first package of each business that starts a paid package through your link, once per business, after their payment; VYLE clients may choose 40% off their next package instead."," برنامج الإحالة: تدفع VYLE نسبة 20% من الباقة الأولى لكل نشاط تجاري يبدأ باقة مدفوعة عبر رابطك، مرة واحدة لكل نشاط وبعد دفعه؛ ويمكن لعملاء VYLE اختيار خصم 40% على باقتهم التالية بدلاً من ذلك.")]:
    assert a in body, a; body=body.replace(a,b)
# portfolio JS strings
body=body.replace("const KEY='vyle_ref',TXT='Referred by'","const KEY='vyle_ref',TXT='بإحالة من'")
for a,b in [("'Client work · '","'أعمال العملاء · '"),("'<span class=\"card-client\">Client work</span>'","'<span class=\"card-client\">أعمال العملاء</span>'"),
            ("Want this for your brand?","تريد مثله لعلامتك؟"),
            ('"Hi VYLE, I saw "+w.t+" on your website and I\'d like something like it for my brand."','"مرحباً VYLE، شاهدت "+w.t+" على موقعكم وأريد شيئاً مشابهاً لعلامتي التجارية."')]:
    assert a in body, a; body=body.replace(a,b)
SVC={"Video Editing":"مونتاج الفيديو","AI Creative":"ذكاء اصطناعي"}
M={'Case study reel':'ريل دراسة حالة','Café reel':'ريل مقهى','Motion graphics ad':'إعلان موشن غرافيك','Recipe reel':'ريل وصفة','Brand ad':'إعلان علامة تجارية',
   'Product film · Concept':'فيلم منتج · تصوّر','AI city film · Concept':'فيلم مدينة بالذكاء الاصطناعي · تصوّر','AI car film':'فيلم سيارة بالذكاء الاصطناعي',
   'Interior visualisation':'تصوّر داخلي','Same clip, different edit':'المقطع نفسه، مونتاج مختلف','Build visualisation':'تصوّر بناء','Sports edit':'مونتاج رياضي','Wedding video':'فيديو زفاف','Testimonial ad':'إعلان شهادات','Talking-head reel':'ريل حديث أمام الكاميرا','Motion graphics reel':'ريل موشن غرافيك','Program promo':'إعلان برنامج','Story ad':'إعلان ستوري','Collage ad · Concept':'إعلان كولاج · تصوّر','Founder story reel':'ريل قصة المؤسس','Presenter ad':'إعلان أمام الكاميرا','Clinic reel':'ريل لعيادة تجميل'}
def wrow(m):
    r=m.group(0)
    for k,v in list(SVC.items())+list(M.items()): r=r.replace("'"+k+"'","'"+v+"'")
    return r
body=re.sub(r"const WORK=\[.*?\]\.map", lambda m: re.sub(r"\[\s*'p\d+'[^\]]*\]", wrow, m.group(0)), body, flags=re.S)

# WhatsApp prefilled messages
WA={"Hi VYLE, I found you on your website and I'd like to talk about a project.":"مرحباً VYLE، وجدتكم عبر موقعكم وأودّ التحدث عن مشروع.",
 "Hi VYLE, I'd like a custom package for my business.":"مرحباً VYLE، أريد باقة مخصّصة لعملي."}
for p,a in [("Starter","البداية"),("Growth","النمو"),("Pro","الاحترافية")]:
    WA[f"Hi VYLE, I'm interested in the {p} package. Can you send me the details and price?"]=f"مرحباً VYLE، أنا مهتم بباقة {a}. هل يمكنكم إرسال التفاصيل والسعر؟"
def wa(m):
    t=urllib.parse.unquote(m.group(1))
    return 'wa.me/96170508546?text='+urllib.parse.quote(WA.get(t,t),safe='') if t in WA else m.group(0)
body=re.sub(r'wa\.me/96170508546\?text=([^"\'&\s]+)', wa, body)

body=body.replace('style="margin-left:10px">&rarr;','style="margin-right:10px">&larr;')
# Client login in the menu: the arrow points left in Arabic, like every other Arabic button
body=body.replace('دخول العملاء <span aria-hidden="true">&rarr;</span>','دخول العملاء <span aria-hidden="true">&larr;</span>')
body=body.replace('data-legal="terms">الشروط</button>','data-legal="terms">الشروط</button><a href="/" lang="en" style="margin-inline-start:16px">English</a>')
body=body.replace('<a class="bar-lang" href="/ar" lang="ar" hreflang="ar" aria-label="النسخة العربية" data-lang-switch>عربي</a>','<a class="bar-lang" href="/" lang="en" hreflang="en" aria-label="English version" data-lang-switch style="font-family:Montserrat,sans-serif;font-size:12px;letter-spacing:.12em">EN</a>')
body=body.replace('href="/portal/"','href="/portal/ar/"')
body=body.replace('href="https://shop.vylelb.com/"','href="https://shop.vylelb.com/ar/"')
for a,b in [('aria-label="Portfolio reel"','aria-label="أعمالنا بوضع الريلز"'),('aria-label="Close reel"','aria-label="إغلاق"'),
 ("'Sound off':'Sound on'","'الصوت مغلق':'الصوت مفتوح'"),('aria-label="Sound off"','aria-label="الصوت مغلق"')]:
    assert a in body, a; body=body.replace(a,b)
# Section addresses: keep Arabic readers on /ar (/ar#portfolio) instead of the English /portfolio
SEC=[("const start=(path.match(/^\\/([a-z]+)$/)||[])[1]||location.hash.slice(1);","const start=location.hash.slice(1);"),
 ("if(IDS.includes(start)){set('/'+start);","if(IDS.includes(start)){set('/ar#'+start);"),
 ("if(IDS.includes(id)){e.preventDefault();go(id,true);set('/'+id)}else if(id==='top'){e.preventDefault();set('/')}","if(IDS.includes(id)){e.preventDefault();go(id,true);set('/ar#'+id)}else if(id==='top'){e.preventDefault();set('/ar')}"),
 ("const mid=84+innerHeight*.22;let cur='/';","const mid=84+innerHeight*.22;let cur='/ar';"),
 ("if(el&&el.getBoundingClientRect().top<=mid)cur='/'+IDS[i]})","if(el&&el.getBoundingClientRect().top<=mid)cur='/ar#'+IDS[i]})"),
 ("let path=location.pathname.replace(/\\/+$/,'')||'/';","let path=location.pathname.replace(/\\/+$/,'').replace(/\\.html$/,'')+location.hash;"),
 ("history.replaceState(null,'',p+location.search)","history.replaceState(null,'',p.replace('#',location.search+'#'))")]
for a,b in SEC:
    assert a in body, a; body=body.replace(a,b)
AR_SPOT="const SPOT_TXT={lang:'ar-LB-u-nu-latn',short:m=>'',parts:(n,m)=>n>0?[n,n===1?'مكان متاح':'أماكن متاحة','· '+m]:['','محجوز بالكامل','· انضم لقائمة '+m],open:(n,m)=>(n===1?'مكان واحد متاح':n===2?'مكانان متاحان':n+' أماكن متاحة')+' في '+m,full:m=>'محجوز بالكامل · انضم لقائمة '+m,note:(n,m)=>' '+(n===1?'تبقّى مكان واحد':n===2?'تبقّى مكانان':'تبقّت '+n+' أماكن')+' فقط في '+m+'.',wa:m=>'مرحباً VYLE، أريد حجز أحد الأماكن المتاحة لشهر '+m+'.',card:(n,m)=>(n===1?'مكان متاح':'أماكن متاحة')+' في '+m,cta:'احجز مكانك ←',ctaFull:'انضم للقائمة ←',pill:(n,m)=>n>0?'4 علامات تجارية تنمو معنا. '+(n===1?'مكان واحد متاح':n===2?'مكانان متاحان':n+' أماكن متاحة')+' في '+m:'4 علامات تجارية تنمو معنا. محجوز بالكامل'};"
_i=body.index("const SPOT_TXT={lang:'en-GB'");_j=body.index('\n',_i);body=body[:_i]+AR_SPOT+body[_j:]
body=body.replace('<p class="fine">For new clients, once per brand.${','<p class="fine">للعملاء الجدد، مرة واحدة لكل علامة تجارية.${')
for a,b in [('aria-label="4 brands growing with us"','aria-label="4 علامات تجارية تنمو معنا"'),('<span>Brands growing with us</span>','<span>علامات تجارية تنمو معنا</span>'),('Monthly packages. Single videos anytime.','الباقات الشهرية. الفيديوهات المنفردة في أي وقت.')]:
    assert a in body, a; body=body.replace(a,b)
_c="const CMT_TXT={lang:'en',comment:'Comment',title:'Comments',empty:'No comments yet. Be the first.',who:'Visitor',you:'You',text:'Add a comment…',send:'Send',sent:'Comment posted',held:'Thanks for your comment!',tooMany:'Too many comments for now. Try again later.',fail:'Could not send. Check your internet and try again.',close:'Close comments'};"
assert _c in body;body=body.replace(_c,"const CMT_TXT={lang:'ar',comment:'تعليق',title:'التعليقات',empty:'لا تعليقات بعد. كن أول من يعلّق.',who:'زائر',you:'أنت',text:'أضف تعليقاً…',send:'إرسال',sent:'تم نشر تعليقك',held:'شكراً على تعليقك!',tooMany:'تعليقات كثيرة حالياً. حاول لاحقاً.',fail:'تعذّر الإرسال. تحقق من الإنترنت وحاول مجدداً.',close:'إغلاق التعليقات'};")
_a="const FEED_TXT={hintPhone:'Swipe up for more ↑',hintDesk:'Scroll for more ↓',like:'Like',share:'Share',copied:'Link copied',shareText:t=>`${t}, made by VYLE`};"
assert _a in body;body=body.replace(_a,"const FEED_TXT={hintPhone:'اسحب للأعلى للمزيد ↑',hintDesk:'مرّر للمزيد ↓',like:'إعجاب',share:'مشاركة',copied:'تم نسخ الرابط',shareText:t=>t+'، من صنع VYLE'};")
for a,b in [('aria-label="Previous piece">&uarr;','aria-label="القطعة السابقة">&uarr;'),('aria-label="Next piece">&darr;','aria-label="القطعة التالية">&darr;')]:
    assert a in body,a; body=body.replace(a,b)
# aria labels
for a,b in [('aria-label="Previous piece">&larr;','aria-label="القطعة السابقة">&rarr;'),('aria-label="Next piece">&rarr;','aria-label="القطعة التالية">&larr;'),
            ('aria-label="Filter work"','aria-label="تصفية الأعمال"'),('aria-label="Portfolio work, use arrow keys to browse"','aria-label="أعمالنا، استخدم الأسهم للتصفّح"')]:
    body=body.replace(a,b)


OFFER='%D9%85%D8%B1%D8%AD%D8%A8%D8%A7%D9%8B%20VYLE%D8%8C%20%D8%A3%D8%B1%D9%8A%D8%AF%20%D8%A7%D9%84%D8%A7%D8%B3%D8%AA%D9%81%D8%A7%D8%AF%D8%A9%20%D9%85%D9%86%20%D8%B9%D8%B1%D8%B6%20%D8%A7%D9%84%D8%B9%D9%85%D9%84%D8%A7%D8%A1%20%D8%A7%D9%84%D8%AC%D8%AF%D8%AF%3A%20%D8%A7%D9%84%D9%81%D9%8A%D8%AF%D9%8A%D9%88%20%D8%A7%D9%84%D8%A3%D9%88%D9%84%20%D9%85%D8%AC%D8%A7%D9%86%D8%A7%D9%8B%20%D9%88%D8%AE%D8%B5%D9%85%2020%25%20%D8%B9%D9%84%D9%89%20%D8%A7%D9%84%D8%B4%D9%87%D8%B1%20%D8%A7%D9%84%D8%A3%D9%88%D9%84.'
# --- offer popup, legal texts, aria labels ---
X=[
 ('<p class="label">New client offer</p>','<p class="label">عرض العملاء الجدد</p>'),
 ('Start with VYLE. <span>Your first video is on us.</span>','ابدأ مع VYLE. <span>الفيديو الأول علينا.</span>'),
 ('<li><b>Free</b><span>First video free with any package</span></li><li><b>20% off</b><span>Your first month</span></li>','<li><b>مجاناً</b><span>الفيديو الأول مجاناً مع أي باقة</span></li><li><b>خصم 20%</b><span>على شهرك الأول</span></li>'),
 ('Pick Starter, Growth or Pro, message us on WhatsApp, and we apply both to your start.','اختر باقة البداية أو النمو أو الاحترافية، راسلنا على واتساب، ونطبّق العرضين عند بدايتك.'),
 ('For new clients, once per brand.','للعملاء الجدد، مرة واحدة لكل علامة تجارية.'),
 ('>Claim my offer<','>احصل على العرض<'),
 ("Hi%20VYLE%2C%20I%27d%20like%20to%20claim%20the%20new%20client%20offer%3A%20my%20first%20video%20free%20and%2020%25%20off%20my%20first%20month.","OFFERMSG"),
 ("privacy:['Privacy','","privacy:['الخصوصية','"),
 ("terms:['Terms','","terms:['الشروط','"),
 ('We use Google Analytics to count visits and see which pages people view; it uses cookies and does not tell us who you are. We also use the Meta Pixel to measure our Facebook and Instagram ads, for example how many people tap WhatsApp after seeing an ad. Meta may use cookies for this; you can manage it in your Facebook or Instagram ad settings. If you join Refer & earn, we keep your name, WhatsApp number and email to send your link and pay your reward. Client portal sign-in uses your email to send you a code. The WhatsApp, email, Instagram and TikTok links open those services, and what you share there is handled by them and by VYLE when we reply. Fonts load from Google Fonts. We never sell your details; to have them removed, email info.vyle.lb@gmail.com.',
  'نستخدم Google Analytics لإحصاء الزيارات ومعرفة الصفحات التي يشاهدها الزوّار؛ وهو يستخدم ملفات تعريف الارتباط ولا يخبرنا من أنت. ونستخدم أيضاً Meta Pixel لقياس إعلاناتنا على فيسبوك وإنستغرام، مثل عدد الأشخاص الذين يضغطون على واتساب بعد مشاهدة إعلان. قد تستخدم Meta ملفات تعريف الارتباط لذلك، ويمكنك التحكم بها من إعدادات الإعلانات في فيسبوك أو إنستغرام. إذا انضممت إلى «رشّح واربح»، نحتفظ باسمك ورقم واتساب وبريدك الإلكتروني لإرسال رابطك ودفع مكافأتك. تسجيل الدخول إلى بوابة العملاء يستخدم بريدك الإلكتروني لإرسال رمز إليك. روابط واتساب والبريد الإلكتروني وإنستغرام وتيك توك تفتح تلك الخدمات، وما تشاركه هناك تتعامل معه تلك الخدمات وVYLE عند الرد. يتم تحميل الخطوط من Google Fonts. لا نبيع بياناتك أبداً؛ ولحذفها راسلنا على info.vyle.lb@gmail.com.'),
 ('Brands listed under "Noticed by" interacted with VYLE posts; these are not paid partnerships or endorsements. Pieces marked Concept in the portfolio were made by VYLE to show our style with well-known products; they were not commissioned by, or affiliated with, those brands. Scope, timing, fees, revisions and usage rights are agreed before work begins.',
  'العلامات التجارية المذكورة تحت «لفتنا انتباه» تفاعلت مع منشورات VYLE، وهذه ليست شراكات مدفوعة أو تأييدات. الأعمال المُعلَّمة بـ«تصوّر» في معرض أعمالنا صنعتها VYLE لعرض أسلوبنا مع منتجات معروفة، ولم تُطلب من تلك العلامات ولا ترتبط بها. يتم الاتفاق على نطاق العمل والمواعيد والأسعار والتعديلات وحقوق الاستخدام قبل بدء العمل.'),
 ('aria-label="VYLE, back to the start"','aria-label="VYLE، العودة إلى البداية"'),
 ('aria-label="Open menu"','aria-label="افتح القائمة"'),
 ('<nav class="nav" id="nav" aria-label="Menu">','<nav class="nav" id="nav" aria-label="القائمة">'),
 ('aria-label="Noticed by Swiss Butter, Beirut Beer and Deek Duke"','aria-label="لفتنا انتباه Swiss Butter وBeirut Beer وDeek Duke"'),
 ('aria-label="New client offer: first video free and 20% off your first month"','aria-label="عرض العملاء الجدد: الفيديو الأول مجاناً وخصم 20% على الشهر الأول"'),
 ('aria-label="Chat with VYLE on WhatsApp, +961 70 508 546"','aria-label="تحدّث مع VYLE على واتساب، ‎+961 70 508 546"'),
 ('<button class="x" type="button" aria-label="Close">','<button class="x" type="button" aria-label="إغلاق">'),
]
for a,b in X:
    if b=='OFFERMSG': b=OFFER
    body=body.replace(a,b)

# head: lang/dir, title, description, Arabic font, RTL tweaks, hreflang
head=head.replace('<html lang="en">','<html lang="ar" dir="rtl">')
head=head.replace('<title>VYLE | Ideas Into Impact</title>','<title>VYLE | من الفكرة إلى الأثر</title>')
head=head.replace('content="VYLE is a human-run creative agency based in Beirut, working worldwide on branding, video editing and AI creative."',
                  'content="VYLE وكالة إبداعية يديرها فريق بشري في بيروت، نعمل حول العالم في الهوية البصرية ومونتاج الفيديو والإبداع بالذكاء الاصطناعي."')
# Search engines: /ar is its own page, not a copy of the English one
for a,b in [('<link rel="canonical" href="https://vylelb.com/">','<link rel="canonical" href="https://vylelb.com/ar">'),
            ('<meta property="og:url" content="https://vylelb.com/">','<meta property="og:url" content="https://vylelb.com/ar">'),
            ('<meta property="og:locale" content="en_US">','<meta property="og:locale" content="ar_LB">')]:
    assert a in head, a; head=head.replace(a,b)
head=head.replace('family=Montserrat:wght@400;500;600;700;800&family=Tajawal:wght@700&display=swap','family=Montserrat:wght@400;500;600;700;800&family=Tajawal:wght@400;500;700;800&display=swap')
head=head.replace('</head>','''<style>
/* Arabic: Tajawal for Arabic letters, Montserrat stays for Latin (VYLE, numbers) */
body,button,input,select,textarea{font-family:'Montserrat','Tajawal',system-ui,sans-serif}
:lang(ar) *{letter-spacing:0!important}
h1,h2,h3{line-height:1.25}
.card-tag{left:auto;right:12px}
#r-count{direction:ltr;unicode-bidi:isolate}
/* The moving brand strip runs left to right, and the floating buttons swap sides so they don't cover text that starts on the right */
.marquee{direction:ltr}.brands .label{padding-left:0;padding-right:var(--gl)}
.wa{right:auto;left:calc(env(safe-area-inset-left,0px) + 20px)}
.sticker{left:auto!important;right:calc(env(safe-area-inset-right,0px) + 20px)}
@media(max-width:560px){.sticker{right:calc(env(safe-area-inset-right,0px) + 14px)}}
</style>
</head>''',1)
# Arabic number agreement: 11 and up take the singular noun
body=body.replace('data-to="12">12</span><small> فيديوهات / شهرياً','data-to="12">12</span><small> فيديو / شهرياً')
open('ar.html','w',encoding='utf-8').write(head+'<body'+body)
# report leftover English text nodes
left=[x.strip() for x in re.findall(r'>([^<]+)<',re.sub(r'<script.*?</script>|<style.*?</style>','',body,flags=re.S)) if re.search('[A-Za-z]{3}',x) and x.strip() not in ('VYLE',)]
print('untranslated:',sorted(set(left)))
