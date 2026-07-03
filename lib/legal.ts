import type { Locale } from "./i18n";

/**
 * Privacy Policy + Terms of Service content, per locale. Rendered at
 * /privacy and /terms (public pages). The text mirrors what the product
 * actually does (marketplace mediation, consent-based terms, late-cancel fee,
 * delivery options, AI assistant, notifications) – keep it in sync with
 * FLOWS.md when rules change.
 */

export interface LegalDoc {
  title: string;
  updated: string;
  intro: string;
  sections: { heading: string; paragraphs: string[] }[];
}

const UPDATED = "12.06.2026";

// ---------------------------------------------------------------- Privacy

export const PRIVACY: Record<Locale, LegalDoc> = {
  az: {
    title: "Məxfilik Siyasəti",
    updated: `Son yenilənmə: ${UPDATED}`,
    intro:
      "Fermachi (\"biz\") fermerləri texnika, xidmət və ləvazimat təchizatçıları ilə birləşdirən marketpleysdir. Bu siyasət hansı məlumatları topladığımızı, onlardan necə istifadə etdiyimizi və hüquqlarınızı izah edir.",
    sections: [
      {
        heading: "1. Topladığımız məlumatlar",
        paragraphs: [
          "Hesab məlumatları: ad, e-poçt, telefon, region/ölkə, seçdiyiniz dil və profil şəkli.",
          "Təsərrüfat məlumatları: təsərrüfatın adı, yeri (koordinatlar və ya xəritədə çəkilmiş sərhəd), sahəsi, əsas məhsul və qeydlər.",
          "Bazar fəaliyyəti: elanlar, sifarişlər, qiymət razılaşmaları, ləğvetmələr, rəylər və qarşı tərəflə yazışmalarınız.",
          "Ödəniş qeydləri: məbləğ, üsul (nağd, kart və s.) və status. Kart məlumatlarını saxlamırıq.",
          "Cihaz məlumatları: bildirişlər üçün cihaz tokeni və tətbiq dili.",
        ],
      },
      {
        heading: "2. Məlumatlardan necə istifadə edirik",
        paragraphs: [
          "Sifarişlərin yaradılması, qiymət/vaxt razılaşmaları və icrası üçün; yaxınlıqdakı sorğuların uyğun təchizatçılara göstərilməsi üçün (məsafə hesablamaları); bildirişlərin (tətbiqdaxili və push) göndərilməsi üçün; dəstək və təhlükəsizlik məqsədilə.",
          "FermachiAI köməkçisindən istifadə etdikdə, suallarınız və təsərrüfat məlumatlarınız cavab yaratmaq üçün süni intellekt xidməti təminatçısına ötürülür. Bu məlumatlar yalnız cavabın hazırlanması üçün istifadə olunur.",
        ],
      },
      {
        heading: "3. Məlumatların paylaşılması",
        paragraphs: [
          "Qarşı tərəf: sifariş zamanı adınız, reytinqiniz, telefonunuz və işin yeri (təsərrüfat) qarşı tərəfə görünür – bu, xidmətin işləməsi üçün zəruridir.",
          "Xidmət təminatçıları: hostinq, push bildiriş xidməti (Expo) və AI təminatçısı. Onlar məlumatları yalnız bizim adımızdan emal edir.",
          "Məlumatlarınızı reklam məqsədilə üçüncü tərəflərə satmırıq.",
        ],
      },
      {
        heading: "4. Saxlama müddəti",
        paragraphs: [
          "Hesabınız aktiv olduğu müddətdə məlumatlar saxlanılır. Hesab silindikdə şəxsi məlumatlar silinir və ya anonimləşdirilir; qanunla tələb olunan maliyyə qeydləri istisna təşkil edə bilər.",
        ],
      },
      {
        heading: "5. Hüquqlarınız",
        paragraphs: [
          "Profilinizdən məlumatlarınıza baxa və düzəldə bilərsiniz. Hesabınızın silinməsini və ya məlumatlarınızın surətini istəmək üçün bizə müraciət edin: privacy@fermachi.com.",
        ],
      },
      {
        heading: "6. Təhlükəsizlik",
        paragraphs: [
          "Məlumatlar şifrələnmiş bağlantı (HTTPS/WSS) ilə ötürülür, giriş tokenlərlə qorunur. Heç bir sistem 100% təhlükəsiz deyil; şübhəli fəaliyyət barədə bizə bildirin.",
        ],
      },
      {
        heading: "7. Uşaqlar",
        paragraphs: ["Xidmət 18 yaşdan aşağı şəxslər üçün nəzərdə tutulmayıb."],
      },
      {
        heading: "8. Dəyişikliklər və əlaqə",
        paragraphs: [
          "Siyasətdə əhəmiyyətli dəyişiklik olduqda sizi tətbiq vasitəsilə məlumatlandıracağıq. Suallar üçün: privacy@fermachi.com.",
        ],
      },
    ],
  },
  en: {
    title: "Privacy Policy",
    updated: `Last updated: ${UPDATED}`,
    intro:
      "Fermachi (\"we\") is a marketplace connecting farmers with equipment, service and supply providers. This policy explains what data we collect, how we use it, and your rights.",
    sections: [
      {
        heading: "1. Data we collect",
        paragraphs: [
          "Account data: name, email, phone, region/country, chosen language, and profile photo.",
          "Farm data: farm name, location (coordinates or a boundary drawn on the map), area, primary crop, and notes.",
          "Marketplace activity: listings, bookings, price agreements, cancellations, reviews, and your messages with counterparties.",
          "Payment records: amount, method (cash, card, etc.) and status. We do not store card numbers.",
          "Device data: a device token for notifications and your app language.",
        ],
      },
      {
        heading: "2. How we use it",
        paragraphs: [
          "To create and run bookings, price/time agreements and fulfilment; to show nearby requests to relevant providers (distance calculations); to deliver in-app and push notifications; for support and safety.",
          "When you use the FermachiAI assistant, your questions and farm details are sent to an AI service provider to generate the answer. They are used only to produce the response.",
        ],
      },
      {
        heading: "3. Sharing",
        paragraphs: [
          "Counterparties: during a booking your name, rating, phone and the job location (farm) are visible to the other side – this is necessary for the service to work.",
          "Service providers: hosting, the push-notification service (Expo) and the AI provider. They process data only on our behalf.",
          "We do not sell your data to third parties for advertising.",
        ],
      },
      {
        heading: "4. Retention",
        paragraphs: [
          "We keep data while your account is active. On deletion, personal data is removed or anonymised; financial records required by law may be retained.",
        ],
      },
      {
        heading: "5. Your rights",
        paragraphs: [
          "You can view and correct your data in your profile. To request deletion or a copy of your data, contact privacy@fermachi.com.",
        ],
      },
      {
        heading: "6. Security",
        paragraphs: [
          "Data travels over encrypted connections (HTTPS/WSS) and access is token-protected. No system is 100% secure; report suspicious activity to us.",
        ],
      },
      { heading: "7. Children", paragraphs: ["The service is not intended for persons under 18."] },
      {
        heading: "8. Changes & contact",
        paragraphs: [
          "We will notify you in the app about material changes to this policy. Questions: privacy@fermachi.com.",
        ],
      },
    ],
  },
  ru: {
    title: "Политика конфиденциальности",
    updated: `Последнее обновление: ${UPDATED}`,
    intro:
      "Fermachi («мы») – маркетплейс, соединяющий фермеров с поставщиками техники, услуг и товаров. Эта политика объясняет, какие данные мы собираем, как используем их и какие у вас права.",
    sections: [
      {
        heading: "1. Какие данные мы собираем",
        paragraphs: [
          "Данные аккаунта: имя, e-mail, телефон, регион/страна, выбранный язык и фото профиля.",
          "Данные хозяйства: название, расположение (координаты или граница на карте), площадь, основная культура и заметки.",
          "Активность на платформе: объявления, заказы, согласования цены, отмены, отзывы и переписка с контрагентами.",
          "Платёжные записи: сумма, способ (наличные, карта и т.д.) и статус. Номера карт мы не храним.",
          "Данные устройства: токен устройства для уведомлений и язык приложения.",
        ],
      },
      {
        heading: "2. Как мы используем данные",
        paragraphs: [
          "Для создания и выполнения заказов, согласования цены/времени; показа заявок ближайшим поставщикам (расчёт расстояний); доставки уведомлений (в приложении и push); поддержки и безопасности.",
          "При использовании ассистента FermachiAI ваши вопросы и данные хозяйства передаются поставщику ИИ-сервиса для формирования ответа и используются только для этого.",
        ],
      },
      {
        heading: "3. Передача данных",
        paragraphs: [
          "Контрагент: при заказе ваша имя, рейтинг, телефон и место работы (хозяйство) видны другой стороне – это необходимо для работы сервиса.",
          "Поставщики услуг: хостинг, сервис push-уведомлений (Expo) и поставщик ИИ. Они обрабатывают данные только по нашему поручению.",
          "Мы не продаём ваши данные третьим лицам для рекламы.",
        ],
      },
      {
        heading: "4. Сроки хранения",
        paragraphs: [
          "Данные хранятся, пока активен ваш аккаунт. При удалении персональные данные удаляются или анонимизируются; финансовые записи, требуемые законом, могут сохраняться.",
        ],
      },
      {
        heading: "5. Ваши права",
        paragraphs: [
          "Вы можете просматривать и исправлять данные в профиле. Для удаления аккаунта или получения копии данных напишите: privacy@fermachi.com.",
        ],
      },
      {
        heading: "6. Безопасность",
        paragraphs: [
          "Данные передаются по защищённым соединениям (HTTPS/WSS), доступ защищён токенами. Ни одна система не безопасна на 100% – сообщайте нам о подозрительной активности.",
        ],
      },
      { heading: "7. Дети", paragraphs: ["Сервис не предназначен для лиц младше 18 лет."] },
      {
        heading: "8. Изменения и контакты",
        paragraphs: [
          "О существенных изменениях политики мы сообщим в приложении. Вопросы: privacy@fermachi.com.",
        ],
      },
    ],
  },
};

// ---------------------------------------------------------------- Terms

export const TERMS: Record<Locale, LegalDoc> = {
  az: {
    title: "İstifadə Şərtləri",
    updated: `Son yenilənmə: ${UPDATED}`,
    intro:
      "Bu şərtlər Fermachi platformasından (veb və mobil tətbiq) istifadəni tənzimləyir. Qeydiyyatdan keçməklə bu şərtlərlə razılaşırsınız.",
    sections: [
      {
        heading: "1. Xidmətin mahiyyəti",
        paragraphs: [
          "Fermachi vasitəçi platformadır: fermerlərlə texnika, xidmət və ləvazimat təchizatçılarını birləşdirir. İş və ya satış müqaviləsi birbaşa istifadəçilər arasında bağlanır – Fermachi bu müqavilənin tərəfi deyil.",
        ],
      },
      {
        heading: "2. Hesab",
        paragraphs: [
          "Düzgün məlumat verməli və hesabınızın təhlükəsizliyini qorumalısınız. Bir hesabla həm alıcı, həm satıcı kimi fəaliyyət göstərə bilərsiniz. 18 yaşdan yuxarı olmalısınız.",
        ],
      },
      {
        heading: "3. Sifarişlər və qiymət razılaşması",
        paragraphs: [
          "Qiymət (və dəyişdirilərsə, vaxt və çatdırılma haqqı) iş başlamazdan ƏVVƏL hər iki tərəfin razılığı ilə təsdiqlənir. Razılaşdırılmış məbləğ yekun fakturadır – sonradan birtərəfli dəyişdirilə bilməz.",
          "İş yalnız planlaşdırılan vaxta yaxın (ən tezi 2 saat əvvəl) başlana bilər. Vaxtında qəbul edilməyən sorğular qüvvədən düşür.",
        ],
      },
      {
        heading: "4. Ləğvetmə qaydaları",
        paragraphs: [
          "Sorğu qəbul edilməyibsə – istənilən vaxt pulsuz ləğv. Qəbul edildikdən sonra işin başlanmasına 6 saatdan çox qalıbsa – pulsuz.",
          "6 saatdan az qalmış ləğvetmədə razılaşdırılmış qiymətin 15%-i həcmində ləğvetmə haqqı tutulur. İş başladıqdan sonra ləğvetmə mümkün deyil.",
          "Təchizatçı iş başlamazdan əvvəl sifarişdən imtina edə bilər; açıq sorğu bu halda digər təchizatçılara yenidən açılır.",
        ],
      },
      {
        heading: "5. Çatdırılma (mallar)",
        paragraphs: [
          "Alıcı malı özü götürə bilər (pulsuz) və ya satıcının çatdırmasını seçə bilər – bu halda çatdırılma haqqı satıcı tərəfindən təklif olunur və alıcının razılığı ilə təsdiqlənir. Platforma vasitəsilə çatdırılma hazırlanır (\"tezliklə\").",
        ],
      },
      {
        heading: "6. Ödənişlər",
        paragraphs: [
          "Ödənişlər tərəflər arasında razılaşdırılmış üsulla (nağd, kart, köçürmə) həyata keçirilir və platformada qeydə alınır. Ödəniləcək məbləğ razılaşdırılmış qiymətə (və varsa, çatdırılma və ya ləğvetmə haqqına) bərabər olmalıdır.",
        ],
      },
      {
        heading: "7. Platforma komissiyası",
        paragraphs: [
          "Komissiya yalnız satıcıdan tutulur: alıcı komissiya ödəmir və razılaşdırılmış tam məbləği ödəyir. Fermachi hər satışdan 20% komissiya tutur; təchizatçının əldə etdiyi məbləğ bu komissiya çıxıldıqdan sonrakı qalıqdır (məsələn, 100 ₼ üçün təchizatçı 80 ₼ alır). Komissiya dərəcəsi dəyişdirilərsə, tətbiq vasitəsilə bildiriş veriləcək.",
        ],
      },
      {
        heading: "7. Qadağan olunan davranış",
        paragraphs: [
          "Yalan məlumat, saxta elan və rəylər, qarşı tərəfi aldatmaq, platformadan kənar ödənişlə komissiyadan yayınmaq (tətbiq olunarsa), spam və qanunsuz fəaliyyət qadağandır. Pozuntu halında hesab dayandırıla bilər.",
        ],
      },
      {
        heading: "8. Rəylər",
        paragraphs: [
          "Rəylər yalnız tamamlanmış sifarişlərdən sonra, hər sifariş üzrə bir dəfə yazıla bilər və real təcrübəni əks etdirməlidir.",
        ],
      },
      {
        heading: "9. Məsuliyyətin məhdudlaşdırılması",
        paragraphs: [
          "Fermachi istifadəçilər arasında işin keyfiyyətinə, vaxtında icrasına və ya malların vəziyyətinə zəmanət vermir. Platforma \"olduğu kimi\" təqdim olunur. Qanunla yol verilən maksimum həddə, dolayı zərərlərə görə məsuliyyət daşımırıq.",
        ],
      },
      {
        heading: "10. Tətbiq olunan hüquq və dəyişikliklər",
        paragraphs: [
          "Bu şərtlərə Azərbaycan Respublikasının qanunvericiliyi tətbiq olunur. Şərtlər dəyişdikdə tətbiq vasitəsilə bildiriş veriləcək. Əlaqə: support@fermachi.com.",
        ],
      },
    ],
  },
  en: {
    title: "Terms of Service",
    updated: `Last updated: ${UPDATED}`,
    intro:
      "These terms govern your use of the Fermachi platform (web and mobile app). By registering, you agree to them.",
    sections: [
      {
        heading: "1. What the service is",
        paragraphs: [
          "Fermachi is an intermediary platform connecting farmers with equipment, service and supply providers. The work or sale contract is concluded directly between users – Fermachi is not a party to it.",
        ],
      },
      {
        heading: "2. Accounts",
        paragraphs: [
          "You must provide accurate information and keep your account secure. One account can act as both buyer and seller. You must be 18 or older.",
        ],
      },
      {
        heading: "3. Bookings & price agreement",
        paragraphs: [
          "The price (and, if changed, the time and delivery fee) is confirmed by BOTH sides BEFORE work starts. The agreed amount is the final bill – it cannot be changed unilaterally afterwards.",
          "A job may start only close to its scheduled time (at most 2 hours early). Requests not accepted in time expire.",
        ],
      },
      {
        heading: "4. Cancellation",
        paragraphs: [
          "Before acceptance – free, anytime. After acceptance – free until 6 hours before the scheduled start.",
          "Cancelling later incurs a cancellation fee of 15% of the agreed price. Once work has started, cancellation is no longer possible.",
          "A provider may withdraw before work starts; an open request then reopens for other providers.",
        ],
      },
      {
        heading: "5. Delivery (goods)",
        paragraphs: [
          "The buyer may pick goods up (free) or choose seller delivery – the delivery fee is proposed by the seller and confirmed with the buyer's consent. Platform-provided transportation is in preparation (\"coming soon\").",
        ],
      },
      {
        heading: "6. Payments",
        paragraphs: [
          "Payments are made by the method agreed between the parties (cash, card, transfer) and recorded on the platform. The amount due must equal the agreed price (plus delivery or cancellation fee where applicable).",
        ],
      },
      {
        heading: "7. Platform commission",
        paragraphs: [
          "Commission is charged to the seller only: the buyer pays no commission and pays the full agreed amount. Fermachi charges a 20% commission on every sale; the provider's net is the remainder after this commission (e.g. for 100 ₼ the provider receives 80 ₼). If the commission rate changes, we will notify you in the app.",
        ],
      },
      {
        heading: "7. Prohibited conduct",
        paragraphs: [
          "False information, fake listings or reviews, deceiving counterparties, circumventing platform fees (where applicable), spam and illegal activity are prohibited. Violations may lead to account suspension.",
        ],
      },
      {
        heading: "8. Reviews",
        paragraphs: [
          "Reviews can be left only after a completed booking, once per booking, and must reflect genuine experience.",
        ],
      },
      {
        heading: "9. Limitation of liability",
        paragraphs: [
          "Fermachi does not guarantee the quality, timeliness of work or the condition of goods exchanged between users. The platform is provided \"as is\". To the maximum extent permitted by law, we are not liable for indirect damages.",
        ],
      },
      {
        heading: "10. Governing law & changes",
        paragraphs: [
          "These terms are governed by the laws of the Republic of Azerbaijan. We will notify you in the app when the terms change. Contact: support@fermachi.com.",
        ],
      },
    ],
  },
  ru: {
    title: "Условия использования",
    updated: `Последнее обновление: ${UPDATED}`,
    intro:
      "Настоящие условия регулируют использование платформы Fermachi (веб и мобильное приложение). Регистрируясь, вы соглашаетесь с ними.",
    sections: [
      {
        heading: "1. Суть сервиса",
        paragraphs: [
          "Fermachi – платформа-посредник, соединяющая фермеров с поставщиками техники, услуг и товаров. Договор о работе или продаже заключается напрямую между пользователями – Fermachi не является его стороной.",
        ],
      },
      {
        heading: "2. Аккаунт",
        paragraphs: [
          "Вы обязаны предоставлять достоверные данные и обеспечивать безопасность аккаунта. Один аккаунт может выступать и покупателем, и продавцом. Вам должно быть 18 лет или больше.",
        ],
      },
      {
        heading: "3. Заказы и согласование цены",
        paragraphs: [
          "Цена (а при изменении – время и стоимость доставки) подтверждается ОБЕИМИ сторонами ДО начала работы. Согласованная сумма – это итоговый счёт; изменить её в одностороннем порядке нельзя.",
          "Работу можно начать только близко к назначенному времени (максимум за 2 часа). Непринятые вовремя заявки истекают.",
        ],
      },
      {
        heading: "4. Отмена",
        paragraphs: [
          "До принятия – бесплатно в любое время. После принятия – бесплатно до 6 часов до назначенного начала.",
          "При более поздней отмене удерживается сбор в размере 15% от согласованной цены. После начала работы отмена невозможна.",
          "Поставщик может отказаться до начала работы; открытая заявка в этом случае снова становится доступной другим поставщикам.",
        ],
      },
      {
        heading: "5. Доставка (товары)",
        paragraphs: [
          "Покупатель может забрать товар сам (бесплатно) или выбрать доставку продавцом – стоимость доставки предлагается продавцом и подтверждается согласием покупателя. Доставка силами платформы готовится («скоро»).",
        ],
      },
      {
        heading: "6. Платежи",
        paragraphs: [
          "Платежи осуществляются согласованным сторонами способом (наличные, карта, перевод) и фиксируются на платформе. Сумма к оплате должна равняться согласованной цене (плюс доставка или сбор за отмену, если применимо).",
        ],
      },
      {
        heading: "7. Комиссия платформы",
        paragraphs: [
          "Комиссия удерживается только с продавца: покупатель не платит комиссию и оплачивает полную согласованную сумму. Fermachi удерживает комиссию 20% с каждой продажи; поставщик получает остаток за вычетом этой комиссии (например, со 100 ₼ поставщик получает 80 ₼). Об изменении ставки комиссии мы сообщим в приложении.",
        ],
      },
      {
        heading: "7. Запрещённое поведение",
        paragraphs: [
          "Ложная информация, фиктивные объявления и отзывы, обман контрагентов, обход комиссий платформы (если применимо), спам и незаконная деятельность запрещены. Нарушения могут привести к блокировке аккаунта.",
        ],
      },
      {
        heading: "8. Отзывы",
        paragraphs: [
          "Отзывы можно оставлять только после завершённого заказа, один раз на заказ, и они должны отражать реальный опыт.",
        ],
      },
      {
        heading: "9. Ограничение ответственности",
        paragraphs: [
          "Fermachi не гарантирует качество и своевременность работ или состояние товаров, которыми обмениваются пользователи. Платформа предоставляется «как есть». В максимальной степени, допускаемой законом, мы не несём ответственности за косвенные убытки.",
        ],
      },
      {
        heading: "10. Применимое право и изменения",
        paragraphs: [
          "К настоящим условиям применяется законодательство Азербайджанской Республики. Об изменениях условий мы сообщим в приложении. Контакты: support@fermachi.com.",
        ],
      },
    ],
  },
};
