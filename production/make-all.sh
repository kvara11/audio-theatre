#!/usr/bin/env bash
# მთელი პიესის ლოკალური გენერაცია: ყველა რეპლიკა ერთხელ, შემდეგ საეჭვოები ახალი დუბლებით. შეწყვეტილს გააგრძელებს.
cd "$(dirname "$0")/.."; export TTS_THREADS=${TTS_THREADS:-6}
two() { npm run -s voices -- "$@" --shard 0/2 & npm run -s voices -- "$@" --shard 1/2 & wait; }
two --takes 1; npm run -s verify
for i in 1 2 3; do echo "== ხელახალი ცდა $i"; two --retry --takes 1; npm run -s verify; done; echo "== დასრულდა"
