// All Dutch comic-text dialogue, keyed by stage ID then a name.
// Edit lines here freely — no code changes needed.
// Format: { character, line }  (character matches a portrait asset key)
window.MD.DIALOG = {
  'title': [],

  's0630-bed-intro': [
    { character: 'madelief', line: 'Mama… mama… MAMA.' },
    { character: 'sara', line: 'Hmm…?' },
    { character: 'toon', line: 'MAMA WAKKER!' },
  ],

  's0630-bed': [
    { character: 'madelief', line: 'Mama ik wil naast jou!' },
    { character: 'toon', line: 'NEE IK!' },
    { character: 'madelief', line: 'Toon ga weg!' },
    { character: 'sara', line: 'Het is pas half zeven…' },      // win
    { character: 'sara', line: 'TOON! NIET SCHOPPEN!' },        // lose
  ],

  's0700-porridge-intro': [
    { character: 'madelief', line: 'Mama, ik wil sap maken.', side: 'right' },
    { character: 'toon', line: 'Ik wil de autolepel!', side: 'right' },
  ],

  's0700-porridge': [
    { character: 'madelief', line: 'Ik wil GEEN pap, ik wil yoghurt!' },
    { character: 'toon', line: 'Sap! Sap! SAP!' },
    { character: 'sara', line: 'Jongens geen filmpje aanzetten.' },
    { character: 'sara', line: 'Aah alweer de zetgroep reinigen' },    // lose
  ],

  's0745-dressing-intro': [
    { character: 'madelief', line: 'Ik wil niet naar school!! Die jurk is lelijk!', side: 'right' },
    { character: 'toon', line: 'Moet niet aankleden!', side: 'right' },
  ],

  's1700-groceries-intro': [
    { character: 'toon', line: 'Banaaaaaan!', side: 'right' },
    { character: 'sara', line: 'TOON??', side: 'left' },
    { character: 'toon', line: 'Andarijn!!', side: 'right' },
  ],

  's1830-bedtime-intro': [
    { character: 'peter', line: 'Succes, ik ga fietsen!', side: 'right' },
    { character: 'sara', line: 'PETER!!', side: 'left' },
  ],

  's0745-dressing': [
    { character: 'madelief', line: 'NEE geen spijkerbroek!!' },
    { character: 'toon', line: 'KERSTTRUI, JUMPSOKKEN!!!' },
    { character: 'sara', line: 'Madelief, anders kan je niet op je eigen fiets' },
    { character: 'sara', line: 'Anders ga je maar in je pyjama naar school.' }, // lose
  ],

  's0810-cycling-intro': [
    { character: 'toon', line: 'SNEEEEL!', side: 'right' },
    { character: 'madelief', line: 'Mama kijk, ik kan sturen met mijn ogen dicht!', side: 'left' },
    { character: 'sara', line: 'Dat doe je NIET.', side: 'left' },
    { character: 'peter', line: 'Succes!', side: 'right' },
  ],

  's0810-cycling': [
    { character: 'madelief', line: 'Mama kijk, geen handen!' },
    { character: 'sara', line: 'Madelief! niet op d e stoep!' },
    { character: 'toon', line: 'Doei mama!' },                  // at daycare
    { character: 'sara', line: 'Te laat! Jurrien is nu boos.' },    // lose
  ],

  's0830-driving-intro': [
    { character: 'sara', line: '…eindelijk stilte.', side: 'left' },
    { character: 'sara', line: 'Heerlijk.', side: 'left' },
  ],

  's1600-driving-back-intro': [
    { character: 'sara', line: 'Rijden.', side: 'left' },
  ],

  's0830-driving': [
    { character: 'sara', line: 'Waarom rijdt iedereen op de middelste baan.' },
    { character: 'sara', line: 'O nee, file op de A9.' },                  // lose
    { character: 'sara', line: 'Eindelijk, ik ben er.' },                      // win
  ],

  's0900-emails-intro': [
    { character: 'sara', line: 'Inbox: 47 ongelezen.', side: 'left' },
    { character: 'sara', line: 'Ik ga er meteen aan beginnen.', side: 'left' },
  ],

  's0900-emails': [
    { character: 'sara', line: 'BELANGRIJK: lunchcommissie input gevraagd' },
    { character: 'sara', line: 'Re: Re: Re: Re: planning Q3' },
    { character: 'sara', line: 'Welkom bij onze nieuwsbrief' },
    { character: 'sara', line: 'Verjaardag Bart — taart of niet?' },
    { character: 'sara', line: 'Inbox-explosie.' },                 // lose
  ],

  's1600-driving-back': [
    { character: 'sara', line: 'Eindelijk naar huis.' },
    { character: 'sara', line: 'Werkzaamheden bij Beverwijk.' },        // lose
  ],

  's1630-magazines-intro': [
    { character: 'sara', line: 'Nu even tijd voor mezelf.', side: 'left' },
    { character: 'sara', line: '...ik moet en zal de hele stapel wegwerken!!!', side: 'left' },
  ],

  's1630-magazines': [
    { character: 'sara', line: 'Jeetje van wanneer is deze???' },
    { character: 'sara', line: 'De stapel wint.' },                 // lose
  ],

  's1700-groceries': [
    { character: 'toon', line: 'Banaaaaaan!' },
    { character: 'madelief', line: 'Mama mag ik vlokken?' },
    { character: 'sara', line: 'Niet rennen!' },
    { character: 'sara', line: 'Toon zit in het schap met de chips.' }, // lose
  ],

  's1800-dinner-intro': [
    { character: 'oma', line: 'Ik kom even gezellig eten!!!', side: 'left' },
    { character: 'madelief', line: 'OMA!', side: 'right' },
    { character: 'sara', line: 'aaah wat een herrie', side: 'left' },
  ],

  's1800-dinner': [
    { character: 'oma', line: 'Zo wat eten we?' },  // intro
    { character: 'madelief', line: 'IK zit naast mama!' },
    { character: 'toon', line: 'NEE IK!' },
    { character: 'oma', line: 'WAT ZEI JE LIEVERD?' },        // sabotage
    { character: 'oma', line: 'Lekker hoor, wat zit er door?' }, // second helping
    { character: 'sara', line: 'Ik wil gewoon… eten.' },
    { character: 'sara', line: 'Lekker gegeten.' },             // win
    { character: 'oma', line: 'WAT ZEI JE?' },                // win response
    { character: 'sara', line: 'Bord op de grond.' },           // lose
  ],

  's1830-bedtime': [
    { character: 'madelief', line: 'Maaaaama één verhaaltje nog!' },
    { character: 'toon', line: 'Wil niet slapen!' },
    { character: 'sara', line: 'Ze slapen niet.' },             // lose
  ],

  's1930-workout-intro': [
    { character: 'trainer', line: 'Hallo Sara! Klaar voor je work-out?', side: 'right' },
    { character: 'sara', line: '...ja.', side: 'left' },
    { character: 'trainer', line: 'We beginnen met burpees!', side: 'right' },
    { character: 'sara', line: 'Ik dacht dat we rustig zouden beginnen.', side: 'left' },
    { character: 'trainer', line: 'Dit IS rustig!', side: 'right' },
  ],

  's1930-workout': [
    { character: 'trainer', line: 'BURPEES!' },
    { character: 'trainer', line: 'PUSH UPS!' },
    { character: 'trainer', line: 'SIT UPS!' },
    { character: 'sara', line: 'Ik kan niet meeeer.' },
    { character: 'trainer', line: 'Trainer is teleurgesteld.' },    // lose
  ],

  's2100-slimste-mens-intro': [
    { character: 'sara', line: 'Hoe was je fietsritje?', side: 'left' },
    { character: 'peter', line: 'Heerlijk! En jij, hoe was de work-out?', side: 'right' },
    { character: 'sara', line: 'Goed! Wie paste er eigenlijk op de kinderen?', side: 'left' },
    { character: 'peter', line: 'Uuuuh…', side: 'right' },
    { character: 'peter', line: 'O kijk, de finale van de slimste mens!', side: 'right' },
  ],

  's2100-slimste-mens': [
    { character: 'peter', line: 'Volgens mij heb ik het.' },
    { character: 'sara', line: 'Hè!' },                            // on correct guess
  ],

  'stats': [],
  'prize-reveal': [],
};
