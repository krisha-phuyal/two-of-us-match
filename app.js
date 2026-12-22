// Two of Us frontend. All chart math and scoring happen on the server; this file renders and asks questions.
(() => {
const $ = s => document.querySelector(s), app = $('#app'), esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
let L = localStorage.getItem('lang') || 'en', me = null, hasProfile = false, S = {};
const t = p => p[L === 'en' ? 0 : 1], nm = (e, n, i) => L === 'en' ? e[i] : n[i];
const RSe = 'Aries,Taurus,Gemini,Cancer,Leo,Virgo,Libra,Scorpio,Sagittarius,Capricorn,Aquarius,Pisces'.split(','), RSn = 'मेष,वृष,मिथुन,कर्कट,सिंह,कन्या,तुला,वृश्चिक,धनु,मकर,कुम्भ,मीन'.split(',');
const NKe = 'Ashwini,Bharani,Krittika,Rohini,Mrigashira,Ardra,Punarvasu,Pushya,Ashlesha,Magha,Purva Phalguni,Uttara Phalguni,Hasta,Chitra,Swati,Vishakha,Anuradha,Jyeshtha,Mula,Purva Ashadha,Uttara Ashadha,Shravana,Dhanishta,Shatabhisha,Purva Bhadrapada,Uttara Bhadrapada,Revati'.split(','),
NKn = 'अश्विनी,भरणी,कृत्तिका,रोहिणी,मृगशिरा,आर्द्रा,पुनर्वसु,पुष्य,आश्लेषा,मघा,पूर्वाफाल्गुनी,उत्तराफाल्गुनी,हस्त,चित्रा,स्वाती,विशाखा,अनुराधा,ज्येष्ठा,मूल,पूर्वाषाढा,उत्तराषाढा,श्रवण,धनिष्ठा,शतभिषा,पूर्वभाद्रपदा,उत्तरभाद्रपदा,रेवती'.split(','),
KNe = 'Varna,Vashya,Tara,Yoni,Graha Maitri,Gana,Bhakoot,Nadi'.split(','), KNn = 'वर्ण,वश्य,तारा,योनि,ग्रह मैत्री,गण,भकूट,नाडी'.split(','), MX = [1, 2, 3, 4, 5, 6, 7, 8],
KDe = ['Ego and work fit', 'Attraction and influence', 'Luck and health', 'Physical match', 'Mental friendship', 'Temperament', 'Emotional bond and prosperity', 'Health and family line'],
KDn = ['अहं र कार्य मिलान', 'आकर्षण र प्रभाव', 'भाग्य र स्वास्थ्य', 'शारीरिक मिलान', 'मानसिक मित्रता', 'स्वभाव', 'भावनात्मक बन्धन र समृद्धि', 'स्वास्थ्य र वंश'];
const RT = [['bold, energetic', 'साहसी, ऊर्जावान'], ['steady, loyal', 'स्थिर, वफादार'], ['curious, talkative', 'जिज्ञासु, बोलक्कड'], ['caring, emotional', 'मायालु, भावुक'], ['proud, generous', 'स्वाभिमानी, उदार'], ['careful, practical', 'होसियार, व्यावहारिक'], ['balanced, fair', 'सन्तुलित, न्यायप्रिय'], ['intense, deep', 'तीव्र, गहिरो'], ['free, optimistic', 'स्वतन्त्र, आशावादी'], ['disciplined, patient', 'अनुशासित, धैर्यवान'], ['independent, original', 'स्वतन्त्र, मौलिक'], ['gentle, dreamy', 'कोमल, कल्पनाशील']];

const U = {
  h: ['Love compatibility and marriage predictor', 'प्रेम मिलान र विवाह भविष्यवाणी'],
  sub: ['Your birth details are already saved. Add your partner’s, then each of you answers seven questions. Both charts and Jupiter’s positions are calculated from the same ephemeris as your readings.', 'तपाईंको जन्म विवरण सुरक्षित छ। पार्टनरको थप्नुहोस्, अनि दुवैले सात प्रश्नको उत्तर दिनुहोस्। दुवैको कुण्डली र गुरुको स्थिति तपाईंका रिडिङमा प्रयोग हुने उही गणनाबाट निकालिन्छ।'],
  pn: ['Partner’s name', 'पार्टनरको नाम'], pd: ['Date of birth', 'जन्म मिति'], pt: ['Exact birth time', 'ठ्याक्कै जन्म समय'], pc: ['Birth city', 'जन्म सहर'], pk: ['Country', 'देश'],
  you: ['You', 'तपाईं'], prt: ['Your partner', 'तपाईंको पार्टनर'], pick: ['Choose…', 'छान्नुहोस्…'],
  go: ['Reveal our report', 'हाम्रो रिपोर्ट हेर्नुहोस्'], wait: ['Reading the stars…', 'ताराहरू पढ्दै…'], edit: ['Back to the form and saved matches', 'फारम र सुरक्षित मिलानमा फर्कनुहोस्'], sv: ['Your saved matches', 'तपाईंका सुरक्षित मिलानहरू'], open: ['Open', 'खोल्नुहोस्'], del: ['Delete', 'मेट्नुहोस्'], none: ['No saved matches yet. Every report you create is saved to your account only.', 'अहिलेसम्म कुनै सुरक्षित मिलान छैन। तपाईंले बनाएको हरेक रिपोर्ट तपाईंकै खातामा मात्र सुरक्षित हुन्छ।'], nw: ['Start a new match', 'नयाँ मिलान सुरु गर्नुहोस्'], saved: ['Saved to your account.', 'तपाईंको खातामा सुरक्षित गरियो।'],
  e1: ['Fill in your partner’s birth details.', 'पार्टनरको जन्म विवरण भर्नुहोस्।'], e2: ['Answer every question for both of you.', 'दुवैजनाका सबै प्रश्नको उत्तर दिनुहोस्।'],
  rt: ['Where you two meet', 'तपाईंहरू कहाँ भेटिनुहुन्छ'], rs: ['Your rashi (Moon sign)', 'तपाईंहरूको राशि (चन्द्र राशि)'], nk: ['Nakshatra', 'नक्षत्र'],
  cp: ['overall fit, from your answers today', 'आजका उत्तरका आधारमा समग्र मिलान'],
  r0: ['Will it lead to marriage?', 'के यो विवाहसम्म पुग्छ?'], r1: ['How soon could it happen?', 'कति चाँडो हुन सक्छ?'], r2: ['How stable does it look?', 'कति स्थिर देखिन्छ?'],
  lv: [['High', 'उच्च'], ['Medium', 'मध्यम'], ['Low', 'न्यून']],
  c1: ['What looks strong', 'के राम्रो देखिन्छ'], c2: ['Where to be careful', 'कहाँ सावधान हुने'], c3: ['Talk about this tonight', 'आज राति यी कुरा गर्नुहोस्'],
  al: ['You look aligned. Keep checking in as plans change.', 'तपाईंहरू मिलेको देखिन्छ। योजना बदलिँदा फेरि कुरा गर्दै गर्नुहोस्।'],
  kt: ['Kundali match', 'कुण्डली मिलान'], ks: ['Ashtakoot Guna Milan, out of 36', 'अष्टकूट गुण मिलान, ३६ मध्ये'], kd: ['Doshas and flags', 'दोष र संकेत'],
  ok: ['No major dosha found: Nadi, Bhakoot, Gana and Mangal all look fine. Traditionally that is a good sign.', 'कुनै प्रमुख दोष भेटिएन: नाडी, भकूट, गण र मंगल सबै ठीक देखिन्छन्। परम्परागत रूपमा यो राम्रो संकेत हो।'],
  rm: ['Many pandits note exceptions and remedies for these, so a dosha is a conversation with a pandit, not a verdict.', 'धेरै पण्डितले यी दोषका अपवाद र उपाय बताउँछन्, त्यसैले दोष निर्णय होइन, पण्डितसँगको कुराकानी हो।'],
  nr: ['A Moon position is near a nakshatra boundary, so the exact birth time matters. Confirm it before trusting this result.', 'चन्द्रमाको स्थिति नक्षत्रको सिमानाको नजिक छ, त्यसैले ठ्याक्कै जन्म समय महत्त्वपूर्ण छ। यो नतिजामा भरोसा गर्नुअघि समय पक्का गर्नुहोस्।'],
  d0: ['Nadi Dosha: you share the same nadi. Tradition links it to health and children.', 'नाडी दोष: दुवैको नाडी एउटै छ। परम्परामा यसलाई स्वास्थ्य र सन्तानसँग जोडिन्छ।'],
  d1: ['Bhakoot Dosha: your Moon signs sit in a difficult position (2/12, 5/9 or 6/8). Tradition links it to emotional friction or money matters.', 'भकूट दोष: तपाईंहरूका चन्द्र राशि कठिन स्थानमा छन् (२/१२, ५/९ वा ६/८)। परम्परामा यसलाई भावनात्मक तनाव वा आर्थिक कुरासँग जोडिन्छ।'],
  d2: ['Gana mismatch: temperaments may clash, one calm and one intense. Patience and clear talk help.', 'गण असमानता: स्वभाव बाझिन सक्छ, एकजना शान्त र अर्कोजना तीव्र। धैर्य र स्पष्ट कुराकानीले मद्दत गर्छ।'],
  d3: ['Mangal Dosha: only one of you is Manglik (Mars in house 1, 2, 4, 7, 8 or 12). Tradition sees this as a mismatch, and pandits often check cancellations.', 'मंगल दोष: तपाईंहरूमध्ये एकजना मात्र मांगलिक हुनुहुन्छ (मंगल १, २, ४, ७, ८ वा १२ औं भावमा)। परम्परामा यसलाई असमानता मानिन्छ, र पण्डितले प्रायः अपवाद हेर्छन्।'],
  d4: ['Both of you are Manglik, which tradition treats as balancing each other out.', 'तपाईं दुवै मांगलिक हुनुहुन्छ, जसलाई परम्परामा एकअर्कालाई सन्तुलन गर्ने मानिन्छ।'],
  bd: [['Excellent match traditionally (33 or more).', 'परम्परागत रूपमा उत्कृष्ट मिलान (३३ वा बढी)।'], ['Very good match traditionally (25 to 32).', 'परम्परागत रूपमा धेरै राम्रो मिलान (२५ देखि ३२)।'], ['Acceptable match traditionally (18 to 24). Talk through the low-scoring areas.', 'परम्परागत रूपमा स्वीकार्य मिलान (१८ देखि २४)। कम अंक आएका क्षेत्रबारे कुरा गर्नुहोस्।'], ['Below the usual traditional threshold of 18. Many couples still do well, so talk through the low-scoring areas.', 'परम्परागत सीमा १८ भन्दा तल। धेरै जोडी तैपनि सफल हुन्छन्, त्यसैले कम अंक आएका क्षेत्रबारे कुरा गर्नुहोस्।']],
  wh: ['Estimated marriage window', 'अनुमानित विवाह अवधि'],
  wn: ['This is our estimate from two things: how ready your answers say you are, and traditional Jupiter timing (guru bala) from your Moon signs. It is not a promise, and real life decides.', 'यो दुई कुराबाट गरिएको हाम्रो अनुमान हो: तपाईंका उत्तरले देखाएको तयारी, र चन्द्र राशिबाट परम्परागत गुरु गोचर (गुरु बल)। यो वचन होइन, वास्तविक जीवनले निर्णय गर्छ।'],
  w0: ['One of you said “probably not” to marrying. There is no honest window to give until you two talk.', 'एकजनाले विवाहमा “सायद चाहन्न” भन्नुभयो। तपाईंहरूले कुरा नगरेसम्म इमानदारीपूर्वक अवधि दिन सकिँदैन।'],
  w1: ['One of you is still unsure about marriage.', 'एकजना अझै विवाहबारे अनिश्चित हुनुहुन्छ।'], w2: ['Family approval is not settled yet.', 'परिवारको स्वीकृति अझै पक्का छैन।'], w3: ['Unresolved conflict habits tend to slow couples down.', 'झगडा सम्हाल्ने तरिकाले जोडीलाई ढिलो बनाउँछ।'], w4: ['Nothing in your answers is holding you back.', 'तपाईंका उत्तरमा रोकावट देखिँदैन।'],
  j2: ['In this window, Jupiter (Guru) sits in a favorable house from both your Moon signs, which tradition links with marriage.', 'यस अवधिमा गुरु ग्रह तपाईं दुवैको चन्द्र राशिबाट शुभ भावमा हुन्छ, जसलाई परम्परामा विवाहसँग जोडिन्छ।'],
  j1: ['In this window, Jupiter is favorable for only one of you. A window that is favorable for both is further away, so tradition would call this workable but not ideal.', 'यस अवधिमा गुरु तपाईंहरूमध्ये एकजनाका लागि मात्र शुभ छ। दुवैका लागि शुभ अवधि अझै टाढा छ, त्यसैले परम्परामा यसलाई चल्ने तर आदर्श होइन भनिन्छ।'],
  ft: ['This report is guidance, not a promise. Kundali matching and Jupiter timing are traditional practices, and studies have not found that they predict how marriages turn out. Vashya and Yoni use simplified scoring. Use all of this to start conversations, never as the only reason to stay or leave.', 'यो रिपोर्ट मार्गदर्शन हो, वचन होइन। कुण्डली मिलान र गुरु गोचर परम्परागत अभ्यास हुन्, र यिनले विवाह कस्तो हुन्छ भन्न सक्छन् भन्ने कुरा अध्ययनले देखाएका छैनन्। वश्य र योनिमा सरल अंकन प्रयोग गरिएको छ। यी सबै कुरा संवाद सुरु गर्न प्रयोग गर्नुहोस्, बस्ने वा छोड्ने एक मात्र कारण नबनाउनुहोस्।']
};
const Q = [
  { q: ['How do you feel about marrying this person?', 'यो व्यक्तिसँग विवाह गर्ने कुरामा तपाईंलाई कस्तो लाग्छ?'], o: [['Definitely want to', 'पक्का चाहन्छु'], ['Probably', 'सायद चाहन्छु'], ['Not sure yet', 'अझै निश्चित छैन'], ['Probably not', 'सायद चाहन्न']] },
  { q: ['What about children?', 'सन्तानबारे के विचार छ?'], o: [['I want them', 'चाहन्छु'], ['Open to it', 'खुला छु'], ['I don’t want them', 'चाहन्न']] },
  { q: ['Your money style?', 'तपाईंको पैसा सम्हाल्ने शैली?'], o: [['Saver', 'बचत गर्ने'], ['Balanced', 'सन्तुलित'], ['Spender', 'खर्च गर्ने']] },
  { q: ['How involved should family be in your married life?', 'विवाहित जीवनमा परिवारको कत्तिको संलग्नता हुनुपर्छ?'], o: [['Very involved', 'धेरै'], ['Somewhat', 'केही हदसम्म'], ['Barely', 'नगण्य']] },
  { q: ['In an argument, you usually…', 'झगडा हुँदा तपाईं प्रायः…'], o: [['Talk it out right away', 'तुरुन्तै कुरा गर्छु'], ['Cool off, then talk', 'शान्त भएर पछि कुरा गर्छु'], ['Go quiet and avoid it', 'चुप लाग्छु वा बेवास्ता गर्छु'], ['Get heated or shout', 'रिसाउँछु वा चिच्याउँछु']] },
  { q: ['In relationships, you tend to…', 'सम्बन्धमा तपाईं प्रायः…'], o: [['Need lots of closeness', 'धेरै निकटता चाहिन्छ'], ['Feel balanced', 'सन्तुलित महसुस गर्छु'], ['Need lots of space', 'धेरै स्पेस चाहिन्छ']] },
  { q: ['How do your families feel about this relationship?', 'यो सम्बन्धबारे तपाईंहरूका परिवारको धारणा कस्तो छ?'], o: [['Supportive', 'सहयोगी'], ['Mixed', 'मिश्रित'], ['Opposed', 'विरोधी']] }
];
const N = {
  app: ['Two of Us', 'हामी दुई'], tag: ['See where you two stand, honestly: marriage readiness, kundali match, and a likely window, kept private between the two of you.', 'तपाईंहरू दुवै कहाँ हुनुहुन्छ इमानदारीसाथ हेर्नुहोस्: विवाह तयारी, कुण्डली मिलान र सम्भावित अवधि, तपाईं दुईजनाबीच मात्र गोप्य।'],
  fine: ['A reflection tool, not a prediction of fate. It reads your answers today, and people and plans change.', 'यो आत्मचिन्तनको साधन हो, भाग्यको भविष्यवाणी होइन। यसले आजका उत्तर मात्र पढ्छ; मानिस र योजना बदलिन्छन्।'],
  login: ['Log in', 'लगइन'], reg: ['Create account', 'खाता बनाउनुहोस्'], out: ['Log out', 'लगआउट'], email: ['Email', 'इमेल'], pw: ['Password (8+ characters)', 'पासवर्ड (८+ अक्षर)'], nameL: ['Your name', 'तपाईंको नाम'],
  have: ['Have an account?', 'खाता छ?'], newh: ['New here?', 'नयाँ हुनुहुन्छ?'],
  matches: ['Matches', 'मिलानहरू'], profile: ['Birth details', 'जन्म विवरण'], account: ['Account', 'खाता'], hello: ['Hello', 'नमस्ते'],
  pnote: ['Saved once and used for your rashi and every match. Only you and the partner in a match see its results, and never each other’s raw answers.', 'एक पटक सुरक्षित हुन्छ र तपाईंको राशि र सबै मिलानमा प्रयोग हुन्छ। मिलानका पार्टनरले मात्र नतिजा देख्छन्, एकअर्काका कच्चा उत्तर कहिल्यै देख्दैनन्।'],
  bd: ['Date of birth', 'जन्म मिति'], bt: ['Exact birth time', 'ठ्याक्कै जन्म समय'], bc: ['Birth city', 'जन्म सहर'], bk: ['Country', 'देश'], save: ['Save', 'सुरक्षित गर्नुहोस्'], saved: ['Saved.', 'सुरक्षित गरियो।'],
  needP: ['Add your birth details first, so we can calculate your chart.', 'पहिले आफ्नो जन्म विवरण थप्नुहोस्, ताकि हामी तपाईंको कुण्डली गणना गर्न सकौं।'],
  newM: ['Start a new match', 'नयाँ मिलान सुरु गर्नुहोस्'], joinM: ['Join with a code', 'कोडबाट जोडिनुहोस्'],
  how: ['How do you want to do this?', 'यो कसरी गर्न चाहनुहुन्छ?'],
  inv: ['Invite my partner', 'पार्टनरलाई निम्तो दिनुहोस्'], invD: ['You answer now. Your partner signs up, answers on their own phone, and the report unlocks when both are done.', 'तपाईं अहिले उत्तर दिनुहोस्। पार्टनरले साइन अप गरी आफ्नै फोनमा उत्तर दिन्छन्, र दुवैले सकेपछि रिपोर्ट खुल्छ।'],
  solo: ['Answer for both of us now', 'हामी दुवैको तर्फबाट अहिले उत्तर दिनुहोस्'], soloD: ['Use this device and type your partner’s birth details too. Good for trying it out.', 'यही यन्त्र प्रयोग गरी पार्टनरको जन्म विवरण पनि राख्नुहोस्। प्रयोग गरेर हेर्न राम्रो।'],
  you: ['You', 'तपाईं'], theirDet: ['Your partner’s details', 'पार्टनरको विवरण'], pName: ['Partner’s name', 'पार्टनरको नाम'], next: ['Continue', 'जारी राख्नुहोस्'],
  fill: ['Fill in every field.', 'सबै खाली ठाउँ भर्नुहोस्।'],
  waitT: ['Waiting for your partner', 'पार्टनरको पर्खाइमा'], waitD: ['Send this code. Your partner signs up (or logs in), adds their birth details, and enters it under “Join with a code”.', 'यो कोड पठाउनुहोस्। पार्टनरले साइन अप (वा लगइन) गरी जन्म विवरण थपेर “कोडबाट जोडिनुहोस्” मा हाल्नुपर्छ।'],
  code: ['Invite code', 'निम्तो कोड'], copy: ['Copy', 'कपी'], copied: ['Copied', 'कपी भयो'], refresh: ['Check again', 'फेरि हेर्नुहोस्'],
  joinT: ['Join your partner’s match', 'पार्टनरको मिलानमा जोडिनुहोस्'], joinGo: ['Join and answer', 'जोडिनुहोस् र उत्तर दिनुहोस्'],
  yours: ['Your matches', 'तपाईंका मिलानहरू'], none: ['No matches yet.', 'अहिलेसम्म कुनै मिलान छैन।'], wp: ['Waiting for partner', 'पार्टनरको पर्खाइमा'], rr: ['Report ready', 'रिपोर्ट तयार'],
  open: ['Open', 'खोल्नुहोस्'], del: ['Delete', 'मेट्नुहोस्'], delC: ['Delete this match for both of you? This cannot be undone.', 'यो मिलान दुवैका लागि मेट्ने? यो फिर्ता हुँदैन।'], back: ['← All matches', '← सबै मिलान'],
  chPw: ['Change password', 'पासवर्ड बदल्नुहोस्'], cur: ['Current password', 'हालको पासवर्ड'], nw: ['New password (8+ characters)', 'नयाँ पासवर्ड (८+ अक्षर)'], pwOk: ['Password changed.', 'पासवर्ड बदलियो।'],
  dAcc: ['Delete my account and all my data', 'मेरो खाता र सबै डाटा मेट्नुहोस्'], dAccD: ['This deletes your account, your birth details and every match you are part of, for your partners too.', 'यसले तपाईंको खाता, जन्म विवरण र तपाईं रहेका सबै मिलान, तपाईंका पार्टनरका लागि पनि, मेट्छ।'], dAccC: ['Delete everything? This cannot be undone.', 'सबै मेट्ने? यो फिर्ता हुँदैन।'],
  tp: ['Tap an answer. Your partner never sees your individual answers.', 'उत्तर छान्नुहोस्। तपाईंका व्यक्तिगत उत्तर पार्टनरले कहिल्यै देख्दैनन्।'],
  mix: ['Your Moon sign (rashi)', 'तपाईंको चन्द्र राशि']
};
Object.assign(N, {
  s1: ['Choose', 'छनोट'], s2: ['Answer', 'उत्तर'], s3: ['Report', 'रिपोर्ट'], rec: ['Recommended', 'सिफारिश'],
  before: ['Before you start', 'सुरु गर्नुअघि'], b1: ['There are no right answers. Be honest, because the report is only as good as your answers.', 'सही उत्तर भन्ने हुँदैन। इमानदार हुनुहोस्, किनभने रिपोर्ट तपाईंका उत्तरजत्तिकै राम्रो हुन्छ।'],
  b2: ['Your partner never sees your individual answers, only the combined report.', 'तपाईंका व्यक्तिगत उत्तर पार्टनरले कहिल्यै देख्दैनन्, संयुक्त रिपोर्ट मात्र देख्छन्।'], b3: ['7 questions, about 2 minutes.', '७ प्रश्न, लगभग २ मिनेट।'],
  bk2: ['← Back', '← पछाडि'], review: ['Check your answers', 'आफ्ना उत्तर जाँच्नुहोस्'], reviewD: ['Tap any answer to change it. You can’t change them after sending.', 'उत्तर बदल्न त्यसमा थिच्नुहोस्। पठाइसकेपछि बदल्न मिल्दैन।'],
  send: ['Send my answers', 'मेरा उत्तर पठाउनुहोस्'], sending: ['Sending…', 'पठाउँदै…'], both: ['Create our report', 'हाम्रो रिपोर्ट बनाउनुहोस्'], cont: ['Continue to your partner’s details', 'पार्टनरको विवरणतर्फ जानुहोस्'],
  shareT: ['Send the invite to your partner', 'पार्टनरलाई निम्तो पठाउनुहोस्'], wa: ['WhatsApp', 'WhatsApp'], vb: ['Viber', 'Viber'], sh: ['Share…', 'सेयर…'], cpm: ['Copy message', 'सन्देश कपी'], cpl: ['Copy link', 'लिंक कपी'],
  st1: ['Your answers are saved.', 'तपाईंका उत्तर सुरक्षित भए।'], st2: ['Your partner opens the link, signs up and answers.', 'पार्टनरले लिंक खोली साइन अप गरी उत्तर दिन्छन्।'], st3: ['The report appears here for both of you.', 'रिपोर्ट यहाँ तपाईं दुवैका लागि देखिन्छ।'], auto: ['This page checks for your partner every few seconds.', 'यो पृष्ठले केही सेकेन्डमा पार्टनर आए/नआएको आफैँ जाँच्छ।'],
  joinF: ['You are joining a match', 'तपाईं एउटा मिलानमा जोडिँदै हुनुहुन्छ'], joinD: ['Your partner invited you. Answer 7 questions to unlock your shared report.', 'तपाईंका पार्टनरले निम्तो दिनुभएको छ। साझा रिपोर्ट खोल्न ७ प्रश्नको उत्तर दिनुहोस्।'], startA: ['Start answering', 'उत्तर दिन सुरु गर्नुहोस्'],
  joinNote: ['You were invited to a match. Create an account or log in, and you will go straight to your questions.', 'तपाईंलाई मिलानमा निम्तो आएको छ। खाता बनाउनुहोस् वा लगइन गर्नुहोस्, अनि सिधै प्रश्नतिर पुग्नुहुनेछ।'],
  timeH: ['Check the birth certificate or ask family. If unsure, give your best guess, but a few hours’ error can change the result.', 'जन्मदर्ता हेर्नुहोस् वा परिवारलाई सोध्नुहोस्। पक्का छैन भने अनुमान दिनुहोस्, तर केही घण्टाको फरकले नतिजा बदल्न सक्छ।'],
  howT: ['How it works', 'यो कसरी काम गर्छ'], h1: ['Save your birth details once.', 'जन्म विवरण एक पटक सुरक्षित गर्नुहोस्।'], h2: ['Start a match and answer 7 questions.', 'मिलान सुरु गरी ७ प्रश्नको उत्तर दिनुहोस्।'], h3: ['Invite your partner. When they finish, you both see the report.', 'पार्टनरलाई निम्तो दिनुहोस्। उनले सकेपछि दुवैले रिपोर्ट देख्छन्।'],
  needP2: ['Add your birth details first. It takes a minute and is only needed once.', 'पहिले आफ्नो जन्म विवरण थप्नुहोस्। यसमा एक मिनेट लाग्छ र एक पटक मात्र चाहिन्छ।']
});
const QC = [['Marriage', 'विवाह'], ['Children', 'सन्तान'], ['Money', 'पैसा'], ['Family', 'परिवार'], ['Conflict', 'झगडा'], ['Closeness', 'निकटता'], ['Families’ view', 'परिवारको धारणा']];
const QW = [['This is the biggest signal of whether a relationship is moving toward marriage.', 'सम्बन्ध विवाहतर्फ बढ्दैछ कि छैन भन्ने सबैभन्दा ठूलो संकेत यही हो।'], ['Children are one of the few topics where there is little room to compromise.', 'सन्तानको विषयमा सम्झौताको ठाउँ धेरै कम हुन्छ।'], ['Money habits are a common source of long-term friction.', 'पैसा सम्बन्धी बानीले लामो समयसम्म तनाव ल्याउन सक्छ।'], ['Different expectations about family can quietly cause conflict.', 'परिवारबारे फरक अपेक्षाले चुपचाप द्वन्द्व ल्याउन सक्छ।'], ['How a couple handles arguments predicts more than how often they argue.', 'झगडा कति पटक हुन्छ भन्दा कसरी सम्हालिन्छ भन्ने कुराले बढी भन्छ।'], ['Different needs for closeness and space are common, and fixable once named.', 'निकटता र स्पेसको फरक आवश्यकता सामान्य हो, नाम दिएपछि मिलाउन सकिन्छ।'], ['Family support or opposition can strongly shape the road to marriage.', 'परिवारको साथ वा विरोधले विवाहको बाटोलाई धेरै प्रभाव पार्छ।']];
const IG = { want: ['You both lean toward marrying each other. That is the strongest signal in this report.', 'दुवै जना एकअर्कासँग विवाह गर्न चाहनुहुन्छ। यो रिपोर्टको सबैभन्दा बलियो संकेत हो।'], kids: ['You agree on children.', 'सन्तानबारे तपाईंहरू एकमत हुनुहुन्छ।'], money: ['You share a similar money style.', 'पैसाको शैली मिल्दोजुल्दो छ।'], conf: ['Your ways of handling conflict work well together, a strong sign for lasting couples.', 'झगडा सम्हाल्ने तरिका राम्ररी मिल्छ, जुन टिकाउ जोडीको बलियो संकेत हो।'], fam: ['Both families are supportive.', 'दुवै परिवार सहयोगी छन्।'] };
const IR = { want: ['One of you is less sure about marriage than the other.', 'एकजना विवाहबारे अर्कोभन्दा कम निश्चित हुनुहुन्छ।'], kids: ['You answered opposite ways on having children, which is very hard to compromise on.', 'सन्तानबारे तपाईंहरूको उत्तर उल्टो छ; यसमा सम्झौता गर्न धेरै गाह्रो हुन्छ।'], money: ['You handle money very differently (saver and spender).', 'पैसा सम्हाल्ने तरिका धेरै फरक छ (बचत गर्ने र खर्च गर्ने)।'], conf: ['Your conflict styles could clash. Avoiding or shouting builds resentment over time.', 'झगडा सम्हाल्ने शैली बाझिन सक्छ। बेवास्ता वा चिच्याउनाले समयसँगै रिस थुपार्छ।'], att: ['One of you needs closeness while the other needs space.', 'एकजनालाई निकटता चाहिन्छ भने अर्कोलाई स्पेस।'], fam: ['Family opposition is real pressure, even for couples who love each other.', 'परिवारको विरोध माया गर्ने जोडीका लागि पनि साँचो दबाब हो।'] };
const IT = { want: ['Share honestly where you each stand on marriage. A mismatch here matters more than any score.', 'विवाहबारे तपाईंहरू कहाँ हुनुहुन्छ इमानदारीसाथ भन्नुहोस्। यहाँको असमानता कुनै पनि अंकभन्दा महत्त्वपूर्ण हुन्छ।'], kids_opp: ['Talk about children first, with full honesty.', 'सबैभन्दा पहिले सन्तानबारे पूर्ण इमानदारीसाथ कुरा गर्नुहोस्।'], kids_part: ['You are not fully aligned on children. Ask what “open to it” means to each of you.', 'सन्तानबारे पूरै मिलेको छैन। “खुला छु” को अर्थ प्रत्येकका लागि के हो सोध्नुहोस्।'], money: ['Agree on a shared budget plus some personal spending that is just yours.', 'साझा बजेट र आ-आफ्नो व्यक्तिगत खर्च तय गर्नुहोस्।'], conf: ['Agree on a rule for fights, like a 20-minute break and then coming back to talk.', 'झगडामा नियम बनाउनुहोस्, जस्तै २० मिनेट रोकिएर फेरि कुरा गर्ने।'], att: ['Describe what “enough closeness” looks like for each of you. Neither need is wrong.', 'प्रत्येकका लागि “पर्याप्त निकटता” के हो भन्नुहोस्। कुनै पनि आवश्यकता गलत होइन।'], fam: ['Decide together how you would handle family disapproval before it becomes a crisis.', 'परिवारको असहमति सङ्कट बन्नुअघि मिलेर कसरी सम्हाल्ने तय गर्नुहोस्।'] };
const lvl = n => n >= 70 ? 0 : n >= 45 ? 1 : 2, colr = r => r >= .7 ? 'var(--ok)' : r >= .4 ? 'var(--gold)' : 'var(--warn)', MXV = [1, 2, 3, 4, 5, 6, 7, 8];
const fmtDate = (y, m) => new Intl.DateTimeFormat(L === 'en' ? 'en-US' : 'ne-NP', { month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(y, m, 15)));
async function api(p, m = 'GET', b) { const r = await fetch('/api' + p, { method: m, headers: { 'Content-Type': 'application/json' }, body: b ? JSON.stringify(b) : undefined }); const d = await r.json().catch(() => ({})); if (!r.ok) throw new Error(d.error || 'Something went wrong.'); return d }
const field = (k, ty, lab, v = '', extra = '') => `<label for="f-${k}">${t(lab)}</label><input id="f-${k}" data-f="${k}" type="${ty}" value="${esc(v)}" ${extra}>`;
const collect = () => { const o = {}; document.querySelectorAll('[data-f]').forEach(e => o[e.dataset.f] = e.value); return o };

function nav() {
  $('#nav').innerHTML = `<a class="logo" href="#/">${t(N.app)}</a>${me ? `<a href="#/">${t(N.matches)}</a><a href="#/profile">${t(N.profile)}</a><a href="#/account">${t(N.account)}</a>` : ''}<span class="sp"></span><button class="lg ${L === 'en' ? 'on' : ''}" data-l="en">EN</button><button class="lg ${L === 'ne' ? 'on' : ''}" data-l="ne">नेपाली</button>`;
  $('#nav').onclick = e => { const l = e.target.dataset.l; if (l) { S.keep && S.keep(); L = l; localStorage.setItem('lang', l); nav(); (S.rerender || route)() } };
}
const go = h => { location.hash = h; };

// ---------- screens ----------
function landing(inv) {
  app.innerHTML = `<h1>${t(N.app)}</h1>${inv ? `<div class="card gold"><p>${t(N.joinNote)}</p></div>` : ''}<p class="lead">${t(N.tag)}</p><a class="btn" href="#/register">${t(N.reg)}</a><a class="btn alt" href="#/login">${t(N.login)}</a><p class="fine">${t(N.fine)}</p>`;
}
function authForm(mode) {
  const reg = mode === 'register', draw = () => {
    app.innerHTML = `<h2>${t(reg ? N.reg : N.login)}</h2><form class="card" id="af">${reg ? field('name', 'text', N.nameL, S.f?.name, 'required autocomplete="name"') : ''}${field('email', 'email', N.email, S.f?.email, 'required autocomplete="email"')}${field('password', 'password', N.pw, '', `required minlength="8" autocomplete="${reg ? 'new-password' : 'current-password'}"`)}<p class="err" id="e"></p><button class="btn">${t(reg ? N.reg : N.login)}</button><p class="mute">${t(reg ? N.have : N.newh)} <a href="#/${reg ? 'login' : 'register'}">${t(reg ? N.login : N.reg)}</a></p></form>`;
    $('#af').onsubmit = async e => { e.preventDefault(); try { const r = await api('/auth/' + mode, 'POST', collect()); me = r.user; hasProfile = (await api('/me')).profile; nav(); const nx = sessionStorage.getItem('next'); if (hasProfile) sessionStorage.removeItem('next'); go(hasProfile ? (nx || '#/') : '#/profile') } catch (x) { $('#e').textContent = x.message } };
  };
  S.keep = () => { S.f = collect() }; S.rerender = draw; draw();
}
async function home() {
  const list = await api('/matches');
  app.innerHTML = `<h2>${t(N.hello)}, ${esc(me.name)}</h2>${hasProfile ? '' : `<div class="card gold"><p>${t(N.needP)}</p><a class="btn" href="#/profile">${t(N.profile)}</a></div>`}
  <div class="two"><a class="btn ${hasProfile ? '' : 'dis'}" href="${hasProfile ? '#/new' : '#/profile'}">${t(N.newM)}</a><a class="btn alt ${hasProfile ? '' : 'dis'}" href="${hasProfile ? '#/join' : '#/profile'}">${t(N.joinM)}</a></div>
  ${list.length ? '' : `<div class="card"><h3>${t(N.howT)}</h3><ol class="steplist"><li>${t(N.h1)}</li><li>${t(N.h2)}</li><li>${t(N.h3)}</li></ol></div>`}<h3>${t(N.yours)}</h3>${list.length ? list.map(m => `<div class="card item"><div><b>${esc(m.partner || t(N.wp))}</b><br><span class="mute">${m.created} · ${m.ready ? `${t(N.rr)} · ${m.total} / 36` : `${t(N.wp)}${m.code ? ` · ${t(N.code)}: <b>${m.code}</b>` : ''}`}</span></div><a class="btn sm alt" href="#/m/${m.id}">${t(N.open)}</a></div>`).join('') : `<p class="mute">${t(N.none)}</p>`}`;
  S.rerender = home;
}
async function profileScreen() {
  const p = (await api('/profile')).profile, draw = () => {
    const f = S.f || p || {};
    app.innerHTML = `<h2>${t(N.profile)}</h2><p class="mute">${t(N.pnote)}</p>${p ? `<div class="card rs"><span class="mute">${t(N.mix)}</span><b>${nm(RSe, RSn, RSe.indexOf(p.moon))}</b><span>${t(RT[RSe.indexOf(p.moon)])}</span><br><span class="mute">${t(U.nk)}: ${nm(NKe, NKn, p.nak)}</span></div>` : ''}
    <form class="card" id="pf"><div class="row">${field('date', 'date', N.bd, f.date, 'required')}${field('time', 'time', N.bt, f.time, 'required')}</div><div class="row">${field('city', 'text', N.bc, f.city, 'required')}${field('country', 'text', N.bk, f.country ?? 'Nepal', 'required')}</div><p class="mute sm">${t(N.timeH)}</p><p class="err" id="e"></p><button class="btn">${t(N.save)}</button></form>`;
    $('#pf').onsubmit = async e => { e.preventDefault(); const b = $('#pf .btn'); b.disabled = 1; try { await api('/profile', 'PUT', collect()); hasProfile = true; S.f = null; const nx = sessionStorage.getItem('next'); sessionStorage.removeItem('next'); go(nx || '#/') } catch (x) { $('#e').textContent = x.message; b.disabled = 0 } };
  };
  S.keep = () => { S.f = collect() }; S.rerender = draw; draw();
}
function qflow(who, cb, final) { // one question at a time, then a review step; answers stay in memory until sent
  const n = Q.length, a = []; let i = 0, mode = 'q', editing = false;
  const show = () => {
    if (mode === 'q') {
      const q = Q[i];
      app.innerHTML = `<div><span class="who">${esc(who)}</span><span class="chip">${t(QC[i])}</span></div><p class="mute sm" style="margin:0">${L === 'en' ? `Question ${i + 1} of ${n}` : `प्रश्न ${i + 1} / ${n}`}</p><div class="bar"><i style="width:${i / n * 100}%"></i></div><h2>${t(q.q)}</h2>${q.o.map((o, j) => `<button class="opt${a[i] === j ? ' sel' : ''}" data-j="${j}">${t(o)}</button>`).join('')}<p class="why">💡 ${t(QW[i])}</p>${i && !editing ? `<button class="ghost" id="bk">${t(N.bk2)}</button>` : ''}`;
    } else {
      app.innerHTML = `<span class="who">${esc(who)}</span><h2>${t(N.review)}</h2><p class="mute">${t(N.reviewD)}</p>${Q.map((q, k) => `<button class="opt rv" data-e="${k}"><span class="mute sm">${t(q.q)}</span><br><b>${t(q.o[a[k]])}</b> <span class="mute">✎</span></button>`).join('')}<p class="err" id="qe"></p><button class="btn" id="ok">${final || t(N.send)}</button>`;
    }
  };
  app.onclick = async e => {
    const b = e.target.closest('[data-j]'), ed = e.target.closest('[data-e]');
    if (b) { a[i] = +b.dataset.j; if (editing || i + 1 >= n) { mode = 'r'; editing = false } else i++; show() }
    else if (ed) { i = +ed.dataset.e; mode = 'q'; editing = true; show() }
    else if (e.target.id === 'bk') { i--; show() }
    else if (e.target.id === 'ok') { const ok = e.target; ok.disabled = true; ok.textContent = t(N.sending); try { await cb([...a]) } catch (x) { $('#qe').textContent = x.message; ok.disabled = false; ok.textContent = final || t(N.send) } }
  };
  S.keep = null; S.rerender = show; show();
}
const steps = k => `<div class="steps">${[N.s1, N.s2, N.s3].map((x, j) => `<span class="${j + 1 <= k ? 'on' : ''}">${j + 1} ${t(x)}</span>`).join('')}</div>`;
function newMatch() {
  if (!hasProfile) { sessionStorage.setItem('next', '#/new'); app.innerHTML = `<h2>${t(N.newM)}</h2><div class="card gold"><p>${t(N.needP2)}</p><a class="btn" href="#/profile">${t(N.profile)}</a></div>`; return }
  const draw = () => {
    app.innerHTML = `<h2>${t(N.newM)}</h2>${steps(1)}<div class="card"><h3>${t(N.before)}</h3><ul><li>${t(N.b3)}</li><li>${t(N.b1)}</li><li>${t(N.b2)}</li></ul></div><h3>${t(N.how)}</h3>
    <button class="opt big mode" id="mi"><span class="ico">📱</span><div><b>${t(N.inv)}</b> <span class="tag">${t(N.rec)}</span><br><span class="mute">${t(N.invD)}</span></div></button>
    <button class="opt big mode" id="ms"><span class="ico">👥</span><div><b>${t(N.solo)}</b><br><span class="mute">${t(N.soloD)}</span></div></button>`;
    $('#mi').onclick = () => qflow(t(N.you), async a => { const r = await api('/matches', 'POST', { mode: 'invite', answers: a }); go('#/m/' + r.id) });
    $('#ms').onclick = () => qflow(t(N.you), async a => partnerForm(a), t(N.cont));
  };
  S.keep = null; S.rerender = draw; draw();
}
function partnerForm(mine) {
  const draw = () => { const f = S.f || {}; app.innerHTML = `<h2>${t(N.theirDet)}</h2>${steps(2)}<form class="card" id="pf">${field('name', 'text', N.pName, f.name, 'required')}<div class="row">${field('date', 'date', N.bd, f.date, 'required')}${field('time', 'time', N.bt, f.time, 'required')}</div><div class="row">${field('city', 'text', N.bc, f.city, 'required')}${field('country', 'text', N.bk, f.country ?? 'Nepal', 'required')}</div><p class="mute sm">${t(N.timeH)}</p><p class="err" id="e"></p><button class="btn">${t(N.next)}</button></form>`;
    $('#pf').onsubmit = e => { e.preventDefault(); const f = collect(); if (Object.values(f).some(v => !v)) { $('#e').textContent = t(N.fill); return } S.f = null;
      qflow(f.name, async a => { const r = await api('/matches', 'POST', { mode: 'solo', answers: mine, partner: { ...f, answers: a } }); go('#/m/' + r.id) }, t(N.both)) } };
  S.keep = () => { S.f = collect() }; S.rerender = draw; draw();
}
function joinMatch(pre) {
  const start = code => qflow(t(N.you), async a => { const r = await api('/matches/join', 'POST', { code, answers: a }); go('#/m/' + r.id) });
  if (!hasProfile) { sessionStorage.setItem('next', location.hash); app.innerHTML = `<h2>${t(N.joinF)}</h2><div class="card gold"><p>${t(N.needP2)}</p><a class="btn" href="#/profile">${t(N.profile)}</a></div>`; return }
  const draw = () => {
    if (pre) { const c = esc(pre.toUpperCase()); app.innerHTML = `<h2>${t(N.joinF)}</h2><p class="mute">${t(N.joinD)}</p><div class="card rs"><span class="mute">${t(N.code)}</span><b class="codeb">${c}</b></div><div class="card"><ul><li>${t(N.b3)}</li><li>${t(N.b2)}</li></ul></div><button class="btn" id="st">${t(N.startA)}</button>`; $('#st').onclick = () => start(pre.toUpperCase()); return }
    app.innerHTML = `<h2>${t(N.joinT)}</h2><form class="card" id="jf">${field('code', 'text', N.code, S.f?.code, 'required maxlength="12" autocapitalize="characters" autocomplete="off"')}<p class="err" id="e"></p><button class="btn">${t(N.next)}</button></form>`;
    $('#jf').onsubmit = e => { e.preventDefault(); const code = collect().code.trim().toUpperCase(); if (code) start(code) };
  };
  S.keep = () => { S.f = collect() }; S.rerender = draw; draw();
}
function wheel(sc, tot) {
  const C = 150, ri = 44, P = (a, r) => [C + r * Math.cos(a * Math.PI / 180), C + r * Math.sin(a * Math.PI / 180)];
  const wd = (a0, a1, ro) => { const p = P(a0, ro), q = P(a1, ro), u = P(a1, ri), v = P(a0, ri); return `M${p[0]} ${p[1]}A${ro} ${ro} 0 0 1 ${q[0]} ${q[1]}L${u[0]} ${u[1]}A${ri} ${ri} 0 0 0 ${v[0]} ${v[1]}Z` };
  return `<svg class="wheel" viewBox="0 0 300 300" role="img" aria-label="${tot} / 36">${sc.map((v, i) => { const a0 = i * 45 - 88, a1 = i * 45 - 47, r = v / MXV[i], ro = ri + (112 - ri) * Math.max(r, .07);
    return `<path d="${wd(a0, a1, 128)}" style="fill:var(--line);opacity:.6"/><path class="pet" d="${wd(a0, a1, ro)}" style="fill:${colr(r)};transform-origin:150px 150px;transform:scale(0);transition:transform 1.1s cubic-bezier(.3,1.2,.4,1) ${i * .12}s"/>` }).join('')}<text x="150" y="156" text-anchor="middle" font-size="30" font-weight="700" font-family="Fraunces,serif" fill="currentColor">${tot}</text><text x="150" y="174" text-anchor="middle" font-size="12" style="fill:var(--mute)">/ 36</text></svg>`;
}
async function matchScreen(id) {
  const draw = async () => {
    const r = await api('/matches/' + id);
    if (!r.ready) {
      const link = location.origin + '/#/join/' + r.code, msg = L === 'en' ? `Join me on Two of Us to check how ready we are for marriage. Open this link, sign up, and answer 7 questions: ${link} (code: ${r.code})` : `“हामी दुई” मा मसँग जोडिनुहोस् र हामी विवाहका लागि कति तयार छौं हेरौं। यो लिंक खोल्नुहोस्, साइन अप गर्नुहोस् र ७ प्रश्नको उत्तर दिनुहोस्: ${link} (कोड: ${r.code})`;
      app.innerHTML = `<a href="#/">${t(N.back)}</a><h2>${t(N.waitT)}</h2>${steps(2)}<ol class="steplist"><li>${t(N.st1)}</li><li>${t(N.st2)}</li><li>${t(N.st3)}</li></ol>
      <div class="card"><h3>${t(N.shareT)}</h3><div class="share"><a class="btn sm" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(msg)}">${t(N.wa)}</a><a class="btn sm" href="viber://forward?text=${encodeURIComponent(msg)}">${t(N.vb)}</a>${navigator.share ? `<button class="btn sm" id="shr">${t(N.sh)}</button>` : ''}<button class="btn sm alt" id="cm">${t(N.cpm)}</button><button class="btn sm alt" id="cl">${t(N.cpl)}</button></div>
      <p class="mute sm" style="margin:.8rem 0 0">${t(N.code)}: <b class="mono">${r.code}</b></p></div><p class="mute sm">${t(N.auto)}</p><button class="btn alt" id="rf">${t(N.refresh)}</button><button class="ghost" id="dl">${t(N.del)}</button>`;
      const cp = (id, txt) => { $(id).onclick = () => { navigator.clipboard?.writeText(txt); $(id).textContent = t(N.copied) } }; cp('#cm', msg); cp('#cl', link); if (navigator.share) $('#shr').onclick = () => navigator.share({ text: msg }).catch(() => {});
      $('#rf').onclick = () => route(); $('#dl').onclick = del; S.poll = setTimeout(() => { if (location.hash === '#/m/' + id) route() }, 6000); return;
    }
    const k = r.kundali, sc = k.sc, [p1, p2] = k.people, R = r.result, dl = R.dl, months = r.months;
    const rs = (m, name) => `<div class="card rs"><span class="mute">${esc(name)}</span><b>${nm(RSe, RSn, m.rashi)}</b><span>${t(RT[m.rashi])}</span><br><span class="mute">${t(U.nk)}: ${nm(NKe, NKn, m.nak)}</span></div>`;
    const lst = (ids, map, empty) => `<ul>${(ids.length ? ids.map(i => map[i]) : [empty]).map(x => `<li>${t(x)}</li>`).join('')}</ul>`;
    const dos = []; if (!sc[7]) dos.push(U.d0); if (!sc[6]) dos.push(U.d1); if (sc[5] <= 1) dos.push(U.d2); if (p1.manglik !== p2.manglik) dos.push(U.d3);
    const band = k.total >= 33 ? 0 : k.total >= 25 ? 1 : k.total >= 18 ? 2 : 3;
    let win; if (R.hard) win = `<p>${t(U.w0)}</p>`; else {
      const n = months.length, lim = Math.min(dl + 24, n); let st = -1, lv = 2;
      for (let i = dl; i < lim; i++) if (months[i].f === 2) { st = i; break }
      if (st < 0) { lv = 1; for (let i = dl; i < lim; i++) if (months[i].f >= 1) { st = i; break } }
      if (st < 0) { lv = 2; for (let i = lim; i < n; i++) if (months[i].f === 2) { st = i; break } } if (st < 0) { lv = 1; st = Math.min(dl, n - 1) }
      let en = st; while (en + 1 < n && months[en + 1].f >= lv) en++;
      win = `<div class="big" style="text-align:left;font-size:2.2rem;margin:.4rem 0">${fmtDate(months[st].y, months[st].m)} – ${fmtDate(months[en].y, months[en].m)}</div><p>${L === 'en' ? 'Your answers suggest about ' + dl + ' months before you are both ready.' : 'तपाईंका उत्तरले तपाईं दुवै तयार हुन लगभग ' + dl + ' महिना लाग्ने देखाउँछ।'}</p><ul>${R.why.map(w => `<li>${t(U[w])}</li>`).join('')}</ul><p>${t(lv === 2 ? U.j2 : U.j1)}</p>`;
    }
    const rows = [[U.r0, R.marry, 'var(--a)'], [U.r1, R.time, 'var(--gold)'], [U.r2, R.stab, 'var(--b)']];
    app.innerHTML = `<a href="#/">${t(N.back)}</a><h2 style="text-align:center">${t(U.rt)}</h2><p class="cap" style="margin:-.3rem 0 .6rem">${t(U.rs)}</p><div class="two">${rs(p1, r.me)}${rs(p2, r.partner)}</div>
    <svg class="venn" viewBox="0 0 400 190" role="img" aria-label="${R.all}%"><circle id="c1" cx="95" cy="95" r="80" fill="var(--a)" opacity=".85"/><circle id="c2" cx="305" cy="95" r="80" fill="var(--b)" opacity=".85"/></svg>
    <div class="big" id="num">0%</div><p class="cap">${t(U.cp)}</p>
    ${rows.map((x, i) => `<div class="bar2"><div><span>${t(x[0])}</span><span class="lv" id="lv${i}"></span></div><div class="track"><i id="tr${i}" style="background:${x[2]}"></i></div></div>`).join('')}
    <div class="card gold"><h3 style="color:var(--gold)">${t(U.wh)}</h3>${win}<p class="mute sm">${t(U.wn)}</p></div>
    <div class="card"><h3 style="color:var(--ok)">${t(U.c1)}</h3>${lst(R.good, IG, U.al)}</div>
    ${R.risk.length ? `<div class="card"><h3 style="color:var(--warn)">${t(U.c2)}</h3>${lst(R.risk, IR)}</div>` : ''}${R.talk.length ? `<div class="card"><h3>${t(U.c3)}</h3>${lst(R.talk, IT)}</div>` : ''}
    <h2 style="text-align:center;margin-top:2.5rem;color:var(--gold)">${t(U.kt)}</h2><p class="cap" style="margin:-.3rem 0 .5rem">${t(U.ks)}</p>${wheel(sc, k.total)}<p style="text-align:center;font-weight:700;margin:.6rem 0 1.2rem">${t(U.bd[band])}</p>
    <div class="card">${sc.map((v, i) => `<div class="k"><i style="background:${colr(v / MXV[i])}"></i><b>${nm(KNe, KNn, i)}</b><span>${nm(KDe, KDn, i)}</span><em>${v} / ${MXV[i]}</em></div>`).join('')}</div>
    <div class="card"><h3>${t(U.kd)}</h3>${dos.length ? `<ul>${dos.map(d => `<li style="color:var(--warn)">${t(d)}</li>`).join('')}</ul><p class="mute">${t(U.rm)}</p>` : `<p style="color:var(--ok)">${t(U.ok)}</p>`}${p1.manglik && p2.manglik ? `<p style="color:var(--ok)">${t(U.d4)}</p>` : ''}${p1.near || p2.near ? `<p style="color:var(--gold)">${t(U.nr)}</p>` : ''}</div>
    <button class="ghost" id="dl">${t(N.del)}</button><p class="fine">${t(U.ft)}</p>`;
    $('#dl').onclick = del;
    requestAnimationFrame(() => setTimeout(() => {
      document.querySelectorAll('.pet').forEach(e => e.style.transform = 'scale(1)');
      const half = (210 - R.all / 100 * 150) / 2, t0 = performance.now(); (function f(now) { const c1 = $('#c1'), c2 = $('#c2'); if (!c1) return; const p = Math.min(1, (now - t0) / 1800), e = 1 - Math.pow(1 - p, 3), h = 105 + (half - 105) * e; c1.setAttribute('cx', 200 - h); c2.setAttribute('cx', 200 + h); if (p < 1) requestAnimationFrame(f) })(t0);
      [R.marry, R.time, R.stab].forEach((v, i) => { const tr = $('#tr' + i); if (!tr) return; tr.style.width = v + '%'; $('#lv' + i).textContent = t(U.lv[lvl(v)]) + ' · ' + v + '%' });
      let n = 0; const tm = setInterval(() => { n += 2; if (n >= R.all) { n = R.all; clearInterval(tm) } const e = $('#num'); if (e) e.textContent = n + '%' }, 30);
    }, 150));
  };
  const del = async () => { if (confirm(t(N.delC))) { await api('/matches/' + id, 'DELETE'); go('#/') } };
  S.rerender = draw; await draw();
}
function accountScreen() {
  const draw = () => { app.innerHTML = `<h2>${t(N.account)}</h2><p class="mute">${esc(me.email)}</p><form class="card" id="pw"><h3>${t(N.chPw)}</h3>${field('current', 'password', N.cur, '', 'required autocomplete="current-password"')}${field('next', 'password', N.nw, '', 'required minlength="8" autocomplete="new-password"')}<p class="err" id="pe"></p><button class="btn sm">${t(N.chPw)}</button></form>
    <form class="card" id="da"><h3 style="color:var(--warn)">${t(N.dAcc)}</h3><p class="mute">${t(N.dAccD)}</p>${field('password', 'password', N.cur, '', 'required autocomplete="current-password"')}<p class="err" id="de"></p><button class="btn sm danger">${t(N.dAcc)}</button></form><button class="ghost" id="lo">${t(N.out)}</button>`;
    $('#pw').onsubmit = async e => { e.preventDefault(); try { await api('/account/password', 'POST', collect()); $('#pe').style.color = 'var(--ok)'; $('#pe').textContent = t(N.pwOk); e.target.reset() } catch (x) { $('#pe').style.color = ''; $('#pe').textContent = x.message } };
    $('#da').onsubmit = async e => { e.preventDefault(); if (!confirm(t(N.dAccC))) return; try { await api('/account', 'DELETE', { password: e.target.querySelector('[data-f=password]').value }); me = null; nav(); go('#/') } catch (x) { $('#de').textContent = x.message } };
    $('#lo').onclick = async () => { await api('/auth/logout', 'POST'); me = null; hasProfile = false; nav(); go('#/') } };
  S.keep = null; S.rerender = draw; draw();
}

async function route() {
  clearTimeout(S.poll); app.onclick = null; S = {}; nav(); window.scrollTo(0, 0);
  const [, p, a] = (location.hash.slice(1) || '/').split('/'), key = p || '';
  try {
    if (key === 'login' || key === 'register') { if (me) return go('#/'); return authForm(key) }
    if (!me) { if (key === 'join' && a) sessionStorage.setItem('next', location.hash); return landing(key === 'join') }
    await ({ '': home, profile: profileScreen, new: newMatch, join: () => joinMatch(a), account: accountScreen, m: () => matchScreen(a) }[key] || home)();
  } catch (e) { if (/log in/i.test(e.message)) { me = null; nav(); landing() } else app.innerHTML = `<p class="err">${esc(e.message)}</p><a href="#/">${t(N.back)}</a>` }
}
(async () => { const m = await api('/me'); me = m.user; hasProfile = !!m.profile; addEventListener('hashchange', route); route() })();
})();