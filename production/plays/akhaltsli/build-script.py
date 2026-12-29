#!/usr/bin/env python3
"""„ახალწლის ღამეს“: მოთხრობიდან სცენარი. ყოველი ფრაგმენტი წყაროში ზუსტად და იმავე რიგით უნდა იდგეს,
თორემ სკრიპტი ჩერდება. ამოჭრილი ტექსტი CUTS.md-ში თვითონ იწერება. გაშვება: python3 build-script.py REVISION"""
import json, os, re, sys
H = os.path.dirname(os.path.abspath(__file__)); SRC = open(H + "/source/wikisource.txt", encoding="utf8").read()
body = SRC[SRC.index("სანთლების ანთების"):SRC.index("[[კატეგორია")]
POS = {"narrator": (0, .8), "magdana": (-38, 1.2), "gigola": (55, 1.4), "shakro": (8, 1.1), "data": (-75, 1.8)}
DOOR = {"az": -85, "dist": 2.4}; OUT = {"az": -95, "dist": 2.6, "room": "balcony"}; FIRE = {"az": -35, "dist": 1.3}; OWL = {"az": 120, "dist": 5, "room": "balcony"}
FIX = {"საროდიოდღა": "საროდისოდღა", "უგოზნაყოდ": "უგოზინაყოდ"}
scenes, n, d = [], 0, 0
def join(f, who):  # ამოჭრილი ადგილის წინ წინადადება უნდა დამთავრდეს
    f = f.rstrip(",") + "." if who == N and f.endswith(",") else f
    return f if f[-1] in ".,!?…:“”" else f + "."
def scene(i, title, present): scenes.append({"id": i, "title": title, "present": present, "ambience": "winter", "items": []})
def say(who, frags, emotion=None, **k):
    global n; n += 1; frags = [frags] if isinstance(frags, str) else frags; s = " ".join(join(f, who) for f in frags[:-1]) + (" " if frags[1:] else "") + frags[-1]
    for a, b in FIX.items(): s = s.replace(a, b)
    # სასვენი ნიშანი ამოჭრის ადგილას: გარე ბრჭყალი ზედმეტია, ბოლო მძიმე წერტილდება. ასოები უცვლელია
    if s.startswith("“") or s.endswith(("”", "”,")): s = re.sub("^“|”,?$", "", s)
    s = re.sub("[,;]$", ".", s) if who == N or s.endswith((",", ";")) else s
    if s[-1] not in ".!?…:": s += "."
    p = {"id": f"L{n:03}.1", "say": s, "emotion": emotion or "", **{x: v for x, v in k.items() if x != "pos"}}
    a, r = POS[who]; scenes[-1]["items"].append({"type": "line", "id": f"L{n:03}", "who": who, "pos": k.get("pos", {"az": a, "dist": r}), "parts": [p]}); FR.extend(frags)
def fx(what, *cues):
    global d; d += 1; scenes[-1]["items"].append({"type": "direction", "id": f"D{d:03}", "dir": what, "sfx": [{"sound": c[0], "pos": c[1], **(c[2] if len(c) > 2 else {})} for c in cues]})
FR = []; N, M, G, S, T = "narrator", "magdana", "gigola", "shakro", "data"; U = {"under": True}

scene("n1", "კარი", "გიგოლა და შაქრო")
say(N, "სანთლების ანთების დროს გიგოლას სახლის ტლანქმა ფიცრის კარებმა გულის გასაგმირავი ჭრიალი მოიღო და უეცრად ერთის ვაი-ვაგლახით კედელს დაეძგერა.", "warm, quiet storytelling")
fx("კარი კედელს ეხეთქება", ("door_creak", DOOR), ("door_slam", DOOR))
say(S, "დედი, დედი!..", "shouting happily", pos={"az": -60, "dist": 1.9}, pauseBeforeMs=150)
say(N, "სახლში ავადმყოფმა გიგოლამ ამ ბრახუნზედ წამოიწია, უნდოდა წამომჯდარიყო, მაგრამ წელი ვეღარ აიტანა და ისევ ისე ბალიშზედ მიესვენა.", "warm, quiet storytelling")
FR[-1], FR[-2] = FR[-2], FR[-1]
say(S, "დამაცალოს იმ შავ-ქალამა!..", "grumbling, sulky", pauseBeforeMs=700)
say(G, "რა იყო, ნელა ვერ გააღებ, შვილო, კარებს, რომ ეგრე არ დაარახუნო?", "weak, tired, gentle")
say(S, "მე ვაყურებინებ იმას!..", "grumbling, sulky")
say(G, "შავ-ქალამ რაღა დაგიშავა, რო ემუქრები?", "weak, slightly amused")
say(S, "ისა, რომ მომატყუილა!", "indignant", pauseBeforeMs=150)
say(G, "ეჰ!.. რა მოგატყუილა, რატომ... სწორედ... არ მეტყვი?!", "out of breath, patient", vocal="<sigh>")
say(S, "იმათ ბოსელში ბიჭები ვიყავით და ვთამაშობდით, ის ჩამოვიდა და მითხრა: “აქ რას აკეთებ, დედა-შენმა თაფლი იყიდაო!..”", "indignant, speaking rapidly")
say(G, "მერე ე მაგაზე ემუქრები?! ეჰ!..", "weak, amused, then sighing")
say(G, "შვილო, შაქრო, კარები მიხურე, თორემ ძალიან ცივა.", "weak, shivering", pauseBeforeMs=900)
say(M, "აბა, თუ მოერევი, ჩემო დათა, შემოიტანე", "calling cheerfully", pos=OUT, pauseBeforeMs=500)
say(S, "აგერ, დედა-ჩემიც მოდის!..", "overjoyed", pauseBeforeMs=200)
fx("შაქრო გარეთ გარბის", ("steps_quick", DOOR))

scene("n2", "საახალწლო კუნძი", "მაგდანა, დათა, გიგოლა და შაქრო")
say(T, ["რა კაი საახალწლო კუნძია, ეს დალოცვილი!..", "ღმერთმანი, ისე დაგუგუნდება, რო..."], "cheerful, hearty", pos=OUT)
fx("დათა კუნძს ფეხს ჰკრავს", ("log", OUT))
say(M, "მაიცა, შენ გენაცვალე, წელი არ იტკინო, ორივემ ავსწიოთ! აჰა, დაიჭი ე ჯამი!", "caring, hurried", pos=OUT)
say(N, ["შაქრო იმათ უკან მისდევდა და სიხარულით დასცქეროდა თაფლით სავსე ჯამს. გულმა აღარ მოუთმინა, ჩაჰყო თითი თაფლში და პირისაკენ გააქანა.", "ვიდრე მაგდანა და დათა სახლში შევიდოდნენ, იმან რამდენჯერმე მოასწრო თითის ჩაყოფა და გალოკვა."], "warm, amused storytelling")
fx("კუნძი შემოაქვთ", ("steps_two", DOOR), ("log", FIRE))
say(M, "მადლობელი, ჩემო დათა!", "catching her breath, grateful")
say(T, "გიგოლა როგორ-ღა არის?", "lowering his voice, concerned")
say(M, ["შენი მტერი და დუშმანი იყოს ისე, როგორც გიგოლაა!..", "ეს სამი დღეა, წამოჯდომას ვეღარ ახერხებს. გულს ძალიან იტკიებს."], "choking back tears, quiet")
say(T, "ღმერთი მოწყალეა, კარგად გახდება!", "reassuring")
say(G, ["დათა, შენა ხარ, ბიჭო!!. ოხ, დედავ!.. ერთხელ რატომ მაინც არ შამოხვალ, ბიჭო!..", "შამოსვლაზე ხომ არ გადაგახდევინებენ?"], "weak but glad, teasing", pauseBeforeMs=600)
say(T, "განა არ შამოვიდოდი, მაგრამ ეს ოხერი დრო ხელთ ვერ ჩავიგდე.", "apologetic, friendly")
say(G, "ეეჰ!.. გული, გული!.. ბიჭო, იქნება, დედა-შენმა იცოდეს რამე, აბა, ერთი ჰკითხე, შენი ჭირიმე, თორემ, ლამის არის, მოვკვდე... რა ვიცი, იქნება, იმისი ხელი წამლად მექცეს და მოვრჩე...", "in pain, pleading, short of breath", vocal="<groan>")
say(T, "თუ-კი იცის რამე, საროდიოდღა შეინახავს თავის ცოდნას? ამაღამვე ვეტყვი.", "warm, firm")
say(G, "თუ მოვრჩი, ღმერთმანი, იმის სიკეთეს გადავიხდი...", "hopeful, weak")
say(M, ["ჰო, ჩემო დათა, არ დაგავიწყდეს,", "ჩვენებიანთ ბაბალეს დავეკითხე და იმან არაყი მასწავლა: “უთუოდ მჭვალი ედგებაო და არაყი ძალიან არგებსო”. გუშინ-წინ დავალევინე და უფრო უარესად გახდა."], "pleading, worried")
say(M, "მას აქეთ ნახველს სისხლი ამოსდის", "whispering, frightened", aside=True, pos={"az": -60, "dist": 1.0})
say(T, "არ დავივიწყებ, ჩემმა მზემ!.. ღამე მშვიდობისათ!", "serious, then warm", pauseBeforeMs=900)
say(G, "მშვიდობა მოგცეს ღმერთმა!", "weak, warm")
say(M, "ხვალ მოდი, დათა!", "warm")
say(T, "მოვალ, თუ გოზინაყს მაჭმევ!", "joking, cheerful", pos=DOOR)
say(M, "მაშ, უგოზნაყოდ როგორ იქნება!", "laughing a little")
fx("დათა მიდის", ("steps_away", DOOR), ("door_close", DOOR))

scene("n3", "გოზინაყი", "მაგდანა, შაქრო და გიგოლა")
say(N, "შაქრო თაფლის ჭამაში ისე იყო გართული, რომ დათას წასვლა ვერ გაიგო და, როცა მაგდანამ თვალი შეასწრო და დაუყვირა, ისე შეკრთა, რომ თითი პირში დარჩა", "warm, amused storytelling")
say(G, ["ადამიანო,", "ხვალისათვის არას ამზადებ?.. ბედნიერი დღეა... ან მტერი მოვა, ან მოკეთე, ყველას დახვედრა უნდა..."], "weak, trying to sound cheerful")
say(M, "ღვთის მოწყალება რაცა გვაქვს, ყველას მოვამზადებ. ქათამს ეხლა მოვხარშავ, გოზინაყსაც გავაკეთებ და სხვა რაღა მოვამზადო? პური კიდევ დღეს გამოვაცხე.", "brisk, tender")
fx("ცეცხლი ძლიერდება", ("fire_up", FIRE))
say(N, ["მაგდანამ გააჩაღა ცეცხლი. საახალწლო კუნძმა ტკბილად დაიწყო გუგუნი.", "შაქრო დედას მოუჯდა გვერდით და იმანაც რჩევა დაუწყო, თუმცა იმდენს არ არჩევდა, რამდენსაც სჭამდა."], "warm, cosy storytelling")
fx("ნიგვზის გარჩევა", ("nuts", FIRE, U))
say(S, ["დედი, ხვალ ახალწელიწადია?", "განა დიდ ჩურჩხელებს მომცემ?.. რა კარგია ჩურჩხელა!.. ისეთი ძალიან მიყვარს ჩურჩხელა, ისეთი, ისეთი, რომ არ ვიცი, როგორ!.."], "excited, dreamy", pos={"az": -12, "dist": 1.0})
say(N, "მაგდანა-კი რაღაცას ჰფიქრობდა და შაქროს ლაპარაკი არ ესმოდა.", "quiet, serious", pauseBeforeMs=700)
say(S, ["დედი,", "ხვალ ჩვენებიანთას წავალ და ისინი კამფეტს მომცემენ."], "with his mouth full, happy", pos={"az": -12, "dist": 1.0})
say(M, "წადი, შვილო, ტაფა მომიტანე!", "absent-minded, gentle", pauseBeforeMs=900)
fx("ტაფა და თაფლი", ("steps_quick", {"az": 20, "dist": 1.8}), ("pan", FIRE), ("honey", FIRE, U))
say(N, ["მაგდანამ ჩაასხა შიგ თაფლი და ცეცხლზე შემოდგა,", "ის ფიქრობდა თავისს ავადმყოფ ქმარზე."], "quiet, serious")
say(M, "“ვაი, თუ აღარ მორჩეს და...”", "whispering to herself, frightened", aside=True, pos={"az": -30, "dist": .7})
say(N, ["ახლაც ერთი წყვილი ცრემლი გადმოვარდა მაგდანას და დაჭრილს ნიგოზში ჩავარდა,", "უეცრად წარმოუდგა გიგოლა კუბოში, თავისი თავი კიდევ - კუბოს თავით, შავებში,"], "quiet, sorrowful")
say(M, "“ღმერთო, მაშორე! ღმერთო, შენ დამიფარე!..”", "terrified, praying under her breath", vocal="<gasp>")
say(S, "დედი, დედი, თაფლი გადმოვა!", "shouting, alarmed", pos={"az": -12, "dist": 1.0}, overlapMs=200)
fx("ტაფას ცეცხლიდან იღებს", ("pan", FIRE))
say(N, "შაქროს სიტყვებმა მაგდანა გამოაფხიზლა. საჩქაროდ გადმოიღო ცეცხლიდან ტაფა", "quick storytelling")
say(M, "მოიცადე, შვილო, თორემ ხელებს დაიფუფქავ.", "gentle warning")
say(N, "შაქრომ იფიქრა:", "amused, conspiratorial")
say(S, "“ეხლა-კი ვეღარ დამინახავსო”,", "whispering slyly", aside=True, pos={"az": 5, "dist": .7}, pauseBeforeMs=100)
say(N, ["და თითი ტაფაში ჩაატაკა.", "დამწვარი თითი მაშინვე პირისაკენ გააქანა, ეგონა, დამიტკბებაო, მაგრამ თითზე მიკრულმა ცხელმა თაფლმა ტუჩები და ენა დაუდაღა."], "amused, then sympathetic", pauseBeforeMs=120)
say(G, "რა მოგივიდათ, რა ამბავია?!.", "startled, groaning")
say(M, ["რა მოგვივიდა, ამასა და ამის თავს, კარგი რამ ეს არის!", "წუწკი კატასავით, საცა არა მგონია, თითს წაჰყოფს,"], "scolding with love")
say(G, ["მოდი ჩემთან, შვილო!", "რაღას მოსჯდომიხარ და არ დაიძინებ, დილაზე ადრე უნდა ადგე... ჩვენი მეკვლე შენ იქნები."], "very tender, tired", pauseBeforeMs=800)

scene("n4", "ბაიყუში", "მაგდანა და გიგოლა")
say(N, ["შაქროს არ ეძინებოდა, მაგრამ რას იზამდა, ხმის ამოუღებლივ წავიდა მამისაკენ და გვერდით მიუწვა.", "მოუვიდა ძილი და ცოტა ხნის შემდეგ ტკბილად ამოუშვა ხვრინვა."], "hushed, slow storytelling")
say(N, ["მაგდანა-კი ისევ ბუხართან იჯდა თავ-ჩაკიდული", "არც გიგოლა იყო დამშვიდებული.", "გიგოლას ისე თავისი თავი არ ენანებოდა, როგორც თავისი ცოლშვილი;"], "hushed, slow storytelling", pauseBeforeMs=1200)
say(G, "აბა, ჩემს ქვრივსა და ობოლს ვინ მოუვლის!”", "whispering, despairing", aside=True, pos={"az": 40, "dist": .7}, pauseBeforeMs=700)
say(N, ["გაახილა თვალები და მძიმედ გადმოჰხედა მაგდანას.", "იმისს მშვენიერს სახეს ცეცხლის ალზედ ლაპლაპი გაჰქონდა."], "hushed, tender")
say(G, ["“განა,", "მაგდანა სხვაზედ გამცვლის?!. ჩემს სიკვდილს შემდეგ სხვას დაუწყებს ხვევნას?! არა, მაგდანა ამას არ იზამს. მაგდანას ისე ვუყვარვარ, რომ სხვაზედ არ გამცვლის!..”"], "whispering, jealous, then reassuring himself", aside=True, pos={"az": 40, "dist": .7}, pauseBeforeMs=700)
say(G, ["“თუ არ გათხოვდა, მაშ რითი ირჩინოს თავი, რითი გამოზარდოს ობოლი... ვაიმე!”"], "whispering, realising, breaking", aside=True, pos={"az": 40, "dist": .7}, pauseBeforeMs=1300)
say(N, "დახუჭა თვალები და ხმის ამოუღებლივ შეევედრა ღმერთს:", "hushed", pauseBeforeMs=700)
say(G, "“ღმერთო, მიშველე...”", "barely audible prayer", aside=True, pos={"az": 40, "dist": .7})
fx("ბაიყუში: „ჭივ-ჭავ!“", ("silence", OWL), ("owl", OWL))
say(N, "ცოლიცა და ქმარიც ამ ხმაზედ შეკრთნენ, გაფითრდნენ,", "hushed, ominous", pauseBeforeMs=500)
fx("ბაიყუში: „ჭივ-ჭაუ!“", ("owl", OWL))
say(G, "გათავდა!..", "hollow, terrified", pauseBeforeMs=500)
say(M, "ფუი, დაგწყევლოს წმინდა გიორგიმ!..", "furious, frightened", pauseBeforeMs=150)
say(M, "აბა თუ ხმა გაიწყვიტოს იმ წყეულმა!", "angry, trembling")
fx("მაგდანა კარისკენ მიდის", ("steps_quick", {"az": -60, "dist": 1.8}))
say(G, "სად მიხვალ?", "faint, frightened", pauseBeforeMs=100)
say(M, "ის წყეული მინდა გავაფრთხო.", "holding back tears", pos={"az": -70, "dist": 1.9})
say(G, ["ეხლა... ეხლა თუნდ გააფრთხე და თუნდ ნუ!..", "ქალო, აქ მოდი!.."], "crying quietly, giving up", pauseBeforeMs=900)
fx("მაგდანა ბრუნდება", ("steps_in", {"az": 20, "dist": 1.5}))
say(N, "ხმის ამოუღებლივ, ცრემლიანის თვალებით ერთმანეთს შესცქეროდნენ ცოლ-ქმარი,", "hushed, very slow")
say(G, "მშვიდობით, ჩემო მაგდან!", "tender farewell, voice breaking", pauseBeforeMs=1800)
say(N, ["გიგოლამ მოჰხვია ორივე ხელი, რაც ძალი და ღონე ჰქონდა, მიიკრა გულზე", "დიდხანს იყვნენ ესე.", "ახლა აღარ ესმოდათ ბაიყუშის ძახილი,"], "hushed, tender, slow", pauseBeforeMs=1500)
fx("ბაიყუში, შორს", ("owl", {"az": 150, "dist": 9, "room": "balcony"}, {"gainDb": -4}))
say(N, "მაგრამ, დახეთ!.. გიგოლას ბედმა ჩქარა უმტყუნა!", "quiet, sorrowful", pauseBeforeMs=900)
fx("მამალი ყივის", ("silence", OWL), ("rooster", {"az": -120, "dist": 5, "room": "balcony"}))
say(N, "გრძნობა დაჰკარგა და, პირველად რომ მამალმა შეჰყივლა, სული განუტევა.", "very quiet, simple, final", pauseBeforeMs=1200)

# შემოწმება და ამოჭრილის სია. პირველი აბზაცი ორად არის გაყოფილი: „დედი, დედი!“ კარის დარტყმას მიჰყვება
at, cuts, ord_ = 0, [], sorted(FR[:3], key=body.index) + FR[3:]
for f in ord_:
    i = body.find(f.rstrip(), at)
    if i < 0: sys.exit("წყაროში ვერ ვიპოვე: " + f)
    g = body[at:i].strip(" \n-–")
    if re.search("[ა-ჰ]", g): cuts.append(g)
    at = i + len(f)
g = body[at:].strip()
if re.search("[ა-ჰ]", g): cuts.append(g)
rev = int(sys.argv[1]); url = "https://ka.wikisource.org/w/index.php?title=ახალწლის_ღამეს&oldid=%d" % rev
json.dump({"version": 1, "title": "ახალწლის ღამეს", "subtitle": "ერთი ღამის ამბავი", "author": "შიო არაგვისპირელი", "source": {"url": url, "revision": rev, "file": "source/wikisource.txt"}, "scenes": scenes}, open(H + "/script.json", "w", encoding="utf8"), ensure_ascii=False, indent=1)
kept = sum(len(f) for f in FR); L = lambda s: len(re.sub("[^ა-ჰ]", "", s))
with open(H + "/CUTS.md", "w", encoding="utf8") as o:
    o.write(f"# „ახალწლის ღამეს“: რა შეიცვალა\n\n**წყარო:** [ვიკიწყარო, რევიზია {rev}]({url}). ასლი: `source/wikisource.txt`.\n\nმოთხრობა 10 წუთამდე შემოკლდა. დარჩა ტექსტის {round(100*sum(L(f) for f in FR)/L(body))}%. არაფერი დამატებულა და სიტყვების რიგი არ შეცვლილა.\n\n")
    o.write("## გასწორებული სიტყვები\n\nორივე ბეჭდვის შეცდომას ჰგავს. ფილოლოგმა დაადასტუროს.\n\n" + "".join(f"- „{a}“ → „{b}“\n" for a, b in FIX.items()))
    o.write("\n## გადაადგილებული\n\n- „დედი, დედი!..“ პირველ აბზაცს შუაში ჩაუჯდა, რომ კარის ბრახუნს მიჰყვეს.\n- ბაიყუშის „ჭივ-ჭავ!“ და „ჭივ-ჭაუ!“ სიტყვით აღარ ითქმის, ხმით ისმის.\n- „მშვიდობა მოგცეს ღმერთმა!“ წყაროში ცოლ-ქმარი ერთად ამბობს, აქ მხოლოდ გიგოლა.\n")
    o.write(f"\n## ამოჭრილი: {len(cuts)} ადგილი\n\n" + "".join(f"{k}. {re.sub(chr(10)+'+', ' / ', c)}\n" for k, c in enumerate(cuts, 1)))
say_ = [p["say"] for s in scenes for i in s["items"] if i["type"] == "line" for p in i["parts"]]
print(len(say_), "რეპლიკა", sum(map(len, say_)), "ნიშანი;", len(cuts), "ამოჭრილი")
