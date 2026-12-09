// Reader: short graded texts in the spirit of Deda Ena (original texts, written for this app).
// Each text body: one sentence per line   ka | english | français
// Word meanings come from GLOSS below (inflected forms), then from the course vocabulary.
const READER = [];
function R(id, level, title, body) { READER.push({ id, level, title, body }); }

R("ia", 1, "აი ია | Here is a violet | Voici une violette", `
აი ია. | Here is a violet. | Voici une violette.
ია ლამაზია. | The violet is beautiful. | La violette est belle.
ია ტყეშია. | The violet is in the forest. | La violette est dans la forêt.
დედას ია უყვარს. | Mother loves violets. | Maman aime les violettes.
ეს ია დედისთვისაა. | This violet is for mother. | Cette violette est pour maman.
`);

R("deda", 1, "დედა და მამა | Mother and father | Maman et papa", `
ეს დედაა. | This is mother. | C'est maman.
ეს მამაა. | This is father. | C'est papa.
დედა და მამა სახლში არიან. | Mother and father are at home. | Maman et papa sont à la maison.
დედა წიგნს კითხულობს. | Mother is reading a book. | Maman lit un livre.
მამა ჩაის სვამს. | Father is drinking tea. | Papa boit du thé.
ჩემი ოჯახი ძალიან მიყვარს. | I love my family very much. | J'aime beaucoup ma famille.
`);

R("bebia", 1, "ბებია | Grandma | Mamie", `
ბებია სოფელში ცხოვრობს. | Grandma lives in the village. | Mamie habite au village.
ბებიას დიდი ეზო აქვს. | Grandma has a big yard. | Mamie a une grande cour.
ეზოში ბევრი ყვავილია. | There are many flowers in the yard. | Il y a beaucoup de fleurs dans la cour.
ბებია ხაჭაპურს აცხობს. | Grandma is baking khachapuri. | Mamie fait cuire du khatchapouri.
ბებიის ხაჭაპური ძალიან გემრიელია. | Grandma's khachapuri is very tasty. | Le khatchapouri de mamie est délicieux.
მე ბებია ძალიან მიყვარს. | I love grandma very much. | J'aime beaucoup mamie.
`);

R("piso", 1, "ჩემი კატა | My cat | Mon chat", `
მე მყავს კატა. | I have a cat. | J'ai un chat.
ჩემს კატას ფისო ჰქვია. | My cat is called Piso. | Mon chat s'appelle Piso.
ფისო პატარა და თეთრია. | Piso is small and white. | Piso est petit et blanc.
ფისოს რძე უყვარს. | Piso loves milk. | Piso aime le lait.
ღამით ფისოს ჩემს საწოლზე სძინავს. | At night Piso sleeps on my bed. | La nuit, Piso dort sur mon lit.
`);

R("tbilisi", 2, "თბილისი | Tbilisi | Tbilissi", `
თბილისი საქართველოს დედაქალაქია. | Tbilisi is the capital of Georgia. | Tbilissi est la capitale de la Géorgie.
ქალაქში მდინარე მტკვარი მიედინება. | The Mtkvari river flows through the city. | Le fleuve Mtkvari traverse la ville.
ძველ თბილისში ბევრი ძველი ეკლესიაა. | In Old Tbilisi there are many old churches. | Dans le vieux Tbilissi, il y a beaucoup de vieilles églises.
აქ ცნობილი გოგირდის აბანოებია. | The famous sulfur baths are here. | Ici se trouvent les célèbres bains de soufre.
მე თბილისი ძალიან მიყვარს. | I love Tbilisi very much. | J'aime beaucoup Tbilissi.
`);

R("cafe", 2, "კაფეში | At the café | Au café", `
— გამარჯობა! რა გნებავთ? | — Hello! What would you like? | — Bonjour ! Que désirez-vous ?
— ერთი ყავა და ერთი ხაჭაპური, გთხოვთ. | — One coffee and one khachapuri, please. | — Un café et un khatchapouri, s'il vous plaît.
— ყავა შაქრით თუ შაქრის გარეშე? | — Coffee with sugar or without sugar? | — Le café avec ou sans sucre ?
— შაქრის გარეშე, გთხოვთ. | — Without sugar, please. | — Sans sucre, s'il vous plaît.
— კარგი. სულ შვიდი ლარია. | — Okay. That's seven lari in total. | — D'accord. Ça fait sept lari en tout.
— აი, ინებეთ. დიდი მადლობა! | — Here you are. Thank you very much! | — Voilà, tenez. Merci beaucoup !
`);

R("dge", 2, "ჩემი დღე | My day | Ma journée", `
დილით ადრე ვდგები. | In the morning I get up early. | Le matin, je me lève tôt.
საუზმეზე პურს და ყველს ვჭამ. | For breakfast I eat bread and cheese. | Au petit-déjeuner, je mange du pain et du fromage.
მერე ყავას ვსვამ და სამსახურში მივდივარ. | Then I drink coffee and go to work. | Ensuite je bois un café et je vais au travail.
საღამოს სახლში ვბრუნდები. | In the evening I come back home. | Le soir, je rentre à la maison.
ვახშმის შემდეგ ქართულს ვსწავლობ. | After dinner I study Georgian. | Après le dîner, j'étudie le géorgien.
ღამით ტკბილად მძინავს. | At night I sleep soundly. | La nuit, je dors paisiblement.
`);

R("supra", 2, "სუფრა | The feast | Le festin", `
ქართული სუფრა ძალიან დიდია. | The Georgian feast is very big. | Le festin géorgien est très grand.
მაგიდაზე ბევრი საჭმელია. | There is a lot of food on the table. | Il y a beaucoup à manger sur la table.
აქ არის ხაჭაპური, ხინკალი, მწვადი და ლობიო. | Here there is khachapuri, khinkali, mtsvadi and lobio. | Ici il y a du khatchapouri, des khinkali, du mtsvadi et du lobio.
სუფრას თამადა უძღვება. | The tamada leads the feast. | Le tamada dirige le festin.
თამადა სადღეგრძელოებს ამბობს. | The tamada makes the toasts. | Le tamada porte les toasts.
ყველა ღვინოს სვამს და ამბობს: „გაუმარჯოს!“ | Everyone drinks wine and says: "Cheers!" | Tout le monde boit du vin et dit : « Santé ! »
`);

R("mgeli", 3, "მგელი და ცხვარი | The wolf and the sheep | Le loup et le mouton", `
ერთხელ მთაში პატარა ცხვარი დაიკარგა. | Once, a little sheep got lost in the mountains. | Un jour, un petit mouton s'est perdu dans la montagne.
ცხვარი ძალიან შეშინდა. | The sheep was very scared. | Le mouton a eu très peur.
ტყიდან მგელი გამოვიდა. | A wolf came out of the forest. | Un loup est sorti de la forêt.
„სად მიდიხარ, პატარა ცხვარო?“ — ჰკითხა მგელმა. | "Where are you going, little sheep?" asked the wolf. | « Où vas-tu, petit mouton ? » demanda le loup.
ცხვარმა უპასუხა: „სახლში მივდივარ, დედასთან.“ | The sheep answered: "I'm going home, to my mother." | Le mouton répondit : « Je rentre à la maison, chez ma maman. »
ამ დროს მწყემსის ძაღლი მოვიდა. | At that moment the shepherd's dog came. | À ce moment-là, le chien du berger est arrivé.
მგელი შეშინდა და ტყეში გაიქცა. | The wolf got scared and ran away into the forest. | Le loup a eu peur et s'est enfui dans la forêt.
ცხვარი ბედნიერი დაბრუნდა სახლში. | The sheep came back home happy. | Le mouton est rentré heureux à la maison.
`);

R("sakartvelo", 3, "საქართველო | Georgia | La Géorgie", `
საქართველო პატარა, მაგრამ ძალიან ლამაზი ქვეყანაა. | Georgia is a small but very beautiful country. | La Géorgie est un petit pays, mais très beau.
ის კავკასიაშია, შავი ზღვის ნაპირზე. | It is in the Caucasus, on the coast of the Black Sea. | Elle se trouve dans le Caucase, au bord de la mer Noire.
საქართველოში მაღალი მთები, მწვანე ტყეები და ჩქარი მდინარეებია. | In Georgia there are high mountains, green forests and fast rivers. | En Géorgie, il y a de hautes montagnes, des forêts vertes et des rivières rapides.
ქართველებს საკუთარი ანბანი აქვთ. | Georgians have their own alphabet. | Les Géorgiens ont leur propre alphabet.
ქართული ანბანი ძალიან ძველი და ლამაზია. | The Georgian alphabet is very old and beautiful. | L'alphabet géorgien est très ancien et très beau.
ქართველები სტუმართმოყვარე ხალხია. | Georgians are a hospitable people. | Les Géorgiens sont un peuple hospitalier.
`);

R("zamtari", 3, "ზამთარი | Winter | L'hiver", `
ზამთარი მოვიდა. | Winter has come. | L'hiver est arrivé.
გარეთ თოვს და ძალიან ცივა. | Outside it is snowing and very cold. | Dehors il neige et il fait très froid.
ბავშვები ეზოში თოვლში თამაშობენ. | The children are playing in the snow in the yard. | Les enfants jouent dans la neige dans la cour.
ბებია ბუხართან ზის და წინდებს ქსოვს. | Grandma sits by the fireplace and knits socks. | Mamie est assise près de la cheminée et tricote des chaussettes.
ჩვენ ცხელ ჩაის ვსვამთ. | We drink hot tea. | Nous buvons du thé chaud.
ზამთრის საღამოები გრძელი და მშვიდია. | Winter evenings are long and calm. | Les soirées d'hiver sont longues et calmes.
`);

R("bazari", 3, "ბაზარში | At the market | Au marché", `
შაბათს დედასთან ერთად ბაზარში წავედი. | On Saturday I went to the market with mother. | Samedi, je suis allé au marché avec maman.
ბაზარში ბევრი ხალხი იყო. | There were a lot of people at the market. | Il y avait beaucoup de monde au marché.
ვიყიდეთ ვაშლი, ყურძენი, პომიდორი და ყველი. | We bought apples, grapes, tomatoes and cheese. | Nous avons acheté des pommes, du raisin, des tomates et du fromage.
გამყიდველმა გვითხრა: „ეს ყურძენი ძალიან ტკბილია, გასინჯეთ!“ | The seller told us: "These grapes are very sweet, taste them!" | Le vendeur nous a dit : « Ce raisin est très sucré, goûtez-le ! »
ყურძენი მართლა ძალიან ტკბილი იყო. | The grapes really were very sweet. | Le raisin était vraiment très sucré.
სახლში ბედნიერები დავბრუნდით. | We came back home happy. | Nous sommes rentrés heureux à la maison.
`);

// Inflected word forms:  ka | english | français
const GLOSS = `
აი | here is; look | voici; voilà
ლამაზია | is beautiful | est beau / belle
ტყეშია | is in the forest | est dans la forêt
დედას | mother (dative: to mother) | maman (datif : à maman)
დედისთვისაა | is for mother | est pour maman
დედაა | is mother | c'est maman
მამაა | is father | c'est papa
წიგნს | book (dative) | livre (datif)
კითხულობს | reads; is reading | lit
ჩაის | tea (dative) | thé (datif)
სოფელში | in the village | au village
ბებიას | grandma (dative) | mamie (datif)
ეზოში | in the yard | dans la cour
ყვავილია | there is / are flowers | il y a des fleurs
ხაჭაპურს | khachapuri (dative) | khatchapouri (datif)
აცხობს | bakes | fait cuire
ბებიის | grandma's | de mamie
გემრიელია | is tasty | est délicieux
ჩემს | my (dative) | mon / ma (datif)
კატას | cat (dative) | chat (datif)
ფისო | Piso (a cat's name, "kitty") | Piso (nom de chat, « minou »)
თეთრია | is white | est blanc
ფისოს | Piso (dative) | Piso (datif)
ღამით | at night | la nuit
საწოლზე | on the bed | sur le lit
სძინავს | sleeps; is sleeping | dort
საქართველოს | of Georgia; Georgia's | de la Géorgie
დედაქალაქია | is the capital | est la capitale
მტკვარი | Mtkvari (Tbilisi's river) | Mtkvari (le fleuve de Tbilissi)
მიედინება | flows | coule
ძველ | old (before a case ending) | vieux (devant un nom fléchi)
თბილისში | in Tbilisi | à Tbilissi
ეკლესიაა | there is / are churches | il y a des églises
ცნობილი | famous | célèbre
გოგირდის | sulfur (genitive) | de soufre
აბანოებია | there are baths | il y a des bains
გნებავთ | would you like (polite) | désirez-vous
შაქრით | with sugar | avec du sucre
თუ | or; if | ou; si
შაქრის | of sugar | de sucre
სულ | in total; all | en tout
ლარია | is ... lari | fait ... lari
ინებეთ | here you are; please take it | tenez; je vous en prie
დილით | in the morning | le matin
ვდგები | I get up | je me lève
საუზმეზე | at breakfast | au petit-déjeuner
პურს | bread (dative) | pain (datif)
ყველს | cheese (dative) | fromage (datif)
ყავას | coffee (dative) | café (datif)
საღამოს | in the evening | le soir
ვბრუნდები | I come back; I return | je rentre; je reviens
ვახშმის | of dinner | du dîner
ქართულს | Georgian (dative) | le géorgien (datif)
ტკბილად | sweetly; soundly | doucement; paisiblement
მძინავს | I sleep; I am sleeping | je dors
დიდია | is big | est grand(e)
საჭმელია | there is food | il y a à manger
სუფრას | the feast (dative) | le festin (datif)
უძღვება | leads | dirige; mène
სადღეგრძელოებს | toasts (dative) | toasts (datif)
ამბობს | says | dit
ყველა | everyone; all | tout le monde; tous
ღვინოს | wine (dative) | vin (datif)
ერთხელ | once | une fois; un jour
მთაში | in the mountains | dans la montagne
დაიკარგა | got lost | s'est perdu
შეშინდა | got scared | a eu peur
ტყიდან | from the forest | de la forêt
გამოვიდა | came out | est sorti
ცხვარო | sheep! (calling someone) | mouton ! (en appelant)
ჰკითხა | asked | a demandé
მგელმა | the wolf (doing the action) | le loup (sujet d'une action passée)
ცხვარმა | the sheep (doing the action) | le mouton (sujet d'une action passée)
უპასუხა | answered | a répondu
დედასთან | to mother; to mother's | chez maman; vers maman
ამ | this / that (before a case ending) | ce / cette
დროს | at the time; at the moment | au moment; à ce moment
მწყემსის | shepherd's | du berger
ტყეში | in / into the forest | dans la forêt
გაიქცა | ran away | s'est enfui
დაბრუნდა | came back; returned | est revenu; est rentré
ქვეყანაა | is a country | est un pays
კავკასიაშია | is in the Caucasus | est dans le Caucase
ზღვის | of the sea | de la mer
ნაპირზე | on the shore; on the coast | au bord; sur la côte
საქართველოში | in Georgia | en Géorgie
მთები | mountains | montagnes
ტყეები | forests | forêts
ჩქარი | fast; rapid | rapide
მდინარეებია | there are rivers | il y a des rivières
ქართველებს | Georgians (dative) | les Géorgiens (datif)
საკუთარი | own | propre
ანბანი | alphabet | alphabet
აქვთ | they have | ils ont
ხალხია | are a people | sont un peuple
ბავშვები | children | enfants
თოვლში | in the snow | dans la neige
თამაშობენ | play; are playing | jouent
ბუხართან | by the fireplace | près de la cheminée
ზის | sits; is sitting | est assis(e)
წინდებს | socks (dative) | chaussettes (datif)
ქსოვს | knits | tricote
ცხელ | hot (before a case ending) | chaud (devant un nom fléchi)
ვსვამთ | we drink | nous buvons
ზამთრის | winter's; of winter | d'hiver
საღამოები | evenings | soirées
მშვიდია | is calm | est calme
შაბათს | on Saturday | samedi
ბაზარში | to / at the market | au marché
ხალხი | people | gens; monde
ვიყიდეთ | we bought | nous avons acheté
გამყიდველმა | the seller (doing the action) | le vendeur (sujet d'une action passée)
გვითხრა | told us | nous a dit
ტკბილია | is sweet | est sucré
გასინჯეთ | taste it!; try it! | goûtez !
მართლა | really; truly | vraiment
ბედნიერები | happy (plural) | heureux (pluriel)
დავბრუნდით | we came back | nous sommes rentrés
`;
