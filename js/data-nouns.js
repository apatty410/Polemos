// Noun paradigms. forms[0] = singular, forms[1] = plural,
// each in the order nominative, genitive, dative, accusative, vocative.
// "/" separates accepted alternatives; "(ν)" marks movable nu.
window.CASES = ['nominative', 'genitive', 'dative', 'accusative', 'vocative'];
window.NUMBERS = ['singular', 'plural'];
window.NOUN_GROUPS = {
  '1': 'First declension',
  '2': 'Second declension',
  '3c': 'Third: consonant stems',
  '3r': 'Third: ρ-stems',
  '3s': 'Third: σ-stems',
  '3v': 'Third: vowel and diphthong stems',
  '3x': 'Third: irregular'
};
window.NOUNS = [
  {id:'chora', art:'ἡ', lemma:'χώρα', gloss:'land, country', group:'1', note:'Feminine, long α after ρ (α-pure).',
   forms:['χώρα,χώρας,χώρᾳ,χώραν,χώρα', 'χῶραι,χωρῶν,χώραις,χώρας,χῶραι']},
  {id:'gnome', art:'ἡ', lemma:'γνώμη', gloss:'opinion, judgment', group:'1', note:'Feminine, η throughout the singular.',
   forms:['γνώμη,γνώμης,γνώμῃ,γνώμην,γνώμη', 'γνῶμαι,γνωμῶν,γνώμαις,γνώμας,γνῶμαι']},
  {id:'thalatta', art:'ἡ', lemma:'θάλαττα', gloss:'sea', group:'1', note:'Feminine, short α: η in the genitive and dative singular.',
   forms:['θάλαττα,θαλάττης,θαλάττῃ,θάλατταν,θάλαττα', 'θάλατται,θαλαττῶν,θαλάτταις,θαλάττας,θάλατται']},
  {id:'polites', art:'ὁ', lemma:'πολίτης', gloss:'citizen', group:'1', note:'Masculine in -ης: genitive -ου, vocative -α.',
   forms:['πολίτης,πολίτου,πολίτῃ,πολίτην,πολῖτα', 'πολῖται,πολιτῶν,πολίταις,πολίτας,πολῖται']},
  {id:'neanias', art:'ὁ', lemma:'νεανίας', gloss:'young man', group:'1', note:'Masculine in -ας: genitive -ου.',
   forms:['νεανίας,νεανίου,νεανίᾳ,νεανίαν,νεανία', 'νεανίαι,νεανιῶν,νεανίαις,νεανίας,νεανίαι']},

  {id:'logos', art:'ὁ', lemma:'λόγος', gloss:'word, speech, account', group:'2', note:'Masculine.',
   forms:['λόγος,λόγου,λόγῳ,λόγον,λόγε', 'λόγοι,λόγων,λόγοις,λόγους,λόγοι']},
  {id:'anthropos', art:'ὁ', lemma:'ἄνθρωπος', gloss:'human being, person', group:'2', note:'The accent moves forward when the ending is long.',
   forms:['ἄνθρωπος,ἀνθρώπου,ἀνθρώπῳ,ἄνθρωπον,ἄνθρωπε', 'ἄνθρωποι,ἀνθρώπων,ἀνθρώποις,ἀνθρώπους,ἄνθρωποι']},
  {id:'hodos', art:'ἡ', lemma:'ὁδός', gloss:'road, way, journey', group:'2', note:'Feminine with the usual second-declension endings; oxytone.',
   forms:['ὁδός,ὁδοῦ,ὁδῷ,ὁδόν,ὁδέ', 'ὁδοί,ὁδῶν,ὁδοῖς,ὁδούς,ὁδοί']},
  {id:'doron', art:'τὸ', lemma:'δῶρον', gloss:'gift', group:'2', note:'Neuter: nominative, accusative, and vocative alike; plural in -α.',
   forms:['δῶρον,δώρου,δώρῳ,δῶρον,δῶρον', 'δῶρα,δώρων,δώροις,δῶρα,δῶρα']},

  {id:'phylax', art:'ὁ', lemma:'φύλαξ', gloss:'guard', group:'3c', note:'Velar stem φυλακ-: κ + σ = ξ.',
   forms:['φύλαξ,φύλακος,φύλακι,φύλακα,φύλαξ', 'φύλακες,φυλάκων,φύλαξι(ν),φύλακας,φύλακες']},
  {id:'klops', art:'ὁ', lemma:'κλώψ', gloss:'thief', group:'3c', note:'Labial stem κλωπ-: π + σ = ψ. A monosyllabic stem accents the ending in the genitive and dative.',
   forms:['κλώψ,κλωπός,κλωπί,κλῶπα,κλώψ', 'κλῶπες,κλωπῶν,κλωψί(ν),κλῶπας,κλῶπες']},
  {id:'elpis', art:'ἡ', lemma:'ἐλπίς', gloss:'hope', group:'3c', note:'Dental stem ἐλπιδ-: δ drops before σ.',
   forms:['ἐλπίς,ἐλπίδος,ἐλπίδι,ἐλπίδα,ἐλπί', 'ἐλπίδες,ἐλπίδων,ἐλπίσι(ν),ἐλπίδας,ἐλπίδες']},
  {id:'pais', art:'ὁ', lemma:'παῖς', gloss:'child, boy, slave', group:'3c', note:'Dental stem παιδ-. The genitive plural παίδων breaks the monosyllable accent rule.',
   forms:['παῖς,παιδός,παιδί,παῖδα,παῖ', 'παῖδες,παίδων,παισί(ν),παῖδας,παῖδες']},
  {id:'onoma', art:'τὸ', lemma:'ὄνομα', gloss:'name', group:'3c', note:'Neuter dental stem ὀνοματ-.',
   forms:['ὄνομα,ὀνόματος,ὀνόματι,ὄνομα,ὄνομα', 'ὀνόματα,ὀνομάτων,ὀνόμασι(ν),ὀνόματα,ὀνόματα']},
  {id:'geron', art:'ὁ', lemma:'γέρων', gloss:'old man', group:'3c', note:'ντ-stem γεροντ-: -οντσι becomes -ουσι.',
   forms:['γέρων,γέροντος,γέροντι,γέροντα,γέρον', 'γέροντες,γερόντων,γέρουσι(ν),γέροντας,γέροντες']},
  {id:'poimen', art:'ὁ', lemma:'ποιμήν', gloss:'shepherd', group:'3c', note:'ν-stem ποιμεν-: ν drops before σ.',
   forms:['ποιμήν,ποιμένος,ποιμένι,ποιμένα,ποιμήν', 'ποιμένες,ποιμένων,ποιμέσι(ν),ποιμένας,ποιμένες']},

  {id:'pater', art:'ὁ', lemma:'πατήρ', gloss:'father', group:'3r', note:'Syncopated stem πατ(ε)ρ-; dative plural in -ρασι.',
   forms:['πατήρ,πατρός,πατρί,πατέρα,πάτερ', 'πατέρες,πατέρων,πατράσι(ν),πατέρας,πατέρες']},
  {id:'aner', art:'ὁ', lemma:'ἀνήρ', gloss:'man, husband', group:'3r', note:'Stem ἀνδρ-, with δ inserted between ν and ρ.',
   forms:['ἀνήρ,ἀνδρός,ἀνδρί,ἄνδρα,ἄνερ', 'ἄνδρες,ἀνδρῶν,ἀνδράσι(ν),ἄνδρας,ἄνδρες']},

  {id:'genos', art:'τὸ', lemma:'γένος', gloss:'race, family, kind', group:'3s', note:'Neuter σ-stem γενεσ-: the σ drops between vowels and the vowels contract.',
   forms:['γένος,γένους,γένει,γένος,γένος', 'γένη,γενῶν,γένεσι(ν),γένη,γένη']},
  {id:'trieres', art:'ἡ', lemma:'τριήρης', gloss:'trireme', group:'3s', note:'σ-stem τριηρεσ-. The genitive plural τριήρων keeps the accent of the nominative.',
   forms:['τριήρης,τριήρους,τριήρει,τριήρη,τριῆρες', 'τριήρεις,τριήρων,τριήρεσι(ν),τριήρεις,τριήρεις']},

  {id:'polis', art:'ἡ', lemma:'πόλις', gloss:'city, city-state', group:'3v', note:'ι-stem with ε-grade forms; genitive -εως.',
   forms:['πόλις,πόλεως,πόλει,πόλιν,πόλι', 'πόλεις,πόλεων,πόλεσι(ν),πόλεις,πόλεις']},
  {id:'astu', art:'τὸ', lemma:'ἄστυ', gloss:'city, town', group:'3v', note:'Neuter υ-stem; genitive -εως.',
   forms:['ἄστυ,ἄστεως,ἄστει,ἄστυ,ἄστυ', 'ἄστη,ἄστεων,ἄστεσι(ν),ἄστη,ἄστη']},
  {id:'basileus', art:'ὁ', lemma:'βασιλεύς', gloss:'king', group:'3v', note:'ευ-stem; genitive -έως, accusative -έα. Nominative plural βασιλῆς (older Attic) or βασιλεῖς.',
   forms:['βασιλεύς,βασιλέως,βασιλεῖ,βασιλέα,βασιλεῦ', 'βασιλῆς/βασιλεῖς,βασιλέων,βασιλεῦσι(ν),βασιλέας,βασιλῆς/βασιλεῖς']},

  {id:'gyne', art:'ἡ', lemma:'γυνή', gloss:'woman, wife', group:'3x', note:'First-declension nominative on a third-declension stem γυναικ-.',
   forms:['γυνή,γυναικός,γυναικί,γυναῖκα,γύναι', 'γυναῖκες,γυναικῶν,γυναιξί(ν),γυναῖκας,γυναῖκες']},
  {id:'naus', art:'ἡ', lemma:'ναῦς', gloss:'ship', group:'3x', note:'Irregular; genitive singular νεώς.',
   forms:['ναῦς,νεώς,νηί,ναῦν,ναῦ', 'νῆες,νεῶν,ναυσί(ν),ναῦς,νῆες']}
];
