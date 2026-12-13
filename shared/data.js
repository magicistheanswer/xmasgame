// Gemeinsame Spieldaten für Server, Fernseher und Handy (aus v1 übernommen).
(function(root,f){if(typeof module==='object'&&module.exports)module.exports=f();else root.G=f()})(this,function(){
const COLORS=['#f3b23a','#5fd4a8','#6ec6ff','#ff7eb6','#ff8a3d','#b79cff','#c6e05a','#f4f1ea'];
const K1='Kevin – Allein zu Haus',K2='Kevin – Allein in New York',SB='Schöne Bescherung',MB='Mr. Bean';

// t: Zitat | Szene | Wissen ; a[0] ist richtig ; h: schwer (doppelte Taler)
const Q=[
{t:'Zitat',z:'„Keep the change, ya filthy animal.“',q:'Aus welchem Film stammt dieses Zitat?',a:[K1,SB,MB,'Der Grinch'],x:'Kevin spielt den Satz aus dem Gangsterfilm „Angels with Filthy Souls“ ab, um den Pizzaboten zu erschrecken.'},
{t:'Zitat',z:'„Shitter was full!“',q:'Wer sagt das – im Bademantel, am Gully stehend?',a:['Cousin Eddie','Clark Griswold','Onkel Lewis','Russ Griswold'],x:'Eddie entleert den Abwassertank seines Wohnmobils direkt in den Kanal.'},
{t:'Zitat',z:'„Save the neck for me, Clark.“',q:'Wer möchte beim Festessen unbedingt den Hals haben?',a:['Cousin Eddie','Tante Bethany','Ellen Griswold','Opa Art'],x:'Der Truthahn ist danach allerdings so trocken, dass niemand viel davon hat.'},
{t:'Zitat',z:'„This is my house. I have to defend it.“',q:'Aus welchem Film stammt dieser Satz?',a:[K1,K2,SB,MB],x:'Mit diesem Entschluss beginnt Kevins grosse Fallen-Bastelei.'},
{t:'Zitat',z:'„Buzz, your girlfriend … Woof!“',q:'In welchem Film fällt dieser Spruch?',a:[K1,K2,SB,MB],x:'Kevin findet das Foto von Buzz’ Freundin in dessen Zimmer.'},
{t:'Zitat',h:1,z:'„Hallelujah! Holy sh…! Where’s the Tylenol?“',q:'Wer ruft das?',a:['Clark Griswold','Cousin Eddie','Harry, der Einbrecher','Mr. Bean'],x:'Clark – und zwar im Original von Chevy Chase gesprochen.'},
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
{t:'Szene',q:'Welche Musikgruppe dirigiert Mr. Bean auf der Strasse?',a:['Eine Heilsarmee-Kapelle','Einen Kinderchor','Eine Polka-Band','Eine Dudelsack-Gruppe'],x:'Mit vollem Körpereinsatz – und ohne zu fragen.'}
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
const SPEED_BONUS=5;       // max. Tempobonus pro richtiger Antwort
const TEAM_BONUS={2:40,1:15,0:0}; // Bonus pro Haus je nach Anzahl gefangener Einbrecher
const SLOT_LABEL=['A','B','C','D'];
const SLOT_COLOR=['#e2323a','#3d6bd8','#2f9a5f','#e0a020'];
// Nerven pro Haus: Anteil am durchschnittlichen Startgeld aller Häuser
function hpFor(b,avgStart){return Math.max(b.minH,Math.round(avgStart*b.fh))}
function qValue(q){return q.h?20:10}

return {COLORS,Q,ROOMS,ROUTES,WHERE,TRAPS,TRAP,BURG,okIn,START_MONEY,SPEED_BONUS,TEAM_BONUS,SLOT_LABEL,SLOT_COLOR,hpFor,qValue};
});
