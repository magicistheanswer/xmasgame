// Gemeinsame Spieldaten für Server, Fernseher und Handy (aus v1 übernommen).
(function(root,f){if(typeof module==='object'&&module.exports)module.exports=f();else root.G=f()})(this,function(){
const COLORS=['#f3b23a','#5fd4a8','#6ec6ff','#ff7eb6','#ff8a3d','#b79cff','#c6e05a','#f4f1ea'];
const K1='Kevin – Allein zu Haus',K2='Kevin – Allein in New York',SB='Schöne Bescherung',MB='Mr. Bean';

// t: Zitat | Szene | Wissen ; a[0] ist richtig ; h: schwer (doppelte Taler)
const Q=[
{t:'Zitat (sinngemäss)',z:'„Behalt den Rest, du dreckiges Tier!“',q:'Aus welchem Film stammt dieses Zitat?',a:[K1,SB,MB,'Der Grinch'],x:'Kevin spielt den Satz aus einem alten Gangsterfilm ab, um den Pizzaboten zu erschrecken.'},
{t:'Zitat (sinngemäss)',z:'„Das Klo war voll!“',q:'Wer sagt das – im Bademantel, am Gully stehend?',a:['Cousin Eddie','Clark Griswold','Onkel Lewis','Russ Griswold'],x:'Eddie entleert den Abwassertank seines Wohnmobils direkt in den Kanal.'},
{t:'Zitat (sinngemäss)',z:'„Heb mir den Hals auf, Clark.“',q:'Wer möchte beim Festessen unbedingt den Hals haben?',a:['Cousin Eddie','Tante Bethany','Ellen Griswold','Opa Art'],x:'Der Truthahn ist danach allerdings so trocken, dass niemand viel davon hat.'},
{t:'Zitat (sinngemäss)',z:'„Das ist mein Haus. Ich muss es verteidigen.“',q:'Aus welchem Film stammt dieser Satz?',a:[K1,K2,SB,MB],x:'Mit diesem Entschluss beginnt Kevins grosse Fallen-Bastelei.'},
{t:'Zitat (sinngemäss)',z:'„Buzz, deine Freundin … Wuff!“',q:'In welchem Film fällt dieser Spruch?',a:[K1,K2,SB,MB],x:'Kevin findet das Foto von Buzz’ Freundin in dessen Zimmer.'},
{t:'Zitat (sinngemäss)',h:1,z:'„Halleluja! Heilige Sch…! Wo sind die Kopfschmerztabletten?“',q:'Wer ruft das?',a:['Clark Griswold','Cousin Eddie','Harry, der Einbrecher','Mr. Bean'],x:'Ein typischer Clark-Ausbruch, wenn wieder einmal alles schiefgeht.'},
{t:'Wissen',q:'Wohin fliegt Kevins Familie im ersten Film?',a:['Paris','Rom','London','Florida'],x:'Im zweiten Teil geht es nach Florida – nur Kevin landet in New York.'},
{t:'Wissen',q:'In welchem berühmten New Yorker Hotel checkt Kevin ein?',a:['Plaza Hotel','Waldorf Astoria','Ritz-Carlton','Four Seasons'],x:'Bezahlt wird mit Papas Kreditkarte – sehr zum Misstrauen des Concierge.'},
{t:'Wissen',q:'Welchen neuen Bandennamen geben sich die Einbrecher in New York?',a:['Die klebrigen Banditen','Die nassen Banditen','Die Weihnachtsdiebe','Die Plaza-Gangster'],x:'Im ersten Teil waren sie die „nassen Banditen“, weil sie überall das Wasser laufen liessen.'},
{t:'Szene',q:'Warum landet Kevin am Flughafen im falschen Flugzeug?',a:['Er folgt einem Mann mit dem gleichen Mantel wie sein Vater','Er schläft im Wartebereich ein','Sein Ticket wurde vertauscht','Er rennt einem Hund hinterher'],x:'Mit Papas Tasche – und dessen Kreditkarte – geht es ab nach New York.'},
{t:'Szene',q:'Wen trifft Kevin im verschneiten Central Park?',a:['Eine Frau, die Tauben füttert','Einen Strassenmusiker','Einen Schneemann-Künstler','Einen Kutscher'],x:'Am Ende schenkt er ihr eine von zwei Turteltauben – als Zeichen der Freundschaft.'},
{t:'Szene',q:'Mit welchem Gerät verstellt Kevin am Telefon seine Stimme, um ein Hotelzimmer zu buchen?',a:['Mit einem Kassettenrekorder','Mit einem Funkgerät','Mit einem Megafon','Mit einer Spielzeugpuppe'],x:'Der „Talkboy“ kann Stimmen langsamer abspielen – und klingt plötzlich wie Papa.'},
{t:'Szene',q:'Was macht Kevin, nachdem er sich Papas Aftershave ins Gesicht geklatscht hat?',a:['Er schreit vor dem Spiegel','Er niest','Er rasiert sich','Er lacht laut los'],x:'Die Szene mit den Händen an den Wangen kennt fast jeder.'},
{t:'Wissen',q:'Welche Pizza bestellt sich Kevin, als er allein ist?',a:['Eine Käsepizza – nur für ihn','Salami','Hawaii','Pizza mit Sardellen'],x:'Zu Beginn des Films hatte ihm die Familie die letzte Käsepizza weggegessen.'},
{t:'Szene',q:'Was halten die Kinder in der Nachbarschaft von Old Man Marley?',a:['Er sei ein Mörder mit Schneeschaufel','Er sei ein Spion','Er sei der echte Weihnachtsmann','Er sei ein Vampir'],x:'In Wahrheit ist er ein einsamer, herzensguter Nachbar.'},
{t:'Szene',q:'Mit wem reist Kevins Mutter quer durchs Land nach Hause?',a:['Mit einer Polka-Band','Mit einer Gruppe Nonnen','Mit einem Lastwagenfahrer','Mit einem Zirkus'],x:'Angeführt vom „Polka-König des Mittleren Westens“, gespielt von John Candy.'},
{t:'Wissen',q:'Wem gehört die Vogelspinne im ersten Kevin-Film?',a:['Buzz','Kevin','Onkel Frank','Megan'],x:'Die Spinne landet später auf dem Gesicht eines Einbrechers.'},
{t:'Wissen',h:1,q:'Was brennt die glühende Türklinke in Harrys Handfläche?',a:['Den Buchstaben „M“','Einen Stern','Den Buchstaben „K“','Ein Kreuz'],x:'Harry sieht seine Hand noch lange danach an.'},
{t:'Wissen',h:1,q:'Wie viele Lichter hängt Clark ans Haus?',a:['25’000','5’000','100’000','12’500'],x:'Importierte italienische Twinkle-Lichter – Stromwerk inklusive.'},
{t:'Szene',q:'Warum leuchten Clarks Lichter zuerst nicht – und später plötzlich doch?',a:['Ein Schalter in der Garage war aus','Die Sicherung war durchgebrannt','Eddie hatte den Stecker gezogen','Der Nachbar sabotierte sie'],x:'Ellen legt den Schalter um – ohne zu wissen, wofür er ist.'},
{t:'Wissen',q:'Was bekommt Clark statt des erhofften Weihnachtsbonus?',a:['Eine Mitgliedschaft im Gelee-des-Monats-Club','Einen Gutschein fürs Fitnessstudio','Einen gefrorenen Truthahn','Einen Firmenkalender'],x:'Clark wollte mit dem Bonus einen Swimmingpool bauen.'},
{t:'Szene',q:'Was versteckt sich im Weihnachtsbaum der Griswolds?',a:['Ein Eichhörnchen','Eine Eule','Ein Waschbär','Eine Katze'],x:'Das Chaos im Wohnzimmer ist danach komplett.'},
{t:'Szene',q:'Was hat Tante Bethany als Geschenk eingepackt?',a:['Ihre Katze','Ihr Gebiss','Die Fernbedienung','Den Nachbarshund'],x:'Zum Glück fällt es auf, bevor das Geschenk zu lange verpackt bleibt.'},
{t:'Szene',q:'Was passiert, als Clark den Truthahn anschneidet?',a:['Er fällt staubtrocken in sich zusammen','Er explodiert','Er ist innen noch roh','Der Hund klaut ihn'],x:'Ein Klassiker – Weihnachtsessen wird bei den Griswolds nie langweilig.'},
{t:'Szene',q:'Warum ist Clarks Schlittenfahrt so rasant?',a:['Er hat den Schlitten mit Küchen-Schmiermittel eingesprüht','Er hat ihn ans Auto gebunden','Die Strasse ist komplett vereist','Er hat einen Motor eingebaut'],x:'Er rast in Rekordzeit den Hügel hinunter – und darüber hinaus.'},
{t:'Wissen',q:'Wen bringt Cousin Eddie als „Geschenk“ für Clark mit?',a:['Clarks Chef','Den Weihnachtsmann','Einen Polizisten','Den Nachbarn'],x:'Gefesselt und mit Schleife – wegen des gestrichenen Bonus.'},
{t:'Szene',q:'Wo verbringt Clark einen Abend eingeschlossen mit alten Familienfilmen?',a:['Auf dem Dachboden','Im Keller','In der Garage','Im Wohnmobil'],x:'In Frauenkleidern aus der Kiste – weil es dort so kalt ist.'},
{t:'Wissen',h:1,q:'Wer schrieb sowohl das Drehbuch zu „Kevin“ als auch zu „Schöne Bescherung“?',a:['John Hughes','Chris Columbus','Harold Ramis','Steven Spielberg'],x:'Chris Columbus führte bei Kevin Regie, das Drehbuch stammt von John Hughes.'},
{t:'Wissen',q:'Wer spielt Kevin?',a:['Macaulay Culkin','Elijah Wood','Haley Joel Osment','Jonathan Taylor Thomas'],x:'Mit zehn Jahren wurde er damit weltberühmt.'},
{t:'Szene',q:'Was bleibt beim Truthahnfüllen am Ende im Vogel stecken?',a:['Mr. Beans Kopf','Teddy','Der Autoschlüssel','Ein Kochlöffel'],x:'Mit dem Truthahn auf dem Kopf stolpert er durch die Wohnung.'},
{t:'Szene',q:'Irma hofft auf einen Ring. Was schenkt Mr. Bean ihr?',a:['Einen Bilderhaken','Einen Teddybären','Socken','Pralinen'],x:'Irma ist – gelinde gesagt – nicht begeistert.'},
{t:'Wissen',q:'Wie heisst Mr. Beans treuer Begleiter aus Stoff?',a:['Teddy','Bruno','Mister Fluffy','Bärli'],x:'Teddy wird nicht immer sanft behandelt.'},
{t:'Wissen',q:'Welches Auto fährt Mr. Bean?',a:['Einen Mini','Einen VW Käfer','Einen Fiat 500','Einen Renault 4'],x:'Sein Erzfeind auf der Strasse ist ein hellblaues Dreirad-Auto.'},
{t:'Szene',q:'Womit spielt Mr. Bean heimlich im Kaufhaus?',a:['Mit den Figuren einer Weihnachtskrippe','Mit einer Modelleisenbahn','Mit einem Schaukelpferd','Mit der Kasse'],x:'Seine Krippe bekommt dabei ziemlich ungewöhnlichen Besuch.'},
{t:'Szene',q:'Welche Musikgruppe dirigiert Mr. Bean auf der Strasse?',a:['Eine Heilsarmee-Kapelle','Einen Kinderchor','Eine Polka-Band','Eine Dudelsack-Gruppe'],x:'Mit vollem Körpereinsatz – und ohne zu fragen.'},
// Rund um Weihnachten
{t:'Weihnachten',q:'In welchem Land wurde «Stille Nacht, heilige Nacht» zum ersten Mal gesungen?',a:['Österreich','Deutschland','Schweiz','England'],x:'In Oberndorf bei Salzburg, an Heiligabend 1818.'},
{t:'Weihnachten',h:1,q:'In welchem Jahr wurde «Stille Nacht, heilige Nacht» uraufgeführt?',a:['1818','1748','1871','1905'],x:'Der Text stammt von Joseph Mohr, die Melodie von Franz Xaver Gruber.'},
{t:'Weihnachten',h:1,q:'Wer komponierte die Melodie von «Stille Nacht, heilige Nacht»?',a:['Franz Xaver Gruber','Wolfgang Amadeus Mozart','Johann Sebastian Bach','Joseph Haydn'],x:'Gruber war Lehrer und Organist, den Text schrieb der Hilfspfarrer Joseph Mohr.'},
{t:'Weihnachten',q:'Wie heisst in der Schweiz der Begleiter des Samichlaus?',a:['Schmutzli','Knecht Ruprecht','Krampus','Hans Muff'],x:'Knecht Ruprecht, Krampus und Hans Muff sind seine Kollegen in Deutschland und Österreich.'},
{t:'Weihnachten',q:'An welchem Tag kommt der Samichlaus?',a:['Am 6. Dezember','Am 1. Dezember','Am 13. Dezember','Am 24. Dezember'],x:'Der Tag des heiligen Nikolaus von Myra.'},
{t:'Weihnachten',q:'Was isst man in der Schweiz traditionell um den Samichlaustag?',a:['Grittibänz','Fasnachtschüechli','Zopf mit Rosinen','Magenbrot'],x:'Das Männchen aus süssem Hefeteig mit Rosinenaugen.'},
{t:'Weihnachten',q:'Aus welcher Stadt stammen die Tirggel, die harten Honig-Guetzli mit Bildern?',a:['Zürich','Basel','Bern','Luzern'],x:'Die Zürcher Tirggel gibt es seit Jahrhunderten.'},
{t:'Weihnachten',q:'Wie viele Kerzen hat ein klassischer Adventskranz?',a:['4','3','5','24'],x:'Für jeden Adventssonntag eine.'},
{t:'Weihnachten',q:'Welche drei Geschenke bringen die Weisen aus dem Morgenland?',a:['Gold, Weihrauch und Myrrhe','Gold, Silber und Edelsteine','Brot, Wein und Öl','Weihrauch, Zimt und Honig'],x:'So steht es im Matthäus-Evangelium.'},
{t:'Weihnachten',q:'In welcher Stadt wurde Jesus laut Bibel geboren?',a:['Bethlehem','Nazareth','Jerusalem','Jericho'],x:'Aufgewachsen ist er dann in Nazareth.'},
{t:'Weihnachten',q:'Wie viele Rentiere ziehen den Schlitten des Weihnachtsmanns – ohne Rudolph?',a:['8','6','10','12'],x:'Rudolph mit der roten Nase kam erst später als neuntes dazu.'},
{t:'Weihnachten',q:'In welchem Land wohnt der Weihnachtsmann der Legende nach in Rovaniemi?',a:['Finnland','Norwegen','Schweden','Island'],x:'Rovaniemi liegt am nördlichen Polarkreis.'},
{t:'Weihnachten',h:1,q:'Welche Stadt schenkt London jedes Jahr den grossen Weihnachtsbaum für den Trafalgar Square?',a:['Oslo','Kopenhagen','Stockholm','Helsinki'],x:'Ein Dank Norwegens für die Hilfe im Zweiten Weltkrieg, seit 1947.'},
{t:'Weihnachten',q:'Für welche Firma malte Haddon Sundblom ab 1931 seinen berühmten Weihnachtsmann?',a:['Coca-Cola','Pepsi','Nestlé','Kellogg’s'],x:'Seine Bilder prägten das Aussehen des rundlichen, rot gekleideten Weihnachtsmanns.'},
{t:'Weihnachten',q:'Wer schrieb «Eine Weihnachtsgeschichte» mit dem Geizhals Ebenezer Scrooge?',a:['Charles Dickens','Mark Twain','Oscar Wilde','Hans Christian Andersen'],x:'Erschienen 1843 – drei Geister zeigen Scrooge, was er falsch macht.'},
{t:'Weihnachten',q:'Wer komponierte das Ballett «Der Nussknacker»?',a:['Pjotr Tschaikowsky','Johann Strauss','Ludwig van Beethoven','Sergei Prokofjew'],x:'Uraufgeführt 1892 in Sankt Petersburg.'},
{t:'Weihnachten',q:'Welche Band sang 1984 «Last Christmas»?',a:['Wham!','Duran Duran','Queen','Spandau Ballet'],x:'Gesungen von George Michael.'},
{t:'Weihnachten',q:'Wer singt «All I Want for Christmas Is You»?',a:['Mariah Carey','Whitney Houston','Céline Dion','Madonna'],x:'Erschienen 1994 und seither jedes Jahr wieder in den Hitparaden.'},
{t:'Weihnachten',q:'Wer singt «Driving Home for Christmas»?',a:['Chris Rea','Chris de Burgh','Phil Collins','Rod Stewart'],x:'Die Idee kam ihm im Stau auf dem Heimweg.'},
{t:'Weihnachten',q:'Welche Farbe hat der Grinch?',a:['Grün','Rot','Blau','Lila'],x:'Erfunden hat ihn der Kinderbuchautor Dr. Seuss.'},
{t:'Weihnachten',q:'Aus welchem Land stammt der Weihnachtsstern, die rote Zimmerpflanze?',a:['Mexiko','Brasilien','Spanien','Indien'],x:'In seiner Heimat wächst er als mehrere Meter hoher Strauch.'},
{t:'Weihnachten',q:'In welcher Sprache wünscht man sich «Feliz Navidad»?',a:['Spanisch','Italienisch','Französisch','Rätoromanisch'],x:'Auf Italienisch wäre es «Buon Natale».'},
{t:'Weihnachten',q:'Wo entstand der Weihnachtsfilm-Klassiker «Drei Haselnüsse für Aschenbrödel»?',a:['In der Tschechoslowakei','In Österreich','In der Schweiz','In Frankreich'],x:'Eine tschechoslowakisch-deutsche Koproduktion von 1973 (mit der DDR).'}
];

// Haus: Querschnitt in einem 1000 × 640 Raster
const ROOMS={
 vorgarten:{n:'Vorgarten',tags:['aussen'],cap:3,b:[20,380,170,120],c:[105,496]},
 eingang:{n:'Eingang',tags:['innen','tuer'],cap:3,b:[200,370,170,130],c:[300,496]},
 wohnzimmer:{n:'Wohnzimmer',tags:['innen'],cap:4,b:[370,370,260,130],c:[450,496]},
 kueche:{n:'Küche',tags:['innen','tuer'],cap:3,b:[630,370,170,130],c:[710,496]},
 garten:{n:'Garten',tags:['aussen'],cap:3,b:[810,380,170,120],c:[930,496]},
 treppe:{n:'Treppenhaus',tags:['innen','treppe'],cap:3,b:[200,240,200,130],c:[320,366]},
 kinder:{n:'Kinderzimmer',tags:['innen'],cap:3,b:[400,240,400,130],c:[600,366]},
 dach:{n:'Dachboden',tags:['innen'],cap:3,b:[340,160,320,80],c:[500,236],poly:'240,240 500,112 760,240'},
 keller:{n:'Keller',tags:['innen','tuer'],cap:3,b:[200,500,350,110],c:[380,606]},
 kellertreppe:{n:'Kellertreppe',tags:['innen','treppe'],cap:3,b:[550,500,250,110],c:[650,606]}
};
const ROUTES={
 A:{n:'durch die Haustür',r:['vorgarten','eingang','wohnzimmer']},
 B:{n:'durch die Hintertür',r:['garten','kueche','wohnzimmer']},
 C:{n:'durchs Kellerfenster',r:['vorgarten','keller','kellertreppe','kueche','wohnzimmer']},
 D:{n:'übers Dach',r:['garten','dach','kinder','treppe','eingang','wohnzimmer']}
};
const WHERE={alle:'überall',aussen:'draussen',innen:'drinnen',tuer:'bei Türen',treppe:'auf Treppen'};
const TRAPS=[
 {id:'murmel',n:'Murmeln',s:'Murmeln',p:10,d:[6,10],u:1,w:['innen'],x:'{b} tritt auf Murmeln und tanzt rückwärts durchs Zimmer.'},
 {id:'auto',n:'Spielzeugautos',s:'Autos',p:15,d:[8,12],u:1,w:['innen'],x:'{b} rollt auf Spielzeugautos davon – direkt in die Wand.'},
 {id:'licht',n:'Lichterketten-Stolperdraht',s:'Lichter',p:20,d:[8,12],u:2,w:['alle'],x:'{b} verheddert sich in einer Lichterkette und blinkt jetzt in allen Farben.'},
 {id:'kugel',n:'Christbaumkugeln am Boden',s:'Kugeln',p:20,d:[10,16],u:1,w:['innen'],x:'{b} läuft auf Socken über zerbrochene Christbaumkugeln. Man hört es bis ins Dorf.'},
 {id:'eis',n:'Glatteis',s:'Glatteis',p:20,d:[9,14],u:2,w:['aussen'],x:'{b} rutscht auf Glatteis aus: Doppelaxel, Landung auf dem Hintern.'},
 {id:'rechen',n:'Rechen im Schnee',s:'Rechen',p:15,d:[8,12],u:1,w:['aussen'],x:'{b} tritt auf einen Rechen im Schnee. Der Stiel klatscht mitten ins Gesicht.'},
 {id:'bombe',n:'Wasserbombe vom Dach',s:'Wasser',p:20,d:[9,14],u:1,w:['aussen'],x:'Eiskalte Wasserbombe von oben! {b} bibbert und schnieft.'},
 {id:'kata',n:'Schneeball-Katapult',s:'Katapult',p:35,d:[14,22],u:2,w:['aussen'],x:'Das Schneeball-Katapult feuert. Volltreffer bei {b}!'},
 {id:'klinke',n:'Glühende Türklinke',s:'Klinke',p:30,d:[15,22],u:1,w:['tuer'],x:'{b} packt die Türklinke – rotglühend. Zisch!'},
 {id:'kleister',n:'Kleister & Federkissen',s:'Kleister',p:25,d:[6,10],u:1,w:['tuer','treppe'],k:1,x:'{b} watet in Kleister und wird mit Federn paniert. Jede weitere Falle hier tut 50 % mehr weh!'},
 {id:'maus',n:'Mausefallen-Teppich',s:'Mäuse',p:25,d:[11,16],u:2,w:['innen'],x:'{b} landet auf einem Teppich aus Mausefallen. Schnapp, schnapp, schnapp!'},
 {id:'brot',n:'Tante Ernas Früchtebrot',s:'Früchtebrot',p:30,d:[14,20],u:1,w:['innen'],x:'Tante Ernas Früchtebrot fällt vom Regal – hart wie Granit. {b} geht zu Boden.'},
 {id:'eisen',n:'Bügeleisen von oben',s:'Bügeleisen',p:35,d:[16,24],u:1,w:['innen'],x:'Ein Bügeleisen saust an der Schnur herab. {b} sieht Sterne.'},
 {id:'eimer',n:'Farbeimer an der Schnur',s:'Farbeimer',p:40,d:[18,26],u:1,w:['treppe'],x:'Ein Farbeimer schwingt herab. {b} fliegt die Treppe hinunter.'},
 {id:'rodel',n:'Schlitten auf der Treppe',s:'Schlitten',p:45,d:[20,30],u:1,w:['treppe'],x:'{b} steigt auf einen Schlitten und saust ungebremst die Treppe hinab.'},
 {id:'bowl',n:'Bowlingkugel die Treppe runter',s:'Bowling',p:50,d:[24,34],u:1,w:['treppe'],x:'Eine Bowlingkugel poltert die Stufen hinunter. Strike für {b}!'}
];
const TRAP=Object.fromEntries(TRAPS.map(t=>[t.id,t]));
const BURG=[
 {id:'bruno',n:'Bruno',full:'Bruno Brecheisen',f:.2,min:50,fh:.42,minH:35,w:{A:35,C:35,B:15,D:15},side:-80,
  info:'Gross, stark, schwer von Begriff. Hält viel aus und kommt meistens von vorne: durch die Haustür oder durchs Kellerfenster.'},
 {id:'ferdi',n:'Ferdi',full:'Ferdi Fingerling',f:.14,min:40,fh:.3,minH:25,w:{B:35,D:35,A:15,C:15},side:1080,
  info:'Dünn, flink, eitel. Hält weniger aus und schleicht meistens von hinten rein: durch die Hintertür oder über die Leiter aufs Dach.'}
];
const okIn=(t,room)=>t.w.some(w=>w==='alle'||ROOMS[room].tags.includes(w));

// Regeln der Handy-Version
const START_MONEY=30;      // Startgeld
// Live-Joker vom Handy: jeder einmal pro Haus, nur während das eigene Haus läuft
const JOKERS={
 licht:{n:'Licht an',icon:'💡',dmg:6,info:'Beide Einbrecher erschrecken sich: je 6 Nerven weniger.'},
 hund:{n:'Hund bellt',icon:'🐕',info:'Wer als Nächstes dran ist, weicht ein Zimmer zurück und muss nochmal durch deine Fallen dort.'},
 tuer:{n:'Tür zuknallen',icon:'🚪',dmg:10,info:'Wer den Geschenken am nächsten ist, kriegt die Tür an den Kopf: 10 Nerven weniger.'}
};
const SPEED_BONUS=5;       // max. Tempobonus pro richtiger Antwort
// Wertsachen pro Zimmer. Wer ein Zimmer übersteht, steckt etwas in den Sack (im Wohnzimmer zwei Dinge).
// Gefangene Einbrecher lassen den Sack fallen: alles gerettet. Punkte gibt es für den Wert des Geretteten.
const LOOT={
 eingang:[{id:'jacke',n:'Skijacke',v:4}],
 kueche:[{id:'silber',n:'Silberbesteck',v:6}],
 keller:[{id:'velo',n:'E-Bike',v:8}],
 dach:[{id:'schmuck',n:'Grossmutters Schmuck',v:8}],
 kinder:[{id:'konsole',n:'Spielkonsole',v:6}],
 wohnzimmer:[{id:'geschenke1',n:'Geschenke',v:12},{id:'geschenke2',n:'Geschenke',v:12},{id:'tv',n:'Fernseher',v:8}]
};
const GRAB={wohnzimmer:2};
const LOOT_TOTAL=Object.values(LOOT).flat().reduce((a,i)=>a+i.v,0);
const SLOT_LABEL=['A','B','C','D'];
const SLOT_COLOR=['#e2323a','#3d6bd8','#2f9a5f','#e0a020'];
// Nerven pro Haus: Anteil am durchschnittlichen Startgeld aller Häuser
function hpFor(b,avgStart){return Math.max(b.minH,Math.round(avgStart*b.fh))}
function qValue(q){return q.h?20:10}

return {COLORS,Q,ROOMS,ROUTES,WHERE,TRAPS,TRAP,BURG,okIn,START_MONEY,SPEED_BONUS,LOOT,GRAB,LOOT_TOTAL,SLOT_LABEL,SLOT_COLOR,hpFor,qValue,JOKERS};
});
