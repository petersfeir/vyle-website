# Builds ar.html (Arabic, RTL) from index.html. Re-run after editing index.html.
import re, urllib.parse
s = open('index.html', encoding='utf-8').read()

T = {  # visible text: exact text-node matches
 "Client login":"دخول العملاء","Brands":"علامة تجارية","growing":"تنمو","with us":"معنا",
 "Menu":"القائمة","Close":"إغلاق","Services":"الخدمات","Portfolio":"أعمالنا","Packages":"الباقات",
 "Shop":"المتجر","About":"من نحن","Contact":"تواصل معنا","Book a call":"احجز مكالمة","Email":"البريد الإلكتروني",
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
 "OFF":"خصم","WhatsApp":"واتساب","Instagram":"إنستغرام","TikTok":"تيك توك",
}
def tx(m):
    raw=m.group(1); k=raw.strip()
    return '>'+raw.replace(k,T[k])+'<' if k in T else m.group(0)
head,body = s.split('<body',1)
# translate text nodes outside script/style
parts = re.split(r'(<script.*?</script>|<style.*?</style>)', body, flags=re.S)
parts = [p if p.startswith(('<script','<style')) else re.sub(r'>([^<]+)<', tx, p) for p in parts]
body = ''.join(parts)

# portfolio JS strings
for a,b in [("'Client work · '","'أعمال العملاء · '"),("'<span class=\"card-client\">Client work</span>'","'<span class=\"card-client\">أعمال العملاء</span>'"),
            ("Want this for your brand?","تريد مثله لعلامتك؟"),
            ('"Hi VYLE, I saw "+w.t+" on your website and I\'d like something like it for my brand."','"مرحباً VYLE، شاهدت "+w.t+" على موقعكم وأريد شيئاً مشابهاً لعلامتي التجارية."')]:
    assert a in body, a; body=body.replace(a,b)
SVC={"Video Editing":"مونتاج الفيديو","AI Creative":"ذكاء اصطناعي"}
M={'Case study reel':'ريل دراسة حالة','Café reel':'ريل مقهى','Motion graphics ad':'إعلان موشن غرافيك','Recipe reel':'ريل وصفة','Brand ad':'إعلان علامة تجارية',
   'Product film · Concept':'فيلم منتج · تصوّر','AI city film · Concept':'فيلم مدينة بالذكاء الاصطناعي · تصوّر','AI car film':'فيلم سيارة بالذكاء الاصطناعي',
   'Interior visualisation':'تصوّر داخلي','Same clip, different edit':'المقطع نفسه، مونتاج مختلف','Build visualisation':'تصوّر بناء','Sports edit':'مونتاج رياضي','Wedding video':'فيديو زفاف'}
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

body=body.replace('>+961 70 508 546<','><bdi dir="ltr">+961 70 508 546</bdi><')
body=body.replace('style="margin-left:10px">&rarr;','style="margin-right:10px">&larr;')
body=body.replace('data-legal="terms">الشروط</button>','data-legal="terms">الشروط</button><a href="/" lang="en" style="margin-inline-start:16px">English</a>')
body=body.replace('<a class="bar-lang" href="/ar" lang="ar" hreflang="ar" aria-label="النسخة العربية" data-lang-switch>عربي</a>','<a class="bar-lang" href="/" lang="en" hreflang="en" aria-label="English version" data-lang-switch style="font-family:Montserrat,sans-serif;font-size:12px;letter-spacing:.12em">EN</a>')
body=body.replace('href="/portal/"','href="/portal/ar/"')
# aria labels
for a,b in [('aria-label="Previous piece">&larr;','aria-label="القطعة السابقة">&rarr;'),('aria-label="Next piece">&rarr;','aria-label="القطعة التالية">&larr;'),
            ('aria-label="Filter work"','aria-label="تصفية الأعمال"'),('aria-label="Portfolio work, use arrow keys to browse"','aria-label="أعمالنا، استخدم الأسهم للتصفّح"')]:
    body=body.replace(a,b)

# head: lang/dir, title, description, Arabic font, RTL tweaks, hreflang
head=head.replace('<html lang="en">','<html lang="ar" dir="rtl">')
head=head.replace('<title>VYLE | Ideas Into Impact</title>','<title>VYLE | من الفكرة إلى الأثر</title>')
head=head.replace('content="VYLE is a human-run creative agency based in Beirut, working worldwide on branding, video editing and AI creative."',
                  'content="VYLE وكالة إبداعية يديرها فريق بشري في بيروت، نعمل حول العالم في الهوية البصرية ومونتاج الفيديو والإبداع بالذكاء الاصطناعي."')
head=head.replace('family=Montserrat:wght@400;500;600;700;800&family=Tajawal:wght@700&display=swap','family=Montserrat:wght@400;500;600;700;800&family=Tajawal:wght@400;500;700;800&display=swap')
head=head.replace('</head>','''<style>
/* Arabic: Tajawal for Arabic letters, Montserrat stays for Latin (VYLE, numbers) */
body,button,input,select,textarea{font-family:'Montserrat','Tajawal',system-ui,sans-serif}
:lang(ar) *{letter-spacing:0!important}
h1,h2,h3{line-height:1.25}
.card-tag{left:auto;right:12px}
#r-count{direction:ltr;unicode-bidi:isolate}
</style>
</head>''',1)
open('ar.html','w',encoding='utf-8').write(head+'<body'+body)
# report leftover English text nodes
left=[x.strip() for x in re.findall(r'>([^<]+)<',re.sub(r'<script.*?</script>|<style.*?</style>','',body,flags=re.S)) if re.search('[A-Za-z]{3}',x) and x.strip() not in ('VYLE',)]
print('untranslated:',sorted(set(left)))
