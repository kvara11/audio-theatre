# აუდიოთეატრი: დარისპანის გასაჭირი

დავით კლდიაშვილის პიესა ყურსასმენისთვის. პრემიერა ყველასთვის ერთ წუთს იწყება.

## გაშვება

```bash
npm install
cp .env.example .env        # REHEARSAL=1 სამუშაო მიქსის მოსასმენად
npm run build && npm start  # http://localhost:3000
```

| გვერდი | |
|---|---|
| `/` | აფიშა და ბილეთი |
| `/foie` | ფოიე, იხსნება 15 წუთით ადრე |
| `/darbazi` | დარბაზი |
| `/finali` | ტაში, შთაბეჭდილება, ტიტრები |
| `/kulisebi` | მეტრიკები, გასაღები `ADMIN_TOKEN` |
| `/testi?k=VOICE_TEST_TOKEN` | ხმების ბრმა ტესტი |

## ხმა

```bash
production/local-tts/setup.sh    # ერთხელ, ~9 GB
npm run sfx && npm run assets    # ეფექტები და აპის ხმები
production/make-all.sh           # ყველა რეპლიკა, შემოწმება, საეჭვოების გამეორება
npm run mix && npm run package   # მიქსი და HLS
npm run approve -- "სახელი"      # მხოლოდ მოსმენის შემდეგ
```

წესები და პარამეტრები: უნარი `.claude/skills/georgian-audio-theatre`.
ფასიანი პროვაიდერი ჯერ ფასს აჩვენებს და `--approve-usd`-ის გარეშე არ იწყებს.

## შემოწმება

```bash
npm run typecheck && npm test
npm run rehearsal -- --load      # ნამდვილი Chrome, სატესტო თარიღი, 10 მსმენელი
```

## პრემიერის დანიშვნა

`.env`: `PREMIERE_AT=2027-03-12T20:00:00+04:00`, `PUBLIC_URL`, `MAIL_MODE=smtp`, `REHEARSAL` ცარიელი. გადატვირთვა. დღის გეგმა: `docs/PREMIERE-DAY.md`.

ერთი Node პროცესი და SQLite საკმარისია. წინ HTTPS პროქსი სჭირდება, რომელიც `X-Forwarded-For`-ს თვითონ წერს. `/api/audio/*` ფარდის შემდეგ სამუდამოდ იქეშება, ამიტომ CDN-ის დამატება მხოლოდ მისამართის საქმეა. ფარდამდე პასუხი `no-store`-ია.

## დოკუმენტები

`docs/RIGHTS.md` უფლებები · `docs/TEXT-CHANGES.md` ტექსტი · `docs/PREMIERE-DAY.md` დღის გეგმა · `docs/DEVICE-TEST.md` ტელეფონები · `docs/design/` მიმართულებები · `docs/rehearsal/` რეპეტიციის შედეგი · `marketing/` მასალა

HRTF: Bill Gardner, Keith Martin, MIT Media Lab, 1994.
