// Course content. Format of each unit body:
//   # Lesson title EN | Lesson title FR | icon
//   word line:      ka | english; alternatives | français; alternatives | note EN | note FR
//   sentence line:  > ka | english; alternatives | français; alternatives
// Transliteration is generated automatically from the Georgian.
const COURSE = [];
function U(id, color, title, desc, body) { COURSE.push({ id, color, title, desc, body }); }

U("greet", "#2b7fd9", "Greetings | Salutations", "Say hello, thank you and goodbye | Dire bonjour, merci et au revoir", `
# Hello! | Bonjour ! | 👋
გამარჯობა | hello; hi | bonjour; salut | Literally "victory to you". | Littéralement « victoire à toi ».
ნახვამდის | goodbye; bye | au revoir
მადლობა | thank you; thanks | merci
კი | yes | oui | Casual "yes". The formal one is დიახ. | « Oui » familier. Le formel : დიახ.
არა | no | non
> კი, მადლობა | yes, thank you; yes, thanks | oui, merci
> არა, მადლობა | no, thank you; no, thanks | non, merci

# How are you? | Comment ça va ? | 🙂
როგორ ხარ? | how are you? | comment vas-tu ?; comment ça va ?; ça va ?
კარგად | well; fine; good | bien | The usual answer to "how are you?" | La réponse habituelle à « comment ça va ? »
ცუდად | badly; bad; not well | mal
ისე რა | so-so | couci-couça; comme ci comme ça; bof
ბოდიში | sorry; excuse me | pardon; désolé; excusez-moi
> გამარჯობა, როგორ ხარ? | hello, how are you?; hi, how are you? | bonjour, comment vas-tu ?; salut, ça va ?; bonjour, comment ça va ?
> კარგად, მადლობა | fine, thank you; well, thanks; fine, thanks; good, thanks; good, thank you | bien, merci
> შენ როგორ ხარ? | how are you?; and how are you? | et toi, comment vas-tu ?; comment vas-tu ?; et toi, ça va ?

# Polite words | Politesse | 🙏
გთხოვთ | please | s'il vous plaît; s'il te plaît | Polite form. | Forme polie.
დიახ | yes (formal); yes | oui (formel); oui
არაფრის | you're welcome; not at all | de rien; je vous en prie | Literally "of nothing", like French "de rien". | Littéralement « de rien ».
უკაცრავად | excuse me; pardon me | excusez-moi; pardon
დიდი მადლობა | thank you very much; thanks a lot; many thanks | merci beaucoup | Literally "big thanks". | Littéralement « grand merci ».
> დიახ, გთხოვთ | yes, please | oui, s'il vous plaît; oui, s'il te plaît
> უკაცრავად, ბოდიში | excuse me, sorry | excusez-moi, pardon; excusez-moi, désolé

# Good morning | Bonjour du matin | 🌅
დილა მშვიდობისა | good morning | bonjour (le matin); bonjour; bon matin | Literally "morning of peace". | Littéralement « matin de paix ».
საღამო მშვიდობისა | good evening | bonsoir
ღამე მშვიდობისა | good night | bonne nuit
კარგად იყავი | take care; be well | prends soin de toi; porte-toi bien | Informal goodbye, literally "be well". | Au revoir familier, littéralement « sois bien ».
> დილა მშვიდობისა, როგორ ხარ? | good morning, how are you? | bonjour (le matin), comment vas-tu ?; bonjour, comment vas-tu ?; bonjour, comment ça va ?
> ნახვამდის, კარგად იყავი | goodbye, take care | au revoir, prends soin de toi; au revoir, porte-toi bien
`);

U("intro", "#b358f1", "Introductions | Se présenter", "Who you are and where you're from | Qui tu es et d'où tu viens", `
# I and you | Moi et toi | 🧍
მე | I; me | je; moi
შენ | you | tu; toi
ის | he; she; it; he/she; that | il; elle; il/elle; ça | No gender in Georgian: ის = he, she or it. | Pas de genre en géorgien : ის = il ou elle.
ჩვენ | we; us | nous
თქვენ | you (plural); you (formal); you | vous | Also the polite "you". | Aussi le « vous » de politesse.
ისინი | they; them | ils; elles; ils/elles

# My name is | Je m'appelle | 🏷️
სახელი | name; first name | prénom; nom
მქვია | I am called; my name is | je m'appelle | Literally "I am named". | Littéralement « je suis nommé ».
გქვია | you are called; your name is | tu t'appelles
რა გქვია? | what is your name?; what's your name? | comment tu t'appelles ?; comment t'appelles-tu ?
სასიამოვნოა | nice to meet you; pleased to meet you; it's a pleasure | enchanté; enchantée; ravi de te rencontrer
> მე მქვია ანტონი | my name is Anton; I am called Anton; I'm called Anton | je m'appelle Anton
> შენ რა გქვია? | what is your name?; what's your name? | comment tu t'appelles ?; et toi, comment tu t'appelles ?
> ძალიან სასიამოვნოა | very nice to meet you; nice to meet you | enchanté; très heureux de te rencontrer; ravi de te rencontrer

# Where are you from? | D'où viens-tu ? | 🌍
საიდან ხარ? | where are you from? | d'où viens-tu ?; tu viens d'où ?
ვარ | I am; am | je suis
ხარ | you are; are | tu es
საქართველო | Georgia | Géorgie | Georgians call their country Sakartvelo. | Les Géorgiens appellent leur pays Sakartvelo.
საფრანგეთი | France | France
ბელგია | Belgium | Belgique
> მე საფრანგეთიდან ვარ | I am from France; I'm from France | je viens de France; je suis de France
> მე ბელგიიდან ვარ | I am from Belgium; I'm from Belgium | je viens de Belgique; je suis de Belgique
> შენ საიდან ხარ? | where are you from? | d'où viens-tu ?; tu viens d'où ?

# I am... | Je suis... | 🙋
ტურისტი | tourist | touriste
სტუდენტი | student | étudiant; étudiante
ქართველი | Georgian (person); a Georgian; Georgian | Géorgien; Géorgienne; géorgien | A Georgian person. The language is ქართული. | Une personne géorgienne. La langue = ქართული.
ფრანგი | French person; Frenchman; French | Français; Française
ბელგიელი | Belgian | Belge
> მე ვარ ტურისტი | I am a tourist; I'm a tourist | je suis touriste; je suis un touriste
> ის ქართველია | he is Georgian; she is Georgian; he's Georgian; she's Georgian | il est géorgien; elle est géorgienne
> შენ სტუდენტი ხარ? | are you a student? | tu es étudiant ?; es-tu étudiant ?; tu es étudiante ?
`);

U("basics", "#13958f", "This & That | Ceci et cela", "Point at things and people | Montrer les choses et les gens", `
# This is... | C'est... | 👉
ეს | this | ceci; ce; cette; ça
არის | is | est
აქ | here | ici
იქ | there; over there | là; là-bas
რა | what | quoi; que
> რა არის ეს? | what is this?; what's this? | qu'est-ce que c'est ?; c'est quoi ?
> ის იქ არის | he is there; she is there; it is there; it's over there | il est là; elle est là; il est là-bas
> ეს აქ არის | it is here; it's here; this is here | c'est ici; ceci est ici

# Who is it? | Qui est-ce ? | ❓
ვინ | who | qui
კაცი | man | homme
ქალი | woman | femme
ბიჭი | boy | garçon
გოგო | girl | fille
> ვინ არის ის? | who is he?; who is she?; who is that? | qui est-ce ?; qui est-il ?; qui est-elle ?
> ის კაცია | he is a man; that is a man | c'est un homme; il est un homme
> ეს გოგო ქართველია | this girl is Georgian | cette fille est géorgienne

# And, or, but | Et, ou, mais | 🔗
და | and | et | Also means "sister". | Signifie aussi « sœur ».
ან | or | ou
მაგრამ | but | mais
ძალიან | very; really | très; vraiment
კარგი | good; nice; okay | bon; bien; bonne; d'accord | Also "okay!" | Aussi « d'accord ! »
> კაცი და ქალი | a man and a woman; man and woman; the man and the woman | un homme et une femme; homme et femme
> ბიჭი ან გოგო | a boy or a girl; boy or girl | un garçon ou une fille; garçon ou fille
> ძალიან კარგი | very good; very well | très bien; très bon
`);

U("food", "#e0662b", "Food | Nourriture", "Bread, cheese and Georgian dishes | Pain, fromage et plats géorgiens", `
# Bread & cheese | Pain et fromage | 🍞
პური | bread | pain
ყველი | cheese | fromage
ხორცი | meat | viande
კვერცხი | egg | œuf
კარაქი | butter | beurre
> პური და ყველი | bread and cheese | du pain et du fromage; pain et fromage
> ეს ყველია | this is cheese; it is cheese | c'est du fromage; c'est le fromage

# Fruit | Fruits | 🍎
ვაშლი | apple | pomme
მსხალი | pear | poire
ყურძენი | grapes; grape | raisin; raisins
ბანანი | banana | banane
ხილი | fruit | fruit; fruits
> ვაშლი და მსხალი | an apple and a pear; apple and pear | une pomme et une poire; pomme et poire
> ყურძენი ძალიან კარგია | the grapes are very good; grapes are very good | le raisin est très bon

# Vegetables | Légumes | 🥕
ბოსტნეული | vegetables | légumes
პომიდორი | tomato | tomate
კიტრი | cucumber | concombre
კარტოფილი | potato; potatoes | pomme de terre; patate; pommes de terre
ხახვი | onion | oignon
ნიორი | garlic | ail
> პომიდორი და კიტრი | tomato and cucumber; a tomato and a cucumber | tomate et concombre; une tomate et un concombre

# Georgian dishes | Plats géorgiens | 🥟
ხაჭაპური | khachapuri; cheese bread | khatchapouri; pain au fromage | Cheese-filled bread. | Pain fourré au fromage.
ხინკალი | khinkali; dumplings; dumpling | khinkali; raviolis; ravioli | Juicy dumplings: hold the top, no fork! | Gros raviolis juteux : on les tient par le haut, sans fourchette !
მწვადი | mtsvadi; barbecue; grilled meat; shashlik | mtsvadi; brochettes; barbecue; viande grillée | Georgian grilled meat skewers. | Brochettes de viande grillée.
ლობიო | lobio; beans; bean stew | lobio; haricots | Bean stew, or simply "beans". | Ragoût de haricots, ou simplement « haricots ».
ჩურჩხელა | churchkhela | tchourtchkhela | Walnuts dipped in thickened grape juice. | Noix enrobées de jus de raisin épaissi.
გემრიელი | tasty; delicious | délicieux; bon; bonne
> ხაჭაპური ძალიან გემრიელია | khachapuri is very tasty; the khachapuri is very tasty; khachapuri is very delicious | le khatchapouri est très bon; le khatchapouri est délicieux
> ხინკალი და მწვადი | khinkali and mtsvadi; khinkali and barbecue | khinkali et mtsvadi; des khinkali et des brochettes
`);

U("drinks", "#8a5a2b", "Drinks | Boissons", "Coffee, tea, wine and toasts | Café, thé, vin et toasts", `
# Drinks | Boissons | 🥤
წყალი | water | eau
ყავა | coffee | café
ჩაი | tea | thé
რძე | milk | lait
წვენი | juice | jus
> წყალი, გთხოვთ | water, please | de l'eau, s'il vous plaît; de l'eau, s'il te plaît
> ჩაი რძით | tea with milk | thé au lait; du thé au lait

# Wine | Vin | 🍷
ღვინო | wine | vin | Georgia has made wine for 8,000 years. | La Géorgie fait du vin depuis 8 000 ans.
ლუდი | beer | bière
ჭიქა | glass; cup | verre; tasse
ბოთლი | bottle | bouteille
გაუმარჯოს | cheers | santé; à la vôtre; à la tienne | Literally "victory to...". Said at every toast. | Littéralement « victoire à... ». Dit à chaque toast.
> ერთი ჭიქა ღვინო | one glass of wine; a glass of wine | un verre de vin
> ერთი ბოთლი ლუდი | one bottle of beer; a bottle of beer | une bouteille de bière
> გაუმარჯოს საქართველოს! | cheers to Georgia!; to Georgia!; long live Georgia! | à la Géorgie !; vive la Géorgie !

# At the café | Au café | ☕
მინდა | I want; I'd like; I would like | je veux; je voudrais
გინდა? | do you want?; you want? | tu veux ?; veux-tu ?
შაქარი | sugar | sucre
ცხელი | hot | chaud; chaude
ცივი | cold | froid; froide
> მე მინდა ყავა | I want coffee; I want a coffee; I'd like a coffee; I would like a coffee | je veux un café; je voudrais un café; je veux du café
> ჩაი გინდა? | do you want tea?; do you want some tea?; you want tea? | tu veux du thé ?; veux-tu du thé ?; tu veux un thé ?
> ყავა შაქრით | coffee with sugar | café avec du sucre; café sucré
> ცივი წყალი, გთხოვთ | cold water, please | de l'eau froide, s'il vous plaît; de l'eau froide, s'il te plaît
`);

U("num1", "#d9443b", "Numbers 1–10 | Nombres 1–10", "Count to ten | Compter jusqu'à dix", `
# 1 – 5 | 1 – 5 | 5
ერთი | one; 1 | un; une; 1
ორი | two; 2 | deux; 2
სამი | three; 3 | trois; 3
ოთხი | four; 4 | quatre; 4
ხუთი | five; 5 | cinq; 5 | After a number the noun stays singular: ორი ყავა = two coffees. | Après un nombre, le nom reste au singulier : ორი ყავა = deux cafés.
> ორი ყავა, გთხოვთ | two coffees, please | deux cafés, s'il vous plaît; deux cafés, s'il te plaît
> სამი ვაშლი | three apples | trois pommes

# 6 – 10 | 6 – 10 | 10
ექვსი | six; 6 | six; 6
შვიდი | seven; 7 | sept; 7
რვა | eight; 8 | huit; 8
ცხრა | nine; 9 | neuf; 9
ათი | ten; 10 | dix; 10
ნული | zero; 0 | zéro; 0
> ათი ხინკალი | ten khinkali | dix khinkali
> ექვსი კვერცხი | six eggs | six œufs

# How many? | Combien ? | 🔢
რამდენი | how many; how much | combien
რიცხვი | number | nombre
ნომერი | number (phone, room); number | numéro
მეტი | more | plus
ნაკლები | less; fewer | moins
> რამდენი ვაშლი? | how many apples? | combien de pommes ?
> ცოტა მეტი, გთხოვთ | a little more, please; a bit more, please | un peu plus, s'il vous plaît; encore un peu, s'il vous plaît
`);

U("num2", "#c23a6b", "Numbers to 1000 | Nombres jusqu'à 1000", "Georgian counts in twenties | Le géorgien compte par vingtaines", `
# 11 – 15 | 11 – 15 | 🔟
თერთმეტი | eleven; 11 | onze; 11
თორმეტი | twelve; 12 | douze; 12
ცამეტი | thirteen; 13 | treize; 13
თოთხმეტი | fourteen; 14 | quatorze; 14
თხუთმეტი | fifteen; 15 | quinze; 15

# 16 – 20 | 16 – 20 | 20
თექვსმეტი | sixteen; 16 | seize; 16
ჩვიდმეტი | seventeen; 17 | dix-sept; 17
თვრამეტი | eighteen; 18 | dix-huit; 18
ცხრამეტი | nineteen; 19 | dix-neuf; 19
ოცი | twenty; 20 | vingt; 20 | Georgian counts in twenties, a bit like French "quatre-vingts". | Le géorgien compte par vingtaines, comme « quatre-vingts » !

# Tens | Dizaines | 💯
ოცდაათი | thirty; 30 | trente; 30 | "Twenty and ten". | « Vingt et dix ».
ორმოცი | forty; 40 | quarante; 40 | "Two twenties". | « Deux vingtaines ».
ორმოცდაათი | fifty; 50 | cinquante; 50 | "Two twenties and ten". | « Deux vingtaines et dix ».
სამოცი | sixty; 60 | soixante; 60
ოთხმოცი | eighty; 80 | quatre-vingts; 80 | "Four twenties", exactly like French! | « Quatre vingtaines », exactement comme en français !
ასი | a hundred; hundred; one hundred; 100 | cent; 100

# Bigger numbers | Grands nombres | 🧮
ოცდაერთი | twenty-one; twenty one; 21 | vingt et un; 21
ოცდახუთი | twenty-five; twenty five; 25 | vingt-cinq; 25
სამოცდაათი | seventy; 70 | soixante-dix; 70 | "Sixty and ten", like French "soixante-dix". | « Soixante et dix », comme en français.
ოთხმოცდაათი | ninety; 90 | quatre-vingt-dix; 90
ათასი | a thousand; thousand; one thousand; 1000 | mille; 1000
ლარი | lari | lari | The Georgian currency. | La monnaie géorgienne.
> ოცდაათი ლარი | thirty lari; 30 lari | trente lari; 30 lari
> ასი ლარი | a hundred lari; one hundred lari; 100 lari | cent lari; 100 lari
`);

U("family", "#c9a10d", "Family | Famille", "Mother, father, brothers and friends | Mère, père, frères et amis", `
# Parents | Parents | 👪
დედა | mother; mom; mum | mère; maman | Careful: დედა = mother, მამა = father! | Attention : დედა = mère, მამა = père !
მამა | father; dad | père; papa
მშობლები | parents | parents
ოჯახი | family | famille
ჩემი | my; mine | mon; ma; mes
> დედა და მამა | mother and father; mom and dad; mum and dad | mère et père; maman et papa
> ეს არის ჩემი დედა | this is my mother; this is my mom | c'est ma mère; voici ma mère; c'est ma maman
> ჩემი ოჯახი | my family | ma famille

# Siblings | Frères et sœurs | 👫
ძმა | brother | frère
და | sister | sœur | Same word as "and"! | Même mot que « et » !
შვილი | child (son or daughter); child; son; daughter | enfant; fils; fille | Your own child, son or daughter. | Son propre enfant, fils ou fille.
ვაჟი | son | fils
ქალიშვილი | daughter | fille
მყავს | I have (a person or animal); I have | j'ai | Used for people and animals. | Pour les personnes et les animaux.
> მე მყავს ძმა | I have a brother | j'ai un frère
> მე მყავს და | I have a sister | j'ai une sœur

# Grandparents | Grands-parents | 👴
ბებია | grandmother; grandma | grand-mère; mamie
ბაბუა | grandfather; grandpa | grand-père; papi
ბიძა | uncle | oncle
დეიდა | aunt (mother's sister); aunt | tante | Mother's sister. Father's sister is მამიდა. | Sœur de la mère. Sœur du père = მამიდა.
ბავშვი | child; kid | enfant
> ბებია და ბაბუა | grandmother and grandfather; grandma and grandpa | grand-mère et grand-père; mamie et papi
> ჩემი ბიძა | my uncle | mon oncle

# Friends | Amis | 🤝
მეგობარი | friend | ami; amie
შენი | your; yours | ton; ta; tes
მისი | his; her; its | son; sa; ses
ჩვენი | our | notre; nos
ქმარი | husband | mari
ცოლი | wife | femme; épouse
> ის ჩემი მეგობარია | he is my friend; she is my friend; he's my friend; she's my friend | c'est mon ami; c'est mon amie; il est mon ami; elle est mon amie
> ეს შენი ძმაა? | is this your brother? | c'est ton frère ?; est-ce ton frère ?
> ჩვენი ოჯახი დიდია | our family is big | notre famille est grande
`);

U("home", "#5a7d2b", "Home | Maison", "Rooms, furniture and things | Pièces, meubles et objets", `
# The house | La maison | 🏠
სახლი | house; home | maison
ოთახი | room | pièce; chambre
კარი | door | porte
ფანჯარა | window | fenêtre
ბინა | apartment; flat | appartement
> ეს ჩემი სახლია | this is my house; this is my home | c'est ma maison; voici ma maison
> სახლი დიდია | the house is big | la maison est grande

# Rooms | Les pièces | 🛋️
სამზარეულო | kitchen | cuisine
საძინებელი | bedroom | chambre; chambre à coucher
აბაზანა | bathroom; bath | salle de bain; bain
ტუალეტი | toilet; restroom | toilettes; WC
ეზო | yard; courtyard | cour; jardin
> სად არის ტუალეტი? | where is the toilet?; where's the toilet?; where is the bathroom? | où sont les toilettes ?; où sont les WC ?
> დედა სამზარეულოშია | mother is in the kitchen; mom is in the kitchen | maman est dans la cuisine; la mère est dans la cuisine

# Furniture | Meubles | 🛏️
მაგიდა | table | table
სკამი | chair | chaise
საწოლი | bed | lit
დივანი | sofa; couch | canapé
ტელევიზორი | television; TV | télévision; télé
> მაგიდა და სკამი | a table and a chair; table and chair | une table et une chaise
> პური მაგიდაზეა | the bread is on the table | le pain est sur la table

# Things | Objets | 🔑
გასაღები | key | clé; clef
ტელეფონი | phone; telephone | téléphone
წიგნი | book | livre
ჩანთა | bag | sac
სათვალე | glasses | lunettes
> სად არის ჩემი გასაღები? | where is my key?; where's my key? | où est ma clé ?
> წიგნი ჩანთაშია | the book is in the bag | le livre est dans le sac
`);
