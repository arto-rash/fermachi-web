// Aggregated agricultural news, pulled from public Azerbaijani agrarian sources
// and shown in the blog alongside our own field notes. Each item keeps a short
// lead summary plus a link back to the original article (`sourceUrl`); the full
// story stays with its publisher. Azerbaijani-only, like the rest of the blog.
//
// Sources:
//   Kənd Təsərrüfatı Nazirliyi: https://agro.gov.az/az/news
//   Agro Dairy: https://www.agrodairy.az/az/news
//
// `iso` (YYYY-MM-DD) drives sorting and the sitemap; the human date is derived
// from it in lib/blog.ts. Items are listed newest-first.

export type NewsItem = {
  slug: string;
  title: string;
  excerpt: string;
  iso: string;
  source: string;
  sourceShort: string;
  sourceUrl: string;
  image: string;
  body: string[];
};

export const news: NewsItem[] = [
  // ── Kənd Təsərrüfatı Nazirliyi (agro.gov.az) ──────────────────────────────
  {
    slug: "nazir-lerikde-vetendaslarla-gorusub-030720261",
    title: "Nazir Məcnun Məmmədov Lerikdə vətəndaşlarla görüşüb",
    excerpt: "Nazir Lerikdə altı rayondan olan vətəndaşları qəbul edib, müraciət və şikayətlərini dinləyib.",
    iso: "2026-07-03",
    source: "Kənd Təsərrüfatı Nazirliyi",
    sourceShort: "KT Nazirliyi",
    sourceUrl: "https://agro.gov.az/az/news/030720261",
    image: "https://agro.gov.az/uploads/images/news/740x500/WZkHZIs1r08s36NkWAFm6vGJbMAAQzrlbupcb0AH.jpg",
    body: [
      "Azərbaycan Respublikasının Prezidenti İlham Əliyevin tapşırıq və tövsiyələrinə əsasən mərkəzi icra hakimiyyəti orqanlarının rəhbərləri bölgələrdə vətəndaşların qəbulunu keçirir, onların müxtəlif məsələlərlə bağlı müraciət, ərizə və şikayətlərinin müsbət həlli üçün müvafiq tədbirlər görürlər.",
      "Qəbul cədvəlinə uyğun olaraq Kənd təsərrüfatı naziri Məcnun Məmmədov iyulun 3-də Lerik Dövlət Aqrar İnkişaf Mərkəzinin binasında Lerik, Lənkəran, Astara, Masallı, Yardımlı və Cəlilabad rayonlarından olan vətəndaşlarla görüşüb, onların müraciətlərini dinləyib, ərizə və şikayətlərinə baxıb.",
      "Əvvəlcə nazir Məcnun Məmmədov Ümummilli Lider Heydər Əliyevin abidəsini ziyarət edərək əziz xatirəsini dərin hörmət və ehtiramla yad edib.",
    ],
  },
  {
    slug: "azad-erazilerde-telimler-basa-catib-020720264",
    title: "İşğaldan azad edilmiş ərazilərdə keçirilən təlimlərin növbəti mərhələsi başa çatıb",
    excerpt: "Xocalı və Ağdərədə keçirilən aqrar təlimləri 221 nəfər tamamlayaraq sertifikata layiq görülüb.",
    iso: "2026-07-02",
    source: "Kənd Təsərrüfatı Nazirliyi",
    sourceShort: "KT Nazirliyi",
    sourceUrl: "https://agro.gov.az/az/news/020720264",
    image: "https://agro.gov.az/uploads/images/news/740x500/362IbixeRcyyeYIPtGTwb5Q3L1YsO9mXJkeoQmzH.jpeg",
    body: [
      "Kənd Təsərrüfatı Nazirliyi yanında Aqrar Xidmətlər Agentliyinin Aqrar Təlim Mərkəzi tərəfindən işğaldan azad edilmiş ərazilərdə kənd təsərrüfatı təyinatlı torpaqların kənd və qəsəbə sakinlərinə güzəştli şərtlərlə icarəyə verilməsi prosesi çərçivəsində təşkil olunan təlimlərin növbəti mərhələsi yekunlaşıb. Bu mərhələ üzrə Xocalı rayonu Təzəbinə və Xanabad kəndlərində keçirilən təlimlərdə 100 nəfər uğurlu nəticə göstərərək «Müvəffəqiyyət sertifikatı»na layiq görülüb. Ağdərə rayonu Suqovuşan qəsəbəsində təşkil olunan təlimlərdə isə 121 nəfər sertifikatla təltif olunub.",
      "Sessiyalar zamanı iştirakçılara elektron kənd təsərrüfatı sistemlərinin tətbiqi, meyvəçilik və tərəvəzçilik sahəsində müasir yanaşmalar, bitkiçilik və əkinçilik texnologiyaları, heyvandarlıqda düzgün bəslənmə və saxlanma şəraiti, cins seçimi və məhsuldarlığın artırılması yolları barədə geniş məlumat verilib.",
    ],
  },
  {
    slug: "iyul-vetendas-qebullari-qrafiki-020720263",
    title: "Nazirliyin vəzifəli şəxslərinin iyul ayında bölgələrdə keçirəcəyi vətəndaş qəbullarının qrafiki təsdiqlənib",
    excerpt: "İyul ayında Nazirliyin vəzifəli şəxslərinin bölgələrdə vətəndaş qəbullarının qrafiki müəyyənləşib.",
    iso: "2026-07-02",
    source: "Kənd Təsərrüfatı Nazirliyi",
    sourceShort: "KT Nazirliyi",
    sourceUrl: "https://agro.gov.az/az/news/020720263",
    image: "https://agro.gov.az/uploads/images/news/740x500/Z9NVfRU9HWWP28f3Z1PYwY3g1vq68kNu6lldV5Yv.jpeg",
    body: [
      "Azərbaycan Respublikasının kənd təsərrüfatı naziri Məcnun Məmmədovun imzaladığı əmrə əsasən, 2023-cü ilin sentyabr ayından başlayaraq Nazirliyin vəzifəli şəxsləri tərəfindən bölgələrdə vətəndaş qəbulları keçirilir.",
      "Qəbul zamanı vətəndaşların Kənd Təsərrüfatı Nazirliyinin səlahiyyət dairəsinə aid məsələlərlə bağlı müraciətləri cavablandırılır, müraciətlərdə əksini tapan məsələlərin həlli ilə əlaqədar tədbirlər görülür. Vətəndaş qəbulu qrafikdə nəzərdə tutulmuş rayonun Dövlət Aqrar İnkişaf Mərkəzində keçirilir.",
    ],
  },
  {
    slug: "kendden-sehere-yarmarkasi-020720262",
    title: "Bakıda növbəti «Kənddən Şəhərə» həftəsonu yarmarkası təşkil olunacaq",
    excerpt: "4-5 iyulda Bakıda yarmarka keçiriləcək, 20-yə yaxın regiondan 40-a yaxın fermer qatılacaq.",
    iso: "2026-07-02",
    source: "Kənd Təsərrüfatı Nazirliyi",
    sourceShort: "KT Nazirliyi",
    sourceUrl: "https://agro.gov.az/az/news/020720262",
    image: "https://agro.gov.az/uploads/images/news/740x500/1z8Hvp9DkTc7bYRI0UQXVInZUPPVteKJUfKHcyZM.jpeg",
    body: [
      "4-5 iyul tarixlərində Kənd Təsərrüfatı Nazirliyinin tabeliyindəki «Aqrar Tədarük və Təchizat» ASC-nin təşkilatçılığı ilə paytaxtda növbəti «Kənddən Şəhərə» həftəsonu yarmarkası baş tutacaq.",
      "Yarmarkanın məqsədi yerli fermerlərə dəstək göstərmək, onların məhsullarının satış imkanlarını artırmaq və şəhər sakinlərini sağlam, təbii kənd məhsulları ilə təmin etməkdir.",
      "Tədbirdə 20-ə yaxın regiondan 40-a yaxın fermer iştirak edəcək.",
    ],
  },
  {
    slug: "azad-erazilere-heyvan-kocu-020720261",
    title: "İşğaldan azad edilmiş ərazilərə 249 min başdan çox xırdabuynuzlu heyvan və 185 mindən çox arı ailəsi köçürülüb",
    excerpt: "Bu il işğaldan azad olunmuş ərazilərə 249 mindən çox xırdabuynuzlu heyvan və 185 min arı ailəsi köçürülüb.",
    iso: "2026-07-02",
    source: "Kənd Təsərrüfatı Nazirliyi",
    sourceShort: "KT Nazirliyi",
    sourceUrl: "https://agro.gov.az/az/news/020720261",
    image: "https://agro.gov.az/uploads/images/news/740x500/gNfAtOOblUrtZlYxUcRJiVr2micDuN84ALYFI3z4.jpg",
    body: [
      "Hər il işğaldan azad edilmiş ərazilərə heyvandarlıq və arıçılıq təsərrüfatlarının mövsümi köçü həyata keçirilir. 2026-cı ildə də «Xırdabuynuzlu heyvandarlıq təsərrüfatlarının və arı ailələrinin işğaldan azad edilmiş ərazilərə köçürülməsi» xidmətinə dair reqlamentə uyğun olaraq köç prosesi təşkil edilib.",
      "İşğaldan azad olunmuş ərazilərə köçürüləcək təsərrüfatların təhlükəsizliyinin təmin edilməsi, köçürülmə vaxtı, eləcə də istifadəyə və icarəyə veriləcək örüş, otlaq və biçənək sahələrinin yerləşməsi barədə ictimaiyyətə əvvəlcədən məlumat verilib, həmçinin müvafiq maarifləndirmə tədbirləri həyata keçirilib.",
    ],
  },
  {
    slug: "aqrar-sigorta-xacmaz-xizi-odenis-010720263",
    title: "Aqrar Sığorta Fondu Xaçmaz və Xızıda təsərrüfatlara dəymiş zərərlər üzrə sığorta ödənişləri həyata keçirib",
    excerpt: "Aqrar Sığorta Fondu Xaçmaz və Xızıda təsərrüfatlara dəymiş zərərlər üzrə sığorta ödənişləri edib.",
    iso: "2026-07-01",
    source: "Kənd Təsərrüfatı Nazirliyi",
    sourceShort: "KT Nazirliyi",
    sourceUrl: "https://agro.gov.az/az/news/010720263",
    image: "https://agro.gov.az/uploads/images/news/740x500/qIP2eFStre1FAnPEBwcdLpWPpztzj6c8em5DQIpR.png",
    body: [
      "Azərbaycanda dövlət dəstəyi ilə təqdim olunan sərfəli aqrar sığortadan faydalanan fermer və təsərrüfatların sayı artmaqdadır. Aqrar Sığorta Fondu Xaçmaz və Xızı rayonundakı təsərrüfatlara müxtəlif hadisələrdən dəymiş zərərlərə görə sığorta ödənişləri həyata keçirib.",
      "Xaçmaz rayonunun Qalağan kəndindən olan fermer Əsəd Nəsrullayevin buğda sahəsində baş vermiş sel-subasma hadisəsi üzrə fermerə zərər ödənişi edilib.",
    ],
  },
  {
    slug: "neftcala-nere-baliq-korpesi-010720262",
    title: "Neftçalada Xəzər dənizinə 400 min ədəd nərə cinsli balıq körpəsi buraxılıb",
    excerpt: "Neftçalada, Kürün Xəzərlə qovuşduğu hissədə 400 min nərə cinsli balıq körpəsi təbii mühitə buraxılıb.",
    iso: "2026-07-01",
    source: "Kənd Təsərrüfatı Nazirliyi",
    sourceShort: "KT Nazirliyi",
    sourceUrl: "https://agro.gov.az/az/news/010720262",
    image: "https://agro.gov.az/uploads/images/news/740x500/KBWpsZdDgnewQt6WEZk0Fl1vV5rxAD2uvnE59eL3.jpeg",
    body: [
      "Bu gün Neftçala rayonu ərazisində, Kür çayının Xəzər dənizi ilə qovuşduğu hissədə 400 min ədəd nərəkimilər fəsiləsinə aid balıq körpəsi təbii mühitə buraxılıb.",
      "Balıq körpələrinin təbii su hövzələrinə buraxılması proqramı çərçivəsində dövlət-özəl tərəfdaşlığı əsasında və dövlətə məxsus Xıllı Balıq MMC-nin iştirakı ilə balıqların Xəzər dənizinə buraxılması prosesi həyata keçirilib.",
    ],
  },
  {
    slug: "cebrayil-horovlu-aqrar-telim-010720261",
    title: "Cəbrayılın Horovlu kəndində sakinlər üçün növbəti aqrar təlimlərə başlanılıb",
    excerpt: "Cəbrayılın Horovlu kəndində sakinlər üçün növbəti aqrar təlim proqramlarına başlanılıb.",
    iso: "2026-07-01",
    source: "Kənd Təsərrüfatı Nazirliyi",
    sourceShort: "KT Nazirliyi",
    sourceUrl: "https://agro.gov.az/az/news/010720261",
    image: "https://agro.gov.az/uploads/images/news/740x500/Hq7cD0khfhuHzvYT90e8jc4D6csEInunaDRvRYVO.jpeg",
    body: [
      "Aqrar sahədə fermerlərin və kənd sakinlərinin bilik və bacarıqlarının artırılması istiqamətində həyata keçirilən tədbirlər çərçivəsində Kənd Təsərrüfatı Nazirliyi yanında Aqrar Xidmətlər Agentliyinin Aqrar Təlim Mərkəzi tərəfindən işğaldan azad edilmiş ərazilərdə növbəti təlim proqramlarına başlanılıb. Təlim proqramı Cəbrayıl rayonunun Horovlu kəndini əhatə edib.",
      "Təlimlər kənd təsərrüfatı təyinatlı torpaqların kənd və qəsəbə sakinlərinə güzəştli şərtlərlə icarəyə verilməsinin daha səmərəli təşkili, torpaq sahələrindən məqsədyönlü istifadənin təmin edilməsi və müasir aqrar yanaşmaların tətbiqinin təşviq edilməsi məqsədilə təşkil olunur.",
      "Təlim sessiyalarında iştirakçılara Elektron Kənd Təsərrüfatı İnformasiya Sistemi (EKTİS) ilə işləmə qaydaları, kənd təsərrüfatı texnikalarından səmərəli və təhlükəsiz istifadə, həmçinin meyvəçiliyin müasir becərmə texnologiyaları barədə məlumat verilib.",
    ],
  },
  {
    slug: "qedimova-bilesuvarda-qebul-300620264",
    title: "Nazir müavini İlhamə Qədimova Biləsuvarda vətəndaşları qəbul edib, təsərrüfatlara baş çəkib",
    excerpt: "Nazir müavini İlhamə Qədimova Biləsuvarda yeddi bölgədən vətəndaşları qəbul edib, təsərrüfatlara baş çəkib.",
    iso: "2026-06-30",
    source: "Kənd Təsərrüfatı Nazirliyi",
    sourceShort: "KT Nazirliyi",
    sourceUrl: "https://agro.gov.az/az/news/300620264",
    image: "https://agro.gov.az/uploads/images/news/740x500/JaKJ5uUillIDfGQyirAnx4qqkFRUc9HaPR2wGzWI.JPG",
    body: [
      "Kənd təsərrüfatı nazirinin müavini İlhamə Qədimova Biləsuvar Dövlət Aqrar İnkişaf Mərkəzinin binasında Biləsuvar, Cəlilabad, İmişli, Cəbrayıl, Xaçmaz, Bərdə rayonları və Bakı şəhərindən olan vətəndaşları qəbul edib, onların müraciətlərini dinləyib, ərizə və şikayətlərinə baxıb.",
      "Qəbulda vətəndaşların müraciətləri əsasən işlə təminat, subsidiya ödənişləri, kənd təsərrüfatı təyinatlı kreditin ayrılması, damazlıq heyvanların lizinqi, işğaldan azad edilmiş ərazilərdə torpaq sahəsinin ayrılması, suvarma və digər məsələlərlə bağlı olub.",
      "Nazir müavini hər bir vətəndaşın müraciətini diqqətlə dinləyərək, qaldırılan məsələlərin hərtərəfli araşdırılması və qanunvericiliyin tələblərinə uyğun olaraq qısa müddətdə həll edilməsi üçün müvafiq tapşırıqlar verib.",
    ],
  },
  {
    slug: "nazir-lerikde-qebul-edecek-300620263",
    title: "Kənd təsərrüfatı naziri Məcnun Məmmədov Lerikdə vətəndaşları qəbul edəcək",
    excerpt: "Nazir Məcnun Məmmədov iyulun 3-də Lerikdə altı rayondan olan vətəndaşları qəbul edəcək.",
    iso: "2026-06-30",
    source: "Kənd Təsərrüfatı Nazirliyi",
    sourceShort: "KT Nazirliyi",
    sourceUrl: "https://agro.gov.az/az/news/300620263",
    image: "https://agro.gov.az/uploads/images/news/740x500/n7PPuOidaf58gcGF4kjIRhcL5RNzWK92hGjikkwM.jpeg",
    body: [
      "Azərbaycan Respublikasının kənd təsərrüfatı naziri Məcnun Məmmədov iyulun 3-də saat 09:00-da Lerik Dövlət Aqrar İnkişaf Mərkəzində (DAİM) Lerik, Lənkəran, Astara, Masallı, Yardımlı, Cəlilabad rayonlarından olan vətəndaşları qəbul edəcək.",
      "Qəbul zamanı bu rayonlardan olan vətəndaşların Kənd Təsərrüfatı Nazirliyinin səlahiyyət dairəsinə aid məsələlərlə bağlı müraciətləri cavablandırılacaq, müraciətlərdə əksini tapan məsələlərin həlli ilə əlaqədar tədbirlər görüləcək.",
    ],
  },
  {
    slug: "taxil-bicini-operativ-melumat-300620262",
    title: "Operativ məlumat: Taxıl biçini davam edir, sahələrdən 1 618 893 ton məhsul yığılıb",
    excerpt: "Ölkə üzrə payızlıq taxıl sahələrinin 48,7 faizində biçin bitib, 1,6 milyon tondan çox məhsul yığılıb.",
    iso: "2026-06-30",
    source: "Kənd Təsərrüfatı Nazirliyi",
    sourceShort: "KT Nazirliyi",
    sourceUrl: "https://agro.gov.az/az/news/300620262",
    image: "https://agro.gov.az/uploads/images/news/740x500/Gl79bHOGbN4YRJWAV9BikGR5luim3buXelkgqTxT.jpg",
    body: [
      "Respublikada taxıl biçini davam edir. Kənd Təsərrüfatı Nazirliyi yanında taxıl biçini ilə əlaqədar yaradılmış Mərkəzi Qərargahın operativ məlumatına görə, iyunun 30-dək ölkə üzrə payızlıq taxıl sahələrinin 48,7 faizində biçin başa çatıb.",
      "Mövsüm ərzində 462 153 hektar sahədə biçin aparılıb, bu sahələrdən 1 618 893 ton məhsul yığılıb. Hazırda taxıl üzrə orta məhsuldarlıq 35 sent/ha təşkil edir ki, bu da ötən ilin müvafiq dövrü ilə müqayisədə 1,2 sent/ha çoxdur.",
    ],
  },
  {
    slug: "akia-camalov-saatli-gorus-300620261",
    title: "AKİA sədri Yalçın Camalov Saatlıda vətəndaşlarla görüşüb, təsərrüfatlara baş çəkib",
    excerpt: "AKİA sədri Yalçın Camalov Saatlıda altı rayondan olan vətəndaşlarla görüşüb, təsərrüfatlara baş çəkib.",
    iso: "2026-06-30",
    source: "Kənd Təsərrüfatı Nazirliyi",
    sourceShort: "KT Nazirliyi",
    sourceUrl: "https://agro.gov.az/az/news/300620261",
    image: "https://agro.gov.az/uploads/images/news/740x500/qtP2eVyy3fNapBZYDrUAgwBQgMA0KfPzJkCXL2tY.jpg",
    body: [
      "Kənd Təsərrüfatı Nazirliyinin vəzifəli şəxsləri tərəfindən bölgələrdə vətəndaş qəbulları keçirilir. Aqrar Kredit və İnkişaf Agentliyinin sədri Yalçın Camalov iyunun 29-da Saatlı Dövlət Aqrar İnkişaf Mərkəzinin (DAİM) binasında Saatlı, Sabirabad, Lənkəran, Goranboy, Cəlilabad, Beyləqan rayonlarından olan vətəndaşlarla görüşüb, onların müraciətlərini dinləyib, ərizə və şikayətlərinə baxıb.",
      "Qəbulda vətəndaşların müraciətləri əsasən subsidiya ödənişləri, damazlıq heyvandarlıq təsərrüfatına dəstək, güzəştli şərtlərlə texnika alışı, soyuducu anbar sistemi, müasir suvarma sistemləri və digər məsələlərlə bağlı olub.",
    ],
  },
  {
    slug: "aqrar-sigorta-ehate-genislenecek-290620266",
    title: "Aqrar sığorta mexanizminin əhatə dairəsi daha da genişləndiriləcək",
    excerpt: "Dövlət Proqramına əsasən aqrar sığortanın əhatə etdiyi əkin sahəsi 2030-cu ilədək 1 milyon hektara çatdırılacaq.",
    iso: "2026-06-29",
    source: "Kənd Təsərrüfatı Nazirliyi",
    sourceShort: "KT Nazirliyi",
    sourceUrl: "https://agro.gov.az/az/news/290620266",
    image: "https://agro.gov.az/uploads/images/news/740x500/yylZaCYLxmYTblAtnR9b5NVxxwT3JNYUIgRdh2SN.png",
    body: [
      "Azərbaycanda dövlət dəstəyi ilə güzəştli şərtlərlə tətbiq edilən aqrar sığorta mexanizminin əhatə dairəsi daha da genişləndiriləcək. Bu, Prezident İlham Əliyevin 25 may 2026-cı il tarixli Sərəncamı ilə təsdiqlənmiş «Azərbaycan Respublikasında kənd təsərrüfatı, balıqçılıq və akvakultura məhsullarının istehsalı və emalı sahələrinin inkişafına dair 2026−2030-cu illər üçün Dövlət Proqramı»nda nəzərdə tutulur.",
      "Proqrama əsasən dövlət dəstəkli aqrar sığorta mexanizminin əhatə dairəsi və əhatə etdiyi risklərin sırası daha da genişləndiriləcək. Nəticədə aqrar sığortanın əhatə etdiyi əkinlərin sahəsi 2025-ci ildəki 386 min hektardan 2030-cu ildə 1 milyon hektara çatdırılacaq, kənd təsərrüfatı heyvanlarının sayı isə 7 min başdan 100 min başa qaldırılacaq.",
    ],
  },
  {
    slug: "zeynalov-goycayda-gorus-290620264",
    title: "Nazir müavini Elçin Zeynalov Göyçayda vətəndaşlarla görüşüb, təsərrüfatlara baş çəkib",
    excerpt: "Nazir müavini Elçin Zeynalov Göyçayda Ağsu və Tərtər rayonlarından olan vətəndaşlarla görüşüb.",
    iso: "2026-06-29",
    source: "Kənd Təsərrüfatı Nazirliyi",
    sourceShort: "KT Nazirliyi",
    sourceUrl: "https://agro.gov.az/az/news/290620264",
    image: "https://agro.gov.az/uploads/images/news/740x500/iPykBng7qGNVArMeCkzLCQlkC5BBHwLmz9vp0Zc9.jpeg",
    body: [
      "Kənd Təsərrüfatı Nazirliyinin vəzifəli şəxsləri tərəfindən bölgələrdə vətəndaş qəbulları keçirilir. Kənd təsərrüfatı nazirinin müavini Elçin Zeynalov iyunun 29-da Göyçay Dövlət Aqrar İnkişaf Mərkəzinin (DAİM) binasında Ağsu və Tərtər rayonlarından olan vətəndaşlarla görüşüb, onların müraciətlərini dinləyib, ərizə və şikayətlərinə baxıb.",
      "Qəbulda vətəndaşların müraciətləri əsasən işlə təminat, subsidiya, işğaldan azad olunmuş ərazilərdə torpaq sahəsinin ayrılması və digər məsələlərlə bağlı olub. Nazir müavini hər bir vətəndaşın müraciətini diqqətlə dinləyib, qaldırılan məsələlərin qısa müddətdə həll edilməsi üçün müvafiq tapşırıqlar verib.",
    ],
  },
  {
    slug: "aqrar-xidmetler-xocali-damazliq-290620261",
    title: "Aqrar Xidmətlər Agentliyinin əməkdaşları Xocalıda damazlıq heyvandarlıq kompleksi ilə tanış olub",
    excerpt: "Aqrar Xidmətlər Agentliyinin əməkdaşları Xocalıda müasir damazlıq heyvandarlıq kompleksi ilə tanış olub.",
    iso: "2026-06-29",
    source: "Kənd Təsərrüfatı Nazirliyi",
    sourceShort: "KT Nazirliyi",
    sourceUrl: "https://agro.gov.az/az/news/290620261",
    image: "https://agro.gov.az/uploads/images/news/740x500/IsiOkEcE0eAAy9hx82MpCg2m187fZaK3yPpx0HRE.jpeg",
    body: [
      "Aqrar Xidmətlər Agentliyinin rəhbərliyi və əməkdaşları Xocalı rayonunun Xanabad kəndində yerləşən «Qoç Ət Kəndli Fermer Təsərrüfatı» Məhdud Məsuliyyətli Cəmiyyətinin Damazlıq Yetişdirmə Kompleksinə səfər ediblər.",
      "Səfərin əsas məqsədi regionda fəaliyyət göstərən müasir heyvandarlıq təsərrüfatlarının fəaliyyəti ilə yerində tanış olmaq, damazlıq heyvandarlığın inkişaf perspektivlərini dəyərləndirmək, tətbiq olunan innovativ yanaşmalar və istehsal potensialı barədə fikir mübadiləsi aparmaq olub.",
      "Kompleksdə həyata keçirilən damazlıq heyvandarlıq fəaliyyəti çərçivəsində yüksək məhsuldarlığa malik cinslərin yetişdirilməsi, seleksiya işlərinin təşkili və genetik göstəricilər üzrə əməliyyatlar aparılır.",
    ],
  },

  // ── Agro Dairy (agrodairy.az) ─────────────────────────────────────────────
  {
    slug: "atiea-illik-yigincaq-2026",
    title: "Azərbaycan Taxıl İstehsalçıları və Emalçıları Assosiasiyasının (ATİEA) illik ümumi yığıncağı baş tutub",
    excerpt: "ATİEA-nın illik ümumi yığıncağında taxıl sektorunun vəziyyəti və qarşıdakı dövrün prioritetləri müzakirə edilib.",
    iso: "2026-01-12",
    source: "Agro Dairy",
    sourceShort: "Agro Dairy",
    sourceUrl: "https://www.agrodairy.az/az/news/azerbaycan-taxil-istehsalcilari-ve-emalcilari-assosiasiyasinin-atiea-illik-umumi-yigincagi-bas-tutub",
    image: "https://agrodairy.az/storage/706/WhatsApp-Image-2026-01-15-at-09.45.43-(5).jpeg",
    body: [
      "Azərbaycan Taxıl İstehsalçıları və Emalçıları Assosiasiyasının (ATİEA) illik ümumi yığıncağı baş tutub. Tədbir çərçivəsində Assosiasiyanın idarəetmə strukturunun yenilənməsi, taxıl sektorunda mövcud vəziyyətin qiymətləndirilməsi və qarşıdakı dövr üçün əsas fəaliyyət prioritetləri müzakirə edilib.",
      "Görüşdə taxıl istehsalı və emalı sahəsində fəaliyyət göstərən aparıcı şirkətlərin rəhbər və nümayəndələri bir araya gələrək sektorun qarşılaşdığı əsas çağırışları, mövcud və gələcək bazar tendensiyalarını, logistika məsələləri, eləcə də dayanıqlı inkişaf perspektivlərini əhatə edən geniş fikir mübadiləsi aparıblar.",
      "ATİEA-nın sədri Niyazi Əmirbəyov çıxışında ərzaq təminatının ölkənin sosial-iqtisadi inkişafında mühüm strateji rol oynadığını qeyd edib.",
    ],
  },
  {
    slug: "agro-dairy-panel-musahibe-telimleri",
    title: "Agro Dairy işə qəbul prosesini təkmilləşdirmək üçün yeni təlimlər silsiləsinə start verib",
    excerpt: "Agro Dairy işə qəbulu təkmilləşdirmək üçün «Panel müsahibə bacarıqları» üzrə daxili təlim silsiləsinə başlayıb.",
    iso: "2025-11-24",
    source: "Agro Dairy",
    sourceShort: "Agro Dairy",
    sourceUrl: "https://www.agrodairy.az/az/news/agro-dairy-launches-new-internal-training-series-on-panel-interview-skills",
    image: "https://agrodairy.az/storage/689/586230406_122180786000466150_6872857262715388559_n.jpg",
    body: [
      "Agro Dairy şirkəti işə qəbul proseslərini daha da təkmilləşdirmək məqsədilə «Panel müsahibə bacarıqları» üzrə yeni daxili təlim silsiləsinə start verib.",
      "Panel müsahibələrinin vahidləşdirilməsi və keyfiyyətinin artırılması məqsədilə keçirilən ilk sessiya qrup daxilində müsahibələrdə iştirak edən rəhbər heyəti əhatə edib.",
      "Təlimlər əsasən müsahibə standartlarının beynəlxalq praktikalarla uyğunlaşdırılması, qiymətləndirmə meyarlarının vahidləşdirilməsi və panel müsahibələrində həm obyektivliyin, həm də komanda işinin gücləndirilməsini hədəfləyib.",
    ],
  },
  {
    slug: "agro-supply-toxumculuq-konfransi",
    title: "«Agro Supply» MMC dayanıqlı kənd təsərrüfatında toxumçuluğun rolu mövzusunda konfransda iştirak edib",
    excerpt: "Agro Supply MMC dayanıqlı kənd təsərrüfatında toxumçuluğun roluna həsr olunmuş konfransda iştirak edib.",
    iso: "2025-10-24",
    source: "Agro Dairy",
    sourceShort: "Agro Dairy",
    sourceUrl: "https://www.agrodairy.az/az/news/agro-supply-llc-participates-in-conference-on-the-role-of-seed-production-in-sustainable-agriculture",
    image: "https://agrodairy.az/storage/670/571751111_1277591437715615_230065300388785825_n.jpg",
    body: [
      "«Agro Dairy»nin törəmə şirkəti olan «Agro Supply» MMC, «Dayanıqlı kənd təsərrüfatında toxumçuluğun rolu» mövzusunda keçirilən konfransda iştirak edib. Tədbirdə toxumçuluq sahəsinin inkişafı və ərzaq təhlükəsizliyinin təmin olunması kimi vacib məsələlər müzakirə edilib.",
      "Tədbir çərçivəsində toxumçuluq sahəsinin inkişafı, fermerlərin keyfiyyətli və sertifikatlaşdırılmış toxumlara çıxışının genişləndirilməsi və kənd yerlərində dayanıqlı inkişafın sürətləndirilməsi məsələləri müzakirə olunub.",
    ],
  },
  {
    slug: "agro-dairy-kosmik-musahide-ekincilik",
    title: "Agro Dairy-nin icraçı direktoru Ramil Məmmədov kosmik müşahidələrin əkinçilikdəki rolundan danışıb",
    excerpt: "Ramil Məmmədov kosmik müşahidələrin əkin sahələrinin monitorinqi və məhsuldarlığın artırılmasındakı rolundan danışıb.",
    iso: "2025-10-23",
    source: "Agro Dairy",
    sourceShort: "Agro Dairy",
    sourceUrl: "https://www.agrodairy.az/az/news/ramil-mammadov-executive-director-of-the-crop-production-division-at-agro-dairy-discusses-the-role-of-space-observation-in-agriculture",
    image: "https://agrodairy.az/storage/664/WhatsApp-Image-2025-10-23-at-09.02.31-(1).jpeg",
    body: [
      "«Agro Dairy» şirkətinin İdarə Heyətinin üzvü, Bitkiçilik istiqaməti üzrə icraçı direktoru Ramil Məmmədov Azərkosmosun təşkilatçılığı ilə keçirilən «Kosmosdan gələn imkanlar: Kosmik müşahidəmizin sosial-iqtisadi inkişafa töhfəsinin 10 ili» adlı tədbirdə iştirak edib.",
      "Tədbir çərçivəsində Ramil Məmmədov «Kosmosdan müşahidə xidmətlərinin Azərbaycanın sosial-iqtisadi inkişafına verdiyi töhfələr» mövzusunda keçirilən panel sessiyasında panelist kimi çıxış edərək, kosmik müşahidələrin kənd təsərrüfatında peyk təsvirlərinin tətbiqi, əkin sahələrinin monitorinqi və məhsuldarlığın artırılmasında oynadığı mühüm roldan danışıb.",
      "Ramil Məmmədov çıxışında kosmik texnologiyaların kənd təsərrüfatı sahəsində keyfiyyətli məlumatların toplanması və daha effektiv resurs idarəçiliyi baxımından böyük imkanlar təqdim etdiyini vurğulayıb.",
    ],
  },
  {
    slug: "agro-dairy-alman-azerbaycan-ixrac-konfransi",
    title: "Agro Dairy-nin baş icraçı direktoru Niyazi Əmirbəyov Alman-Azərbaycan İxracın Maliyyələşdirilməsi Konfransında çıxış edib",
    excerpt: "Niyazi Əmirbəyov Alman-Azərbaycan İxracın Maliyyələşdirilməsi Konfransında panelist qismində çıxış edib.",
    iso: "2025-10-07",
    source: "Agro Dairy",
    sourceShort: "Agro Dairy",
    sourceUrl: "https://www.agrodairy.az/az/news/agro-dairy-group-ceo-niyazi-amirbayov-speaks-at-the-germany-azerbaijan-export-financing-conference-2025",
    image: "https://agrodairy.az/storage/649/558887611_1262310969243662_121311517086199152_n.jpg",
    body: [
      "«Agro Dairy» şirkətinin baş icraçı direktoru Niyazi Əmirbəyov Alman-Azərbaycan İxracın Maliyyələşdirilməsi Konfransı 2025 çərçivəsində keçirilən «Alman təcrübəsi və yerli tərəfdaşlıqlar: maliyyələşmə və texnoloji əməkdaşlıq» adlı panel müzakirəsində panelist qismində çıxış edib.",
      "Tədbir zamanı Almaniya və Azərbaycan arasında kənd təsərrüfatı, texnologiya və maliyyə sahələrində əməkdaşlığın genişləndirilməsi, eləcə də innovativ maliyyə alətləri vasitəsilə yaşıl iqtisadiyyatın inkişafı məsələləri müzakirə olunub.",
      "Niyazi Əmirbəyov çıxışında «Agro Dairy»nin aqrar sektorda müasir texnologiyaların tətbiqi və resursların səmərəli idarə olunması istiqamətində gördüyü işlərdən danışıb.",
    ],
  },
  {
    slug: "agro-dairy-iqlim-aqrobiznes-baki",
    title: "Agro Dairy Bakı İqlim Fəaliyyəti Həftəsində iqlimədavamlı aqrobiznes müzakirələrində təmsil olunub",
    excerpt: "Agro Dairy Bakı İqlim Fəaliyyəti Həftəsində iqlimədavamlı aqrobiznes üzrə dəyirmi masada iştirak edib.",
    iso: "2025-10-01",
    source: "Agro Dairy",
    sourceShort: "Agro Dairy",
    sourceUrl: "https://www.agrodairy.az/az/news/agro-dairy-ceo-participates-in-climate-resilient-agribusiness-roundtable-at-baku-climate-action-week",
    image: "https://agrodairy.az/storage/608/557399166_1256450833163009_8927382441775297988_n.jpg",
    body: [
      "Bakı İqlim Fəaliyyəti Həftəsi çərçivəsində keçirilən «İqlimə Davamlı Aqrobiznes: Strategiyanın, investisiyanın və siyasətin uzlaşdırılması» mövzusunda dəyirmi masada «Agro Dairy» şirkətinin baş icraçı direktoru Niyazi Əmirbəyov iştirak edib.",
      "Tədbirdə həmçinin Kənd təsərrüfatı naziri Məcnun Məmmədov, COP29 Prezidenti Muxtar Babayev, FAO-nun Avropa və Mərkəzi Asiya üzrə regional nümayəndəsi, eləcə də aqrar sahədə fəaliyyət göstərən şirkət və assosiasiyaların nümayəndələri iştirak ediblər.",
      "Müzakirələr zamanı iqlim dəyişikliyinin kənd təsərrüfatına təsirləri, dayanıqlı istehsal modellərinin tətbiqi, həmçinin aqrar sektorun rəqəmsal transformasiyası və müasir kənd təsərrüfatına keçid istiqamətləri barədə fikir mübadiləsi aparılıb.",
    ],
  },
  {
    slug: "agro-dairy-masalli-celtik-duyu-festivali",
    title: "Agro Dairy Masallıda keçirilən «Çəltik və Düyü» festivalında iştirak edib",
    excerpt: "Agro Dairy Masallıdakı «Çəltik və Düyü» festivalı və toxum sərgi-satış yarmarkasında geniş toxum çeşidi ilə iştirak edib.",
    iso: "2025-09-29",
    source: "Agro Dairy",
    sourceShort: "Agro Dairy",
    sourceUrl: "https://www.agrodairy.az/az/news/agro-dairy-took-part-in-the-seed-exhibition-fair-and-agrarian-business-festival-in-masalli",
    image: "https://agrodairy.az/storage/612/555969023_1254160353392057_340529170568839227_n.jpg",
    body: [
      "«Agro Dairy» şirkəti Masallı rayonunda təşkil olunan «Çəltik və Düyü» Festivalı və Toxum sərgi-satış yarmarkasında fəal iştirak edib.",
      "Tədbirin məqsədi kənd təsərrüfatının inkişafını təşviq etmək, milli ənənələri qorumaq və aqrar sahədə innovativ texnologiyaların tətbiqini genişləndirmək olub. Festival çərçivəsində müxtəlif kənd təsərrüfatı məhsulları, texnika və avadanlıqlar nümayiş etdirilib.",
      "«Agro Dairy»nin stendində geniş çeşiddə toxum nümunələri təqdim olunub.",
    ],
  },
  {
    slug: "agro-dairy-oguz-aqrar-festival",
    title: "Agro Dairy Oğuzda keçirilən Aqrar Biznes Festivalında təmsil olunub",
    excerpt: "Agro Dairy Oğuzdakı Aqrar Biznes Festivalında yüksək keyfiyyətli, sertifikatlı toxum sortları ilə iştirak edib.",
    iso: "2025-09-17",
    source: "Agro Dairy",
    sourceShort: "Agro Dairy",
    sourceUrl: "https://www.agrodairy.az/az/news/agro-dairy-participated-in-the-agribusiness-festival-in-oghuz",
    image: "https://agrodairy.az/storage/619/548014769_1244026061072153_4993284502101342567_n.jpg",
    body: [
      "«Agro Dairy» şirkəti Oğuz rayonunda təşkil olunan Aqrar Biznes Festivalı və Toxum sərgi-satış yarmarkasında yüksək keyfiyyətli toxum sortları ilə iştirak edib.",
      "Festival çərçivəsində payızlıq dənli bitkilərin əkini üçün yüksək reproduksiyalı və sertifikatlı toxumlar, eləcə də buğda və arpa sortları, kənd təsərrüfatı texnikası, innovativ suvarma texnologiyaları və digər yeniliklər ziyarətçilərə təqdim olunub.",
      "«Agro Dairy»nin mütəxəssisləri festival iştirakçılarına, xüsusilə fermerlərə sertifikatlı toxumların üstünlükləri, onların torpaq-iqlim şəraitinə uyğun seçilməsi və düzgün tətbiqi ilə bağlı ətraflı məlumatlar veriblər.",
    ],
  },
  {
    slug: "agro-dairy-mektebe-qayidis-2025",
    title: "Agro Dairy Qrupdan birincilərə Bilik Günü sevinci",
    excerpt: "Agro Dairy Bilik Günündə 300-dən çox birinci sinif şagirdinə məktəb çantası və dərs ləvazimatı hədiyyə edib.",
    iso: "2025-09-15",
    source: "Agro Dairy",
    sourceShort: "Agro Dairy",
    sourceUrl: "https://www.agrodairy.az/az/news/agro-dairy-group-launches-its-traditional-back-to-school-social-initiative-for-knowledge-day",
    image: "https://agrodairy.az/storage/641/547658366_122173074908466150_272772965618127299_n-(1).jpg",
    body: [
      "«Agro Dairy» Qrupu Bilik Günü münasibətilə ənənəvi «Məktəbə qayıdış» sosial layihəsini həyata keçirib. Layihə çərçivəsində şirkət Bakı və fəaliyyət göstərdiyi bölgələrdə 300-dən çox birinci sinif şagirdinə məktəb çantaları və dərs ləvazimatları hədiyyə edib.",
      "Təşəbbüsün məqsədi aztəminatlı ailələrin övladlarının məktəbə hazırlıq prosesinə dəstək göstərmək, onların təhsil həyatına ilk addımlarını daha rahat və uğurlu atmalarına şərait yaratmaqdır.",
    ],
  },
  {
    slug: "agro-dairy-summer-xperience-2025",
    title: "İlk «Summer X-perience 2025» yay təcrübə proqramı uğurla başa çatıb",
    excerpt: "Agro Dairy-nin ilk «Summer X-perience 2025» yay təcrübə proqramı gənclər üçün uğurla tamamlanıb.",
    iso: "2025-09-11",
    source: "Agro Dairy",
    sourceShort: "Agro Dairy",
    sourceUrl: "https://www.agrodairy.az/az/news/agro-dairy-successfully-concludes-the-inaugural-summer-x-perience-2025-internship-program",
    image: "https://agrodairy.az/storage/600/WhatsApp-Image-2025-09-12-at-09.41.52.jpeg",
    body: [
      "Proqram çərçivəsində gənclər real iş mühitində bilik və bacarıqlarını inkişaf etdirdilər, komanda ruhunu yaşadılar və öz gələcək karyeraları üçün ilk addımlarını atmaq imkanı əldə etdilər.",
      "Bağlanış tədbirində «Agro Dairy» Qrupun baş icraçı direktoru Niyazi Əmirbəyov gənclərə peşəkar karyera yolunda dəyərli tövsiyələr verərək, onların biliklərinin, hədəflərinin və yaradıcılığının gələcəyin parlaq aqrar liderlərini formalaşdırdığını vurğuladı. Mentorlar və təcrübəçilər isə bu müddət ərzində öyrəndiklərini və yaşadıqları maraqlı anları bölüşdülər.",
    ],
  },
  {
    slug: "agro-dairy-iaom-eurasia-2025",
    title: "Agro Dairy-nin baş icraçı direktoru Niyazi Əmirbəyov IAOM Eurasia 2025 konfransında moderator kimi çıxış edib",
    excerpt: "Niyazi Əmirbəyov Türkiyədəki IAOM Eurasia 2025 konfransının qlobal əmtəə axını panelində moderator olub.",
    iso: "2025-09-05",
    source: "Agro Dairy",
    sourceShort: "Agro Dairy",
    sourceUrl: "https://www.agrodairy.az/az/news/agro-dairy-ceo-niyazi-amirbayov-served-as-moderator-at-iaom-eurasia-2025-conference-in-turkiye",
    image: "https://agrodairy.az/storage/624/520537496_1234178908723535_2480082493015756783_n-(1).jpg",
    body: [
      "Türkiyənin ev sahibliyi etdiyi IAOM Eurasia Konfransı və Sərgisi 2025 çərçivəsində keçirilən «Qlobal Əmtəə Axını: İstehsal Reallıqları, Bazar Reaksiyaları və Hedcinq Strategiyaları» mövzusunda panel görüşündə «Agro Dairy» Qrupun baş icraçı direktoru Niyazi Əmirbəyov moderator qismində çıxış edib.",
      "Panel zamanı qlobal bazarlarda məhsuldarlıq səviyyələri, təchizat riskləri və dəyişən ticarət axınlarının sektora təsirləri müzakirə olunub. Ekspertlər risklərin effektiv idarə olunması və bazar dəyişikliklərinə qarşı dayanıqlı hedcinq strategiyalarının tətbiqinin vacibliyini vurğulayıblar.",
      "Ölkənin aparıcı qida şirkətlərindən biri kimi «Agro Dairy» qlobal kənd təsərrüfatı dəyər zəncirinə töhfə verməkdən və beynəlxalq platformalarda Azərbaycanı uğurla təmsil etməkdən qürur duyur.",
    ],
  },
];
