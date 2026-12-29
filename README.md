# აუდიოთეატრი

ქართული აუდიოსპექტაკლები ყურსასმენისთვის. მსმენელი რეპერტუარიდან ირჩევს, ბილეთს ყიდულობს და უსმენს.

| სპექტაკლი | | მდგომარეობა |
|---|---|---|
| შიო არაგვისპირელი, „ახალწლის ღამეს“ | 8 წუთი, 5 ხმა | ჩაწერილი და აწყობილია, რეჟისორის დამტკიცებას ელოდება |
| დავით კლდიაშვილი, „დარისპანის გასაჭირი“ | 49 წუთი, 7 ხმა | აფიშაზე „მალე“ წერია: ხმები თავიდან ჩასაწერია |

## გაშვება

```bash
npm install
cp .env.example .env        # REHEARSAL=1: დაუმტკიცებელი მიქსიც უკრავს
npm run build && npm start  # http://localhost:3000
```

| გვერდი | |
|---|---|
| `/` | რეპერტუარი |
| `/akhaltsli` | აფიშა და ბილეთი |
| `/akhaltsli/foie`, `/darbazi`, `/finali` | ფოიე, დარბაზი, ტაში და ტიტრები |
| `/chemi-biletebi` | ნაყიდი ბილეთები |
| `/kulisebi` | სალარო და მოსმენა თითო სპექტაკლზე, გასაღები `ADMIN_TOKEN` |
| `/testi?k=VOICE_TEST_TOKEN` | ხმების ბრმა ტესტი |

## რეპერტუარი

რა იყიდება, როდის და რა ღირს, `repertoire.json` წყვეტს. შეცვლის შემდეგ სერვერი გადატვირთე.

```json
{ "slug": "akhaltsli", "opens": "now", "price": 5 }
```

| `opens` | რას ნიშნავს |
|---|---|
| `"now"` | იყიდება, მსმენელი უსმენს, როცა უნდა |
| `"soon"` | აფიშა ჩანს, ბილეთი არ იყიდება |
| `"2027-03-12T20:00:00+04:00"` | პრემიერა: ყველას ერთად ეწყება, შემდეგ თავისუფალი მოსმენაა |

**ახალი სპექტაკლის დამატება:**

1. სცენარი, როლები და გამოთქმა: `production/plays/<slug>/` (`script.json`, `cast.json`, `lexicon.json`).
2. აფიშის ტექსტი, ფერი, ტიტრები და წერილები: `src/plays/<slug>.json`, ერთი სტრიქონი `src/plays/index.ts`-ში.
3. ხმა: `PLAY=<slug>` ქვემოთ ჩამოთვლილ ბრძანებებთან.
4. ერთი სტრიქონი `repertoire.json`-ში.

გვერდებს, სალაროსა და დარბაზს შეცვლა არ სჭირდება.

## ბილეთი და გადახდა

ხმა და ტექსტი მხოლოდ იმას ეძლევა, ვისაც იმ სპექტაკლის ბილეთი აქვს. ბილეთი ელფოსტაზეც მიდის და მაქსიმუმ 5 მოწყობილობაზე იხსნება.

`PAYMENTS=test` სატესტო სალაროა: ფული არ ჩამოიჭრება და ეკრანზეც ასე წერია. ცარიელი `PAYMENTS` ფასიანი ბილეთის გაყიდვას თიშავს. ნამდვილი ბანკის დასამატებლად ერთი ობიექტია საჭირო `Cashier` ინტერფეისით ([src/lib/pay.ts](src/lib/pay.ts)). ბარათის მონაცემები ამ აპში არ შემოდის.

## ხმის აგებულება

ყოველ რეპლიკას ერთი სრული ჩანაწერი აქვს:

```json
{
  "sceneId": "n1",
  "lineId": "L005.1",
  "characterId": "gigola",
  "text": "რა იყო, ნელა ვერ გააღებ, შვილო, კარებს, რომ ეგრე არ დაარახუნო?",
  "emotion": "weak, tired, gentle",
  "delivery": "natural",
  "pace": "slow",
  "pauseAfterMs": 457,
  "voiceId": "Enceladus",
  "provider": "gemini",
  "model": "gemini-3.8-flash-tts"
}
```

| სად | რა |
|---|---|
| `src/audio/types` | ფორმატი. მოწმდება: გამოტოვებული ან ზედმეტი ველი არ გადის |
| `src/audio/director` | სცენარი და როლები → ჩანაწერი. პერსონაჟს ყველა სცენაში ერთი ხმა აქვს |
| `production/src/providers` | ხმის სერვისები: ლოკალური, Gemini, ElevenLabs |
| `production/src/mix.ts` | პაუზები, სივრცე, ეფექტები, სიმძლავრე |

იცვლება `script.json` (ტექსტი, `emotion`, `delivery`, `pace`, `pauseAfterMs`) და `cast.json` (ხმა). `dialogue.json` მათგან გამოდის: `npm run dialogue`. ყოველი დუბლი იმ ჩანაწერს ინახავს, რომლითაც ჩაიწერა, ამიტომ ცვლილების შემდეგ მხოლოდ შეცვლილი რეპლიკა იწერება თავიდან.

## სპექტაკლის აწყობა

ბრძანებები „დარისპანს“ ეხება. სხვა სპექტაკლისთვის წინ `PLAY=<slug>` დაუწერე.

```bash
npm run sfx && npm run assets                # ეფექტები და აპის ხმები, საერთოა
PLAY=akhaltsli npm run dialogue              # რეპლიკების ჩანაწერები
PLAY=akhaltsli npm run batch                 # Gemini, რამდენიმე რეპლიკა ერთ მოთხოვნაში: ჯერ მხოლოდ ფასი
PLAY=akhaltsli npm run verify                # სიტყვების შემოწმება
PLAY=akhaltsli npm run mix && PLAY=akhaltsli npm run package
PLAY=akhaltsli npm run approve -- "სახელი"   # მხოლოდ მოსმენის შემდეგ
```

ერთი რეპლიკის ახალი დუბლი: `PLAY=akhaltsli npm run voices -- --only L031.1 --again`.
ფასიანი სერვისი ჯერ ფასს აჩვენებს და `--approve-usd`-ის გარეშე არ იწყებს. ლოკალურ ხმასა და შემოწმებას ერთხელ `production/local-tts/setup.sh` სჭირდება (~9 GB).

## შემოწმება

```bash
npm run typecheck && npm test
npm run build
npm run visit -- --load     # ყიდვა, მოსმენა, ოფლაინი, დატვირთვა
npm run rehearsal           # პრემიერა ცხრა მსმენელით
npm run a11y                # ხელმისაწვდომობა
```

ბოლო სამი ნამდვილ Chrome-ს იყენებს, სატესტო ხმასა და დროებით ბაზას. შედეგი `docs/rehearsal/`-შია.

## სერვერზე

ერთი Node პროცესი და SQLite საკმარისია. წინ HTTPS პროქსი სჭირდება, რომელიც `X-Forwarded-For`-ს თვითონ წერს. ხმა ბილეთით იხსნება და `private` ქეშით მიდის, ამიტომ `/api/plays/*` საზიარო ქეშში (CDN) არ უნდა მოხვდეს.

`media/` და `production/**/takes` git-ში არ ინახება: ცალკე სარეზერვო ასლი სჭირდება.

## დოკუმენტები

`docs/RIGHTS.md` უფლებები · `docs/TEXT-CHANGES.md` და `production/plays/akhaltsli/CUTS.md` ტექსტი · `docs/PREMIERE-DAY.md` პრემიერის დღე · `docs/DEVICE-TEST.md` ტელეფონები · `docs/design/` მიმართულებები · `marketing/` მასალა

HRTF: Bill Gardner, Keith Martin, MIT Media Lab, 1994.
