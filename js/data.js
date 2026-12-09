// Course content for Kartuli.
// Transliteration: apostrophe marks an ejective (glottalised) consonant: k' p' t' ts' ch' q'.
// Unmarked k, p, t, ts, ch are aspirated (a small puff of air, like English).

const ALPHABET = [
  { ka: "ა", tr: "a",   hint: "a as in 'father'" },
  { ka: "ბ", tr: "b",   hint: "b as in 'bed'" },
  { ka: "გ", tr: "g",   hint: "g as in 'go'" },
  { ka: "დ", tr: "d",   hint: "d as in 'dog'" },
  { ka: "ე", tr: "e",   hint: "e as in 'bed'" },
  { ka: "ვ", tr: "v",   hint: "v as in 'van'" },
  { ka: "ზ", tr: "z",   hint: "z as in 'zoo'" },
  { ka: "თ", tr: "t",   hint: "t as in 'top' (with a puff of air)" },
  { ka: "ი", tr: "i",   hint: "i as in 'machine'" },
  { ka: "კ", tr: "k'",  hint: "ejective k: sharp, no puff of air" },
  { ka: "ლ", tr: "l",   hint: "l as in 'look'" },
  { ka: "მ", tr: "m",   hint: "m as in 'man'" },
  { ka: "ნ", tr: "n",   hint: "n as in 'no'" },
  { ka: "ო", tr: "o",   hint: "o as in 'pot' / 'or'" },
  { ka: "პ", tr: "p'",  hint: "ejective p: sharp, no puff of air" },
  { ka: "ჟ", tr: "zh",  hint: "like the s in 'measure'" },
  { ka: "რ", tr: "r",   hint: "rolled / tapped r" },
  { ka: "ს", tr: "s",   hint: "s as in 'sun'" },
  { ka: "ტ", tr: "t'",  hint: "ejective t: sharp, no puff of air" },
  { ka: "უ", tr: "u",   hint: "u as in 'rule'" },
  { ka: "ფ", tr: "p",   hint: "p as in 'pot' (with a puff of air)" },
  { ka: "ქ", tr: "k",   hint: "k as in 'kite' (with a puff of air)" },
  { ka: "ღ", tr: "gh",  hint: "a gargled g, like French r" },
  { ka: "ყ", tr: "q'",  hint: "a deep ejective k from the back of the throat" },
  { ka: "შ", tr: "sh",  hint: "sh as in 'ship'" },
  { ka: "ჩ", tr: "ch",  hint: "ch as in 'church' (with a puff of air)" },
  { ka: "ც", tr: "ts",  hint: "ts as in 'cats' (with a puff of air)" },
  { ka: "ძ", tr: "dz",  hint: "dz as in 'adze'" },
  { ka: "წ", tr: "ts'", hint: "ejective ts: sharp, no puff of air" },
  { ka: "ჭ", tr: "ch'", hint: "ejective ch: sharp, no puff of air" },
  { ka: "ხ", tr: "kh",  hint: "like ch in Scottish 'loch'" },
  { ka: "ჯ", tr: "j",   hint: "j as in 'jam'" },
  { ka: "ჰ", tr: "h",   hint: "h as in 'hat'" },
];

// Vocabulary. `alt` = other accepted English answers when typing.
const WORDS = {
  // Greetings
  hello:      { ka: "გამარჯობა", tr: "gamarjoba", en: "hello", alt: ["hi"] },
  bye:        { ka: "ნახვამდის", tr: "nakhvamdis", en: "goodbye", alt: ["bye", "good bye"] },
  thanks:     { ka: "მადლობა", tr: "madloba", en: "thank you", alt: ["thanks"] },
  please:     { ka: "გთხოვთ", tr: "gtkhovt", en: "please", note: "Polite form. Also means 'I ask you'." },
  yes:        { ka: "კი", tr: "k'i", en: "yes", note: "Casual 'yes'. The formal one is დიახ (diakh)." },
  yesFormal:  { ka: "დიახ", tr: "diakh", en: "yes (formal)", alt: ["yes"] },
  no:         { ka: "არა", tr: "ara", en: "no" },
  sorry:      { ka: "ბოდიში", tr: "bodishi", en: "sorry", alt: ["excuse me"] },
  howAreYou:  { ka: "როგორ ხარ?", tr: "rogor khar?", en: "how are you?", alt: ["how are you"] },
  well:       { ka: "კარგად", tr: "k'argad", en: "well", alt: ["fine", "good"], note: "The usual answer to 'how are you?'" },
  goodMorning:{ ka: "დილა მშვიდობისა", tr: "dila mshvidobisa", en: "good morning", note: "Literally 'morning of peace'." },
  goodNight:  { ka: "ღამე მშვიდობისა", tr: "ghame mshvidobisa", en: "good night" },
  niceMeet:   { ka: "სასიამოვნოა", tr: "sasiamovnoa", en: "nice to meet you", alt: ["pleasure", "it's a pleasure", "it is a pleasure", "pleased to meet you"] },

  // About me
  I:          { ka: "მე", tr: "me", en: "I", alt: ["me"] },
  you:        { ka: "შენ", tr: "shen", en: "you" },
  heShe:      { ka: "ის", tr: "is", en: "he / she", alt: ["he", "she", "he/she", "it", "that"], note: "Georgian has no gender: ის means he, she, it or that." },
  my:         { ka: "ჩემი", tr: "chemi", en: "my", alt: ["mine"] },
  your:       { ka: "შენი", tr: "sheni", en: "your", alt: ["yours"] },
  name:       { ka: "სახელი", tr: "sakheli", en: "name" },
  amCalled:   { ka: "მქვია", tr: "mkvia", en: "I am called", alt: ["my name is", "i'm called"] },
  areCalled:  { ka: "გქვია", tr: "gkvia", en: "you are called", alt: ["your name is", "you're called"] },
  georgian:   { ka: "ქართული", tr: "kartuli", en: "Georgian", alt: ["georgian language"], note: "Georgians call their own language Kartuli." },
  english:    { ka: "ინგლისური", tr: "inglisuri", en: "English" },
  understand: { ka: "მესმის", tr: "mesmis", en: "I understand", alt: ["i hear"] },
  aLittle:    { ka: "ცოტა", tr: "tsota", en: "a little", alt: ["little", "a bit", "some"] },
  tourist:    { ka: "ტურისტი", tr: "t'urist'i", en: "tourist" },

  // Food & drink
  water:      { ka: "წყალი", tr: "ts'q'ali", en: "water" },
  bread:      { ka: "პური", tr: "p'uri", en: "bread" },
  wine:       { ka: "ღვინო", tr: "ghvino", en: "wine", note: "Georgia is one of the oldest wine-making places in the world." },
  coffee:     { ka: "ყავა", tr: "q'ava", en: "coffee" },
  tea:        { ka: "ჩაი", tr: "chai", en: "tea" },
  milk:       { ka: "რძე", tr: "rdze", en: "milk" },
  cheese:     { ka: "ყველი", tr: "q'veli", en: "cheese" },
  meat:       { ka: "ხორცი", tr: "khortsi", en: "meat" },
  apple:      { ka: "ვაშლი", tr: "vashli", en: "apple" },
  khachapuri: { ka: "ხაჭაპური", tr: "khach'ap'uri", en: "khachapuri", alt: ["cheese bread"], note: "Cheese-filled bread." },
  khinkali:   { ka: "ხინკალი", tr: "khink'ali", en: "khinkali", alt: ["dumpling", "dumplings"], note: "Juicy dumplings. Hold the top, don't use a fork!" },
  tasty:      { ka: "გემრიელი", tr: "gemrieli", en: "tasty", alt: ["delicious"] },
  want:       { ka: "მინდა", tr: "minda", en: "I want", alt: ["want", "i would like"] },
  bill:       { ka: "ანგარიში", tr: "angarishi", en: "bill", alt: ["the bill", "check", "the check"] },
  cheers:     { ka: "გაუმარჯოს", tr: "gaumarjos", en: "cheers", alt: ["cheers!"], note: "Literally 'victory to...'. Said at every toast." },

  // Numbers
  one:        { ka: "ერთი", tr: "erti", en: "one", alt: ["1"] },
  two:        { ka: "ორი", tr: "ori", en: "two", alt: ["2"] },
  three:      { ka: "სამი", tr: "sami", en: "three", alt: ["3"] },
  four:       { ka: "ოთხი", tr: "otkhi", en: "four", alt: ["4"] },
  five:       { ka: "ხუთი", tr: "khuti", en: "five", alt: ["5"] },
  six:        { ka: "ექვსი", tr: "ekvsi", en: "six", alt: ["6"] },
  seven:      { ka: "შვიდი", tr: "shvidi", en: "seven", alt: ["7"] },
  eight:      { ka: "რვა", tr: "rva", en: "eight", alt: ["8"] },
  nine:       { ka: "ცხრა", tr: "tskhra", en: "nine", alt: ["9"] },
  ten:        { ka: "ათი", tr: "ati", en: "ten", alt: ["10"] },
  howMuch:    { ka: "რამდენი", tr: "ramdeni", en: "how much", alt: ["how many"] },
  lari:       { ka: "ლარი", tr: "lari", en: "lari", note: "The Georgian currency. After a number, nouns stay singular: ხუთი ლარი = five lari." },

  // Family
  mother:     { ka: "დედა", tr: "deda", en: "mother", alt: ["mom", "mum", "mama"], note: "Careful: დედა = mother, მამა = father!" },
  father:     { ka: "მამა", tr: "mama", en: "father", alt: ["dad"] },
  brother:    { ka: "ძმა", tr: "dzma", en: "brother" },
  sister:     { ka: "და", tr: "da", en: "sister", note: "და also means 'and'." },
  child:      { ka: "შვილი", tr: "shvili", en: "child", alt: ["son", "daughter", "kid"] },
  friend:     { ka: "მეგობარი", tr: "megobari", en: "friend" },
  family:     { ka: "ოჯახი", tr: "ojakhi", en: "family" },
  grandma:    { ka: "ბებია", tr: "bebia", en: "grandmother", alt: ["grandma", "granny"] },
  grandpa:    { ka: "ბაბუა", tr: "babua", en: "grandfather", alt: ["grandpa"] },

  // Around town
  house:      { ka: "სახლი", tr: "sakhli", en: "house", alt: ["home"] },
  city:       { ka: "ქალაქი", tr: "kalaki", en: "city", alt: ["town"] },
  street:     { ka: "ქუჩა", tr: "kucha", en: "street" },
  car:        { ka: "მანქანა", tr: "mankana", en: "car" },
  shop:       { ka: "მაღაზია", tr: "maghazia", en: "shop", alt: ["store"] },
  market:     { ka: "ბაზარი", tr: "bazari", en: "market", alt: ["bazaar"] },
  restaurant: { ka: "რესტორანი", tr: "rest'orani", en: "restaurant" },
  toilet:     { ka: "ტუალეტი", tr: "t'ualet'i", en: "toilet", alt: ["bathroom", "restroom"] },
  hotel:      { ka: "სასტუმრო", tr: "sast'umro", en: "hotel" },
  where:      { ka: "სად", tr: "sad", en: "where" },
  is:         { ka: "არის", tr: "aris", en: "is" },
  this:       { ka: "ეს", tr: "es", en: "this" },
  left:       { ka: "მარცხნივ", tr: "martskhniv", en: "left", alt: ["to the left", "on the left"] },
  right:      { ka: "მარჯვნივ", tr: "marjvniv", en: "right", alt: ["to the right", "on the right"] },
  straight:   { ka: "პირდაპირ", tr: "p'irdap'ir", en: "straight ahead", alt: ["straight"] },
  georgia:    { ka: "საქართველო", tr: "sakartvelo", en: "Georgia", note: "Georgians call their country Sakartvelo." },
  tbilisi:    { ka: "თბილისი", tr: "tbilisi", en: "Tbilisi" },

  // Describing
  big:        { ka: "დიდი", tr: "didi", en: "big", alt: ["large"] },
  small:      { ka: "პატარა", tr: "p'at'ara", en: "small", alt: ["little"] },
  beautiful:  { ka: "ლამაზი", tr: "lamazi", en: "beautiful", alt: ["pretty"] },
  good:       { ka: "კარგი", tr: "k'argi", en: "good" },
  bad:        { ka: "ცუდი", tr: "tsudi", en: "bad" },
  hot:        { ka: "ცხელი", tr: "tskheli", en: "hot" },
  cold:       { ka: "ცივი", tr: "tsivi", en: "cold" },
  very:       { ka: "ძალიან", tr: "dzalian", en: "very", alt: ["really"] },
  red:        { ka: "წითელი", tr: "ts'iteli", en: "red" },
  white:      { ka: "თეთრი", tr: "tetri", en: "white" },
  black:      { ka: "შავი", tr: "shavi", en: "black" },
  green:      { ka: "მწვანე", tr: "mts'vane", en: "green" },
  blue:       { ka: "ლურჯი", tr: "lurji", en: "blue" },
  yellow:     { ka: "ყვითელი", tr: "q'viteli", en: "yellow" },
  cat:        { ka: "კატა", tr: "k'at'a", en: "cat" },
  dog:        { ka: "ძაღლი", tr: "dzaghli", en: "dog" },
  horse:      { ka: "ცხენი", tr: "tskheni", en: "horse" },

  // Time & questions
  today:      { ka: "დღეს", tr: "dghes", en: "today" },
  tomorrow:   { ka: "ხვალ", tr: "khval", en: "tomorrow" },
  yesterday:  { ka: "გუშინ", tr: "gushin", en: "yesterday" },
  now:        { ka: "ახლა", tr: "akhla", en: "now" },
  day:        { ka: "დღე", tr: "dghe", en: "day" },
  night:      { ka: "ღამე", tr: "ghame", en: "night" },
  morning:    { ka: "დილა", tr: "dila", en: "morning" },
  evening:    { ka: "საღამო", tr: "saghamo", en: "evening" },
  what:       { ka: "რა", tr: "ra", en: "what" },
  who:        { ka: "ვინ", tr: "vin", en: "who" },
  when:       { ka: "როდის", tr: "rodis", en: "when" },
  why:        { ka: "რატომ", tr: "rat'om", en: "why" },
};

// Sentences: Georgian tokens are split on spaces; punctuation is ignored when checking.
const SENTENCES = {
  greet1: { ka: "გამარჯობა, როგორ ხარ?", tr: "gamarjoba, rogor khar?", en: "Hello, how are you?" },
  greet2: { ka: "კარგად, მადლობა", tr: "k'argad, madloba", en: "Fine, thank you", alt: ["Well, thank you", "Fine, thanks", "Well, thanks", "Good, thanks", "Good, thank you"] },
  greet3: { ka: "ბოდიში, არა", tr: "bodishi, ara", en: "Sorry, no" },
  greet4: { ka: "დილა მშვიდობისა, დედა", tr: "dila mshvidobisa, deda", en: "Good morning, mother", alt: ["Good morning, mom", "Good morning, mum"] },

  me1: { ka: "მე მქვია ანტონი", tr: "me mkvia ant'oni", en: "My name is Anton", alt: ["I am called Anton", "I'm called Anton"] },
  me2: { ka: "შენ რა გქვია?", tr: "shen ra gkvia?", en: "What is your name?", alt: ["What's your name?", "What are you called?"] },
  me3: { ka: "მე ვსწავლობ ქართულს", tr: "me vsts'avlob kartuls", en: "I am learning Georgian", alt: ["I'm learning Georgian", "I study Georgian", "I learn Georgian"] },
  me4: { ka: "მე არ მესმის", tr: "me ar mesmis", en: "I don't understand", alt: ["I do not understand"] },
  me5: { ka: "ჩემი სახელია ანტონი", tr: "chemi sakhelia ant'oni", en: "My name is Anton" },
  me6: { ka: "მე ვარ ტურისტი", tr: "me var t'urist'i", en: "I am a tourist", alt: ["I'm a tourist"] },

  food1: { ka: "მე მინდა ყავა", tr: "me minda q'ava", en: "I want coffee", alt: ["I want a coffee", "I would like coffee", "I would like a coffee"] },
  food2: { ka: "წყალი, გთხოვთ", tr: "ts'q'ali, gtkhovt", en: "Water, please" },
  food3: { ka: "ღვინო ძალიან გემრიელია", tr: "ghvino dzalian gemrielia", en: "The wine is very tasty", alt: ["The wine is very delicious", "Wine is very tasty", "Wine is very delicious"] },
  food4: { ka: "ანგარიში, გთხოვთ", tr: "angarishi, gtkhovt", en: "The bill, please", alt: ["Bill, please", "The check, please", "Check, please"] },
  food5: { ka: "მე მინდა ხაჭაპური და ჩაი", tr: "me minda khach'ap'uri da chai", en: "I want khachapuri and tea", alt: ["I want a khachapuri and tea", "I want khachapuri and a tea"] },

  num1: { ka: "რამდენი ღირს?", tr: "ramdeni ghirs?", en: "How much does it cost?", alt: ["How much is it?", "How much?"] },
  num2: { ka: "ხუთი ლარი", tr: "khuti lari", en: "Five lari" },
  num3: { ka: "ორი ხაჭაპური, გთხოვთ", tr: "ori khach'ap'uri, gtkhovt", en: "Two khachapuri, please" },
  num4: { ka: "ათი ხინკალი", tr: "ati khink'ali", en: "Ten khinkali" },

  fam1: { ka: "ეს არის ჩემი დედა", tr: "es aris chemi deda", en: "This is my mother", alt: ["This is my mom", "This is my mum"] },
  fam2: { ka: "მე მყავს ძმა", tr: "me mq'avs dzma", en: "I have a brother" },
  fam3: { ka: "დედა და მამა", tr: "deda da mama", en: "Mother and father", alt: ["Mom and dad", "Mum and dad"] },
  fam4: { ka: "ის ჩემი მეგობარია", tr: "is chemi megobaria", en: "He is my friend", alt: ["She is my friend", "He's my friend", "She's my friend"] },

  town1: { ka: "სად არის ტუალეტი?", tr: "sad aris t'ualet'i?", en: "Where is the toilet?", alt: ["Where's the toilet?", "Where is the bathroom?"] },
  town2: { ka: "სად არის სასტუმრო?", tr: "sad aris sast'umro?", en: "Where is the hotel?", alt: ["Where's the hotel?"] },
  town3: { ka: "თბილისი ლამაზი ქალაქია", tr: "tbilisi lamazi kalakia", en: "Tbilisi is a beautiful city", alt: ["Tbilisi is a pretty city"] },
  town4: { ka: "მაღაზია მარცხნივ არის", tr: "maghazia martskhniv aris", en: "The shop is on the left", alt: ["The shop is to the left", "The store is on the left"] },

  desc1: { ka: "ძაღლი დიდია", tr: "dzaghli didia", en: "The dog is big", alt: ["The dog is large", "Dog is big"] },
  desc2: { ka: "კატა პატარაა", tr: "k'at'a p'at'araa", en: "The cat is small", alt: ["The cat is little", "Cat is small"] },
  desc3: { ka: "ყავა ცხელია", tr: "q'ava tskhelia", en: "The coffee is hot", alt: ["Coffee is hot"] },
  desc4: { ka: "საქართველო ძალიან ლამაზია", tr: "sakartvelo dzalian lamazia", en: "Georgia is very beautiful", alt: ["Georgia is very pretty"] },
  desc5: { ka: "წითელი ღვინო", tr: "ts'iteli ghvino", en: "Red wine" },

  time1: { ka: "რა არის ეს?", tr: "ra aris es?", en: "What is this?", alt: ["What's this?"] },
  time2: { ka: "სად ხარ ახლა?", tr: "sad khar akhla?", en: "Where are you now?" },
  time3: { ka: "დღეს ცივა", tr: "dghes tsiva", en: "It is cold today", alt: ["It's cold today", "Today it is cold", "Today it's cold"] },
  time4: { ka: "ხვალ თბილისში", tr: "khval tbilisshi", en: "Tomorrow in Tbilisi" },
};

const UNITS = [
  {
    id: "alpha", title: "The Alphabet", desc: "Read Mkhedruli: the 33 Georgian letters", color: "#1f8a5b",
    lessons: [
      { id: "a1", title: "Letters 1", icon: "ა", type: "alphabet", letters: ["ა","ბ","გ","დ","ე","ვ","ზ","თ"] },
      { id: "a2", title: "Letters 2", icon: "ი", type: "alphabet", letters: ["ი","კ","ლ","მ","ნ","ო","პ","ჟ"] },
      { id: "a3", title: "Letters 3", icon: "რ", type: "alphabet", letters: ["რ","ს","ტ","უ","ფ","ქ","ღ","ყ"] },
      { id: "a4", title: "Letters 4", icon: "შ", type: "alphabet", letters: ["შ","ჩ","ც","ძ","წ","ჭ","ხ","ჯ","ჰ"] },
    ],
  },
  {
    id: "greet", title: "Greetings", desc: "Say hello, thank you and goodbye", color: "#2b7fd9",
    lessons: [
      { id: "g1", title: "Hello!", icon: "👋", words: ["hello","bye","thanks","yes","no"], sentences: ["greet3"] },
      { id: "g2", title: "How are you?", icon: "🙂", words: ["howAreYou","well","sorry","please","yesFormal"], sentences: ["greet1","greet2"] },
      { id: "g3", title: "Good morning", icon: "🌅", words: ["goodMorning","goodNight","niceMeet"], sentences: ["greet1","greet2","greet4"], review: ["hello","bye","thanks"] },
    ],
  },
  {
    id: "me", title: "About Me", desc: "Introduce yourself", color: "#b358f1",
    lessons: [
      { id: "m1", title: "I and you", icon: "🧍", words: ["I","you","heShe","my","your"], sentences: [] },
      { id: "m2", title: "My name is", icon: "🏷️", words: ["name","amCalled","areCalled","tourist"], sentences: ["me1","me2","me5","me6"] },
      { id: "m3", title: "Languages", icon: "🗣️", words: ["georgian","english","understand","aLittle"], sentences: ["me3","me4"] },
    ],
  },
  {
    id: "food", title: "Food & Drink", desc: "Order like a local at the supra", color: "#e0662b",
    lessons: [
      { id: "f1", title: "Drinks", icon: "☕", words: ["water","coffee","tea","milk","wine"], sentences: ["food2"] },
      { id: "f2", title: "Food", icon: "🥟", words: ["bread","cheese","meat","apple","khachapuri","khinkali"], sentences: [] },
      { id: "f3", title: "At the table", icon: "🍷", words: ["want","tasty","bill","cheers"], sentences: ["food1","food3","food4","food5"] },
    ],
  },
  {
    id: "num", title: "Numbers", desc: "Count to ten and pay in lari", color: "#d9443b",
    lessons: [
      { id: "n1", title: "1 – 5", icon: "5", words: ["one","two","three","four","five"], sentences: [] },
      { id: "n2", title: "6 – 10", icon: "10", words: ["six","seven","eight","nine","ten"], sentences: ["num4"] },
      { id: "n3", title: "Shopping", icon: "💵", words: ["howMuch","lari"], sentences: ["num1","num2","num3"], review: ["two","five","ten"] },
    ],
  },
  {
    id: "fam", title: "Family", desc: "Mother, father and friends", color: "#c9a10d",
    lessons: [
      { id: "fa1", title: "Parents", icon: "👪", words: ["mother","father","family","grandma","grandpa"], sentences: ["fam3"] },
      { id: "fa2", title: "Siblings & friends", icon: "🤝", words: ["brother","sister","child","friend"], sentences: ["fam1","fam2","fam4"] },
    ],
  },
  {
    id: "town", title: "Around Town", desc: "Find your way in Tbilisi", color: "#13958f",
    lessons: [
      { id: "t1", title: "Places", icon: "🏙️", words: ["house","city","street","car","georgia","tbilisi"], sentences: [] },
      { id: "t2", title: "Where is…?", icon: "📍", words: ["where","is","this","toilet","hotel","shop"], sentences: ["town1","town2"] },
      { id: "t3", title: "Directions", icon: "🧭", words: ["left","right","straight","market","restaurant"], sentences: ["town3","town4"] },
    ],
  },
  {
    id: "desc", title: "Describing", desc: "Big, small, colours and animals", color: "#7a5cd6",
    lessons: [
      { id: "d1", title: "Adjectives", icon: "📏", words: ["big","small","beautiful","good","bad","very"], sentences: ["desc4"] },
      { id: "d2", title: "Animals", icon: "🐕", words: ["cat","dog","horse","hot","cold"], sentences: ["desc1","desc2","desc3"] },
      { id: "d3", title: "Colours", icon: "🎨", words: ["red","white","black","green","blue","yellow"], sentences: ["desc5"] },
    ],
  },
  {
    id: "time", title: "Time & Questions", desc: "Today, tomorrow, who, what, why", color: "#4f6b85",
    lessons: [
      { id: "ti1", title: "Days", icon: "📅", words: ["today","tomorrow","yesterday","now","day","night"], sentences: ["time3","time4"] },
      { id: "ti2", title: "Questions", icon: "❓", words: ["what","who","when","why","morning","evening"], sentences: ["time1","time2"] },
    ],
  },
];
