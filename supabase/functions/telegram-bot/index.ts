// Edge Function: telegram-bot
// Webhook бота Polytutor (один бот на все языки; имя бота задаётся в @BotFather).
//   /start             — приветствие и кнопка «Открыть приложение»
//   /help              — список команд
//   /gencode T M N [U] — (только админ) N кодов подписки T (basic|advanced) на M месяцев (1,3,6,12),
//                        U — сколько раз можно активировать каждый код (по умолчанию 1)
//   /paysupport        — помощь с оплатой (обязательна для оплаты звёздами)
//   /terms             — условия подписки
//   /refund ID         — (только админ) вернуть звёзды по платежу (ID из уведомления об оплате)
//   /grant U T M       — (только админ) выдать подписку T (basic|advanced) на M месяцев пользователю U
//                        (Telegram ID или @username). Старшая подписка действует первой, младшая — после неё.
//   /id                — пользователь узнаёт свой Telegram ID (чтобы сообщить администратору)
//
// Оплата звёздами:
//   POST …/telegram-bot/invoice  (из приложения, с токеном пользователя) → ссылка на счёт
//   POST …/telegram-bot/flags    (из приложения после пометки слова) → уведомление администраторам о новых пометках
//   POST …/telegram-bot/kids-reset (из приложения: код сброса ПИН-кода детского режима)
//   POST …/telegram-bot/cron     (раз в час из GitHub Actions, заголовок X-Cron-Token — одноразовый пропуск из базы)
//                                 → напоминания: ежедневное в выбранный час, день повторения, конец подписки
//   pre_checkout_query → проверка тарифа и цены; successful_payment → продление подписки
//
// Секреты функции: TELEGRAM_BOT_TOKEN, TELEGRAM_WEBHOOK_SECRET, APP_URL (адрес приложения — стартовая страница с выбором языка),
// DEFAULT_LANG (необязательно, по умолчанию hy).
//
// Несколько языков: у каждого изучаемого языка свой раздел базы (schema) — hy, uz, …
//   • приложение передаёт код языка в теле запроса ("lang"); в счёте он записан в начале payload: «hy|p:…»;
//   • напоминания: GitHub Actions вызывает /cron отдельно для каждого языка ({"lang": "hy"});
//   • список языков бот берёт из APP_URL/langs.json (его публикует Deploy App); без него — только DEFAULT_LANG;
//   • команды администратора: язык можно указать первым словом — /grant uz 123456789 basic 1 (иначе DEFAULT_LANG);
//     /refund ищет платёж во всех языках.
// Настройка функции: «Verify JWT» = ВЫКЛ (запросы приходят от Telegram).
// Подлинность запроса проверяется заголовком X-Telegram-Bot-Api-Secret-Token.

import { createClient } from "npm:@supabase/supabase-js@2";

type Lang = "ru" | "hy" | "uz" | "sv" | "tr" | "ko" | "fi" | "ka" | "kk" | "th" | "en";

const TEXT = {
  ru: {
    start: (name: string) =>
      `Привет, ${name}! 👋\n\nЭто Polytutor — самоучители языков в Telegram: слова с примерами и озвучкой, грамматика с тестами, разговорная речь, история и культура.\n\nНажмите кнопку ниже и выберите язык.`,
    open: "Открыть приложение",
    help: "Команды:\n/start — открыть приложение\n/paysupport — помощь с оплатой\n/terms — условия подписки\n/id — мой Telegram ID\n/help — помощь",
    adminHelp: "\n\nАдминистратор:\n/gencode basic|advanced 1|3|6|12 количество [активаций]\nНапример: /gencode basic 1 5\n/refund ID_платежа — вернуть звёзды\n/grant ID|@username basic|advanced месяцев — выдать подписку\nНапример: /grant 123456789 advanced 1\n/alphacode количество [месяцев] — коды альфа-тестера («Продвинутая» + вся грамматика открыта)\n\nЯзык курса — первым словом: /grant uz 123456789 basic 1, /gencode uz basic 1 5 (без него — язык по умолчанию).",
    tierName: (tier: string) => (tier === "basic" ? "Базовая" : "Продвинутая"),
    invoiceTitle: (tier: string, months: number) => `Подписка «${tier === "basic" ? "Базовая" : "Продвинутая"}» · ${months} мес.`,
    invoiceDesc: (tier: string, months: number) =>
      tier === "basic"
        ? `Безлимитное изучение слов, тренировка, игры и грамматика на ${months} мес.`
        : `Всё из «Базовой» + история, обществознание, культура, филворд и расширенная статистика на ${months} мес.`,
    paid: (tier: string, until: string) => `Оплата получена ✅\nПодписка «${tier === "basic" ? "Базовая" : "Продвинутая"}» действует до ${until}.`,
    payFailed: "Оплата получена, но подписку не удалось продлить автоматически. Мы уже разбираемся — напишите /paysupport.",
    paySupport: (admin: string) =>
      `Помощь с оплатой.\n\nЕсли звёзды списались, а подписка не появилась, или нужна отмена — напишите администратору: ${admin}.\nУкажите дату оплаты. Возврат звёзд возможен, если подпиской ещё не пользовались. Групповая подписка возврату не подлежит.`,
    terms:
      "Условия подписки\n\n• Подписка оплачивается звёздами Telegram на 1, 3, 6 или 12 месяцев и не продлевается автоматически.\n• Новая оплата того же уровня продлевает подписку с даты её окончания. Если действуют обе подписки, сначала работает «Продвинутая», а «Базовая» продолжается после неё на оставшийся срок.\n• «Базовая»: лёгкая программа, до 2 сеансов с новыми словами в день (повторение без ограничений), тренировка, игры, грамматика. «Продвинутая»: любая интенсивность и сеансы без ограничений, дополнительно история, обществознание, культура, филворд, расширенная статистика.\n• Пригласите друга по своей ссылке (Настройки → Подписка): он получит купон −5% на первую оплату, а вы — купон −5%, когда он оформит подписку. Купоны личные, не сгорают; купон снижает цену тарифа (уже со скидкой за срок) ещё на 5%; на обычную подписку — 1 купон, на групповую — до 3 (каждый −5% на долю одного участника).\n• Групповая подписка возврату не подлежит. Если звёзды за неё всё же вернёт Telegram, подписка отключится у покупателя и у всех, кто активировал коды группы; продолжить можно, оформив личную подписку.\n• Вопросы и возвраты — /paysupport.",
    refundUsage: "Формат: /refund ID_платежа",
    refundDone: (stars: number) => `Возврат выполнен: ${stars} ⭐. Подписка по этому платежу отменена.`,
    refundFail: (e: string) => `Возврат не выполнен: ${e}`,
    refundGroup: "Это групповая подписка — по условиям она возврату не подлежит. Возврат не выполнен.",
    notAdmin: "Команда доступна только администратору.",
    badArgs: "Формат: /gencode basic|advanced 1|3|6|12 количество [активаций]\nНапример: /gencode advanced 3 10",
    codes: (tier: string, months: number, n: number, uses: number) =>
      `Создано кодов: ${n}\nПодписка: ${tier === "basic" ? "Базовая" : "Продвинутая"}, ${months} мес.\nАктиваций на код: ${uses}\n\nКоды показаны один раз — сохраните их:`,
    error: "Не удалось выполнить команду. Попробуйте позже.",
  },
  hy: {
    start: (name: string) =>
      `Բարև, ${name}։ 👋\n\nՍա Polytutor-ն է՝ լեզուների ինքնուսույցներ Telegram-ում. բառեր՝ օրինակներով և ձայնագրությամբ, քերականություն՝ թեստերով, խոսակցական լեզու, պատմություն և մշակույթ։\n\nՍեղմեք ներքևի կոճակը և ընտրեք լեզուն։`,
    open: "Բացել հավելվածը",
    help: "Հրամաններ՝\n/start — բացել հավելվածը\n/paysupport — օգնություն վճարման հարցում\n/terms — բաժանորդագրության պայմաններ\n/id — իմ Telegram ID-ն\n/help — օգնություն",
    adminHelp: "\n\nԱդմինիստրատոր՝\n/gencode basic|advanced 1|3|6|12 քանակ [ակտիվացումներ]\n/refund ID — վերադարձնել աստղերը\n/grant ID|@username basic|advanced ամիս — տրամադրել բաժանորդագրություն\n/alphacode քանակ [ամիս] — ալֆա-փորձարկողի կոդեր",
    tierName: (tier: string) => (tier === "basic" ? "Հիմնական" : "Ընդլայնված"),
    invoiceTitle: (tier: string, months: number) => `«${tier === "basic" ? "Հիմնական" : "Ընդլայնված"}» բաժանորդագրություն · ${months} ամիս`,
    invoiceDesc: (tier: string, months: number) =>
      tier === "basic"
        ? `${months} ամսով՝ բառերի անսահմանափակ ուսուցում, վարժանքներ, խաղեր և քերականություն։`
        : `${months} ամսով՝ «Հիմնական»-ի ամեն ինչը + պատմություն, հասարակագիտություն, մշակույթ, բառախաղ և ընդլայնված վիճակագրություն։`,
    paid: (tier: string, until: string) => `Վճարումը ստացված է ✅\n«${tier === "basic" ? "Հիմնական" : "Ընդլայնված"}» բաժանորդագրությունը գործում է մինչև ${until}։`,
    payFailed: "Վճարումը ստացված է, բայց բաժանորդագրությունը ավտոմատ չերկարաձգվեց։ Գրեք /paysupport։",
    paySupport: (admin: string) =>
      `Օգնություն վճարման հարցում։\n\nԵթե աստղերը գանձվել են, բայց բաժանորդագրությունը չի հայտնվել, կամ պետք է չեղարկել՝ գրեք ադմինիստրատորին՝ ${admin}։\nՆշեք վճարման ամսաթիվը։ Խմբային բաժանորդագրությունը վերադարձի ենթակա չէ։`,
    terms:
      "Բաժանորդագրության պայմաններ\n\n• Բաժանորդագրությունը վճարվում է Telegram-ի աստղերով 1, 3, 6 կամ 12 ամսով և ավտոմատ չի երկարաձգվում։\n• Նույն մակարդակի նոր վճարումը երկարաձգում է բաժանորդագրությունը դրա ավարտի օրից։ Եթե գործում են երկուսը, սկզբում աշխատում է «Ընդլայնվածը», իսկ «Հիմնականը» շարունակվում է դրանից հետո։\n• Հրավիրեք ընկերոջը ձեր հղումով (Կարգավորումներ → Բաժանորդագրություն)՝ նա կստանա −5% կտրոն առաջին վճարման համար, իսկ դուք՝ −5% կտրոն, երբ նա բաժանորդագրվի։ Կտրոնները անձնական են և անժամկետ։\n• Խմբային բաժանորդագրությունը վերադարձի ենթակա չէ։ Եթե Telegram-ը այնուամենայնիվ վերադարձնի աստղերը, բաժանորդագրությունը կանջատվի գնորդի և խմբի կոդերն ակտիվացրածների մոտ։\n• Հարցեր և վերադարձ — /paysupport։",
    refundUsage: "Ձևաչափ՝ /refund ID",
    refundDone: (stars: number) => `Վերադարձված է՝ ${stars} ⭐։`,
    refundFail: (e: string) => `Չհաջողվեց վերադարձնել՝ ${e}`,
    refundGroup: "Սա խմբային բաժանորդագրություն է. պայմանների համաձայն՝ վերադարձի ենթակա չէ։",
    notAdmin: "Հրամանը հասանելի է միայն ադմինիստրատորին։",
    badArgs: "Ձևաչափ՝ /gencode basic|advanced 1|3|6|12 քանակ [ակտիվացումներ]",
    codes: (tier: string, months: number, n: number, uses: number) =>
      `Ստեղծված կոդեր՝ ${n}\nԲաժանորդագրություն՝ ${tier === "basic" ? "Հիմնական" : "Ընդլայնված"}, ${months} ամիս\nՅուրաքանչյուր կոդ՝ ${uses} անգամ\n\nԿոդերը ցուցադրվում են միայն մեկ անգամ՝ պահպանեք դրանք։`,
    error: "Չհաջողվեց կատարել հրամանը։ Փորձեք ավելի ուշ։",
  },
  uz: {
    start: (name: string) =>
      `Assalomu alaykum, ${name}! 👋\n\nBu Polytutor — Telegramda tillarni mustaqil oʻrganish: misollar va ovozli soʻzlar, testli grammatika, soʻzlashuv nutqi, tarix va madaniyat.\n\nQuyidagi tugmani bosing va tilni tanlang.`,
    open: "Ilovani ochish",
    help: "Buyruqlar:\n/start — ilovani ochish\n/paysupport — toʻlov boʻyicha yordam\n/terms — obuna shartlari\n/id — mening Telegram ID\n/help — yordam",
    adminHelp: "\n\nAdministrator:\n/gencode basic|advanced 1|3|6|12 soni [faollashtirish]\n/refund ID — yulduzlarni qaytarish\n/grant ID|@username basic|advanced oy — obuna berish\n/alphacode soni [oy] — alfa-tester kodlari",
    tierName: (tier: string) => (tier === "basic" ? "Asosiy" : "Kengaytirilgan"),
    invoiceTitle: (tier: string, months: number) => `«${tier === "basic" ? "Asosiy" : "Kengaytirilgan"}» obuna · ${months} oy`,
    invoiceDesc: (tier: string, months: number) =>
      tier === "basic"
        ? `${months} oyga cheksiz soʻz oʻrganish, mashq, oʻyinlar va grammatika.`
        : `${months} oyga «Asosiy»dagi hammasi + tarix, jamiyatshunoslik, madaniyat, filvord va kengaytirilgan statistika.`,
    paid: (tier: string, until: string) => `Toʻlov qabul qilindi ✅\n«${tier === "basic" ? "Asosiy" : "Kengaytirilgan"}» obuna ${until} gacha amal qiladi.`,
    payFailed: "Toʻlov qabul qilindi, lekin obunani avtomatik uzaytirib boʻlmadi. /paysupport ga yozing.",
    paySupport: (admin: string) =>
      `Toʻlov boʻyicha yordam.\n\nYulduzlar yechilgan, lekin obuna paydo boʻlmagan boʻlsa yoki bekor qilish kerak boʻlsa — administratorga yozing: ${admin}.\nToʻlov sanasini koʻrsating.`,
    terms:
      "Obuna shartlari\n\n• Obuna Telegram yulduzlari bilan 1, 3, 6 yoki 12 oyga toʻlanadi va avtomatik uzaytirilmaydi.\n• Xuddi shu darajadagi yangi toʻlov obunani tugash sanasidan uzaytiradi.\n• Doʻstingizni havolangiz orqali taklif qiling (Sozlamalar → Obuna): u birinchi toʻlovga −5% kupon oladi, siz esa u obuna boʻlganda −5% kupon olasiz. Kuponlar shaxsiy, muddatsiz; kupon tarif narxini (muddat chegirmasi bilan) yana 5% kamaytiradi; oddiy obunaga 1 ta, guruh obunasiga 3 tagacha (har biri bitta ishtirokchi ulushiga −5%).\n• Guruh obunasi uchun pul qaytarilmaydi. Agar yulduzlarni Telegram baribir qaytarsa, obuna xaridorda ham, guruh kodlarini faollashtirganlarda ham oʻchadi; davom etish uchun shaxsiy obuna rasmiylashtiring.\n• Savollar va qaytarish — /paysupport.",
    refundUsage: "Format: /refund ID",
    refundDone: (stars: number) => `Qaytarildi: ${stars} ⭐.`,
    refundFail: (e: string) => `Qaytarib boʻlmadi: ${e}`,
    refundGroup: "Bu guruh obunasi — shartlarga koʻra pul qaytarilmaydi.",
    notAdmin: "Bu buyruq faqat administrator uchun.",
    badArgs: "Format: /gencode basic|advanced 1|3|6|12 soni [faollashtirish]",
    codes: (tier: string, months: number, n: number, uses: number) =>
      `Yaratilgan kodlar: ${n}\nObuna: ${tier === "basic" ? "Asosiy" : "Kengaytirilgan"}, ${months} oy\nHar bir kod: ${uses} marta\n\nKodlar faqat bir marta koʻrsatiladi:`,
    error: "Buyruqni bajarib boʻlmadi. Keyinroq urinib koʻring.",
  },
  sv: {
    start: (name: string) =>
      `Hej, ${name}! 👋\n\nDet här är Polytutor – självstudiekurser i språk i Telegram: ord med exempel och ljud, grammatik med tester, talspråk, historia och kultur.\n\nTryck på knappen nedan och välj språk.`,
    open: "Öppna appen",
    help: "Kommandon:\n/start – öppna appen\n/paysupport – hjälp med betalning\n/terms – villkor för prenumeration\n/id – mitt Telegram-ID\n/help – hjälp",
    adminHelp: "\n\nAdministratör:\n/gencode basic|advanced 1|3|6|12 antal [aktiveringar]\n/refund ID – återbetala stjärnor\n/grant ID|@username basic|advanced månader – ge en prenumeration\n/alphacode antal [månader] – koder för alfatestare",
    tierName: (tier: string) => (tier === "basic" ? "Bas" : "Avancerad"),
    invoiceTitle: (tier: string, months: number) => `Prenumeration ${tier === "basic" ? "Bas" : "Avancerad"} · ${months} mån.`,
    invoiceDesc: (tier: string, months: number) =>
      tier === "basic"
        ? `Obegränsad ordinlärning, träning, spel och grammatik i ${months} mån.`
        : `Allt i Bas + historia, samhällskunskap, kultur, ordletare och utökad statistik i ${months} mån.`,
    paid: (tier: string, until: string) => `Betalningen är mottagen ✅\nPrenumerationen ${tier === "basic" ? "Bas" : "Avancerad"} gäller till ${until}.`,
    payFailed: "Betalningen är mottagen, men prenumerationen kunde inte förlängas automatiskt. Skriv /paysupport.",
    paySupport: (admin: string) =>
      `Hjälp med betalning.\n\nOm stjärnorna har dragits men prenumerationen inte syns, eller om du vill avbryta – skriv till administratören: ${admin}.\nAnge datum för betalningen. Gruppprenumerationer återbetalas inte.`,
    terms:
      "Villkor för prenumeration\n\n• Prenumerationen betalas med Telegram-stjärnor för 1, 3, 6 eller 12 månader och förnyas inte automatiskt.\n• En ny betalning på samma nivå förlänger prenumerationen från dess slutdatum. Om båda gäller används Avancerad först, och Bas fortsätter efter den under den återstående tiden.\n• Bjud in en vän med din länk (Inställningar → Prenumeration): hen får en kupong på −5 % på sin första betalning, och du får en kupong på −5 % när hen skaffar prenumeration. Kupongerna är personliga och går aldrig ut; en kupong sänker priset (redan med rabatt för perioden) med ytterligare 5 %; 1 kupong per vanlig prenumeration, upp till 3 per gruppprenumeration (varje −5 % på en deltagares andel).\n• Gruppprenumerationer återbetalas inte. Om Telegram ändå återbetalar stjärnorna avslutas prenumerationen för köparen och för alla som har aktiverat gruppens koder; för att fortsätta kan du skaffa en egen prenumeration.\n• Frågor och återbetalningar – /paysupport.",
    refundUsage: "Format: /refund ID",
    refundDone: (stars: number) => `Återbetalt: ${stars} ⭐.`,
    refundFail: (e: string) => `Återbetalningen misslyckades: ${e}`,
    refundGroup: "Det här är en gruppprenumeration – enligt villkoren återbetalas den inte. Ingen återbetalning gjordes.",
    notAdmin: "Kommandot är bara för administratörer.",
    badArgs: "Format: /gencode basic|advanced 1|3|6|12 antal [aktiveringar]",
    codes: (tier: string, months: number, n: number, uses: number) =>
      `Skapade koder: ${n}\nPrenumeration: ${tier === "basic" ? "Bas" : "Avancerad"}, ${months} mån.\nAktiveringar per kod: ${uses}\n\nKoderna visas bara en gång – spara dem:`,
    error: "Kommandot kunde inte utföras. Försök igen senare.",
  },
  tr: {
    start: (name: string) =>
      `Merhaba, ${name}! 👋\n\nBurası Polytutor — Telegram’da kendi kendine dil öğrenme kursları: örnekli ve sesli kelimeler, testli dil bilgisi, konuşma dili, tarih ve kültür.\n\nAşağıdaki düğmeye dokunun ve bir dil seçin.`,
    open: "Uygulamayı aç",
    help: "Komutlar:\n/start — uygulamayı aç\n/paysupport — ödeme yardımı\n/terms — abonelik koşulları\n/id — Telegram kimliğim\n/help — yardım",
    adminHelp: "\n\nYönetici:\n/gencode basic|advanced 1|3|6|12 adet [etkinleştirme]\n/refund ID — yıldızları iade et\n/grant ID|@username basic|advanced ay — abonelik ver\n/alphacode adet [ay] — alfa test kodları",
    tierName: (tier: string) => (tier === "basic" ? "Temel" : "Gelişmiş"),
    invoiceTitle: (tier: string, months: number) => `${tier === "basic" ? "Temel" : "Gelişmiş"} abonelik · ${months} ay`,
    invoiceDesc: (tier: string, months: number) =>
      tier === "basic"
        ? `${months} ay boyunca sınırsız kelime öğrenme, alıştırmalar, oyunlar ve dil bilgisi.`
        : `${months} ay boyunca “Temel”deki her şey + tarih, toplum bilgisi, kültür, kelime avı ve genişletilmiş istatistik.`,
    paid: (tier: string, until: string) => `Ödeme alındı ✅\n${tier === "basic" ? "Temel" : "Gelişmiş"} abonelik ${until} tarihine kadar geçerli.`,
    payFailed: "Ödeme alındı, ama abonelik otomatik olarak uzatılamadı. /paysupport yazın.",
    paySupport: (admin: string) =>
      `Ödeme yardımı.\n\nYıldızlar düştüyse ama abonelik görünmüyorsa ya da iptal etmek istiyorsanız yöneticiye yazın: ${admin}.\nÖdeme tarihini belirtin. Grup abonelikleri iade edilmez.`,
    terms:
      "Abonelik koşulları\n\n• Abonelik Telegram yıldızlarıyla 1, 3, 6 ya da 12 ay için ödenir ve otomatik olarak yenilenmez.\n• Aynı seviyede yeni bir ödeme aboneliği bitiş tarihinden itibaren uzatır. İkisi birden geçerliyse önce “Gelişmiş” kullanılır, “Temel” kalan süre için onun ardından devam eder.\n• Bağlantınızla bir arkadaşınızı davet edin (Ayarlar → Abonelik): o ilk ödemesi için −%5 kupon alır, abone olunca siz de −%5 kupon alırsınız. Kuponlar kişiseldir ve süreleri dolmaz; bir kupon (dönem indirimi uygulanmış) fiyatı ayrıca %5 düşürür; normal abonelikte 1, grup aboneliğinde en fazla 3 kupon (her biri bir katılımcının payında −%5).\n• Grup abonelikleri iade edilmez. Telegram yine de yıldızları iade ederse abonelik alıcı ve grubun kodlarını etkinleştiren herkes için sona erer; devam etmek için kendi aboneliğinizi alabilirsiniz.\n• Sorular ve iadeler — /paysupport.",
    refundUsage: "Biçim: /refund ID",
    refundDone: (stars: number) => `İade edildi: ${stars} ⭐.`,
    refundFail: (e: string) => `İade yapılamadı: ${e}`,
    refundGroup: "Bu bir grup aboneliği — koşullara göre iade edilmez. İade yapılmadı.",
    notAdmin: "Bu komut yalnızca yöneticiler içindir.",
    badArgs: "Biçim: /gencode basic|advanced 1|3|6|12 adet [etkinleştirme]",
    codes: (tier: string, months: number, n: number, uses: number) =>
      `Oluşturulan kod: ${n}\nAbonelik: ${tier === "basic" ? "Temel" : "Gelişmiş"}, ${months} ay\nKod başına etkinleştirme: ${uses}\n\nKodlar yalnızca bir kez gösterilir — kaydedin:`,
    error: "Komut yerine getirilemedi. Daha sonra tekrar deneyin.",
  },
  ko: {
    start: (name: string) =>
      `안녕하세요, ${name}님! 👋\n\nPolytutor는 텔레그램에서 혼자 배우는 언어 강좌예요. 예문과 음성이 있는 단어, 테스트가 있는 문법, 생활 회화, 역사와 문화를 배울 수 있어요.\n\n아래 버튼을 누르고 언어를 선택하세요.`,
    open: "앱 열기",
    help: "명령어:\n/start — 앱 열기\n/paysupport — 결제 도움말\n/terms — 구독 약관\n/id — 내 텔레그램 ID\n/help — 도움말",
    adminHelp: "\n\n관리자:\n/gencode basic|advanced 1|3|6|12 개수 [사용 횟수]\n/refund ID — 별 환불\n/grant ID|@username basic|advanced 개월 — 구독 부여\n/alphacode 개수 [개월] — 알파 테스터 코드",
    tierName: (tier: string) => (tier === "basic" ? "베이직" : "어드밴스드"),
    invoiceTitle: (tier: string, months: number) => `${tier === "basic" ? "베이직" : "어드밴스드"} 구독 · ${months}개월`,
    invoiceDesc: (tier: string, months: number) =>
      tier === "basic"
        ? `${months}개월 동안 무제한 단어 학습, 연습, 게임, 문법.`
        : `${months}개월 동안 베이직의 모든 기능 + 역사, 한국 사회, 문화, 단어 찾기, 상세 통계.`,
    paid: (tier: string, until: string) => `결제가 완료되었어요 ✅\n${tier === "basic" ? "베이직" : "어드밴스드"} 구독은 ${until}까지 이용할 수 있어요.`,
    payFailed: "결제는 완료되었지만 구독이 자동으로 연장되지 않았어요. /paysupport로 문의해 주세요.",
    paySupport: (admin: string) =>
      `결제 도움말.\n\n별이 차감되었는데 구독이 보이지 않거나 환불이 필요하면 관리자에게 연락하세요: ${admin}.\n결제 날짜를 함께 알려 주세요. 그룹 구독은 환불되지 않아요.`,
    terms:
      "구독 약관\n\n• 구독은 텔레그램 별로 1, 3, 6, 12개월 단위로 결제하며 자동으로 갱신되지 않아요.\n• 같은 등급을 다시 결제하면 종료일부터 연장돼요. 두 등급이 모두 있으면 어드밴스드를 먼저 사용하고, 남은 기간 동안 베이직이 이어서 적용돼요.\n• 내 링크로 친구를 초대하세요(설정 → 구독): 친구는 첫 결제 −5% 쿠폰을, 친구가 구독하면 나도 −5% 쿠폰을 받아요. 쿠폰은 본인만 사용할 수 있고 기한이 없어요. 쿠폰 1장은 (기간 할인이 적용된) 가격에서 5%를 더 할인해 줘요. 일반 구독에는 1장, 그룹 구독에는 최대 3장(참여자 1명 몫마다 −5%)까지 쓸 수 있어요.\n• 그룹 구독은 환불되지 않아요. 그래도 텔레그램이 별을 환불하면 구매자와 그룹 코드를 활성화한 모든 사람의 구독이 종료돼요. 계속하려면 개인 구독을 이용하세요.\n• 문의와 환불 — /paysupport.",
    refundUsage: "형식: /refund ID",
    refundDone: (stars: number) => `환불 완료: ${stars} ⭐.`,
    refundFail: (e: string) => `환불 실패: ${e}`,
    refundGroup: "그룹 구독이에요. 약관에 따라 환불되지 않아요. 환불하지 않았어요.",
    notAdmin: "관리자만 사용할 수 있는 명령어예요.",
    badArgs: "형식: /gencode basic|advanced 1|3|6|12 개수 [사용 횟수]",
    codes: (tier: string, months: number, n: number, uses: number) =>
      `생성된 코드: ${n}개\n구독: ${tier === "basic" ? "베이직" : "어드밴스드"}, ${months}개월\n코드당 사용 횟수: ${uses}\n\n코드는 한 번만 표시돼요. 꼭 저장하세요:`,
    error: "명령을 실행하지 못했어요. 잠시 후 다시 시도해 주세요.",
  },
  fi: {
    start: (name: string) =>
      `Hei, ${name}! 👋\n\nTämä on Polytutor – kielten itseopiskelukursseja Telegramissa: sanoja esimerkein ja äänitteineen, kielioppia testeineen, puhekieltä, historiaa ja kulttuuria.\n\nNapauta alla olevaa painiketta ja valitse kieli.`,
    open: "Avaa sovellus",
    help: "Komennot:\n/start – avaa sovellus\n/paysupport – apua maksamiseen\n/terms – tilauksen ehdot\n/id – Telegram-tunnukseni\n/help – ohje",
    adminHelp: "\n\nYlläpitäjä:\n/gencode basic|advanced 1|3|6|12 määrä [aktivoinnit]\n/refund ID – palauta tähdet\n/grant ID|@username basic|advanced kuukaudet – anna tilaus\n/alphacode määrä [kuukaudet] – alfatestaajien koodit",
    tierName: (tier: string) => (tier === "basic" ? "Perus" : "Laaja"),
    invoiceTitle: (tier: string, months: number) => `Tilaus ${tier === "basic" ? "Perus" : "Laaja"} · ${months} kk`,
    invoiceDesc: (tier: string, months: number) =>
      tier === "basic"
        ? `Rajaton sanojen opiskelu, harjoitukset, pelit ja kielioppi ${months} kk:n ajan.`
        : `Kaikki Perus-tilauksen sisältö + historia, yhteiskuntatieto, kulttuuri, sanaristikko ja laajennetut tilastot ${months} kk:n ajan.`,
    paid: (tier: string, until: string) => `Maksu on vastaanotettu ✅\nTilaus ${tier === "basic" ? "Perus" : "Laaja"} on voimassa ${until} asti.`,
    payFailed: "Maksu on vastaanotettu, mutta tilausta ei voitu jatkaa automaattisesti. Kirjoita /paysupport.",
    paySupport: (admin: string) =>
      `Apua maksamiseen.\n\nJos tähdet on veloitettu mutta tilaus ei näy, tai haluat perua sen – kirjoita ylläpitäjälle: ${admin}.\nKerro maksun päivämäärä. Ryhmätilauksia ei palauteta.`,
    terms:
      "Tilauksen ehdot\n\n• Tilaus maksetaan Telegram-tähdillä 1, 3, 6 tai 12 kuukaudeksi, eikä se uusiudu automaattisesti.\n• Uusi maksu samalle tasolle jatkaa tilausta sen päättymispäivästä. Jos molemmat ovat voimassa, ensin käytetään Laajaa, ja Perus jatkuu sen jälkeen jäljellä olevan ajan.\n• Kutsu ystävä omalla linkilläsi (Asetukset → Tilaus): hän saa −5 %:n kupongin ensimmäiseen maksuunsa, ja sinä saat −5 %:n kupongin, kun hän tilaa. Kupongit ovat henkilökohtaisia eivätkä vanhene; kuponki laskee (jo kauden alennuksella laskettua) hintaa vielä 5 %; tavalliseen tilaukseen 1 kuponki, ryhmätilaukseen enintään 3 (kukin −5 % yhden osallistujan osuudesta).\n• Ryhmätilauksia ei palauteta. Jos Telegram silti palauttaa tähdet, tilaus päättyy ostajalta ja kaikilta, jotka ovat aktivoineet ryhmän koodit; jatkaaksesi voit ottaa oman tilauksen.\n• Kysymykset ja palautukset – /paysupport.",
    refundUsage: "Muoto: /refund ID",
    refundDone: (stars: number) => `Palautettu: ${stars} ⭐.`,
    refundFail: (e: string) => `Palautus epäonnistui: ${e}`,
    refundGroup: "Tämä on ryhmätilaus – ehtojen mukaan sitä ei palauteta. Palautusta ei tehty.",
    notAdmin: "Komento on vain ylläpitäjille.",
    badArgs: "Muoto: /gencode basic|advanced 1|3|6|12 määrä [aktivoinnit]",
    codes: (tier: string, months: number, n: number, uses: number) =>
      `Luodut koodit: ${n}\nTilaus: ${tier === "basic" ? "Perus" : "Laaja"}, ${months} kk\nAktivointeja koodia kohden: ${uses}\n\nKoodit näytetään vain kerran – tallenna ne:`,
    error: "Komentoa ei voitu suorittaa. Yritä myöhemmin uudelleen.",
  },
  ka: {
    start: (name: string) =>
      `გამარჯობა, ${name}! 👋\n\nეს არის Polytutor — ენების თვითშესწავლის კურსები Telegram-ში: სიტყვები მაგალითებითა და გახმოვანებით, გრამატიკა ტესტებით, სასაუბრო ენა, ისტორია და კულტურა.\n\nდააჭირეთ ქვემოთ მოცემულ ღილაკს და აირჩიეთ ენა.`,
    open: "აპლიკაციის გახსნა",
    help: "ბრძანებები:\n/start — აპლიკაციის გახსნა\n/paysupport — დახმარება გადახდაში\n/terms — გამოწერის პირობები\n/id — ჩემი Telegram ID\n/help — დახმარება",
    adminHelp: "\n\nადმინისტრატორი:\n/gencode basic|advanced 1|3|6|12 რაოდენობა [აქტივაციები]\n/refund ID — ვარსკვლავების დაბრუნება\n/grant ID|@username basic|advanced თვეები — გამოწერის მინიჭება\n/alphacode რაოდენობა [თვეები] — ალფა-ტესტერების კოდები",
    tierName: (tier: string) => (tier === "basic" ? "საბაზისო" : "გაფართოებული"),
    invoiceTitle: (tier: string, months: number) => `გამოწერა „${tier === "basic" ? "საბაზისო" : "გაფართოებული"}“ · ${months} თვე`,
    invoiceDesc: (tier: string, months: number) =>
      tier === "basic"
        ? `სიტყვების შეუზღუდავი სწავლა, სავარჯიშოები, თამაშები და გრამატიკა ${months} თვით.`
        : `„საბაზისოს“ ყველაფერი + ისტორია, საზოგადოებათმცოდნეობა, კულტურა, ფილვორდი და გაფართოებული სტატისტიკა ${months} თვით.`,
    paid: (tier: string, until: string) => `გადახდა მიღებულია ✅\nგამოწერა „${tier === "basic" ? "საბაზისო" : "გაფართოებული"}“ მოქმედებს ${until}-მდე.`,
    payFailed: "გადახდა მიღებულია, მაგრამ გამოწერა ავტომატურად ვერ გაგრძელდა. დაწერეთ /paysupport.",
    paySupport: (admin: string) =>
      `დახმარება გადახდაში.\n\nთუ ვარსკვლავები ჩამოგეჭრათ, მაგრამ გამოწერა არ ჩანს, ან მისი გაუქმება გსურთ — მისწერეთ ადმინისტრატორს: ${admin}.\nმიუთითეთ გადახდის თარიღი. ჯგუფური გამოწერები არ ბრუნდება.`,
    terms:
      "გამოწერის პირობები\n\n• გამოწერა Telegram-ის ვარსკვლავებით 1, 3, 6 ან 12 თვით იხდება და ავტომატურად არ განახლდება.\n• იმავე დონის ახალი გადახდა გამოწერას მისი დასრულების თარიღიდან აგრძელებს. თუ ორივე მოქმედებს, ჯერ „გაფართოებული“ გამოიყენება, „საბაზისო“ კი მის შემდეგ დარჩენილ ვადას აგრძელებს.\n• მოიწვიეთ მეგობარი თქვენი ბმულით (პარამეტრები → გამოწერა): ის პირველ გადახდაზე −5%-იან კუპონს მიიღებს, თქვენ კი — −5%-იან კუპონს, როცა ის გამოიწერს. კუპონები პირადია და ვადა არ აქვს; კუპონი (უკვე პერიოდის ფასდაკლებით გამოთვლილ) ფასს კიდევ 5%-ით ამცირებს; ჩვეულებრივ გამოწერაზე — 1 კუპონი, ჯგუფურზე — არაუმეტეს 3-ისა (თითოეული −5% ერთი მონაწილის წილიდან).\n• ჯგუფური გამოწერები არ ბრუნდება. თუ Telegram მაინც დააბრუნებს ვარსკვლავებს, გამოწერა წყდება მყიდველისთვისაც და ყველასთვის, ვინც ჯგუფის კოდები გაააქტიურა; გასაგრძელებლად შეგიძლიათ პირადი გამოწერა აიღოთ.\n• კითხვები და დაბრუნება — /paysupport.",
    refundUsage: "ფორმატი: /refund ID",
    refundDone: (stars: number) => `დაბრუნებულია: ${stars} ⭐.`,
    refundFail: (e: string) => `დაბრუნება ვერ მოხერხდა: ${e}`,
    refundGroup: "ეს ჯგუფური გამოწერაა — პირობების მიხედვით არ ბრუნდება. დაბრუნება არ შესრულებულა.",
    notAdmin: "ბრძანება მხოლოდ ადმინისტრატორებისთვისაა.",
    badArgs: "ფორმატი: /gencode basic|advanced 1|3|6|12 რაოდენობა [აქტივაციები]",
    codes: (tier: string, months: number, n: number, uses: number) =>
      `შექმნილი კოდები: ${n}\nგამოწერა: „${tier === "basic" ? "საბაზისო" : "გაფართოებული"}“, ${months} თვე\nაქტივაციები თითო კოდზე: ${uses}\n\nკოდები მხოლოდ ერთხელ ჩანს — შეინახეთ:`,
    error: "ბრძანება ვერ შესრულდა. სცადეთ მოგვიანებით.",
  },
  kk: {
    start: (name: string) =>
      `Сәлем, ${name}! 👋\n\nБұл — Polytutor, Telegram-дағы тілдерді өздігінен үйрену курстары: мысалдары мен дыбыстауы бар сөздер, тесттері бар грамматика, ауызекі тіл, тарих және мәдениет.\n\nТөмендегі батырманы басып, тілді таңдаңыз.`,
    open: "Қосымшаны ашу",
    help: "Командалар:\n/start — қосымшаны ашу\n/paysupport — төлем бойынша көмек\n/terms — жазылым шарттары\n/id — менің Telegram ID-м\n/help — көмек",
    adminHelp: "\n\nӘкімші:\n/gencode basic|advanced 1|3|6|12 саны [белсендіру]\nМысалы: /gencode basic 1 5\n/refund төлем_ID — жұлдыздарды қайтару\n/grant ID|@username basic|advanced айлар — жазылым беру\nМысалы: /grant 123456789 advanced 1\n/alphacode саны [айлар] — альфа-тестер кодтары («Кеңейтілген» + бүкіл грамматика ашық)\n\nКурс тілі — бірінші сөзбен: /grant kk 123456789 basic 1, /gencode kk basic 1 5 (онсыз — әдепкі тіл).",
    tierName: (tier: string) => (tier === "basic" ? "Базалық" : "Кеңейтілген"),
    invoiceTitle: (tier: string, months: number) => `«${tier === "basic" ? "Базалық" : "Кеңейтілген"}» жазылымы · ${months} ай`,
    invoiceDesc: (tier: string, months: number) =>
      tier === "basic"
        ? `${months} айға шектеусіз сөз үйрену, жаттығу, ойындар және грамматика.`
        : `${months} айға «Базалықтағының» бәрі + тарих, қоғамтану, мәдениет, филворд және кеңейтілген статистика.`,
    paid: (tier: string, until: string) => `Төлем қабылданды ✅\n«${tier === "basic" ? "Базалық" : "Кеңейтілген"}» жазылымы ${until} дейін жарамды.`,
    payFailed: "Төлем қабылданды, бірақ жазылымды автоматты түрде ұзарту мүмкін болмады. Біз анықтап жатырмыз — /paysupport деп жазыңыз.",
    paySupport: (admin: string) =>
      `Төлем бойынша көмек.\n\nЖұлдыздар есептен шегерілсе, бірақ жазылым пайда болмаса, немесе жазылымды тоқтату керек болса — әкімшіге жазыңыз: ${admin}.\nТөлем күнін көрсетіңіз. Жазылым әлі пайдаланылмаса, жұлдыздарды қайтаруға болады. Топтық жазылым қайтарылмайды.`,
    terms:
      "Жазылым шарттары\n\n• Жазылым Telegram жұлдыздарымен 1, 3, 6 немесе 12 айға төленеді және автоматты түрде ұзартылмайды.\n• Сол деңгейдегі жаңа төлем жазылымды оның аяқталу күнінен бастап ұзартады. Екі жазылым да жарамды болса, алдымен «Кеңейтілген» жұмыс істейді, ал «Базалық» одан кейін қалған мерзімге жалғасады.\n• «Базалық»: жеңіл бағдарлама, күніне жаңа сөзбен 2 сабаққа дейін (қайталау шектеусіз), жаттығу, ойындар, грамматика. «Кеңейтілген»: кез келген қарқын және шектеусіз сабақтар, қосымша тарих, қоғамтану, мәдениет, филворд, кеңейтілген статистика.\n• Досыңызды өз сілтемеңізбен шақырыңыз (Баптаулар → Жазылым): ол алғашқы төлемге −5% купон алады, ал ол жазылым рәсімдегенде сіз −5% купон аласыз. Купондар жеке, күйіп кетпейді; купон тариф бағасын (мерзім жеңілдігімен) тағы 5%-ға төмендетеді; кәдімгі жазылымға — 1 купон, топтыққа — 3-ке дейін (әрқайсысы бір қатысушының үлесіне −5%).\n• Топтық жазылым қайтарылмайды. Егер ол үшін жұлдыздарды Telegram бәрібір қайтарса, жазылым сатып алушыда да, топ кодтарын белсендіргендердің бәрінде де өшеді; жалғастыру үшін жеке жазылым рәсімдеуге болады.\n• Сұрақтар мен қайтару — /paysupport.",
    refundUsage: "Пішімі: /refund төлем_ID",
    refundDone: (stars: number) => `Қайтарылды: ${stars} ⭐. Осы төлем бойынша жазылым тоқтатылды.`,
    refundFail: (e: string) => `Қайтару орындалмады: ${e}`,
    refundGroup: "Бұл — топтық жазылым, шарттар бойынша ол қайтарылмайды. Қайтару орындалмады.",
    notAdmin: "Команда тек әкімшіге қолжетімді.",
    badArgs: "Пішімі: /gencode basic|advanced 1|3|6|12 саны [белсендіру]\nМысалы: /gencode advanced 3 10",
    codes: (tier: string, months: number, n: number, uses: number) =>
      `Жасалған код: ${n}\nЖазылым: ${tier === "basic" ? "Базалық" : "Кеңейтілген"}, ${months} ай\nБір кодқа белсендіру: ${uses}\n\nКодтар бір рет қана көрсетіледі — сақтап алыңыз:`,
    error: "Команданы орындау мүмкін болмады. Кейінірек көріңіз.",
  },
  th: {
    start: (name: string) =>
      `สวัสดี ${name}! 👋\n\nนี่คือ Polytutor คอร์สเรียนภาษาด้วยตนเองใน Telegram: คำศัพท์พร้อมตัวอย่างและเสียง ไวยากรณ์พร้อมแบบทดสอบ ภาษาพูด ประวัติศาสตร์ และวัฒนธรรม\n\nแตะปุ่มด้านล่างแล้วเลือกภาษา`,
    open: "เปิดแอป",
    help: "คำสั่ง:\n/start — เปิดแอป\n/paysupport — ช่วยเรื่องการชำระเงิน\n/terms — เงื่อนไขสมาชิก\n/id — Telegram ID ของฉัน\n/help — ช่วยเหลือ",
    adminHelp: "\n\nผู้ดูแล:\n/gencode basic|advanced 1|3|6|12 จำนวน [จำนวนครั้งที่ใช้ได้]\nเช่น: /gencode basic 1 5\n/refund ID — คืนดาว\n/grant ID|@username basic|advanced เดือน — ให้สมาชิก\nเช่น: /grant 123456789 advanced 1\n/alphacode จำนวน [เดือน] — รหัสผู้ทดสอบอัลฟา (ขั้นสูง + เปิดไวยากรณ์ทั้งหมด)\n\nภาษาของคอร์ส — คำแรก: /grant th 123456789 basic 1, /gencode th basic 1 5 (ถ้าไม่ใส่ — ภาษาเริ่มต้น)",
    tierName: (tier: string) => (tier === "basic" ? "พื้นฐาน" : "ขั้นสูง"),
    invoiceTitle: (tier: string, months: number) => `แพ็กเกจ${tier === "basic" ? "พื้นฐาน" : "ขั้นสูง"} · ${months} เดือน`,
    invoiceDesc: (tier: string, months: number) =>
      tier === "basic"
        ? `เรียนคำศัพท์ ฝึกฝน เกม และไวยากรณ์ได้ไม่จำกัด ${months} เดือน`
        : `ทุกอย่างในแพ็กเกจพื้นฐาน + ประวัติศาสตร์ หน้าที่พลเมือง วัฒนธรรม หาคำ และสถิติแบบละเอียด ${months} เดือน`,
    paid: (tier: string, until: string) => `ได้รับการชำระเงินแล้ว ✅\nแพ็กเกจ${tier === "basic" ? "พื้นฐาน" : "ขั้นสูง"}ใช้ได้ถึง ${until}`,
    payFailed: "ได้รับการชำระเงินแล้ว แต่ต่ออายุสมาชิกอัตโนมัติไม่สำเร็จ เรากำลังตรวจสอบ กรุณาส่ง /paysupport",
    paySupport: (admin: string) =>
      `ช่วยเรื่องการชำระเงิน\n\nถ้าดาวถูกหักแต่สมาชิกไม่ขึ้น หรือต้องการยกเลิกสมาชิก ติดต่อผู้ดูแล: ${admin}\nแจ้งวันที่ชำระเงินด้วย ถ้ายังไม่ได้ใช้สมาชิก ขอคืนดาวได้ แพ็กเกจกลุ่มขอคืนไม่ได้`,
    terms:
      "เงื่อนไขสมาชิก\n\n• สมาชิกชำระด้วย Telegram Stars ครั้งละ 1, 3, 6 หรือ 12 เดือน และไม่ต่ออายุอัตโนมัติ\n• การจ่ายแพ็กเกจเดิมอีกครั้งจะต่ออายุจากวันที่หมด ถ้ามีทั้งสองแพ็กเกจ ขั้นสูงจะใช้ก่อน แล้วพื้นฐานจะต่อจากนั้น\n• พื้นฐาน: แบบเบา บทเรียนคำใหม่วันละไม่เกิน 2 ครั้ง (ทบทวนไม่จำกัด) ฝึกฝน เกม ไวยากรณ์ ขั้นสูง: ความเข้มข้นแบบใดก็ได้และบทเรียนไม่จำกัด รวมถึงประวัติศาสตร์ หน้าที่พลเมือง วัฒนธรรม หาคำ และสถิติแบบละเอียด\n• ชวนเพื่อนด้วยลิงก์ของคุณ (ตั้งค่า → สมาชิก): เพื่อนได้คูปอง −5% สำหรับการจ่ายครั้งแรก และคุณได้คูปอง −5% เมื่อเพื่อนสมัคร คูปองเป็นของคุณคนเดียวและไม่หมดอายุ คูปองลดราคาแพ็กเกจ (ที่ลดตามระยะเวลาแล้ว) อีก 5% แพ็กเกจปกติใช้ได้ 1 คูปอง แพ็กเกจกลุ่มไม่เกิน 3 (แต่ละคูปองลดส่วนของสมาชิกหนึ่งคน −5%)\n• แพ็กเกจกลุ่มขอคืนไม่ได้ ถ้า Telegram คืนดาวให้ แพ็กเกจจะถูกยกเลิกทั้งของผู้ซื้อและทุกคนที่เปิดใช้รหัสกลุ่ม ถ้าต้องการต่อ สมัครแพ็กเกจส่วนตัวได้\n• คำถามและการขอคืนเงิน — /paysupport",
    refundUsage: "รูปแบบ: /refund ID",
    refundDone: (stars: number) => `คืนแล้ว: ${stars} ⭐ สมาชิกจากการชำระครั้งนี้ถูกยกเลิก`,
    refundFail: (e: string) => `คืนไม่สำเร็จ: ${e}`,
    refundGroup: "นี่คือแพ็กเกจกลุ่ม ตามเงื่อนไขขอคืนไม่ได้ ไม่ได้คืนเงิน",
    notAdmin: "คำสั่งนี้สำหรับผู้ดูแลเท่านั้น",
    badArgs: "รูปแบบ: /gencode basic|advanced 1|3|6|12 จำนวน [จำนวนครั้งที่ใช้ได้]\nเช่น: /gencode advanced 3 10",
    codes: (tier: string, months: number, n: number, uses: number) =>
      `สร้างรหัสแล้ว: ${n}\nแพ็กเกจ: ${tier === "basic" ? "พื้นฐาน" : "ขั้นสูง"} ${months} เดือน\nใช้ได้ต่อรหัส: ${uses} ครั้ง\n\nรหัสแสดงครั้งเดียวเท่านั้น บันทึกไว้:`,
    error: "ทำคำสั่งไม่สำเร็จ ลองใหม่ภายหลัง",
  },
  en: {
    start: (name: string) =>
      `Hi, ${name}! 👋\n\nThis is Polytutor — self-study language courses in Telegram: words with examples and audio, grammar with tests, everyday speech, history and culture.\n\nTap the button below and choose a language.`,
    open: "Open the app",
    help: "Commands:\n/start — open the app\n/paysupport — payment help\n/terms — subscription terms\n/id — my Telegram ID\n/help — help",
    adminHelp: "\n\nAdmin:\n/gencode basic|advanced 1|3|6|12 count [uses]\n/refund ID — refund stars\n/grant ID|@username basic|advanced months — grant a subscription\n/alphacode count [months] — alpha tester codes (Advanced + all grammar unlocked)",
    tierName: (tier: string) => (tier === "basic" ? "Basic" : "Advanced"),
    invoiceTitle: (tier: string, months: number) => `${tier === "basic" ? "Basic" : "Advanced"} plan · ${months} mo.`,
    invoiceDesc: (tier: string, months: number) =>
      tier === "basic"
        ? `Unlimited word learning, practice, games and grammar for ${months} mo.`
        : `Everything in Basic + history, civics, culture, word search and extended stats for ${months} mo.`,
    paid: (tier: string, until: string) => `Payment received ✅\nYour ${tier === "basic" ? "Basic" : "Advanced"} plan is active until ${until}.`,
    payFailed: "Payment received, but the subscription could not be extended automatically. Please write /paysupport.",
    paySupport: (admin: string) =>
      `Payment help.\n\nIf stars were charged but the subscription did not appear, or you need a refund, contact the administrator: ${admin}.\nPlease include the payment date.`,
    terms:
      "Subscription terms\n\n• Plans are paid with Telegram Stars for 1, 3, 6 or 12 months and do not renew automatically.\n• A new payment of the same plan extends it from its end date.\n• Invite a friend with your link (Settings → Subscription): they get a −5% coupon for their first payment, and you get a −5% coupon when they subscribe. Coupons are personal and never expire; a coupon takes another 5% off the plan price (already including the term discount); 1 coupon per regular plan, up to 3 per group plan (each −5% off one member’s share).\n• Group plans are non-refundable. If Telegram refunds the stars anyway, the plan is cancelled for the buyer and for everyone who activated the group codes; to continue, take a personal plan.\n• Questions and refunds — /paysupport.",
    refundUsage: "Format: /refund ID",
    refundDone: (stars: number) => `Refunded: ${stars} ⭐.`,
    refundFail: (e: string) => `Refund failed: ${e}`,
    refundGroup: "This is a group plan — it is non-refundable under the terms. No refund was made.",
    notAdmin: "This command is for administrators only.",
    badArgs: "Format: /gencode basic|advanced 1|3|6|12 count [uses]",
    codes: (tier: string, months: number, n: number, uses: number) =>
      `Codes created: ${n}\nPlan: ${tier}, ${months} mo.\nUses per code: ${uses}\n\nCodes are shown only once — save them:`,
    error: "Command failed. Please try again later.",
  },
} as const;

// Групповая подписка (3 человека, −15%): пояснение в счёте и коды для друзей после оплаты
const GROUP_NOTE: Record<Lang, string> = {
  ru: "Групповая: вам подписка и 2 кода для друзей.",
  hy: "Խմբային՝ ձեզ բաժանորդագրություն և 2 կոդ ընկերների համար։",
  uz: "Guruh: sizga obuna va doʻstlar uchun 2 ta kod.",
  sv: "Grupp: en prenumeration till dig och 2 koder till vänner.",
  tr: "Grup: size bir abonelik ve arkadaşlar için 2 kod.",
  ko: "그룹: 내 구독과 친구용 코드 2개.",
  fi: "Ryhmä: tilaus sinulle ja 2 koodia ystäville.",
  ka: "ჯგუფური: გამოწერა თქვენთვის და 2 კოდი მეგობრებისთვის.",
  kk: "Топтық: өзіңізге жазылым және достарға 2 код.",
  th: "แพ็กเกจกลุ่ม: สมาชิกของคุณและรหัส 2 รหัสสำหรับเพื่อน",
  en: "Group: your plan plus 2 codes for friends.",
};
// Подписка «Все языки» (тариф с all_langs = true)
const ALL_NOTE: Record<Lang, string> = {
  ru: "Все языки: подписка действует во всех языках приложения.",
  hy: "Բոլոր լեզուները՝ բաժանորդագրությունը գործում է հավելվածի բոլոր լեզուներում։",
  uz: "Barcha tillar: obuna ilovadagi barcha tillarda amal qiladi.",
  sv: "Alla språk: prenumerationen gäller i alla appens språk.",
  tr: "Bütün diller: abonelik uygulamanın bütün dillerinde geçerlidir.",
  ko: "모든 언어: 앱의 모든 언어에서 구독을 이용할 수 있어요.",
  fi: "Kaikki kielet: tilaus on voimassa sovelluksen kaikissa kielissä.",
  ka: "ყველა ენა: გამოწერა აპლიკაციის ყველა ენაზე მოქმედებს.",
  kk: "Барлық тіл: жазылым қосымшаның барлық тілінде әрекет етеді.",
  th: "ทุกภาษา: แพ็กเกจใช้ได้ในทุกภาษาของแอป",
  en: "All languages: the plan works in every language of the app.",
};
async function planIsAllLangs(db: any, planId: number): Promise<boolean> {
  if (!Number.isInteger(planId)) return false;
  const { data } = await db.from("plans").select("all_langs").eq("id", planId).maybeSingle();
  return data?.all_langs === true;
}

// Групповая подписка отменена возвратом через Telegram → предложение личного тарифа
const GROUP_ENDED: Record<Lang, (tier: string, months: number, stars: number) => string> = {
  ru: (tier, m, st) => `Групповая подписка отменена: за неё был оформлен возврат звёзд, поэтому доступ по ней закрыт.\n\nЧтобы продолжить, оформите личную подписку «${tier}» на ${m} мес. — ${st} ⭐ (Настройки → Подписка).`,
  hy: (tier, m, st) => `Խմբային բաժանորդագրությունը չեղարկվել է. դրա աստղերը վերադարձվել են, ուստի մուտքը փակված է։\n\nՇարունակելու համար ձևակերպեք «${tier}» անձնական բաժանորդագրություն ${m} ամսով — ${st} ⭐ (Կարգավորումներ → Բաժանորդագրություն)։`,
  uz: (tier, m, st) => `Guruh obunasi bekor qilindi: u uchun yulduzlar qaytarildi, shuning uchun kirish yopildi.\n\nDavom etish uchun «${tier}» shaxsiy obunasini ${m} oyga rasmiylashtiring — ${st} ⭐ (Sozlamalar → Obuna).`,
  sv: (tier, m, st) => `Gruppprenumerationen har avslutats eftersom stjärnorna för den återbetalades, så åtkomsten via den har upphört.\n\nFör att fortsätta kan du skaffa en egen prenumeration ${tier} för ${m} mån. – ${st} ⭐ (Inställningar → Prenumeration).`,
  tr: (tier, m, st) => `Grup aboneliği iptal edildi: yıldızları iade edildiği için erişim sona erdi.\n\nDevam etmek için ${m} aylık kişisel “${tier}” abonelik alın — ${st} ⭐ (Ayarlar → Abonelik).`,
  ko: (tier, m, st) => `그룹 구독이 취소되었어요. 별이 환불되어 이용이 종료되었어요.\n\n계속하려면 ${m}개월 개인 「${tier}」 구독을 이용하세요 — ${st} ⭐ (설정 → 구독).`,
  fi: (tier, m, st) => `Ryhmätilaus on päättynyt, koska sen tähdet palautettiin, joten sen kautta saatu käyttöoikeus on päättynyt.\n\nJatkaaksesi voit ottaa oman tilauksen ${tier} ${m} kk:ksi – ${st} ⭐ (Asetukset → Tilaus).`,
  ka: (tier, m, st) => `ჯგუფური გამოწერა გაუქმდა: მისი ვარსკვლავები დაბრუნდა, ამიტომ მასზე წვდომა დახურულია.\n\nგასაგრძელებლად გააფორმეთ პირადი გამოწერა „${tier}“ ${m} თვით — ${st} ⭐ (პარამეტრები → გამოწერა).`,
  kk: (tier, m, st) => `Топтық жазылым тоқтатылды: ол үшін жұлдыздар қайтарылды, сондықтан ол бойынша қолжетімділік жабылды.\n\nЖалғастыру үшін «${tier}» жеке жазылымын ${m} айға рәсімдеңіз — ${st} ⭐ (Баптаулар → Жазылым).`,
  th: (tier, m, st) => `แพ็กเกจกลุ่มถูกยกเลิก: ดาวของแพ็กเกจนี้ถูกคืนแล้ว จึงปิดการใช้งาน\n\nถ้าต้องการเรียนต่อ สมัครแพ็กเกจส่วนตัว «${tier}» ${m} เดือน — ${st} ⭐ (ตั้งค่า → สมาชิก)`,
  en: (tier, m, st) => `Your group plan was cancelled because its stars were refunded, so access through it has ended.\n\nTo continue, take a personal “${tier}” plan for ${m} mo. — ${st} ⭐ (Settings → Subscription).`,
};
// Реферальная программа: купоны −5%
const COUPON_NOTE: Record<Lang, (n: number) => string> = {
  ru: (n) => `Применено купонов: ${n}.`,
  hy: (n) => `Կիրառված կտրոններ՝ ${n}։`,
  uz: (n) => `Qoʻllangan kuponlar: ${n}.`,
  sv: (n) => `Använda kuponger: ${n}.`,
  tr: (n) => `Kullanılan kupon: ${n}.`,
  ko: (n) => `적용된 쿠폰: ${n}장.`,
  fi: (n) => `Käytetyt kupongit: ${n}.`,
  ka: (n) => `გამოყენებული კუპონები: ${n}.`,
  kk: (n) => `Қолданылған купон: ${n}.`,
  th: (n) => `ใช้คูปองแล้ว: ${n}`,
  en: (n) => `Coupons applied: ${n}.`,
};
const REF_TEXT = {
  ru: {
    welcome: "🎁 Вы пришли по приглашению друга — вам купон −5% на первую оплату подписки. Он появится в приложении: Настройки → Подписка.",
    earned: (n: number) => `🎉 Ваш друг оформил подписку по вашей ссылке — вам начислен купон −5%. Доступно купонов: ${n}.\nПрименить: приложение → Настройки → Подписка.`,
  },
  hy: {
    welcome: "🎁 Դուք եկել եք ընկերոջ հրավերով՝ −5% կտրոն առաջին բաժանորդագրության համար։ Այն հավելվածում է՝ Կարգավորումներ → Բաժանորդագրություն։",
    earned: (n: number) => `🎉 Ձեր ընկերը բաժանորդագրվեց ձեր հղումով՝ ձեզ տրվեց −5% կտրոն։ Հասանելի կտրոններ՝ ${n}։\nԿիրառել՝ հավելված → Կարգավորումներ → Բաժանորդագրություն։`,
  },
  uz: {
    welcome: "🎁 Siz doʻstingiz taklifi bilan keldingiz — birinchi obuna toʻloviga −5% kupon. U ilovada: Sozlamalar → Obuna.",
    earned: (n: number) => `🎉 Doʻstingiz havolangiz orqali obuna boʻldi — sizga −5% kupon berildi. Mavjud kuponlar: ${n}.\nQoʻllash: ilova → Sozlamalar → Obuna.`,
  },
  sv: {
    welcome: "🎁 Du kom hit via en väns inbjudan – du får en kupong på −5 % på din första betalning. Du hittar den i appen: Inställningar → Prenumeration.",
    earned: (n: number) => `🎉 Din vän skaffade prenumeration via din länk – du har fått en kupong på −5 %. Tillgängliga kuponger: ${n}.\nAnvänd den: appen → Inställningar → Prenumeration.`,
  },
  tr: {
    welcome: "🎁 Bir arkadaşınızın davetiyle geldiniz — ilk abonelik ödemenize −%5 kupon. Uygulamada: Ayarlar → Abonelik.",
    earned: (n: number) => `🎉 Arkadaşınız bağlantınızla abone oldu — size −%5 kupon verildi. Kullanılabilir kupon: ${n}.\nKullanmak için: uygulama → Ayarlar → Abonelik.`,
  },
  ko: {
    welcome: "🎁 친구의 초대로 오셨어요 — 첫 구독 결제에 쓸 수 있는 −5% 쿠폰을 드려요. 앱에서 확인하세요: 설정 → 구독.",
    earned: (n: number) => `🎉 친구가 내 링크로 구독했어요 — −5% 쿠폰을 받았어요. 사용 가능한 쿠폰: ${n}장.\n사용 방법: 앱 → 설정 → 구독.`,
  },  fi: {
    welcome: "🎁 Tulit ystävän kutsulla – saat −5 %:n kupongin ensimmäiseen tilausmaksuusi. Löydät sen sovelluksesta: Asetukset → Tilaus.",
    earned: (n: number) => `🎉 Ystäväsi tilasi linkkisi kautta – sait −5 %:n kupongin. Käytettävissä olevat kupongit: ${n}.\nKäytä se: sovellus → Asetukset → Tilaus.`,
  },
  ka: {
    welcome: "🎁 თქვენ მეგობრის მოწვევით მოხვედით — პირველ გადახდაზე −5%-იანი კუპონი გეკუთვნით. ის აპლიკაციაშია: პარამეტრები → გამოწერა.",
    earned: (n: number) => `🎉 თქვენმა მეგობარმა თქვენი ბმულით გამოიწერა — მიიღეთ −5%-იანი კუპონი. ხელმისაწვდომი კუპონები: ${n}.\nგამოყენება: აპლიკაცია → პარამეტრები → გამოწერა.`,
  },
  kk: {
    welcome: "🎁 Сіз досыңыздың шақыруымен келдіңіз — жазылымның алғашқы төлеміне −5% купон. Ол қосымшада: Баптаулар → Жазылым.",
    earned: (n: number) => `🎉 Досыңыз сіздің сілтемеңізбен жазылым рәсімдеді — сізге −5% купон берілді. Қолжетімді купон: ${n}.\nҚолдану: қосымша → Баптаулар → Жазылым.`,
  },
  th: {
    welcome: "🎁 คุณมาตามคำชวนของเพื่อน — ได้คูปอง −5% สำหรับการจ่ายค่าสมาชิกครั้งแรก ดูได้ในแอป: ตั้งค่า → สมาชิก",
    earned: (n: number) => `🎉 เพื่อนสมัครสมาชิกผ่านลิงก์ของคุณ — คุณได้คูปอง −5% คูปองที่มี: ${n}\nวิธีใช้: แอป → ตั้งค่า → สมาชิก`,
  },

  en: {
    welcome: "🎁 You joined through a friend’s invite — you get a −5% coupon for your first subscription payment. Find it in the app: Settings → Subscription.",
    earned: (n: number) => `🎉 Your friend subscribed through your link — you’ve earned a −5% coupon. Coupons available: ${n}.\nUse it: app → Settings → Subscription.`,
  },
} as Record<Lang, { welcome: string; earned: (n: number) => string }>;

const GROUP_CODES: Record<Lang, string> = {
  ru: "Коды для друзей (активировать в приложении: Подписка → Код подписки; также видны там же):",
  hy: "Կոդեր ընկերների համար (ակտիվացվում են հավելվածում՝ Բաժանորդագրություն → Բաժանորդագրության կոդ, տեսանելի են նաև այնտեղ)՝",
  uz: "Doʻstlar uchun kodlar (ilovada faollashtiriladi: Obuna → Obuna kodi; ular u yerda ham koʻrinadi):",
  sv: "Koder till vänner (aktiveras i appen: Prenumeration → Prenumerationskod; de visas också där):",
  tr: "Arkadaşlar için kodlar (uygulamada etkinleştirilir: Abonelik → Abonelik kodu; orada da görünür):",
  ko: "친구용 코드 (앱에서 활성화: 구독 → 구독 코드, 그곳에서도 볼 수 있어요):",
  fi: "Koodit ystäville (aktivoidaan sovelluksessa: Tilaus → Tilauskoodi; ne näkyvät myös siellä):",
  ka: "კოდები მეგობრებისთვის (აქტიურდება აპლიკაციაში: გამოწერა → გამოწერის კოდი; იქვე ჩანს):",
  kk: "Достарға арналған кодтар (қосымшада белсендіріледі: Жазылым → Жазылым коды; сонда көрінеді):",
  th: "รหัสสำหรับเพื่อน (เปิดใช้ในแอป: สมาชิก → รหัสสมาชิก และดูได้ที่นั่นด้วย):",
  en: "Codes for friends (activate in the app: Subscription → Subscription code; also listed there):",
};

// Язык сообщений бота: язык интерфейса Telegram (ru / hy / uz / sv / tr), иначе английский
export function asLang(v: unknown): Lang {
  return v === "hy" || v === "uz" || v === "sv" || v === "tr" || v === "ko" || v === "fi" || v === "ka" || v === "kk" || v === "th" || v === "en" ? v : "ru";
}
function langOf(code?: string): Lang {
  if (!code) return "ru";
  if (code.startsWith("hy")) return "hy";
  if (code.startsWith("uz")) return "uz";
  if (code.startsWith("sv")) return "sv";
  if (code.startsWith("tr")) return "tr";
  if (code.startsWith("ko")) return "ko";
  if (code.startsWith("fi")) return "fi";
  if (code.startsWith("ka")) return "ka";
  if (code.startsWith("kk")) return "kk";
  if (code.startsWith("th")) return "th";
  if (code.startsWith("ru")) return "ru";
  return "en";
}

// Изучаемые языки — названия для сообщений бота (поделиться, напоминание о первом уроке) и часовой пояс курса
type CourseNames = { flag: string; tz: string; acc: Record<Lang, string>; gen: Record<Lang, string> };
const COURSE: Record<string, CourseNames> = {
  hy: { flag: "🇦🇲", tz: "Asia/Yerevan",
        acc: { ru: "армянский", hy: "հայերեն", uz: "arman tilini", sv: "armeniska", tr: "Ermenice", ko: "아르메니아어", fi: "armeniaa", ka: "სომხური", kk: "армян тілін", th: "ภาษาอาร์เมเนีย", en: "Armenian" },
        gen: { ru: "армянского", hy: "հայերենի", uz: "Arman tilidan", sv: "armeniska", tr: "Ermenice", ko: "아르메니아어", fi: "armenian", ka: "სომხურის", kk: "армян тілінің", th: "ภาษาอาร์เมเนีย", en: "Armenian" } },
  uz: { flag: "🇺🇿", tz: "Asia/Tashkent",
        acc: { ru: "узбекский", hy: "ուզբեկերեն", uz: "oʻzbek tilini", sv: "uzbekiska", tr: "Özbekçe", ko: "우즈베크어", fi: "uzbekkiä", ka: "უზბეკური", kk: "өзбек тілін", th: "ภาษาอุซเบก", en: "Uzbek" },
        gen: { ru: "узбекского", hy: "ուզբեկերենի", uz: "Oʻzbek tilidan", sv: "uzbekiska", tr: "Özbekçe", ko: "우즈베크어", fi: "uzbekin", ka: "უზბეკურის", kk: "өзбек тілінің", th: "ภาษาอุซเบก", en: "Uzbek" } },
  sv: { flag: "🇸🇪", tz: "Europe/Stockholm",
        acc: { ru: "шведский", hy: "շվեդերեն", uz: "shved tilini", sv: "svenska", tr: "İsveççe", ko: "스웨덴어", fi: "ruotsia", ka: "შვედური", kk: "швед тілін", th: "ภาษาสวีเดน", en: "Swedish" },
        gen: { ru: "шведского", hy: "շվեդերենի", uz: "Shved tilidan", sv: "svenska", tr: "İsveççe", ko: "스웨덴어", fi: "ruotsin", ka: "შვედურის", kk: "швед тілінің", th: "ภาษาสวีเดน", en: "Swedish" } },
  tr: { flag: "🇹🇷", tz: "Europe/Istanbul",
        acc: { ru: "турецкий", hy: "թուրքերեն", uz: "turk tilini", sv: "turkiska", tr: "Türkçe", ko: "튀르키예어", fi: "turkkia", ka: "თურქული", kk: "түрік тілін", th: "ภาษาตุรกี", en: "Turkish" },
        gen: { ru: "турецкого", hy: "թուրքերենի", uz: "Turk tilidan", sv: "turkiska", tr: "Türkçe", ko: "튀르키예어", fi: "turkin", ka: "თურქულის", kk: "түрік тілінің", th: "ภาษาตุรกี", en: "Turkish" } },
  ko: { flag: "🇰🇷", tz: "Asia/Seoul",
        acc: { ru: "корейский", hy: "կորեերեն", uz: "koreys tilini", sv: "koreanska", tr: "Korece", ko: "한국어", fi: "koreaa", ka: "კორეული", kk: "корей тілін", th: "ภาษาเกาหลี", en: "Korean" },
        gen: { ru: "корейского", hy: "կորեերենի", uz: "Koreys tilidan", sv: "koreanska", tr: "Korece", ko: "한국어", fi: "korean", ka: "კორეულის", kk: "корей тілінің", th: "ภาษาเกาหลี", en: "Korean" } },
  fi: { flag: "🇫🇮", tz: "Europe/Helsinki",
        acc: { ru: "финский", hy: "ֆիններեն", uz: "fin tilini", sv: "finska", tr: "Fince", ko: "핀란드어", fi: "suomea", ka: "ფინური", kk: "фин тілін", th: "ภาษาฟินแลนด์", en: "Finnish" },
        gen: { ru: "финского", hy: "ֆիններենի", uz: "Fin tilidan", sv: "finska", tr: "Fince", ko: "핀란드어", fi: "suomen", ka: "ფინურის", kk: "фин тілінің", th: "ภาษาฟินแลนด์", en: "Finnish" } },
  ka: { flag: "🇬🇪", tz: "Asia/Tbilisi",
        acc: { ru: "грузинский", hy: "վրացերեն", uz: "gruzin tilini", sv: "georgiska", tr: "Gürcüce", ko: "조지아어", fi: "georgiaa", ka: "ქართული", kk: "грузин тілін", th: "ภาษาจอร์เจีย", en: "Georgian" },
        gen: { ru: "грузинского", hy: "վրացերենի", uz: "Gruzin tilidan", sv: "georgiska", tr: "Gürcüce", ko: "조지아어", fi: "georgian", ka: "ქართულის", kk: "грузин тілінің", th: "ภาษาจอร์เจีย", en: "Georgian" } },
  kk: { flag: "🇰🇿", tz: "Asia/Almaty",
        acc: { ru: "казахский", hy: "ղազախերեն", uz: "qozoq tilini", sv: "kazakiska", tr: "Kazakça", ko: "카자흐어", fi: "kazakkia", ka: "ყაზახური", kk: "қазақ тілін", th: "ภาษาคาซัค", en: "Kazakh" },
        gen: { ru: "казахского", hy: "ղազախերենի", uz: "Qozoq tilidan", sv: "kazakiska", tr: "Kazakça", ko: "카자흐어", fi: "kazakin", ka: "ყაზახურის", kk: "қазақ тілінің", th: "ภาษาคาซัค", en: "Kazakh" } },
  th: { flag: "🇹🇭", tz: "Asia/Bangkok",
        acc: { ru: "тайский", hy: "թայերեն", uz: "tay tilini", sv: "thailändska", tr: "Tayca", ko: "태국어", fi: "thaita", ka: "ტაილანდური", kk: "тай тілін", th: "ภาษาไทย", en: "Thai" },
        gen: { ru: "тайского", hy: "թայերենի", uz: "Tay tilidan", sv: "thailändska", tr: "Tayca", ko: "태국어", fi: "thain", ka: "ტაილანდურის", kk: "тай тілінің", th: "ภาษาไทย", en: "Thai" } },
};
const NO_COURSE: CourseNames = { flag: "🌍", tz: "Asia/Tashkent",
  acc: { ru: "языки", hy: "լեզուներ", uz: "tillarni", sv: "språk", tr: "dil", ko: "언어", fi: "kieliä", ka: "ენებს", kk: "тілдерді", th: "ภาษา", en: "languages" },
  gen: { ru: "языка", hy: "լեզվի", uz: "Til", sv: "språk", tr: "dil", ko: "언어", fi: "kielen", ka: "ენის", kk: "тілдің", th: "ภาษา", en: "language" } };
export const courseOf = (schema: string): CourseNames => COURSE[schema] ?? NO_COURSE;

function escapeHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

async function tgApi(token: string, method: string, payload: unknown): Promise<any> {
  const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.ok) console.error(`telegram ${method} failed`, res.status, JSON.stringify(data));
  return data;
}

async function tgCall(token: string, method: string, payload: unknown): Promise<void> {
  await tgApi(token, method, payload);
}

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json; charset=utf-8" } });
}

function formatDate(iso: string, lang: Lang, tz = "Asia/Tashkent"): string {
  try {
    return new Date(iso).toLocaleDateString(lang === "en" ? "en-GB" : lang === "hy" ? "hy-AM" : lang === "uz" ? "uz-Latn-UZ" : lang === "sv" ? "sv-SE" : lang === "tr" ? "tr-TR" : lang === "ko" ? "ko-KR" : lang === "fi" ? "fi-FI" : lang === "ka" ? "ka-GE" : lang === "kk" ? "kk-KZ" : lang === "th" ? "th-TH-u-ca-gregory" : "ru-RU", { timeZone: tz });
  } catch {
    return iso.slice(0, 10);
  }
}

// ---------------------------------------------------------------- языки (разделы базы)
const LANG_RE = /^[a-z]{2,3}$/;
const DEFAULT_LANG = (() => {
  const v = (Deno.env.get("DEFAULT_LANG") || "hy").trim();
  return LANG_RE.test(v) ? v : "hy";
})();
// Служебные разделы базы с короткими именами — не языки.
// ALLOWED_LANGS (необязательный секрет): включённые языки через запятую, например "hy,uz,sv"; без него — любой код языка
const NOT_LANG = new Set(["public", "net", "pgx", "api"]);
const ALLOWED_LANGS = (Deno.env.get("ALLOWED_LANGS") || "").split(",").map((x) => x.trim()).filter(Boolean);
export function schemaOf(v: unknown): string {
  return typeof v === "string" && LANG_RE.test(v) && !NOT_LANG.has(v) && (!ALLOWED_LANGS.length || ALLOWED_LANGS.includes(v))
    ? v : DEFAULT_LANG;
}

let langCache: { at: number; list: string[] } | null = null;
// Включённые языки: APP_URL/langs.json (публикует Deploy App), кэш на 10 минут
async function knownLangs(): Promise<string[]> {
  if (langCache && Date.now() - langCache.at < 600_000) return langCache.list;
  let list = [DEFAULT_LANG];
  try {
    const res = await fetch(appUrlFor(Deno.env.get("APP_URL") || "", "") + "langs.json", { signal: AbortSignal.timeout(4000) });
    if (res.ok) {
      const data = await res.json();
      const codes = (Array.isArray(data?.langs) ? data.langs : []).map((l: any) => l?.code).filter((c: unknown) => typeof c === "string" && LANG_RE.test(c));
      if (codes.length) list = [...new Set([DEFAULT_LANG, ...codes])].filter((c) => codes.includes(c) || c === DEFAULT_LANG);
    }
  } catch { /* сеть недоступна — только язык по умолчанию */ }
  langCache = { at: Date.now(), list };
  return list;
}

// Адрес приложения: корень (выбор языка) или страница языка — APP_URL + "hy/"
export function appUrlFor(appUrl: string, schema: string): string {
  const base = appUrl.endsWith("/") ? appUrl : appUrl + "/";
  return schema ? `${base}${schema}/` : base;
}

// «hy|p:3:uuid» → { schema: "hy", payload: "p:3:uuid" }; старый формат без «|» — язык по умолчанию
export function splitPayload(p: string): { schema: string; payload: string } {
  const m = /^([a-z]{2,3})\|(.*)$/s.exec(p || "");
  return m ? { schema: schemaOf(m[1]), payload: m[2] } : { schema: DEFAULT_LANG, payload: p || "" };
}

// Первое слово команды после неё — код языка? «/grant uz 123 basic 1» → { schema: "uz", text: "/grant 123 basic 1" }
export function takeLang(text: string, known: string[]): { schema: string; text: string } {
  const parts = text.trim().split(/\s+/);
  if (parts.length > 1 && known.includes(parts[1].toLowerCase())) {
    const schema = parts[1].toLowerCase();
    parts.splice(1, 1);
    return { schema, text: parts.join(" ") };
  }
  return { schema: DEFAULT_LANG, text };
}

function dbClient(schema: string = DEFAULT_LANG) {
  return createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false, autoRefreshToken: false },
    db: { schema: schemaOf(schema) },
  });
}

// ---------------------------------------------------------------- счёт из приложения
// POST …/telegram-bot/invoice, заголовок Authorization: Bearer <токен пользователя>, тело {"plan_id": 3}
async function createInvoice(req: Request, token: string): Promise<Response> {
  const jwt = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  if (!jwt) return json({ error: "not_authenticated" }, 401);
  let body: any = {};
  try { body = await req.json(); } catch { /* пусто */ }
  const schema = schemaOf(body.lang);
  const db = dbClient(schema);
  const { data: auth, error: authErr } = await db.auth.getUser(jwt);
  if (authErr || !auth?.user) return json({ error: "not_authenticated" }, 401);
  const planId = Number(body.plan_id);
  if (!Number.isInteger(planId)) return json({ error: "bad_plan" }, 400);
  const coupons = Math.max(0, Math.min(3, Number(body.coupons) || 0));
  const { data: plan, error } = await db.rpc("stars_invoice_data", { p_user: auth.user.id, p_plan_id: planId, p_coupons: coupons });
  if (error) { console.error(error); return json({ error: "db_error" }, 500); }
  if (plan.error) return json({ error: plan.error }, 400);
  const lang: Lang = asLang(plan.ui_lang);
  const t = TEXT[lang];
  const group = Number(plan.seats) > 1;
  const allLangs = await planIsAllLangs(db, planId);
  const title = (t.invoiceTitle(plan.tier, plan.months) + (group ? " ×3" : "") + (allLangs ? " 🌍" : "")).slice(0, 32);
  const couponNote = plan.coupons > 0 ? COUPON_NOTE[lang](plan.coupons) + " " : "";
  const res = await tgApi(token, "createInvoiceLink", {
    title,
    description: (couponNote + (group ? GROUP_NOTE[lang] + " " : "") + (allLangs ? ALL_NOTE[lang] + " " : "") + t.invoiceDesc(plan.tier, plan.months)).slice(0, 255),
    payload: `${schema}|` + (plan.coupons > 0 ? `p:${plan.plan_id}:${auth.user.id}:${plan.coupons}` : `p:${plan.plan_id}:${auth.user.id}`),
    currency: "XTR",
    prices: [{ label: title, amount: plan.stars }],
  });
  if (!res.ok) return json({ error: "telegram_error" }, 502);
  return json({ link: res.result });
}

// ---------------------------------------------------------------- «Поделиться»: картинка + реферальная ссылка
// POST …/telegram-bot/share (токен пользователя). Готовит сообщение с картинкой и кнопкой-ссылкой
// (savePreparedInlineMessage); приложение открывает выбор чата через WebApp.shareMessage(id).
const SHARE_TEXT: Record<Lang, { caption: (link: string, c: CourseNames) => string; button: (c: CourseNames) => string }> = {
  ru: { caption: (l, c) => `Учу ${c.acc.ru} в Telegram — присоединяйся! ${c.flag}\nПо моей ссылке — скидка 5% на подписку:\n${l}`, button: (c) => `Учить ${c.acc.ru}` },
  hy: { caption: (l, c) => `Telegram-ում ${c.acc.hy} եմ սովորում՝ միացի՛ր։ ${c.flag}\nԻմ հղումով՝ 5% զեղչ բաժանորդագրության համար՝\n${l}`, button: () => "Սկսել սովորել" },
  uz: { caption: (l, c) => `Telegramda ${c.acc.uz} oʻrganyapman — qoʻshil! ${c.flag}\nMening havolam orqali obunaga 5% chegirma:\n${l}`, button: () => "Oʻrganishni boshlash" },
  sv: { caption: (l, c) => `Jag lär mig ${c.acc.sv} i Telegram – häng med! ${c.flag}\nMed min länk får du 5 % rabatt på prenumerationen:\n${l}`, button: (c) => `Lär dig ${c.acc.sv}` },
  tr: { caption: (l, c) => `Telegram’da ${c.acc.tr} öğreniyorum — sen de katıl! ${c.flag}\nBağlantımla aboneliğe %5 indirim:\n${l}`, button: (c) => `${c.acc.tr} öğren` },
  ko: { caption: (l, c) => `텔레그램에서 ${c.acc.ko}를 배우고 있어요 — 같이 해요! ${c.flag}\n내 링크로 가입하면 구독 5% 할인:\n${l}`, button: (c) => `${c.acc.ko} 배우기` },
  fi: { caption: (l, c) => `Opiskelen ${c.acc.fi} Telegramissa – tule mukaan! ${c.flag}\nLinkilläni saat tilauksesta 5 %:n alennuksen:\n${l}`, button: (c) => `Opiskele ${c.acc.fi}` },
  ka: { caption: (l, c) => `Telegram-ში ${c.acc.ka.endsWith("ი") ? c.acc.ka.slice(0, -1) + " ენას" : c.acc.ka} ვსწავლობ — შემოგვიერთდი! ${c.flag}\nჩემი ბმულით გამოწერაზე 5%-იანი ფასდაკლებაა:\n${l}`, button: () => "სწავლის დაწყება" },
  kk: { caption: (l, c) => `Telegram-да ${c.acc.kk} үйреніп жүрмін — қосыл! ${c.flag}\nМенің сілтемем бойынша жазылымға 5% жеңілдік:\n${l}`, button: () => "Үйренуді бастау" },
  th: { caption: (l, c) => `ฉันเรียน${c.acc.th}ใน Telegram มาเรียนด้วยกัน! ${c.flag}\nลิงก์ของฉันให้ส่วนลดสมาชิก 5%:\n${l}`, button: (c) => `เรียน${c.acc.th}` },
  en: { caption: (l, c) => `I’m learning ${c.acc.en} in Telegram — join me! ${c.flag}\nMy link gives you 5% off a subscription:\n${l}`, button: (c) => `Learn ${c.acc.en}` },
};
export function shareImageUrl(appUrl: string, image: string, lang: Lang): string {
  const base = appUrl.endsWith("/") ? appUrl : appUrl + "/";
  return `${base}share/${image}-${lang === "en" ? "en" : "ru"}.jpg`;
}
async function prepareShare(req: Request, token: string, appUrl: string): Promise<Response> {
  const jwt = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  if (!jwt) return json({ error: "not_authenticated" }, 401);
  let body: any = {};
  try { body = await req.json(); } catch { /* пусто */ }
  const schema = schemaOf(body.lang);
  const db = dbClient(schema);
  const { data: auth, error: authErr } = await db.auth.getUser(jwt);
  if (authErr || !auth?.user) return json({ error: "not_authenticated" }, 401);
  const { data: sd, error } = await db.rpc("ref_share_data", { p_user: auth.user.id });
  if (error || !sd?.code) return json({ error: "db_error" }, 500);
  const lang: Lang = asLang(sd.lang);
  const me = await tgApi(token, "getMe", {});
  const link = `https://t.me/${me?.result?.username}?start=ref_${schema}_${sd.code}`;
  const photo = shareImageUrl(appUrlFor(appUrl, schema), String(sd.image || "promo"), lang);
  const res = await tgApi(token, "savePreparedInlineMessage", {
    user_id: sd.tg_id,
    result: {
      type: "photo", id: `share_${sd.code}`.slice(0, 64), photo_url: photo, thumbnail_url: photo,
      caption: SHARE_TEXT[lang].caption(link, courseOf(schema)),
      reply_markup: { inline_keyboard: [[{ text: SHARE_TEXT[lang].button(courseOf(schema)), url: link }]] },
    },
    allow_user_chats: true, allow_group_chats: true, allow_channel_chats: true,
  });
  if (!res?.ok) return json({ error: "telegram_error", link, photo }, 502);
  return json({ id: res.result.id, link, photo });
}

// ---------------------------------------------------------------- оплата: обновления от Telegram
async function onPreCheckout(token: string, q: any): Promise<void> {
  const { schema, payload } = splitPayload(q.invoice_payload);
  const db = dbClient(schema);
  const lang = langOf(q.from?.language_code);
  const { data, error } = await db.rpc("stars_check_plan", {
    p_payload: payload, p_tg_id: q.from?.id, p_amount: q.total_amount,
  });
  const ok = !error && q.currency === "XTR" && data?.ok === true;
  if (!ok) console.error("pre_checkout rejected", error, JSON.stringify(data));
  const reason = lang === "hy" ? "Սակագինը փոխվել է։ Վերաբացեք հավելվածը և կրկին փորձեք։"
    : lang === "uz" ? "Tarif oʻzgardi. Ilovani qayta oching va yana urinib koʻring."
    : lang === "en" ? "The plan has changed. Reopen the app and try again."
    : "Тариф изменился. Откройте приложение заново и повторите оплату.";
  await tgCall(token, "answerPreCheckoutQuery", ok
    ? { pre_checkout_query_id: q.id, ok: true }
    : { pre_checkout_query_id: q.id, ok: false, error_message: reason });
}

async function onPaid(token: string, msg: any): Promise<void> {
  const sp = msg.successful_payment;
  const { schema, payload } = splitPayload(sp.invoice_payload);
  const db = dbClient(schema);
  const lang = langOf(msg.from?.language_code);
  const t = TEXT[lang];
  const { data, error } = await db.rpc("stars_grant_payment", {
    p_payload: payload, p_tg_id: msg.from?.id, p_amount: sp.total_amount, p_charge_id: sp.telegram_payment_charge_id,
  });
  if (error || !data?.ok) {
    console.error("stars_grant_payment failed", error, JSON.stringify(data), sp.telegram_payment_charge_id);
    await tgCall(token, "sendMessage", { chat_id: msg.chat.id, text: t.payFailed });
    await notifyAdmins(db, token, `⚠️ [${schema}] Оплата ${sp.total_amount} ⭐ не зачислена автоматически.\nПользователь: ${msg.from?.id}\nID: ${sp.telegram_payment_charge_id}`);
    return;
  }
  if (data.duplicate) return;
  const codes: string[] = Array.isArray(data.codes) ? data.codes : [];
  const allLangs = await planIsAllLangs(db, Number(payload.split(":")[1]));
  await tgCall(token, "sendMessage", { chat_id: msg.chat.id, text: t.paid(data.tier, formatDate(data.ends_at, lang, courseOf(schema).tz))
    + (allLangs ? `\n${ALL_NOTE[lang]}` : "")
    + (codes.length ? `\n\n${GROUP_CODES[lang]}\n${codes.join("\n")}` : "") });
  // автору реферальной ссылки — сообщение о купоне
  if (data.referrer?.tg_id) {
    const rl: Lang = asLang(data.referrer.lang);
    await tgCall(token, "sendMessage", { chat_id: data.referrer.tg_id, text: REF_TEXT[rl].earned(Number(data.referrer.coupons) || 1) });
  }
  await notifyAdmins(db, token, await adminCard(db, sp.telegram_payment_charge_id, `💫 <b>Новая оплата</b> [${schema}]`, true), true);
}

// Возврат прошёл не через /refund (например, через поддержку Telegram) — всё равно отменяем подписку
async function onRefunded(token: string, msg: any): Promise<void> {
  const rp = msg.refunded_payment;
  const schema = rp.invoice_payload ? splitPayload(rp.invoice_payload).schema
    : (await findPayment(rp.telegram_payment_charge_id))?.schema ?? DEFAULT_LANG;
  const db = dbClient(schema);
  const { data, error } = await db.rpc("stars_refund_payment", { p_charge_id: rp.telegram_payment_charge_id, p_forced: true });
  if (error || !data?.ok) {
    console.error("stars_refund_payment failed", error, JSON.stringify(data), rp.telegram_payment_charge_id);
    await notifyAdmins(db, token, `⚠️ [${schema}] Возврат ${rp.total_amount} ⭐ не найден в базе.\nПользователь: ${msg.from?.id}\nID: ${rp.telegram_payment_charge_id}`);
    return;
  }
  if (data.duplicate) return;   // возврат уже обработан командой /refund
  // групповая подписка: всем, у кого она отключилась, — предложение личного тарифа
  const appUrl = Deno.env.get("APP_URL");
  for (const o of data.offers ?? []) {
    const ol: Lang = asLang(o.lang);
    await tgCall(token, "sendMessage", {
      chat_id: o.tg_id, text: GROUP_ENDED[ol](TEXT[ol].tierName(o.tier), Number(o.months), Number(o.stars)),
      ...(appUrl ? { reply_markup: { inline_keyboard: [[{ text: TEXT[ol].open, web_app: { url: appUrlFor(appUrl, schema) } }]] } } : {}),
    }).catch(() => {});
  }
  await notifyAdmins(db, token, await adminCard(db, rp.telegram_payment_charge_id, `↩️ <b>Возврат ${rp.total_amount} ⭐</b> [${schema}] (не через /refund) — подписка по платежу отменена` + (Number(data.seats) > 1 ? `\nГрупповая: доступ снят у ${(data.offers ?? []).length} чел., коды отключены, им предложен личный тариф.` : ""), false), true);
}

// Платёж по ID — во всех языках (для /refund и возвратов без payload)
async function findPayment(chargeId: string): Promise<{ schema: string; pay: any } | null> {
  for (const schema of await knownLangs()) {
    const { data } = await dbClient(schema).from("payments").select("stars,status,user_id,plan_id").eq("charge_id", chargeId).maybeSingle();
    if (data) return { schema, pay: data };
  }
  return null;
}

async function notifyAdmins(db: any, token: string, text: string, html = false): Promise<void> {
  const { data } = await db.from("admins").select("tg_id");
  for (const a of data ?? []) {
    await tgCall(token, "sendMessage", html ? { chat_id: a.tg_id, text, parse_mode: "HTML" } : { chat_id: a.tg_id, text });
  }
}

// ---------------------------------------------------------------- пометки уровня слов → администраторам
// POST …/telegram-bot/flags, заголовок Authorization: Bearer <токен пользователя>. Собирает все ещё не отправленные
// пометки (от любых пользователей) одним сообщением — повторные вызовы ничего не дублируют.
async function notifyFlags(req: Request, token: string): Promise<Response> {
  const jwt = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  if (!jwt) return json({ error: "not_authenticated" }, 401);
  let body: any = {};
  try { body = await req.json(); } catch { /* пусто */ }
  const schema = schemaOf(body.lang);
  const db = dbClient(schema);
  const { data: auth, error: authErr } = await db.auth.getUser(jwt);
  if (authErr || !auth?.user) return json({ error: "not_authenticated" }, 401);
  const { data, error } = await db.rpc("take_flag_notifications", {});
  if (error) throw error;
  const items = (data ?? []) as any[];
  // пометки форм спряжения/склонения («Нужно исправить»)
  const { data: fdata } = await db.rpc("take_form_notifications", {});
  const forms = (fdata ?? []) as any[];
  if (forms.length) {
    const flines = forms.slice(0, 20).map((f) => {
      const who = `${escapeHtml(f.name ?? "")}${f.username ? ` @${escapeHtml(f.username)}` : ""}`;
      const where = `${f.kind === "conj" ? "спряжение" : "склонение"}${f.item ? `, ${escapeHtml(f.item)}` : ""}${f.person != null ? `, строка ${f.person + 1}` : ""}`;
      return `• <b>${escapeHtml(f.uz)}</b> (${where}): ${escapeHtml(f.comment ?? "")}${f.form ? `\n  <i>${escapeHtml(String(f.form).slice(0, 160))}</i>` : ""} — ${who}`;
    });
    if (forms.length > 20) flines.push(`…и ещё ${forms.length - 20}`);
    await notifyAdmins(db, token, `⚑ <b>Нужно исправить форму</b> [${schema}]\n${flines.join("\n")}\n\nПриложение → Настройки → «Пометки форм».`, true);
  }
  if (!items.length) return json({ ok: true, sent: forms.length });
  const kind = (k: string) => (k === "rare" ? "малоиспользуемое" : "не используется");
  const lines = items.slice(0, 30).map((f) => {
    const who = `${escapeHtml(f.name ?? "")}${f.username ? ` @${escapeHtml(f.username)}` : ""}`;
    const done = f.status === "approved" ? " — <i>применено администратором</i>" : "";
    return `• <b>${escapeHtml(f.uz)}</b> — ${escapeHtml(f.ru)}: ${kind(f.kind)}, ${f.from} → ${f.to} (${who})${done}`;
  });
  if (items.length > 30) lines.push(`…и ещё ${items.length - 30}`);
  await notifyAdmins(db, token,
    `🏷 <b>Пометки уровня слов</b> [${schema}]\n${lines.join("\n")}\n\nРешение: приложение → Настройки → «Пометки слов».`, true);
  return json({ ok: true, sent: items.length });
}

// ---------------------------------------------------------------- сообщение пользователям (администратор)
// POST …/telegram-bot/announce, заголовок Authorization: Bearer <токен администратора>,
// тело {"lang":"uz","target":"this"|"all","banner":true,"chat":true,"text":"…","offset":0}.
// banner — сообщение покажется в приложении при входе (у пользователей этого языка или всех языков);
// chat — текст уходит в чат с ботом всем, кто не заблокировал бота (один раз на человека, даже если он учит
// несколько языков). Рассылка идёт частями (~120 с на вызов): ответ {done:false, next_offset} — приложение
// вызывает снова с этим offset; баннер записывается только при первом вызове (offset 0).
type Recipient = { tg_id: number; schema: string; ui_lang: unknown };
async function recipientsOf(schemas: string[]): Promise<Recipient[]> {
  const seen = new Set<number>();
  const out: Recipient[] = [];
  for (const schema of schemas) {
    const db = dbClient(schema);
    for (let from = 0; ; from += 1000) {
      const { data, error } = await db.from("profiles").select("tg_id, ui_lang")
        .eq("bot_blocked", false).not("tg_id", "is", null).order("tg_id").range(from, from + 999);
      if (error) throw error;
      for (const r of (data ?? []) as any[]) {
        const id = Number(r.tg_id);
        if (!Number.isFinite(id) || seen.has(id)) continue;
        seen.add(id);
        out.push({ tg_id: id, schema, ui_lang: r.ui_lang });
      }
      if (!data || data.length < 1000) break;
    }
  }
  return out;
}

// POST …/telegram-bot/kids-reset, заголовок Authorization: Bearer <токен пользователя>, {"lang": "<код>"}:
// «Забыли код?» в детском режиме — бот присылает взрослому код сброса ПИН-кода (действует 15 минут).
const KIDS_RESET: Record<Lang, (code: string) => string> = {
  ru: (c) => `Код для сброса ПИН-кода детского режима: ${c}\nДействует 15 минут. Если вы его не запрашивали — просто не отвечайте.`,
  hy: (c) => `Մանկական ռեժիմի PIN-կոդի վերականգնման կոդը՝ ${c}\nԳործում է 15 րոպե։ Եթե չեք խնդրել՝ պարզապես անտեսեք։`,
  uz: (c) => `Bolalar rejimi PIN-kodini tiklash kodi: ${c}\n15 daqiqa amal qiladi. Agar soʻramagan boʻlsangiz — eʼtibor bermang.`,
  sv: (c) => `Kod för att återställa barnlägets PIN-kod: ${c}\nGäller i 15 minuter. Om du inte bad om den kan du strunta i det här.`,
  tr: (c) => `Çocuk modu PIN kodunu sıfırlama kodu: ${c}\n15 dakika geçerlidir. Siz istemediyseniz bu mesajı dikkate almayın.`,
  ko: (c) => `어린이 모드 PIN 재설정 코드: ${c}\n15분 동안 유효해요. 요청하지 않았다면 이 메시지를 무시하세요.`,
  fi: (c) => `Lapsitilan PIN-koodin palautuskoodi: ${c}\nVoimassa 15 minuuttia. Jos et pyytänyt sitä, voit jättää tämän viestin huomiotta.`,
  ka: (c) => `საბავშვო რეჟიმის PIN-კოდის აღდგენის კოდი: ${c}\nმოქმედებს 15 წუთი. თუ არ მოგითხოვიათ — უბრალოდ ყურადღება არ მიაქციოთ.`,
  kk: (c) => `Балалар режимінің ПИН-кодын қалпына келтіру коды: ${c}\n15 минут жарамды. Егер сіз сұрамаған болсаңыз — жай ғана жауап бермеңіз.`,
  th: (c) => `รหัสรีเซ็ตรหัส PIN โหมดเด็ก: ${c}\nใช้ได้ 15 นาที ถ้าคุณไม่ได้ขอ ไม่ต้องสนใจข้อความนี้`,
  en: (c) => `Code to reset the kids mode PIN: ${c}\nValid for 15 minutes. If you did not ask for it, just ignore this message.`,
};
async function kidsReset(req: Request, token: string): Promise<Response> {
  const jwt = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  if (!jwt) return json({ error: "not_authenticated" }, 401);
  let body: any = {};
  try { body = await req.json(); } catch { /* пусто */ }
  const db = dbClient(schemaOf(body.lang));
  const { data: auth, error: authErr } = await db.auth.getUser(jwt);
  if (authErr || !auth?.user) return json({ error: "not_authenticated" }, 401);
  const { data: res, error } = await db.rpc("kids_reset_code", { p_user: auth.user.id });
  if (error) { console.error("kids_reset_code", error); return json({ error: "db_error" }, 500); }
  if (!res?.ok) return json({ error: res?.error || "no_pin" }, 400);
  const { data: me } = await db.from("profiles").select("ui_lang").eq("id", auth.user.id).maybeSingle();
  const sent = await tgApi(token, "sendMessage", { chat_id: res.tg_id, text: KIDS_RESET[asLang(me?.ui_lang)](res.code) });
  if (!sent?.ok) return json({ error: "send_failed" }, 502);
  return json({ ok: true });
}

async function announce(req: Request, token: string, appUrl: string): Promise<Response> {
  const started = Date.now();
  const jwt = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  if (!jwt) return json({ error: "not_authenticated" }, 401);
  let body: any = {};
  try { body = await req.json(); } catch { /* пусто */ }
  const schema = schemaOf(body.lang);
  const db = dbClient(schema);
  const { data: auth, error: authErr } = await db.auth.getUser(jwt);
  if (authErr || !auth?.user) return json({ error: "not_authenticated" }, 401);
  const { data: me } = await db.from("profiles").select("tg_id").eq("id", auth.user.id).maybeSingle();
  const { data: adm } = me?.tg_id ? await db.from("admins").select("tg_id").eq("tg_id", me.tg_id).maybeSingle() : { data: null };
  if (!adm) return json({ error: "forbidden" }, 403);

  const text = typeof body.text === "string" ? body.text.trim() : "";
  if (!text || text.length > 2000) return json({ error: "bad_text" }, 400);
  const banner = body.banner === true, chat = body.chat === true;
  if (!banner && !chat) return json({ error: "nothing_to_do" }, 400);
  const known = await knownLangs();
  const all = body.target === "all";
  const schemas = all ? known : [schema];
  const offset = Math.max(0, Math.floor(Number(body.offset) || 0));

  let banners = 0;
  if (banner && offset === 0) {
    const grp = crypto.randomUUID();                     // один ключ рассылки во всех языках — человек увидит её один раз
    for (const s of schemas) {
      const { error } = await dbClient(s).from("announcements").insert({ body: text, scope: all ? "all" : "lang", grp, created_by: me!.tg_id });
      if (error) { console.error("announce insert", s, error); return json({ error: "db_error", lang: s, banners }, 500); }
      banners++;
    }
  }
  if (!chat) return json({ ok: true, done: true, banners, sent: 0, blocked: 0, failed: 0, total: 0 });

  const list = await recipientsOf(schemas);
  let sent = 0, blocked = 0, failed = 0, i = offset;
  for (; i < list.length; i++) {
    if (Date.now() - started > 120_000) break;          // лимит времени функции — продолжение следующим вызовом
    const r = list[i];
    const L = REMIND[asLang(r.ui_lang)];
    const payload = { chat_id: r.tg_id, text, reply_markup: { inline_keyboard: [[{ text: L.open, web_app: { url: appUrlFor(appUrl, r.schema) } }]] } };
    let res = await tgApi(token, "sendMessage", payload);
    if (res?.error_code === 429) {                       // слишком часто — ждём, сколько просит Telegram, и повторяем
      await new Promise((ok) => setTimeout(ok, (Number(res?.parameters?.retry_after) || 3) * 1000));
      res = await tgApi(token, "sendMessage", payload);
    }
    if (res?.ok) sent++;
    else if (res?.error_code === 403) {
      blocked++;
      for (const s of schemas) await dbClient(s).rpc("set_bot_blocked", { p_tg_id: r.tg_id, p_blocked: true });
    } else failed++;
    await new Promise((ok) => setTimeout(ok, 40));     // не больше ~25 сообщений в секунду
  }
  const done = i >= list.length;
  return json({ ok: true, done, next_offset: done ? null : i, banners, sent, blocked, failed, total: list.length });
}

// ---------------------------------------------------------------- напоминания
function plural(n: number, one: string, few: string, many: string): string {
  const a = n % 10, b = n % 100;
  return a === 1 && b !== 11 ? one : a >= 2 && a <= 4 && (b < 12 || b > 14) ? few : many;
}
const REMIND = {
  ru: {
    hi: (name: string) => `Привет${name ? `, ${name}` : ""}! 👋`,
    due: (n: number) => `Сегодня ждут повторения ${n} ${plural(n, "слово", "слова", "слов")}. 10 минут — и они останутся в памяти.`,
    fresh: "Самое время выучить новые слова — сеанс займёт около 10 минут.",
    first: (c: CourseNames) => `Начните первый урок ${c.gen.ru} — это около 10 минут.`,
    rdToday: "Сегодня пятница — день повторения: сначала повторяем изученное, потом откроются новые слова.",
    rdTomorrow: "Завтра пятница — день повторения.",
    off: "Изменить время или отключить напоминания: Настройки в приложении.",
    subEnd: (tier: string, date: string) => `Подписка «${tier}» заканчивается ${date}. Продлить можно в приложении: Настройки → Подписка.`,
    open: "Открыть приложение",
    tiers: { basic: "Базовая", advanced: "Продвинутая" } as Record<string, string>,
  },
  hy: {
    hi: (name: string) => `Բարև${name ? `, ${name}` : ""}։ 👋`,
    due: (n: number) => `Այսօր կրկնության են սպասում ${n} բառ։ 10 րոպե՝ և դրանք կմնան հիշողության մեջ։`,
    fresh: "Նոր բառեր սովորելու ժամանակն է՝ պարապմունքը մոտ 10 րոպե է։",
    first: (c: CourseNames) => `Սկսեք ${c.gen.hy} առաջին դասը՝ մոտ 10 րոպե։`,
    rdToday: "Այսօր ուրբաթ է՝ կրկնության օր. նախ կրկնում ենք սովորածը, հետո կբացվեն նոր բառերը։",
    rdTomorrow: "Վաղը ուրբաթ է՝ կրկնության օր։",
    off: "Փոխել ժամը կամ անջատել հիշեցումները՝ հավելվածի Կարգավորումներում։",
    subEnd: (tier: string, date: string) => `«${tier}» բաժանորդագրությունն ավարտվում է ${date}։ Երկարաձգել՝ հավելվածում, Կարգավորումներ → Բաժանորդագրություն։`,
    open: "Բացել հավելվածը",
    tiers: { basic: "Հիմնական", advanced: "Ընդլայնված" } as Record<string, string>,
  },
  uz: {
    hi: (name: string) => `Salom${name ? `, ${name}` : ""}! 👋`,
    due: (n: number) => `Bugun ${n} ta soʻz takrorlashni kutmoqda. 10 daqiqa — va ular xotirada qoladi.`,
    fresh: "Yangi soʻzlarni oʻrganish vaqti — mashgʻulot taxminan 10 daqiqa.",
    first: (c: CourseNames) => `${c.gen.uz} birinchi darsni boshlang — taxminan 10 daqiqa.`,
    rdToday: "Bugun juma — takrorlash kuni: avval oʻrganilganlarni takrorlaymiz, keyin yangi soʻzlar ochiladi.",
    rdTomorrow: "Ertaga juma — takrorlash kuni.",
    off: "Vaqtni oʻzgartirish yoki eslatmalarni oʻchirish: ilovadagi Sozlamalar.",
    subEnd: (tier: string, date: string) => `«${tier}» obunasi ${date} da tugaydi. Uzaytirish: ilovada Sozlamalar → Obuna.`,
    open: "Ilovani ochish",
    tiers: { basic: "Asosiy", advanced: "Kengaytirilgan" } as Record<string, string>,
  },
  sv: {
    hi: (name: string) => `Hej${name ? `, ${name}` : ""}! 👋`,
    due: (n: number) => `I dag väntar ${n} ord på repetition. 10 minuter – så stannar de i minnet.`,
    fresh: "Dags att lära dig nya ord – ett pass tar ungefär 10 minuter.",
    first: (c: CourseNames) => `Börja din första lektion i ${c.gen.sv} – ungefär 10 minuter.`,
    rdToday: "I dag är det fredag, repetitionsdag: först repeterar vi, sedan låses nya ord upp.",
    rdTomorrow: "I morgon är det fredag, repetitionsdag.",
    off: "Ändra tiden eller stäng av påminnelserna: Inställningar i appen.",
    subEnd: (tier: string, date: string) => `Prenumerationen ${tier} slutar ${date}. Du kan förlänga den i appen: Inställningar → Prenumeration.`,
    open: "Öppna appen",
    tiers: { basic: "Bas", advanced: "Avancerad" } as Record<string, string>,
  },
  tr: {
    hi: (name: string) => `Merhaba${name ? ` ${name}` : ""}! 👋`,
    due: (n: number) => `Bugün ${n} kelime tekrar bekliyor. 10 dakika — ve hafızanızda kalırlar.`,
    fresh: "Yeni kelimeler öğrenme zamanı — bir çalışma yaklaşık 10 dakika sürer.",
    first: (c: CourseNames) => `İlk ${c.gen.tr} dersinize başlayın — yaklaşık 10 dakika.`,
    rdToday: "Bugün cuma, tekrar günü: önce öğrendiklerimizi tekrar ediyoruz, sonra yeni kelimeler açılacak.",
    rdTomorrow: "Yarın cuma, tekrar günü.",
    off: "Saati değiştirmek ya da hatırlatmaları kapatmak için: uygulamadaki Ayarlar.",
    subEnd: (tier: string, date: string) => `“${tier}” aboneliğiniz ${date} tarihinde bitiyor. Uygulamadan uzatabilirsiniz: Ayarlar → Abonelik.`,
    open: "Uygulamayı aç",
    tiers: { basic: "Temel", advanced: "Gelişmiş" } as Record<string, string>,
  },
  ko: {
    hi: (name: string) => `안녕하세요${name ? `, ${name}님` : ""}! 👋`,
    due: (n: number) => `오늘 복습할 단어가 ${n}개 있어요. 10분이면 기억에 오래 남아요.`,
    fresh: "새 단어를 배울 시간이에요. 한 번 학습은 약 10분이에요.",
    first: (c: CourseNames) => `첫 ${c.gen.ko} 수업을 시작해 보세요 — 약 10분이에요.`,
    rdToday: "오늘은 금요일, 복습의 날이에요. 먼저 복습하고 그다음 새 단어가 열려요.",
    rdTomorrow: "내일은 금요일, 복습의 날이에요.",
    off: "알림 시간을 바꾸거나 끄려면: 앱의 설정.",
    subEnd: (tier: string, date: string) => `「${tier}」 구독이 ${date}에 끝나요. 앱에서 연장할 수 있어요: 설정 → 구독.`,
    open: "앱 열기",
    tiers: { basic: "베이직", advanced: "어드밴스드" } as Record<string, string>,
  },  fi: {
    hi: (name: string) => `Hei${name ? `, ${name}` : ""}! 👋`,
    due: (n: number) => `Tänään ${n} sanaa odottaa kertausta. 10 minuuttia – ja ne pysyvät muistissa.`,
    fresh: "On aika opiskella uusia sanoja – yksi harjoituskerta kestää noin 10 minuuttia.",
    first: (c: CourseNames) => `Aloita ensimmäinen ${c.gen.fi} oppituntisi – noin 10 minuuttia.`,
    rdToday: "Tänään on perjantai, kertauspäivä: ensin kerrataan, sitten uudet sanat avautuvat.",
    rdTomorrow: "Huomenna on perjantai, kertauspäivä.",
    off: "Muuta aikaa tai poista muistutukset käytöstä: sovelluksen Asetukset.",
    subEnd: (tier: string, date: string) => `Tilauksesi ${tier} päättyy ${date}. Voit jatkaa sitä sovelluksessa: Asetukset → Tilaus.`,
    open: "Avaa sovellus",
    tiers: { basic: "Perus", advanced: "Laaja" } as Record<string, string>,
  },
  ka: {
    hi: (name: string) => `გამარჯობა${name ? `, ${name}` : ""}! 👋`,
    due: (n: number) => `დღეს გასამეორებლად ${n} სიტყვა გელოდებათ. 10 წუთი — და ისინი მეხსიერებაში დარჩება.`,
    fresh: "ახალი სიტყვების სწავლის დროა — ერთი მეცადინეობა დაახლოებით 10 წუთს გრძელდება.",
    first: (c: CourseNames) => `დაიწყეთ ${c.gen.ka} პირველი გაკვეთილი — დაახლოებით 10 წუთი.`,
    rdToday: "დღეს პარასკევია, გამეორების დღე: ჯერ ვიმეორებთ, მერე ახალი სიტყვები გაიხსნება.",
    rdTomorrow: "ხვალ პარასკევია, გამეორების დღე.",
    off: "დროის შეცვლა ან შეხსენებების გამორთვა: აპლიკაციის პარამეტრები.",
    subEnd: (tier: string, date: string) => `გამოწერა „${tier}“ მთავრდება ${date}. მისი გაგრძელება აპლიკაციაში შეიძლება: პარამეტრები → გამოწერა.`,
    open: "აპლიკაციის გახსნა",
    tiers: { basic: "საბაზისო", advanced: "გაფართოებული" } as Record<string, string>,
  },
  kk: {
    hi: (name: string) => `Сәлем${name ? `, ${name}` : ""}! 👋`,
    due: (n: number) => `Бүгін ${n} сөз қайталауды күтіп тұр. 10 минут — және олар есіңізде қалады.`,
    fresh: "Жаңа сөздер үйренетін кез келді — сабақ шамамен 10 минут алады.",
    first: (c: CourseNames) => `${c.gen.kk[0].toUpperCase() + c.gen.kk.slice(1)} алғашқы сабағын бастаңыз — шамамен 10 минут.`,
    rdToday: "Бүгін жұма — қайталау күні: алдымен үйренгенді қайталаймыз, сосын жаңа сөздер ашылады.",
    rdTomorrow: "Ертең жұма — қайталау күні.",
    off: "Уақытты өзгерту не еске салуды өшіру: қосымшадағы Баптаулар.",
    subEnd: (tier: string, date: string) => `«${tier}» жазылымы ${date} аяқталады. Қосымшада ұзартуға болады: Баптаулар → Жазылым.`,
    open: "Қосымшаны ашу",
    tiers: { basic: "Базалық", advanced: "Кеңейтілген" } as Record<string, string>,
  },
  th: {
    hi: (name: string) => `สวัสดี${name ? ` ${name}` : ""}! 👋`,
    due: (n: number) => `วันนี้มีคำรอทบทวน ${n} คำ แค่ 10 นาทีก็จำได้แน่น`,
    fresh: "ได้เวลาเรียนคำใหม่แล้ว บทเรียนหนึ่งใช้เวลาราว 10 นาที",
    first: (c: CourseNames) => `เริ่มบทเรียนแรกของ${c.gen.th} ใช้เวลาราว 10 นาที`,
    rdToday: "วันนี้วันศุกร์ วันทบทวน: ทบทวนก่อน แล้วคำใหม่จะเปิด",
    rdTomorrow: "พรุ่งนี้วันศุกร์ วันทบทวน",
    off: "เปลี่ยนเวลาหรือปิดการเตือน: ตั้งค่าในแอป",
    subEnd: (tier: string, date: string) => `แพ็กเกจ${tier}จะหมดวันที่ ${date} ต่ออายุได้ในแอป: ตั้งค่า → สมาชิก`,
    open: "เปิดแอป",
    tiers: { basic: "พื้นฐาน", advanced: "ขั้นสูง" } as Record<string, string>,
  },

  en: {
    hi: (name: string) => `Hi${name ? `, ${name}` : ""}! 👋`,
    due: (n: number) => `${n} ${n === 1 ? "word is" : "words are"} waiting for review today. 10 minutes — and they stay in your memory.`,
    fresh: "Time to learn some new words — a session takes about 10 minutes.",
    first: (c: CourseNames) => `Start your first ${c.gen.en} lesson — about 10 minutes.`,
    rdToday: "Today is Friday, review day: first we review, then new words unlock.",
    rdTomorrow: "Tomorrow is Friday, review day.",
    off: "Change the time or turn reminders off: Settings in the app.",
    subEnd: (tier: string, date: string) => `Your ${tier} plan ends on ${date}. You can renew it in the app: Settings → Subscription.`,
    open: "Open the app",
    tiers: { basic: "Basic", advanced: "Advanced" } as Record<string, string>,
  },
};

async function runReminders(req: Request, token: string, appUrl: string): Promise<Response> {
  const cronToken = req.headers.get("X-Cron-Token") || "";
  if (!cronToken) return json({ error: "forbidden" }, 403);
  let body: any = {};
  try { body = await req.json(); } catch { /* пусто */ }
  const schema = schemaOf(body.lang);
  const db = dbClient(schema);
  const langUrl = appUrlFor(appUrl, schema);
  const { data, error } = await db.rpc("reminders_take", { p_token: cronToken });
  if (error) throw error;
  if (!data?.ok) return json({ error: data?.error ?? "forbidden" }, 403);
  let sent = 0, blocked = 0;
  for (const r of (data.items ?? []) as any[]) {
    const L = REMIND[asLang(r.lang)];
    let text: string;
    if (typeof r.text === "string" && r.text) {
      text = r.text;                                  // готовый текст из базы (недельное сообщение)
    } else if (r.kind === "sub_end") {
      const date = new Date(r.ends_at).toLocaleDateString(r.lang === "en" ? "en-GB" : "ru-RU");
      text = L.subEnd(L.tiers[r.tier] ?? r.tier, date);
    } else {
      const lines = [L.hi(r.name ?? "")];
      if (r.review_day_today) lines.push(L.rdToday);
      lines.push(r.due > 0 ? L.due(r.due) : r.started > 0 ? L.fresh : L.first(courseOf(schema)));
      if (r.review_day_tomorrow) lines.push(L.rdTomorrow);
      lines.push("", L.off);
      text = lines.join("\n");
    }
    const res = await tgApi(token, "sendMessage", {
      chat_id: r.tg_id, text, reply_markup: { inline_keyboard: [[{ text: L.open, web_app: { url: langUrl } }]] },
    });
    if (res?.ok) sent++;
    else if (res?.error_code === 403) {           // пользователь заблокировал бота
      blocked++;
      await db.rpc("set_bot_blocked", { p_tg_id: r.tg_id, p_blocked: true });
    }
    await new Promise((ok) => setTimeout(ok, 40));   // не больше ~25 сообщений в секунду
  }
  return json({ ok: true, lang: schema, sent, blocked });
}

const TIER_RU: Record<string, string> = { free: "Бесплатная", basic: "Базовая", advanced: "Продвинутая" };

// Карточка платежа для администратора (HTML): кто, что, до какой даты; ID и команда возврата копируются нажатием
async function adminCard(db: any, chargeId: string, title: string, withRefund: boolean): Promise<string> {
  const id = escapeHtml(chargeId);
  const { data: info } = await db.rpc("admin_payment_info", { p_charge_id: chargeId });
  const lines = [title];
  if (info) {
    const who = [info.name, info.username ? `@${info.username}` : ""].filter(Boolean).join(" ") || "—";
    lines.push(`${escapeHtml(who)} · <a href="tg://user?id=${info.tg_id}">профиль</a>`);
    lines.push(`${TIER_RU[info.tier] ?? info.tier}, ${info.months} мес., ${info.stars} ⭐`);
    lines.push(info.tier_ends_at
      ? `Подписка «${TIER_RU[info.tier]}» действует до ${formatDate(info.tier_ends_at, "ru")}`
      : `Подписки «${TIER_RU[info.tier]}» сейчас нет`);
    lines.push(`Текущий уровень: ${TIER_RU[info.current_tier] ?? info.current_tier}`);
  }
  lines.push(`ID: <code>${id}</code>`);
  if (withRefund) lines.push(`Возврат: <code>/refund ${id}</code>`);
  return lines.join("\n");
}

export const GRANT_USAGE = "Формат: /grant ID|@username basic|advanced месяцев\nНапример: /grant 123456789 advanced 1\nСвой ID пользователь узнаёт командой /id.";

export function parseGrant(text: string): { tgId: number | null; username: string | null; tier: string; months: number } | null {
  const [, who, tier, m] = text.trim().split(/\s+/);
  if (!who || !tier || !m) return null;
  const months = Number(m);
  if (!["basic", "advanced"].includes(tier.toLowerCase()) || ![1, 3, 6, 12].includes(months)) return null;
  if (/^\d{3,15}$/.test(who)) return { tgId: Number(who), username: null, tier: tier.toLowerCase(), months };
  const u = who.replace(/^@/, "");
  if (!/^[A-Za-z0-9_]{4,32}$/.test(u)) return null;
  return { tgId: null, username: u, tier: tier.toLowerCase(), months };
}

function parseGencode(text: string):
  | { tier: "basic" | "advanced"; months: number; count: number; uses: number }
  | null {
  const parts = text.trim().split(/\s+/);
  if (parts.length < 4 || parts.length > 5) return null;
  const [, tier, monthsS, countS, usesS] = parts;
  const months = Number(monthsS), count = Number(countS), uses = usesS ? Number(usesS) : 1;
  if (tier !== "basic" && tier !== "advanced") return null;
  if (![1, 3, 6, 12].includes(months)) return null;
  if (!Number.isInteger(count) || count < 1 || count > 50) return null;
  if (!Number.isInteger(uses) || uses < 1 || uses > 1000) return null;
  return { tier, months, count, uses };
}

async function handler(req: Request): Promise<Response> {
  const ok = () => new Response("ok");
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return ok();

  const token = Deno.env.get("TELEGRAM_BOT_TOKEN");
  const secret = Deno.env.get("TELEGRAM_WEBHOOK_SECRET");
  const appUrl = Deno.env.get("APP_URL");
  if (!token || !secret || !appUrl) {
    console.error("telegram-bot: secrets are not configured");
    return ok();
  }
  if (new URL(req.url).pathname.endsWith("/cron")) {
    try {
      return await runReminders(req, token, appUrl);
    } catch (e) {
      console.error("cron error", e);
      return json({ error: "server_error" }, 500);
    }
  }
  if (new URL(req.url).pathname.endsWith("/flags")) {
    try {
      return await notifyFlags(req, token);
    } catch (e) {
      console.error("flags error", e);
      return json({ error: "server_error" }, 500);
    }
  }
  if (new URL(req.url).pathname.endsWith("/kids-reset")) {
    try { return await kidsReset(req, token); } catch (e) { console.error("kids-reset error", e); return json({ error: "server_error" }, 500); }
  }
  if (new URL(req.url).pathname.endsWith("/announce")) {
    try { return await announce(req, token, appUrl); } catch (e) { console.error("announce error", e); return json({ error: "server_error" }, 500); }
  }
  if (new URL(req.url).pathname.endsWith("/share")) {
    try { return await prepareShare(req, token, appUrl); } catch (e) { console.error("share error", e); return json({ error: "server_error" }, 500); }
  }
  if (new URL(req.url).pathname.endsWith("/invoice")) {
    try {
      return await createInvoice(req, token);
    } catch (e) {
      console.error("invoice error", e);
      return json({ error: "server_error" }, 500);
    }
  }
  if (req.headers.get("X-Telegram-Bot-Api-Secret-Token") !== secret) {
    return new Response("forbidden", { status: 403 });
  }

  let update: any;
  try {
    update = await req.json();
  } catch {
    return ok();
  }
  try {
    if (update?.pre_checkout_query) {
      await onPreCheckout(token, update.pre_checkout_query);
      return ok();
    }
    if (update?.message?.successful_payment) {
      await onPaid(token, update.message);
      return ok();
    }
    if (update?.message?.refunded_payment) {
      await onRefunded(token, update.message);
      return ok();
    }
  } catch (e) {
    console.error("payment update error", e);
    return ok();
  }
  const msg = update?.message;
  const text: string = msg?.text ?? "";
  if (!msg || !text.startsWith("/") || msg.chat?.type !== "private") return ok();

  const from = msg.from ?? {};
  const lang = langOf(from.language_code);
  const t = TEXT[lang];
  const chatId = msg.chat.id;
  const command = text.split(/\s+/)[0].split("@")[0].toLowerCase();

  const known = await knownLangs();
  // команды администратора: язык — первым словом после команды (/grant uz …), иначе язык по умолчанию
  const adminCmd = ["/grant", "/gencode", "/alphacode"].includes(command);
  const target = adminCmd ? takeLang(text, known) : { schema: DEFAULT_LANG, text };
  const cmdText = target.text;
  const db = dbClient(target.schema);
  // администратор — тот, кто есть в таблице admins хотя бы одного языка
  const isAdmin = async () => {
    for (const schema of known) {
      const { data } = await dbClient(schema).from("admins").select("tg_id").eq("tg_id", from.id).maybeSingle();
      if (data) return true;
    }
    return false;
  };

  try {
    if (command === "/start") {
      for (const schema of known) await dbClient(schema).rpc("set_bot_blocked", { p_tg_id: from.id, p_blocked: false });
      // реферальная ссылка: t.me/<бот>?start=ref_<язык>_КОД (старый вид ref_КОД — язык по умолчанию)
      const arg = text.split(/\s+/)[1] || "";
      let refNote = "";
      let openUrl = appUrlFor(appUrl, "");
      const rm = /^ref_(?:([a-z]{2,3})_)?([A-Za-z0-9]{4,12})$/.exec(arg);
      if (rm) {
        const schema = rm[1] && known.includes(rm[1]) ? rm[1] : DEFAULT_LANG;
        const { data: rr } = await dbClient(schema).rpc("ref_remember", { p_tg_id: from.id, p_code: rm[2] });
        if (rr?.ok) refNote = "\n\n" + REF_TEXT[lang].welcome;
        openUrl = appUrlFor(appUrl, schema);
      }
      await tgCall(token, "sendMessage", {
        chat_id: chatId,
        text: t.start(from.first_name || "") + refNote,
        reply_markup: { inline_keyboard: [[{ text: t.open, web_app: { url: openUrl } }]] },
      });
    } else if (command === "/help") {
      await tgCall(token, "sendMessage", { chat_id: chatId, text: t.help + ((await isAdmin()) ? t.adminHelp : "") });
    } else if (command === "/paysupport") {
      const { data } = await dbClient(DEFAULT_LANG).from("admins").select("tg_id").limit(1);
      const adminId = data?.[0]?.tg_id;
      const link = adminId ? `<a href="tg://user?id=${adminId}">${lang === "en" || lang === "uz" ? "administrator" : lang === "hy" ? "ադմինիստրատոր" : "администратор"}</a>` : "—";
      await tgCall(token, "sendMessage", { chat_id: chatId, parse_mode: "HTML", text: escapeHtml(t.paySupport("{ADMIN}")).replace("{ADMIN}", link) });
    } else if (command === "/terms") {
      await tgCall(token, "sendMessage", { chat_id: chatId, text: t.terms });
    } else if (command === "/refund") {
      if (!(await isAdmin())) {
        await tgCall(token, "sendMessage", { chat_id: chatId, text: t.notAdmin });
        return ok();
      }
      const chargeId = text.trim().split(/\s+/)[1];
      if (!chargeId) {
        await tgCall(token, "sendMessage", { chat_id: chatId, text: t.refundUsage });
        return ok();
      }
      const found = await findPayment(chargeId);
      if (!found) {
        await tgCall(token, "sendMessage", { chat_id: chatId, text: t.refundFail("not_found") });
        return ok();
      }
      const pay = found.pay;
      const pdb = dbClient(found.schema);
      const { data: prof } = await pdb.from("profiles").select("tg_id").eq("id", pay.user_id).maybeSingle();
      // групповая подписка возврату не подлежит
      const { data: pplan } = pay.plan_id ? await pdb.from("plans").select("seats").eq("id", pay.plan_id).maybeSingle() : { data: null };
      if (pay.status !== "refunded" && (pplan?.seats ?? 1) > 1) {
        await tgCall(token, "sendMessage", { chat_id: chatId, text: t.refundGroup });
        return ok();
      }
      if (pay.status !== "refunded") {
        const r = await tgApi(token, "refundStarPayment", { user_id: prof?.tg_id, telegram_payment_charge_id: chargeId });
        if (!r.ok) {
          await tgCall(token, "sendMessage", { chat_id: chatId, text: t.refundFail(r.description || "telegram_error") });
          return ok();
        }
      }
      const { data: rr, error: re } = await pdb.rpc("stars_refund_payment", { p_charge_id: chargeId });
      if (re || !rr?.ok) throw re ?? new Error(JSON.stringify(rr));
      await tgCall(token, "sendMessage", {
        chat_id: chatId, parse_mode: "HTML",
        text: await adminCard(pdb, chargeId, `↩️ <b>Возврат выполнен: ${pay.stars} ⭐</b> [${found.schema}] — подписка по этому платежу отменена`, false),
      });
    } else if (command === "/id") {
      await tgCall(token, "sendMessage", { chat_id: chatId, parse_mode: "HTML",
        text: `${lang === "en" ? "Your Telegram ID" : lang === "hy" ? "Ձեր Telegram ID-ն" : lang === "uz" ? "Sizning Telegram ID" : "Ваш Telegram ID"}: <code>${from.id}</code>` });
    } else if (command === "/grant") {
      if (!(await isAdmin())) {
        await tgCall(token, "sendMessage", { chat_id: chatId, text: t.notAdmin });
        return ok();
      }
      const args = parseGrant(cmdText);
      if (!args) {
        await tgCall(token, "sendMessage", { chat_id: chatId, text: GRANT_USAGE });
        return ok();
      }
      let tgId = args.tgId;
      if (!tgId && args.username) {
        const { data: u } = await db.from("profiles").select("tg_id").ilike("username", args.username.replace(/_/g, "\\_")).limit(2);
        if (!u || u.length !== 1) {
          await tgCall(token, "sendMessage", { chat_id: chatId, text: `Пользователь @${args.username} не найден (он должен хотя бы раз открыть приложение). Можно указать Telegram ID — пользователь узнает его командой /id.` });
          return ok();
        }
        tgId = Number(u[0].tg_id);
      }
      const { data: g, error: ge } = await db.rpc("admin_grant", { p_tg_id: tgId, p_tier: args.tier, p_months: args.months, p_admin: from.id });
      if (ge) throw ge;
      if (!g?.ok) {
        const why: Record<string, string> = { no_user: "пользователь не найден — он должен хотя бы раз открыть приложение", bad_args: "неверные параметры", forbidden: "нет прав" };
        await tgCall(token, "sendMessage", { chat_id: chatId, text: `Подписка не выдана: ${why[g?.error] ?? g?.error}.\n\n${GRANT_USAGE}` });
        return ok();
      }
      const tierRu = args.tier === "basic" ? "Базовая" : "Продвинутая";
      const d = (iso: string) => new Date(iso).toLocaleDateString("ru-RU");
      const who = `${escapeHtml(g.name ?? "")}${g.username ? ` (@${escapeHtml(g.username)})` : ""}, ID <code>${tgId}</code>`;
      await tgCall(token, "sendMessage", { chat_id: chatId, parse_mode: "HTML",
        text: `✅ [${target.schema}] Выдана подписка «${tierRu}» на ${args.months} мес.\n${who}\nПериод: ${d(g.starts_at)} — ${d(g.ends_at)}` });
      await tgApi(token, "sendMessage", { chat_id: tgId,
        text: `🎁 Вам выдана подписка «${tierRu}» на ${args.months} мес. — до ${d(g.ends_at)}.\nОткройте приложение, чтобы продолжить.`,
        reply_markup: { inline_keyboard: [[{ text: t.open, web_app: { url: appUrlFor(appUrl, target.schema) } }]] } }).catch(() => {});
    } else if (command === "/alphacode") {
      if (!(await isAdmin())) {
        await tgCall(token, "sendMessage", { chat_id: chatId, text: t.notAdmin });
        return ok();
      }
      const [, countS, monthsS] = cmdText.trim().split(/\s+/);
      const count = Number(countS), months = monthsS ? Number(monthsS) : 1;
      if (!Number.isInteger(count) || count < 1 || count > 50 || ![1, 3, 6, 12].includes(months)) {
        await tgCall(token, "sendMessage", { chat_id: chatId, text: "Формат: /alphacode количество [месяцев]\nНапример: /alphacode 5 1" });
        return ok();
      }
      const { data, error } = await db.rpc("admin_create_alpha_codes", { p_count: count, p_months: months, p_created_by: from.id });
      if (error) throw error;
      const codes = (data as string[]).map((c) => `<code>${escapeHtml(c)}</code>`).join("\n");
      await tgCall(token, "sendMessage", { chat_id: chatId, parse_mode: "HTML",
        text: `🧪 [${target.schema}] Коды альфа-тестера (${count} шт.): «Продвинутая» на ${months} мес. + вся грамматика открыта, все времена спряжения доступны.\nКод вводится в приложении: Настройки → Подписка → «Код подписки».\n\n${codes}` });
    } else if (command === "/gencode") {
      if (!(await isAdmin())) {
        await tgCall(token, "sendMessage", { chat_id: chatId, text: t.notAdmin });
        return ok();
      }
      const args = parseGencode(cmdText);
      if (!args) {
        await tgCall(token, "sendMessage", { chat_id: chatId, text: t.badArgs });
        return ok();
      }
      const { data, error } = await db.rpc("admin_create_codes", {
        p_tier: args.tier,
        p_months: args.months,
        p_count: args.count,
        p_max_uses: args.uses,
        p_note: `bot ${new Date().toISOString().slice(0, 10)}`,
        p_created_by: from.id,
      });
      if (error) throw error;
      const codes = (data as string[]).map((c) => `<code>${escapeHtml(c)}</code>`).join("\n");
      await tgCall(token, "sendMessage", {
        chat_id: chatId,
        parse_mode: "HTML",
        text: `[${target.schema}] ${escapeHtml(t.codes(args.tier, args.months, args.count, args.uses))}\n\n${codes}`,
      });
    }
  } catch (e) {
    console.error("telegram-bot error", e);
    await tgCall(token, "sendMessage", { chat_id: chatId, text: t.error });
  }
  return ok();
}

if (typeof Deno !== "undefined" && typeof Deno.serve === "function") {
  Deno.serve(handler);
}
