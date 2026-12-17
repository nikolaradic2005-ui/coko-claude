import type { Card } from '@/lib/types';

const T = {
  sluh: 'Oštećenje sluha i razvoj govora i jezika',
  vizuelna: 'Vizuelna podrška u razvoju govora kod dece oštećenog sluha',
  audio: 'Audiologija (osnove)',
  ci: 'Kohlearni implant i slušni aparati',
  razvoj: 'Razvoj govora i jezika kod dece',
  artik: 'Poremećaji artikulacije',
  mucanje: 'Mucanje',
  sjp: 'Specifični jezički poremećaj',
  disleksija: 'Disleksija i disgrafija',
  afazija: 'Afazija',
  aac: 'AAC (augmentativna i alternativna komunikacija)',
  procena: 'Logopedska procena i dijagnostika',
};

const learn: Card[] = [
  // ---------- LEKCIJE (5) ----------
  {
    id: 'seed_001',
    tip: 'lekcija',
    tag: 'uci',
    tema: T.sluh,
    naslov: 'Zašto rani sluh odlučuje o govoru',
    tekst:
      'Dete uči govor tako što ga prvo dugo sluša. Kada je sluh oštećen, mozak dobija nepotpun zvučni ulaz, pa se sporije razvijaju glasovni sistem, rečnik i gramatika. Slušni sistem je najplastičniji u prvim godinama života, zato je vreme presudno. Cilj je skrining do prvog meseca, dijagnoza do trećeg i početak intervencije do šestog meseca. Što se ranije obezbedi pristup zvuku, to su ishodi u govoru i jeziku povoljniji.',
    primer:
      'Beba od osam meseci ne guguće i ne okreće glavu ka zvuku. Roditelji kažu da je "mirna beba". Rani audiološki pregled otkriva gubitak sluha, a nošenje aparata već u prvoj godini daje bolju šansu za razvoj govora.',
    proveri: true,
    izvor: 'seed',
  },
  {
    id: 'seed_002',
    tip: 'lekcija',
    tag: 'uci',
    tema: T.razvoj,
    naslov: 'Prekretnice u razvoju govora',
    tekst:
      'Većina dece izgovara prvu reč oko prvog rođendana, a oko osamnaestog meseca ima rečnik od pedesetak reči. Zatim sledi nagli porast rečnika, kada dete uči više novih reči nedeljno. Oko druge godine počinje spajanje dve reči, na primer "mama, daj", a do treće godine dete govori kratke rečenice koje većina ljudi razume. Razlike među decom su velike, zato se prekretnice posmatraju kao raspon, a ne kao tačan datum.',
    primer:
      'Dete od 24 meseca ima manje od 50 reči i ne spaja reči. Takvo dete spada u "kasne govornike" i treba ga pratiti i uputiti na logopedsku procenu, jer deo njih ne nadoknadi zaostatak sam.',
    proveri: true,
    izvor: 'seed',
  },
  {
    id: 'seed_003',
    tip: 'lekcija',
    tag: 'uci',
    tema: T.artik,
    naslov: 'Artikulacioni ili fonološki poremećaj',
    tekst:
      'Artikulacioni poremećaj je teškoća u motoričkoj izvedbi pojedinačnog glasa, na primer iskrivljeno S ili R. Fonološki poremećaj je teškoća u pravilima glasovnog sistema: dete ne pravi razliku među glasovima i primenjuje isti obrazac na čitave grupe glasova. Prvi se obično tretira vežbama pozicioniranja i ponavljanja glasa, a drugi radom na kontrastima među glasovima. Razlika je važna jer od nje zavisi izbor terapije.',
    primer:
      'Dete kaže "tuća" umesto "kuća" i "dat" umesto "gad". Svi zadnji glasovi zamenjuju se prednjim, a to je fonološki obrazac (prednjačenje), pa se radi na kontrastu K i T, a ne na pojedinačnom glasu.',
    proveri: true,
    izvor: 'seed',
  },
  {
    id: 'seed_004',
    tip: 'lekcija',
    tag: 'uci',
    tema: T.mucanje,
    naslov: 'Mucanje i normalna nefluentnost',
    tekst:
      'Mala deca u razvoju govora često ponavljaju cele reči ili fraze i to je normalna nefluentnost. Mucanje najčešće obuhvata ponavljanje glasova i slogova, produžavanje glasova i blokade, često uz telesnu napetost i izbegavanje reči. Uzrok nije jedan, pretpostavlja se spoj nasledne osnove, neurorazvojnih i okolinskih činilaca. Roditeljima se savetuje da ne ispravljaju dete i ne govore "uspori", već da mu daju vremena i ostanu mirni.',
    primer:
      'Petogodišnjak počinje rečenice sa "k-k-k-kad idemo", a pri tom steže lice i izbegava reči sa početnim K. To je pokazatelj mucanja, a ne razvojne nefluentnosti, pa je potrebna logopedska procena.',
    proveri: true,
    izvor: 'seed',
  },
  {
    id: 'seed_005',
    tip: 'lekcija',
    tag: 'uci',
    tema: T.afazija,
    naslov: 'Brokina i Vernikeova afazija',
    tekst:
      'Kod Brokine afazije govor je nefluentan, spor i naporan, rečenice su kratke i agramatične, a razumevanje je relativno očuvano. Osoba zna šta želi da kaže, ali teško pronalazi izraz. Kod Vernikeove afazije govor je tečan i melodičan, ali često besmislen, sa parafazijama, dok je razumevanje značajno narušeno. Osoba obično nije svesna svojih grešaka. Ova razlika vodi i različit pristup u terapiji.',
    primer:
      'Pacijent sa Brokinom afazijom: "Ja... šetnja... pas... juče." Pacijent sa Vernikeovom: "Uzeo sam onu stvar što se vrti pa sam ga odneo tamo na to."',
    proveri: true,
    izvor: 'seed',
  },

  // ---------- KVIZOVI (6) ----------
  {
    id: 'seed_006',
    tip: 'kviz',
    tag: 'uci',
    tema: T.audio,
    naslov: 'Audiogram',
    tekst: '',
    pitanje: 'Šta se prikazuje na horizontalnoj osi audiograma?',
    odgovori: [
      'Frekvencija tona u hercima (Hz)',
      'Jačina tona u decibelima (dB)',
      'Vreme trajanja tona u milisekundama',
      'Pritisak u srednjem uhu u paskalima',
    ],
    tacan: 0,
    objasnjenje:
      'Na horizontalnoj osi je frekvencija (od niskih ka visokim tonovima), a na vertikalnoj jačina tona u dB HL.',
    proveri: true,
    izvor: 'seed',
  },
  {
    id: 'seed_007',
    tip: 'kviz',
    tag: 'uci',
    tema: T.ci,
    naslov: 'Kohlearni implant',
    tekst: '',
    pitanje: 'Šta radi kohlearni implant?',
    odgovori: [
      'Pojačava zvuk u spoljašnjem ušnom kanalu',
      'Zamenjuje oštećenu bubnu opnu',
      'Električno nadražuje slušni nerv preko elektroda u pužnici',
      'Leči upalu srednjeg uha',
    ],
    tacan: 2,
    objasnjenje:
      'Implant zaobilazi oštećene ćelije pužnice i električnim impulsima direktno nadražuje završetke slušnog nerva. Slušni aparat, za razliku od njega, samo pojačava zvuk.',
    proveri: true,
    izvor: 'seed',
  },
  {
    id: 'seed_008',
    tip: 'kviz',
    tag: 'uci',
    tema: T.mucanje,
    naslov: 'Obeležja mucanja',
    tekst: '',
    pitanje: 'Šta spada u osnovna obeležja mucanja?',
    odgovori: [
      'Ubrzan govor bez pauza',
      'Ponavljanja glasova i slogova, produžavanja i blokade',
      'Zamena glasa R glasom L',
      'Preglasan govor u svim situacijama',
    ],
    tacan: 1,
    objasnjenje:
      'Ponavljanja, produžavanja i blokade su osnovni oblici nefluentnosti kod mucanja. Zamena R sa L je artikulacioni problem (rotacizam i lambdacizam).',
    proveri: true,
    izvor: 'seed',
  },
  {
    id: 'seed_009',
    tip: 'kviz',
    tag: 'uci',
    tema: T.sjp,
    naslov: 'Dijagnoza SJP',
    tekst: '',
    pitanje: 'Kada se govori o specifičnom jezičkom poremećaju?',
    odgovori: [
      'Kada su jezičke teškoće posledica gubitka sluha',
      'Kada se jezičke teškoće javljaju samo posle povrede glave',
      'Kada su teškoće samo u pisanju',
      'Kada jezičke teškoće nisu objašnjene oštećenjem sluha, intelektualnom ometenošću ili neurološkim stanjem',
    ],
    tacan: 3,
    objasnjenje:
      'SJP se dijagnostikuje kada jezički razvoj značajno zaostaje, a nema drugog očiglednog uzroka kao što su oštećenje sluha ili intelektualna ometenost.',
    proveri: true,
    izvor: 'seed',
  },
  {
    id: 'seed_010',
    tip: 'kviz',
    tag: 'uci',
    tema: T.disleksija,
    naslov: 'Disleksija',
    tekst: '',
    pitanje: 'U čemu je primarna teškoća kod disleksije?',
    odgovori: [
      'Tačno i tečno prepoznavanje reči i dekodiranje',
      'Razumevanje govornog jezika',
      'Motorika šake pri pisanju',
      'Izgovor pojedinačnih glasova',
    ],
    tacan: 0,
    objasnjenje:
      'Disleksija je teškoća čitanja na nivou reči (dekodiranje). Disgrafija se odnosi na pisanje, a motorna komponenta se vezuje za razvojni poremećaj koordinacije.',
    proveri: true,
    izvor: 'seed',
  },
  {
    id: 'seed_011',
    tip: 'kviz',
    tag: 'uci',
    tema: T.procena,
    naslov: 'Standardizovani test',
    tekst: '',
    pitanje: 'Zašto se u logopedskoj proceni koriste standardizovani testovi?',
    odgovori: [
      'Zato što traju kraće od razgovora sa roditeljem',
      'Zato što omogućavaju poređenje rezultata deteta sa normama za uzrast',
      'Zato što ne zahtevaju saradnju deteta',
      'Zato što zamenjuju posmatranje spontanog govora',
    ],
    tacan: 1,
    objasnjenje:
      'Standardizovan postupak i norme omogućavaju poređenje sa vršnjacima. Spontani govor i anamneza i dalje ostaju neophodan deo procene.',
    proveri: true,
    izvor: 'seed',
  },

  // ---------- FLASH (5) ----------
  {
    id: 'seed_012',
    tip: 'flash',
    tag: 'uci',
    tema: T.aac,
    naslov: 'AAC',
    tekst: '',
    prednja: 'AAC',
    zadnja:
      'Augmentativna i alternativna komunikacija: slike, simboli, tabele i uređaji koji dopunjuju ili zamenjuju govor kod osoba sa teškoćama u govoru.',
    proveri: true,
    izvor: 'seed',
  },
  {
    id: 'seed_013',
    tip: 'flash',
    tag: 'uci',
    tema: T.vizuelna,
    naslov: 'Čitanje sa usana',
    tekst: '',
    prednja: 'Čitanje sa usana (labiolektura)',
    zadnja:
      'Razumevanje govora praćenjem pokreta usana i lica. Samo deo glasova je jasno vidljiv, pa se kombinuje sa drugim strategijama.',
    proveri: true,
    izvor: 'seed',
  },
  {
    id: 'seed_014',
    tip: 'flash',
    tag: 'uci',
    tema: T.audio,
    naslov: 'Timpanometrija',
    tekst: '',
    prednja: 'Timpanometrija',
    zadnja:
      'Objektivno merenje pokretljivosti bubne opne i pritiska u srednjem uhu. Pomaže da se otkrije, na primer, tečnost u srednjem uhu.',
    proveri: true,
    izvor: 'seed',
  },
  {
    id: 'seed_015',
    tip: 'flash',
    tag: 'uci',
    tema: T.razvoj,
    naslov: 'Lalanje',
    tekst: '',
    prednja: 'Lalanje (babbling)',
    zadnja:
      'Ponavljanje slogova poput "ba-ba-ba", javlja se u drugoj polovini prve godine i priprema artikulaciju prvih reči.',
    proveri: true,
    izvor: 'seed',
  },
  {
    id: 'seed_016',
    tip: 'flash',
    tag: 'uci',
    tema: T.disleksija,
    naslov: 'Fonološka svesnost',
    tekst: '',
    prednja: 'Fonološka svesnost',
    zadnja:
      'Sposobnost da se uoči i koristi glasovna struktura reči: rimovanje, slogovi i pojedinačni glasovi. Važan je prediktor uspeha u čitanju.',
    proveri: true,
    izvor: 'seed',
  },

  // ---------- POJAM DANA (4) ----------
  {
    id: 'seed_017',
    tip: 'pojam_dana',
    tag: 'uci',
    tema: T.afazija,
    naslov: 'Agramatizam',
    tekst:
      'Izostavljanje ili pogrešna upotreba gramatičkih morfema i funkcionalnih reči, pa govor liči na telegram: samo imenice i glagoli u osnovnom obliku.',
    primer:
      'Koristi se u opisu Brokine afazije, a javlja se i kod nekih dece sa specifičnim jezičkim poremećajem.',
    proveri: true,
    izvor: 'seed',
  },
  {
    id: 'seed_018',
    tip: 'pojam_dana',
    tag: 'uci',
    tema: T.procena,
    naslov: 'Prozodija',
    tekst:
      'Melodija, ritam, naglasak i intonacija govora, odnosno one osobine govora koje nisu vezane za pojedinačne glasove.',
    primer:
      'Procenjuje se kod dizartrije, kod dece sa oštećenjem sluha i u terapiji mucanja, gde se ritam i tempo govora koriste kao tehnike.',
    proveri: true,
    izvor: 'seed',
  },
  {
    id: 'seed_019',
    tip: 'pojam_dana',
    tag: 'uci',
    tema: T.vizuelna,
    naslov: 'Totalna komunikacija',
    tekst:
      'Pristup koji istovremeno koristi više načina sporazumevanja: govor, znakove, gestove, daktilologiju, čitanje sa usana i pisanje.',
    primer:
      'Koristi se u radu sa gluvom i nagluvom decom, kada se želi da dete razume i izrazi se bez obzira na to koji kanal mu najviše odgovara.',
    proveri: true,
    izvor: 'seed',
  },
  {
    id: 'seed_020',
    tip: 'pojam_dana',
    tag: 'uci',
    tema: T.afazija,
    naslov: 'Parafazija',
    tekst:
      'Greška u izboru glasova (fonemska parafazija) ili reči (semantička parafazija) u govoru, na primer "stol" umesto "sto" ili "pas" umesto "mačka".',
    primer:
      'Pojam se koristi pri proceni afazije, posebno kod fluentnih oblika kao što je Vernikeova afazija.',
    proveri: true,
    izvor: 'seed',
  },
];

const chill: Card[] = [
  // ---------- FITNES (4) ----------
  {
    id: 'seed_021',
    tip: 'fitnes',
    tag: 'chill',
    tema: 'Fitnes',
    naslov: '20 čučnjeva, pa skroluj dalje',
    tekst:
      'Ustani. Stopala u širini ramena, kolena prate pravac prstiju, leđa ravna. Dole polako, gore brzo. Dvadeset ponavljanja traju oko minut i probude ceo organizam bolje nego još jedan skrol.',
    izvor: 'seed',
  },
  {
    id: 'seed_022',
    tip: 'fitnes',
    tag: 'chill',
    tema: 'Fitnes',
    naslov: 'Plank 45 sekundi',
    tekst:
      'Laktovi ispod ramena, telo u pravoj liniji od glave do pete, stomak čvrst. Ne spuštaj kukove. Kad forma popusti, prekini i odmori. Čist plank od 30 sekundi vredi više od ljuljavog od dva minuta.',
    izvor: 'seed',
  },
  {
    id: 'seed_023',
    tip: 'fitnes',
    tag: 'chill',
    tema: 'Ishrana',
    naslov: 'Proteini u svakom obroku',
    tekst:
      'Za one koji treniraju snagu često se preporučuje oko 1,6 do 2,2 grama proteina po kilogramu telesne mase dnevno. Najlakše je da raspodeliš unos na tri ili četiri obroka: jaja, jogurt, piletina, riba, grah ili sir.',
    izvor: 'seed',
  },
  {
    id: 'seed_024',
    tip: 'fitnes',
    tag: 'chill',
    tema: 'Fitnes',
    naslov: 'Deset minuta šetnje posle jela',
    tekst:
      'Istraživanja pokazuju da kratka šetnja posle obroka smanjuje skok šećera u krvi i pomaže varenju. Ne mora da bude brza. Bitno je da ustaneš, a ne da sediš za istim stolom još sat vremena.',
    izvor: 'seed',
  },

  // ---------- STIL (3) ----------
  {
    id: 'seed_025',
    tip: 'stil',
    tag: 'chill',
    tema: 'Muški stil',
    naslov: 'Pravilo tri boje',
    tekst:
      'U jednom izdanju koristi najviše tri boje: dve neutralne (crna, bela, siva, teget, bež) i jednu akcentnu. Ovako sve prirodno ide zajedno, a odeća izgleda promišljeno čak i kad je jednostavna.',
    izvor: 'seed',
  },
  {
    id: 'seed_026',
    tip: 'stil',
    tag: 'chill',
    tema: 'Grooming',
    naslov: 'Brijanje bez iritacije',
    tekst:
      'Nikad ne brij suvo. Prvo toplom vodom omekšaj dlaku, nanesi penu ili gel, brij u smeru rasta dlake, a posle isperi hladnom vodom i stavi balzam bez alkohola. Oštrica se menja na pet do sedam brijanja.',
    izvor: 'seed',
  },
  {
    id: 'seed_027',
    tip: 'stil',
    tag: 'chill',
    tema: 'Mirisi',
    naslov: 'Parfem: gde i koliko',
    tekst:
      'Dva do tri špricera su dovoljna: vrat i grudi, eventualno zglobovi. Ne trljaj kožu, jer to kvari gornje note. Sveži mirisi odgovaraju toplom vremenu, a topli i drvenasti zimi. Uvek probaj na koži, a ne na papiriću.',
    izvor: 'seed',
  },

  // ---------- ZANIMLJIVOST (3) ----------
  {
    id: 'seed_028',
    tip: 'zanimljivost',
    tag: 'chill',
    tema: 'Psihologija',
    naslov: 'Zejgarnik efekat',
    tekst:
      'Ruska psihološkinja Bluma Zejgarnik primetila je dvadesetih godina prošlog veka da konobari bolje pamte porudžbine koje još nisu naplaćene. Nedovršeni zadaci ostaju u glavi. Zato je najteže početi, a lakše nastaviti, iako su kasnija ponavljanja ovog nalaza dala mešovite rezultate.',
    izvor: 'seed',
  },
  {
    id: 'seed_029',
    tip: 'zanimljivost',
    tag: 'chill',
    tema: 'Novac',
    naslov: 'Moć složene kamate',
    tekst:
      'Ako mesečno ulažeš 100 evra uz prosečnih 7% godišnje, posle 30 godina imaćeš oko 122.000 evra, a uplatio si 36.000. Većinu zarade napravi vreme, a ne iznos. Naravno, prinos nije zagarantovan i menja se iz godine u godinu.',
    izvor: 'seed',
  },
  {
    id: 'seed_030',
    tip: 'zanimljivost',
    tag: 'chill',
    tema: 'Istorija',
    naslov: 'Kleopatra i piramide',
    tekst:
      'Kleopatra je živela bliže vremenu sletanja na Mesec nego vremenu gradnje Keopsove piramide. Piramida je podignuta oko 2560. godine pre nove ere, Kleopatra je umrla 30. pre nove ere, a Apolo 11 sleteo je 1969. godine, dakle oko 2000 godina kasnije.',
    izvor: 'seed',
  },
];

export const SEED_CARDS: Card[] = [...learn, ...chill];
