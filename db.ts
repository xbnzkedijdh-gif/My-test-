import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { 
  User, Question, OnlineTest, TestCategory, TestAttemptResult, 
  StudyLink, AppNotification, Bookmark, AppSettings, StudentLoginLog 
} from '../src/types/index.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.resolve(DATA_DIR, 'db.json');

export interface DatabaseSchema {
  users: (User & { passwordHash: string })[];
  questions: Question[];
  tests: OnlineTest[];
  categories: TestCategory[];
  attempts: TestAttemptResult[];
  links: StudyLink[];
  notifications: AppNotification[];
  bookmarks: Bookmark[];
  settings: AppSettings;
  sessions: { token: string; userId: string; expiresAt: number }[];
  loginLogs?: StudentLoginLog[];
}

export function hashPassword(password: string): string {
  return crypto.createHash('sha256').update(password + '_medha_salt_2026').digest('hex');
}

export function generateToken(): string {
  return crypto.randomBytes(32).toString('hex');
}

function getInitialData(): DatabaseSchema {
  const adminId = 'usr_admin_01';
  const student1Id = 'usr_stud_01';
  const student2Id = 'usr_stud_02';

  const defaultCategories: TestCategory[] = [
    { id: 'chapter_quiz', name: 'Chapter-wise Quiz', nameHi: 'अध्यायवार क्विज़', description: 'Quick 5-10 question topical quiz for regular revision', badgeColor: 'indigo' },
    { id: 'chapter_test', name: 'Chapter-wise Test', nameHi: 'अध्यायवार परीक्षा', description: 'Comprehensive evaluation of a complete single chapter', badgeColor: 'blue' },
    { id: 'subject_test', name: 'Subject-wise Test', nameHi: 'विषयवार परीक्षा', description: 'Multi-chapter test testing entire subject concepts', badgeColor: 'emerald' },
    { id: 'mock_test', name: 'Full Syllabus Mock Test', nameHi: 'सम्पूर्ण पाठ्यक्रम मॉक टेस्ट', description: 'Exam pattern timed simulation covering complete syllabus', badgeColor: 'purple' },
    { id: 'daily_quiz', name: 'Daily Quiz', nameHi: 'दैनिक क्विज़', description: 'Daily fresh questions to build strong academic streak', badgeColor: 'amber' },
    { id: 'random_practice', name: 'Random Practice Test', nameHi: 'यादृच्छिक अभ्यास', description: 'Adaptive practice from entire question bank without time limits', badgeColor: 'teal' },
    { id: 'school_exam', name: 'School Exam', nameHi: 'विद्यालय परीक्षा', description: 'Official periodic assessment and term examination', badgeColor: 'rose' },
    { id: 'board_exam', name: 'Board Exam Preparation', nameHi: 'बोर्ड परीक्षा तैयारी', description: 'Curated previous-year and high-probability board questions', badgeColor: 'red' },
    { id: 'competitive_exam', name: 'Competitive Exam Practice', nameHi: 'प्रतियोगी परीक्षा अभ्यास', description: 'Olympiad, NTSE, Foundation JEE/NEET problem sets', badgeColor: 'cyan' },
  ];

  // Comprehensive question bank across ALL subjects and boards
  const defaultQuestions: Question[] = [
    // -------------------------------------------------------------------------
    // 1. MATHEMATICS (गणित)
    // -------------------------------------------------------------------------
    {
      id: 'q_mat_10_01',
      classNum: 10,
      subject: 'Mathematics',
      chapter: 'Real Numbers',
      difficulty: 'easy',
      board: 'ALL',
      questionText: 'If HCF(a, b) = 12 and product of numbers (a * b) = 1800, what is the LCM(a, b)?',
      questionTextHi: 'यदि HCF(a, b) = 12 और दोनों संख्याओं का गुणनफल (a * b) = 1800 है, तो LCM(a, b) क्या होगा?',
      options: ['150', '120', '180', '200'],
      optionsHi: ['150', '120', '180', '200'],
      correctOptionIndex: 0,
      explanation: 'Formula: HCF * LCM = Product of two numbers. Therefore, LCM = (a * b) / HCF = 1800 / 12 = 150.',
      explanationHi: 'सूत्र: HCF * LCM = दोनों संख्याओं का गुणनफल। अतः LCM = 1800 / 12 = 150.',
      marks: 1,
      status: 'published',
      createdAt: new Date().toISOString()
    },
    {
      id: 'q_mat_10_02',
      classNum: 10,
      subject: 'Mathematics',
      chapter: 'Introduction to Trigonometry',
      difficulty: 'medium',
      board: 'BIHAR_BOARD',
      questionText: 'If sin θ = 3/5, what is the value of tan θ for an acute angle θ?',
      questionTextHi: 'यदि sin θ = 3/5 है, तो न्यून कोण θ के लिए tan θ का मान क्या होगा?',
      options: ['3/4', '4/3', '4/5', '5/3'],
      optionsHi: ['3/4', '4/3', '4/5', '5/3'],
      correctOptionIndex: 0,
      explanation: 'Opposite side = 3, Hypotenuse = 5. By Pythagoras theorem, Adjacent side = √(5² - 3²) = 4. Therefore, tan θ = Opposite/Adjacent = 3/4.',
      explanationHi: 'लंब = 3, कर्ण = 5। पाइथागोरस प्रमेय से आधार = √(25 - 9) = 4। अतः tan θ = लंब / आधार = 3/4।',
      marks: 1,
      status: 'published',
      createdAt: new Date().toISOString()
    },
    {
      id: 'q_mat_10_03',
      classNum: 10,
      subject: 'Mathematics',
      chapter: 'Quadratic Equations',
      difficulty: 'hard',
      board: 'BIHAR_BOARD',
      questionText: 'For what value of k will the quadratic equation 2x² - kx + 3 = 0 have two equal real roots?',
      questionTextHi: 'k के किस मान के लिए द्विघात समीकरण 2x² - kx + 3 = 0 के दो बराबर वास्तविक मूल होंगे?',
      options: ['±2√6', '±4√6', '±6', '±12'],
      optionsHi: ['±2√6', '±4√6', '±6', '±12'],
      correctOptionIndex: 0,
      explanation: 'For equal roots, Discriminant D = b² - 4ac = 0. (-k)² - 4(2)(3) = 0 => k² - 24 = 0 => k = ±√24 = ±2√6.',
      explanationHi: 'समान मूलों के लिए विविक्तकर D = b² - 4ac = 0। (-k)² - 4(2)(3) = 0 => k² = 24 => k = ±2√6।',
      marks: 1,
      status: 'published',
      createdAt: new Date().toISOString()
    },
    {
      id: 'q_mat_10_04',
      classNum: 10,
      subject: 'Mathematics',
      chapter: 'Arithmetic Progressions',
      difficulty: 'medium',
      board: 'BIHAR_BOARD',
      questionText: 'In the Arithmetic Progression (AP): 2, 7, 12, 17..., what is the 10th term?',
      questionTextHi: 'समांतर श्रेढ़ी (AP): 2, 7, 12, 17... का 10वाँ पद क्या होगा?',
      options: ['47', '45', '52', '50'],
      optionsHi: ['47', '45', '52', '50'],
      correctOptionIndex: 0,
      explanation: 'Here first term a = 2, common difference d = 7 - 2 = 5. n = 10. an = a + (n - 1)d = 2 + (9 * 5) = 2 + 45 = 47.',
      explanationHi: 'यहाँ प्रथम पद a = 2, सार्व अंतर d = 5। 10वाँ पद a10 = a + 9d = 2 + (9 * 5) = 47।',
      marks: 1,
      status: 'published',
      createdAt: new Date().toISOString()
    },
    {
      id: 'q_mat_9_01',
      classNum: 9,
      subject: 'Mathematics',
      chapter: 'Linear Equations in Two Variables',
      difficulty: 'easy',
      board: 'BIHAR_BOARD',
      questionText: 'Solve for x: 3x - 5 = 16. What is the value of x?',
      questionTextHi: 'x का मान ज्ञात कीजिए: 3x - 5 = 16. x का मान क्या होगा?',
      options: ['7', '6', '8', '5'],
      optionsHi: ['7', '6', '8', '5'],
      correctOptionIndex: 0,
      explanation: '3x = 16 + 5 = 21 => x = 21 / 3 = 7.',
      explanationHi: '3x = 16 + 5 = 21 => x = 21 / 3 = 7.',
      marks: 1,
      status: 'published',
      createdAt: new Date().toISOString()
    },

    // -------------------------------------------------------------------------
    // 2. SOCIAL SCIENCE (सामाजिक विज्ञान)
    // -------------------------------------------------------------------------
    {
      id: 'q_soc_10_01',
      classNum: 10,
      subject: 'Social Science',
      chapter: 'The Rise of Nationalism in Europe',
      difficulty: 'medium',
      board: 'BIHAR_BOARD',
      questionText: 'Which historic treaty recognized Greece as an independent nation in 1832?',
      questionTextHi: '1832 ई० की किस ऐतिहासिक संधि ने यूनान को एक स्वतंत्र राष्ट्र की मान्यता प्रदान की?',
      options: ['Treaty of Constantinople', 'Treaty of Vienna', 'Treaty of Versailles', 'Treaty of Geneva'],
      optionsHi: ['कॉन्स्टेंटिनोपल (कुस्तुंतुनिया) की संधि', 'विएना की संधि', 'वर्साय की संधि', 'जिनेवा की संधि'],
      correctOptionIndex: 0,
      explanation: 'The Treaty of Constantinople of 1832 recognized Greece as an independent sovereign nation following the Greek War of Independence.',
      explanationHi: '1832 की कुस्तुंतुनिया की संधि ने यूनानी स्वतंत्रता संग्राम के उपरांत यूनान को एक स्वतंत्र राष्ट्र घोषित किया।',
      marks: 1,
      status: 'published',
      createdAt: new Date().toISOString()
    },
    {
      id: 'q_soc_10_02',
      classNum: 10,
      subject: 'Social Science',
      chapter: 'Resources and Development',
      difficulty: 'easy',
      board: 'BIHAR_BOARD',
      questionText: 'Which soil is also known as "Regur Soil" and is ideal for the cultivation of cotton in India?',
      questionTextHi: 'भारत में किस मृदा को "रेगुर मृदा" भी कहा जाता है और यह कपास की खेती के लिए सर्वोत्तम मानी जाती है?',
      options: ['Black Soil', 'Alluvial Soil', 'Red and Yellow Soil', 'Laterite Soil'],
      optionsHi: ['काली मृदा', 'जलोढ़ मृदा', 'लाल और पीली मृदा', 'लेटराइट मृदा'],
      correctOptionIndex: 0,
      explanation: 'Black soil is also known as Regur soil or Black cotton soil because it is rich in clayey material and has high moisture retention, ideal for growing cotton.',
      explanationHi: 'काली मृदा को रेगुर मृदा अथवा काली कपास मृदा भी कहा जाता है। यह दक्कन ट्रैप क्षेत्र में पाई जाती है।',
      marks: 1,
      status: 'published',
      createdAt: new Date().toISOString()
    },
    {
      id: 'q_soc_10_03',
      classNum: 10,
      subject: 'Social Science',
      chapter: 'Power Sharing and Federalism',
      difficulty: 'easy',
      board: 'BIHAR_BOARD',
      questionText: 'In a Federal system of government, power is divided between:',
      questionTextHi: 'संघीय शासन व्यवस्था में सत्ता की शक्तियों का विभाजन किसके मध्य होता है?',
      options: ['Central government and constituent State governments', 'Judiciary and Police only', 'Prime Minister and President only', 'Army and Executive'],
      optionsHi: ['केंद्रीय सरकार और घटक राज्य सरकारों के मध्य', 'केवल न्यायपालिका और पुलिस के मध्य', 'केवल राष्ट्रपति और प्रधानमंत्री के मध्य', 'सेना और कार्यपालिका के मध्य'],
      correctOptionIndex: 0,
      explanation: 'Federalism is a system of government in which power is constitutionally divided between a central authority and various constituent units of the country.',
      explanationHi: 'संघवाद सरकार का वह रूप है जिसमें सत्ता केंद्रीय सत्ता और उसकी विभिन्न घटक इकाइयों (राज्यों) के बीच विभाजित होती है।',
      marks: 1,
      status: 'published',
      createdAt: new Date().toISOString()
    },
    {
      id: 'q_soc_10_04',
      classNum: 10,
      subject: 'Social Science',
      chapter: 'Sectors of the Indian Economy',
      difficulty: 'medium',
      board: 'BIHAR_BOARD',
      questionText: 'Which economic sector includes activities like agriculture, dairy, fishing, and forestry in India?',
      questionTextHi: 'भारत में कृषि, डेयरी, मत्स्य पालन और वानिकी जैसी गतिविधियाँ किस आर्थिक क्षेत्रक के अंतर्गत आती हैं?',
      options: ['Primary Sector', 'Secondary Sector', 'Tertiary Sector', 'Quaternary Sector'],
      optionsHi: ['प्राथमिक क्षेत्रक', 'द्वितीयक क्षेत्रक', 'तृतीयक (सेवा) क्षेत्रक', 'चतुर्थक क्षेत्रक'],
      correctOptionIndex: 0,
      explanation: 'When we produce a good by exploiting natural resources, it is an activity of the Primary Sector.',
      explanationHi: 'जब हम प्राकृतिक संसाधनों का उपयोग करके किसी वस्तु का उत्पादन करते हैं तो यह प्राथमिक क्षेत्रक की गतिविधि कहलाती है।',
      marks: 1,
      status: 'published',
      createdAt: new Date().toISOString()
    },

    // -------------------------------------------------------------------------
    // 3. HINDI (हिन्दी)
    // -------------------------------------------------------------------------
    {
      id: 'q_hin_10_01',
      classNum: 10,
      subject: 'Hindi',
      chapter: 'व्याकरण: समास (Samas)',
      difficulty: 'medium',
      board: 'BIHAR_BOARD',
      questionText: 'Which compound (Samas) is present in the word "दशानन" (दस हैं आनन जिसके अर्थात् रावण)?',
      questionTextHi: '"दशानन" (दस हैं आनन जिसके अर्थात् रावण) शब्द में कौन सा समास है?',
      options: ['बहुव्रीहि समास (Bahuvrihi Samas)', 'द्विगु समास (Dvigu Samas)', 'तत्पुरुष समास (Tatpurusha Samas)', 'कर्मधारय समास (Karmadharaya Samas)'],
      optionsHi: ['बहुव्रीहि समास', 'द्विगु समास', 'तत्पुरुष समास', 'कर्मधारय समास'],
      correctOptionIndex: 0,
      explanation: 'In Bahuvrihi Samas, neither of the two constituent words is primary, but together they refer to a third distinct entity (Dashanan -> Ravana).',
      explanationHi: 'जिस समास में कोई भी पद प्रधान न होकर दोनों पद मिलकर किसी तीसरे पद की ओर संकेत करते हैं, उसे बहुव्रीहि समास कहते हैं।',
      marks: 1,
      status: 'published',
      createdAt: new Date().toISOString()
    },
    {
      id: 'q_hin_10_02',
      classNum: 10,
      subject: 'Hindi',
      chapter: 'व्याकरण: मुहावरे एवं लोकोक्तियाँ',
      difficulty: 'easy',
      board: 'BIHAR_BOARD',
      questionText: 'What is the correct meaning of the Hindi idiom "अंधे की लाठी होना"?',
      questionTextHi: '"अंधे की लाठी होना" मुहावरे का सही अर्थ क्या है?',
      options: ['एकमात्र सहारा होना (The only support)', 'अंधेरे में चलना', 'लाठी के सहारे चलना', 'मूर्ख बनना'],
      optionsHi: ['एकमात्र सहारा होना', 'अंधेरे में चलना', 'लाठी के सहारे चलना', 'मूर्ख बनना'],
      correctOptionIndex: 0,
      explanation: '"अंधे की लाठी होना" का अर्थ होता है किसी असहाय व्यक्ति का एकमात्र सहारा बनना, जैसे श्रवण कुमार अपने माता-पिता के लिए थे।',
      explanationHi: '"अंधे की लाठी होना" का अर्थ एकमात्र सहारा होना है। जैसे: श्रवण कुमार अपने अंधे माता-पिता की लाठी थे।',
      marks: 1,
      status: 'published',
      createdAt: new Date().toISOString()
    },
    {
      id: 'q_hin_10_03',
      classNum: 10,
      subject: 'Hindi',
      chapter: 'व्याकरण: संधि (Sandhi)',
      difficulty: 'medium',
      board: 'BIHAR_BOARD',
      questionText: 'What is the correct Sandhi split for the word "सूर्योदय" (Suryodaya)?',
      questionTextHi: '"सूर्योदय" शब्द का सही संधि विच्छेद क्या होगा?',
      options: ['सूर्य + उदय (Surya + Udaya)', 'सूर्यो + दय', 'सूर्य + दय', 'सूर + उदय'],
      optionsHi: ['सूर्य + उदय', 'सूर्यो + दय', 'सूर्य + दय', 'सूर + उदय'],
      correctOptionIndex: 0,
      explanation: 'सूर्य + उदय = सूर्योदय (गुण स्वर संधि: अ/आ + उ/ऊ = ओ).',
      explanationHi: 'सूर्य + उदय = सूर्योदय। यह गुण स्वर संधि का उदाहरण है जहाँ अ + उ मिलकर "ओ" बन जाता है।',
      marks: 1,
      status: 'published',
      createdAt: new Date().toISOString()
    },

    // -------------------------------------------------------------------------
    // 4. ENGLISH (अंग्रेजी)
    // -------------------------------------------------------------------------
    {
      id: 'q_eng_10_01',
      classNum: 10,
      subject: 'English',
      chapter: 'Reported Speech & Indirect Sentences',
      difficulty: 'medium',
      board: 'BIHAR_BOARD',
      questionText: 'Identify the correct Indirect Speech: He said, "I have completed my science project."',
      questionTextHi: 'दिए गए वाक्य का सही Indirect Speech चुनें: He said, "I have completed my science project."',
      options: [
        'He said that he had completed his science project.',
        'He said that I have completed my science project.',
        'He says that he has completed his science project.',
        'He said that he has completed his science project.'
      ],
      optionsHi: [
        'He said that he had completed his science project.',
        'He said that I have completed my science project.',
        'He says that he has completed his science project.',
        'He said that he has completed his science project.'
      ],
      correctOptionIndex: 0,
      explanation: 'Present perfect ("have completed") changes into past perfect ("had completed") in indirect speech when the reporting verb is in the past tense.',
      explanationHi: 'जब Reporting Verb भूतकाल (said) में हो, तो Present Perfect टेंस बदलकर Past Perfect (had completed) हो जाता है।',
      marks: 1,
      status: 'published',
      createdAt: new Date().toISOString()
    },
    {
      id: 'q_eng_10_02',
      classNum: 10,
      subject: 'English',
      chapter: 'Prepositions and Tenses',
      difficulty: 'easy',
      board: 'BIHAR_BOARD',
      questionText: 'Choose the appropriate preposition: "Ananya has been studying in this school _____ 2021."',
      questionTextHi: 'उचित Preposition का चयन कीजिए: "Ananya has been studying in this school _____ 2021."',
      options: ['since', 'for', 'from', 'in'],
      optionsHi: ['since (निश्चित समय बिंदु)', 'for (समय अवधि)', 'from', 'in'],
      correctOptionIndex: 0,
      explanation: '"Since" is used with a specific point in time (2021) in the present perfect continuous tense.',
      explanationHi: 'निश्चित समय बिंदु (Point of time - 2021) के साथ Present Perfect Continuous में "since" का प्रयोग होता है।',
      marks: 1,
      status: 'published',
      createdAt: new Date().toISOString()
    },

    // -------------------------------------------------------------------------
    // 5. SCIENCE / PHYSICS / CHEMISTRY / BIOLOGY
    // -------------------------------------------------------------------------
    {
      id: 'q_sci_10_01',
      classNum: 10,
      subject: 'Science',
      chapter: 'Light - Reflection and Refraction',
      difficulty: 'easy',
      board: 'BIHAR_BOARD',
      questionText: 'What is the focal length of a spherical mirror whose radius of curvature is 30 cm?',
      questionTextHi: 'उस गोलीय दर्पण की फोकस दूरी क्या होगी जिसकी वक्रता त्रिज्या 30 सेमी है?',
      options: ['15 cm', '60 cm', '30 cm', '7.5 cm'],
      optionsHi: ['15 सेमी', '60 सेमी', '30 सेमी', '7.5 सेमी'],
      correctOptionIndex: 0,
      explanation: 'The focal length (f) of a spherical mirror is half of its radius of curvature (R). Hence, f = R/2 = 30/2 = 15 cm.',
      explanationHi: 'गोलीय दर्पण की फोकस दूरी (f) उसकी वक्रता त्रिज्या (R) की आधी होती है। अतः f = R/2 = 30/2 = 15 सेमी।',
      marks: 1,
      status: 'published',
      createdAt: new Date().toISOString()
    },
    {
      id: 'q_sci_10_02',
      classNum: 10,
      subject: 'Science',
      chapter: 'Light - Reflection and Refraction',
      difficulty: 'medium',
      board: 'BIHAR_BOARD',
      questionText: 'Which type of mirror is used as a rear-view mirror in automobiles?',
      questionTextHi: 'वाहनों में पीछे का दृश्य देखने (Rear-view mirror) के लिए किस दर्पण का उपयोग किया जाता है?',
      options: ['Convex mirror', 'Concave mirror', 'Plane mirror', 'Cylindrical mirror'],
      optionsHi: ['उत्तल दर्पण (Convex mirror)', 'अवतल दर्पण (Concave mirror)', 'समतल दर्पण', 'बेलनाकार दर्पण'],
      correctOptionIndex: 0,
      explanation: 'Convex mirrors always give an erect, diminished virtual image and have a wide field of view.',
      explanationHi: 'उत्तल दर्पण सदैव सीधा, छोटा और आभासी प्रतिबिम्ब बनाते हैं तथा इनका दृष्टि क्षेत्र बहुत विस्तृत होता है।',
      marks: 1,
      status: 'published',
      createdAt: new Date().toISOString()
    },
    {
      id: 'q_sci_10_03',
      classNum: 10,
      subject: 'Science',
      chapter: 'Chemical Reactions and Equations',
      difficulty: 'easy',
      board: 'BIHAR_BOARD',
      questionText: 'What kind of reaction occurs when calcium oxide (quicklime) vigorously reacts with water to produce slaked lime?',
      questionTextHi: 'जब बिना बुझा चूना (CaO) जल के साथ तीव्रता से अभिक्रिया करके बुझा हुआ चूना बनाता है, तो यह किस प्रकार की अभिक्रिया है?',
      options: ['Combination reaction', 'Decomposition reaction', 'Displacement reaction', 'Endothermic reaction'],
      optionsHi: ['संयोजन अभिक्रिया (Combination)', 'वियोजन अभिक्रिया', 'विस्थापन अभिक्रिया', 'ऊष्माशोषी अभिक्रिया'],
      correctOptionIndex: 0,
      explanation: 'CaO + H2O -> Ca(OH)2 + Heat. Two reactants combine to form a single product, hence combination.',
      explanationHi: 'दो अभिकारक मिलकर एक एकल उत्पाद बनाते हैं, अतः यह संयोजन एवं ऊष्माक्षेपी अभिक्रिया है।',
      marks: 1,
      status: 'published',
      createdAt: new Date().toISOString()
    },
    {
      id: 'q_phy_12_01',
      classNum: 12,
      subject: 'Physics',
      chapter: 'Electric Charges, Fields and Potential',
      difficulty: 'medium',
      board: 'BIHAR_BOARD',
      questionText: 'What is the SI unit of electric flux (Φ)?',
      questionTextHi: 'विद्युत फ्लक्स (Φ) का SI मात्रक क्या होता है?',
      options: ['Volt · metre (V·m)', 'Newton / Coulomb', 'Volt / metre', 'Coulomb / metre²'],
      optionsHi: ['वोल्ट · मीटर (V·m)', 'न्यूटन / कूलॉम', 'वोल्ट / मीटर', 'कूलॉम / मीटर²'],
      correctOptionIndex: 0,
      explanation: 'Electric flux Φ = E · A = (V/m) · m² = V · m (Volt-metre).',
      explanationHi: 'विद्युत फ्लक्स Φ = E · A = (V/m) · m² = वोल्ट · मीटर (V·m).',
      marks: 1,
      status: 'published',
      createdAt: new Date().toISOString()
    },
    {
      id: 'q_chem_12_01',
      classNum: 12,
      subject: 'Chemistry',
      chapter: 'Chemical Kinetics',
      difficulty: 'hard',
      board: 'BIHAR_BOARD',
      questionText: 'What is the unit of rate constant (k) for a first-order chemical reaction?',
      questionTextHi: 'प्रथम कोटि की रासायनिक अभिक्रिया के लिए वेग स्थिरांक (k) की इकाई क्या है?',
      options: ['s⁻¹ (per second)', 'mol L⁻¹ s⁻¹', 'L mol⁻¹ s⁻¹', 'mol⁻² L² s⁻¹'],
      optionsHi: ['s⁻¹ (प्रति सेकंड)', 'mol L⁻¹ s⁻¹', 'L mol⁻¹ s⁻¹', 'mol⁻² L² s⁻¹'],
      correctOptionIndex: 0,
      explanation: 'For a first order reaction, rate = k[A] => k = (mol L⁻¹ s⁻¹) / (mol L⁻¹) = s⁻¹.',
      explanationHi: 'प्रथम कोटि अभिक्रिया के लिए वेग = k[A]। अतः k की इकाई = s⁻¹ (समय⁻¹) होती है।',
      marks: 1,
      status: 'published',
      createdAt: new Date().toISOString()
    },

    // -------------------------------------------------------------------------
    // 6. COMPUTER SCIENCE / IT (कंप्यूटर विज्ञान)
    // -------------------------------------------------------------------------
    {
      id: 'q_cs_10_01',
      classNum: 10,
      subject: 'Computer Science',
      chapter: 'Basics of Information Technology & Python',
      difficulty: 'easy',
      board: 'BIHAR_BOARD',
      questionText: 'Which of the following data types in Python is IMMUTABLE (cannot be modified after creation)?',
      questionTextHi: 'पायथन (Python) प्रोग्रामिंग में कौन सा डेटा प्रकार अपरिवर्तनीय (Immutable) होता है?',
      options: ['Tuple', 'List', 'Dictionary', 'Set'],
      optionsHi: ['Tuple (टुपल)', 'List (सूची)', 'Dictionary (शब्दकोश)', 'Set (समुच्चय)'],
      correctOptionIndex: 0,
      explanation: 'Tuples and strings in Python are immutable, meaning their elements cannot be changed after creation.',
      explanationHi: 'पायथन में Tuple और String अपरिवर्तनीय (Immutable) होते हैं, निर्माण के बाद इनके मान बदले नहीं जा सकते।',
      marks: 1,
      status: 'published',
      createdAt: new Date().toISOString()
    },
    {
      id: 'q_cs_10_02',
      classNum: 10,
      subject: 'Computer Science',
      chapter: 'HTML and Web Fundamentals',
      difficulty: 'easy',
      board: 'BIHAR_BOARD',
      questionText: 'Which HTML tag is used to create an interactive hyperlink to another web page?',
      questionTextHi: 'किसी अन्य वेब पेज के लिए हाइपरलिंक बनाने हेतु किस HTML टैग का उपयोग किया जाता है?',
      options: ['<a>', '<link>', '<href>', '<hyperlink>'],
      optionsHi: ['<a> (Anchor टैग)', '<link>', '<href>', '<hyperlink>'],
      correctOptionIndex: 0,
      explanation: 'The anchor tag <a> with the href attribute is used to define hyperlinks in HTML.',
      explanationHi: 'HTML में हाइपरलिंक बनाने के लिए एंकर टैग <a> (उदा. <a href="url">लिंक</a>) का प्रयोग किया जाता है।',
      marks: 1,
      status: 'published',
      createdAt: new Date().toISOString()
    },

    // -------------------------------------------------------------------------
    // 7. CLASS 9 SECONDARY SCIENCE (विज्ञान - कक्षा 9)
    // -------------------------------------------------------------------------
    {
      id: 'q_sci_9_01',
      classNum: 9,
      subject: 'Science',
      chapter: 'Force and Laws of Motion',
      difficulty: 'easy',
      board: 'BIHAR_BOARD',
      questionText: 'Which physical quantity is measured by the product of mass and velocity (p = m × v) of a moving object?',
      questionTextHi: 'किसी गतिशील वस्तु के द्रव्यमान और वेग के गुणनफल (p = m × v) को कौन-सी भौतिक राशि कहते हैं?',
      options: ['Momentum (संवेग)', 'Acceleration (त्वरण)', 'Impulse (आवेग)', 'Force (बल)'],
      optionsHi: ['संवेग (Momentum)', 'त्वरण (Acceleration)', 'आवेग (Impulse)', 'बल (Force)'],
      correctOptionIndex: 0,
      explanation: 'Linear momentum (p) of a body is defined as the product of its mass (m) and velocity (v).',
      explanationHi: 'किसी वस्तु का संवेग (p) उसके द्रव्यमान (m) और वेग (v) के गुणनफल के बराबर होता है।',
      marks: 1,
      status: 'published',
      createdAt: new Date().toISOString()
    },

    // -------------------------------------------------------------------------
    // 8. CLASS 11 SENIOR SECONDARY (Physics & Mathematics)
    // -------------------------------------------------------------------------
    {
      id: 'q_phy_11_01',
      classNum: 11,
      subject: 'Physics',
      chapter: 'Units, Measurements and Kinematics',
      difficulty: 'medium',
      board: 'BIHAR_BOARD',
      questionText: 'What is the dimensional formula of Universal Gravitational Constant (G)?',
      questionTextHi: 'सार्वत्रिक गुरुत्वाकर्षण नियतांक (G) का विमीय सूत्र क्या है?',
      options: ['[M⁻¹ L³ T⁻²]', '[M L² T⁻²]', '[M⁻¹ L² T⁻¹]', '[M L⁻³ T²]'],
      optionsHi: ['[M⁻¹ L³ T⁻²]', '[M L² T⁻²]', '[M⁻¹ L² T⁻¹]', '[M L⁻³ T²]'],
      correctOptionIndex: 0,
      explanation: 'From F = G m₁m₂ / r², G = Fr² / (m₁m₂). Thus dimensions = ([M L T⁻²][L²]) / [M²] = [M⁻¹ L³ T⁻²].',
      explanationHi: 'सूत्र F = G m₁m₂ / r² से, G = Fr² / (m₁m₂)। अतः विमा = ([M L T⁻²][L²]) / [M²] = [M⁻¹ L³ T⁻²]।',
      marks: 1,
      status: 'published',
      createdAt: new Date().toISOString()
    },
    {
      id: 'q_mat_11_01',
      classNum: 11,
      subject: 'Mathematics',
      chapter: 'Sets, Relations and Functions',
      difficulty: 'easy',
      board: 'BIHAR_BOARD',
      questionText: 'If a set A has 4 elements, how many total subsets does set A have?',
      questionTextHi: 'यदि किसी समुच्चय A में 4 अवयव हैं, तो समुच्चय A के कुल कितने उपसमुच्चय होंगे?',
      options: ['16', '8', '12', '32'],
      optionsHi: ['16', '8', '12', '32'],
      correctOptionIndex: 0,
      explanation: 'The total number of subsets of a set with n elements is 2ⁿ. For n = 4, subsets = 2⁴ = 16.',
      explanationHi: 'n अवयवों वाले समुच्चय के कुल उपसमुच्चयों की संख्या 2ⁿ होती है। अतः n = 4 के लिए 2⁴ = 16 उपसमुच्चय होंगे।',
      marks: 1,
      status: 'published',
      createdAt: new Date().toISOString()
    },

    // -------------------------------------------------------------------------
    // 9. BIOLOGY & CHEMISTRY (Class 10 / 12)
    // -------------------------------------------------------------------------
    {
      id: 'q_bio_10_01',
      classNum: 10,
      subject: 'Biology',
      chapter: 'Life Processes',
      difficulty: 'easy',
      board: 'BIHAR_BOARD',
      questionText: 'Which cell organelle is known as the "powerhouse of the cell" because it produces ATP during cellular respiration?',
      questionTextHi: 'कोशिकीय श्वसन के दौरान ATP उत्पन्न करने के कारण किस कोशिकांग को "कोशिका का ऊर्जाघर" कहा जाता है?',
      options: ['Mitochondria (माइटोकॉन्ड्रिया)', 'Nucleus (केंद्रक)', 'Ribosome (राइबोसोम)', 'Golgi Body (गॉल्जीकाय)'],
      optionsHi: ['माइटोकॉन्ड्रिया', 'केंद्रक', 'राइबोसोम', 'गॉल्जीकाय'],
      correctOptionIndex: 0,
      explanation: 'Mitochondria release energy in the form of ATP molecules required for various chemical activities of life.',
      explanationHi: 'माइटोकॉन्ड्रिया कोशिकीय श्वसन द्वारा ATP के रूप में ऊर्जा मुक्त करता है, इसलिए इसे कोशिका का ऊर्जाघर कहते हैं।',
      marks: 1,
      status: 'published',
      createdAt: new Date().toISOString()
    },
    {
      id: 'q_bio_10_02',
      classNum: 10,
      subject: 'Biology',
      chapter: 'Control and Coordination',
      difficulty: 'medium',
      board: 'BIHAR_BOARD',
      questionText: 'Which part of the human brain is primarily responsible for maintaining posture and balance of the body?',
      questionTextHi: 'मानव मस्तिष्क का कौन सा भाग शरीर की मुद्रा और संतुलन बनाए रखने के लिए मुख्य रूप से उत्तरदायी होता है?',
      options: ['Cerebellum (अनुमस्तिष्क)', 'Medulla (मेडुला)', 'Pons (पोंस)', 'Cerebrum (प्रमस्तिष्क)'],
      optionsHi: ['अनुमस्तिष्क (Cerebellum)', 'मेडुला (Medulla)', 'पोंस (Pons)', 'प्रमस्तिष्क (Cerebrum)'],
      correctOptionIndex: 0,
      explanation: 'The cerebellum in the hind-brain coordinates voluntary actions and maintains posture and equilibrium of the body.',
      explanationHi: 'पश्चमस्तिष्क में स्थित अनुमस्तिष्क (Cerebellum) ऐच्छिक क्रियाओं की परिशुद्धि तथा शरीर की संस्थिति व संतुलन का नियंत्रण करता है।',
      marks: 1,
      status: 'published',
      createdAt: new Date().toISOString()
    },

    // -------------------------------------------------------------------------
    // 10. SOCIAL SCIENCE BOOKS (History, Geography, Political Science, Economics)
    // -------------------------------------------------------------------------
    {
      id: 'q_his_10_01',
      classNum: 10,
      subject: 'History',
      chapter: 'Nationalism in India',
      difficulty: 'easy',
      board: 'BIHAR_BOARD',
      questionText: 'In which year did Mahatma Gandhi launch the Non-Cooperation Movement in India?',
      questionTextHi: 'महात्मा गांधी ने भारत में असहयोग आंदोलन किस वर्ष प्रारंभ किया था?',
      options: ['1920', '1917', '1930', '1942'],
      optionsHi: ['1920 ई० में', '1917 ई० में', '1930 ई० में', '1942 ई० में'],
      correctOptionIndex: 0,
      explanation: 'Mahatma Gandhi launched the Non-Cooperation Movement in 1920-21 following the Nagpur Congress session.',
      explanationHi: 'दिसंबर 1920 के नागपुर कांग्रेस अधिवेशन में स्वीकृति के बाद महात्मा गांधी ने असहयोग आंदोलन शुरू किया।',
      marks: 1,
      status: 'published',
      createdAt: new Date().toISOString()
    },
    {
      id: 'q_geo_10_01',
      classNum: 10,
      subject: 'Geography',
      chapter: 'Water Resources & Agriculture',
      difficulty: 'easy',
      board: 'BIHAR_BOARD',
      questionText: 'Which of the following is a Rabi crop grown during the winter season in India?',
      questionTextHi: 'निम्नलिखित में से कौन सी भारत में शीत ऋतु में बोई जाने वाली एक रबी की फसल है?',
      options: ['Wheat (गेहूँ)', 'Rice (धान)', 'Maize (मक्का)', 'Cotton (कपास)'],
      optionsHi: ['गेहूँ', 'धान (चावल)', 'मक्का', 'कपास'],
      correctOptionIndex: 0,
      explanation: 'Rabi crops like wheat, barley, peas, and mustard are sown in winter (October-December) and harvested in summer.',
      explanationHi: 'गेहूँ, जौ, चना और सरसों प्रमुख रबी फसलें हैं जिन्हें अक्टूबर-दिसंबर में बोया जाता है।',
      marks: 1,
      status: 'published',
      createdAt: new Date().toISOString()
    },
    {
      id: 'q_pol_10_01',
      classNum: 10,
      subject: 'Political Science',
      chapter: 'Outcomes of Democracy & Constitution',
      difficulty: 'easy',
      board: 'BIHAR_BOARD',
      questionText: 'Which body in India acts as the guardian and final interpreter of the Indian Constitution?',
      questionTextHi: 'भारत में भारतीय संविधान का संरक्षक और अंतिम व्याख्याकार किसे माना जाता है?',
      options: ['Supreme Court of India (सर्वोच्च न्यायालय)', 'Parliament (संसद)', 'Election Commission', 'NITI Aayog'],
      optionsHi: ['भारत का सर्वोच्च न्यायालय', 'संसद', 'निर्वाचन आयोग', 'नीति आयोग'],
      correctOptionIndex: 0,
      explanation: 'The Supreme Court of India protects Fundamental Rights and serves as the guardian of the Constitution.',
      explanationHi: 'भारत का सर्वोच्च न्यायालय मौलिक अधिकारों की रक्षा करता है और संविधान का संरक्षक है।',
      marks: 1,
      status: 'published',
      createdAt: new Date().toISOString()
    },
    {
      id: 'q_eco_10_01',
      classNum: 10,
      subject: 'Economics',
      chapter: 'Money and Credit',
      difficulty: 'easy',
      board: 'BIHAR_BOARD',
      questionText: 'Which institution issues currency notes on behalf of the Central Government in India?',
      questionTextHi: 'भारत में केंद्रीय सरकार की ओर से करेंसी नोट कौन सी संस्था जारी करती है?',
      options: ['Reserve Bank of India (RBI)', 'State Bank of India (SBI)', 'Ministry of Finance only', 'SEBI'],
      optionsHi: ['भारतीय रिजर्व बैंक (RBI)', 'भारतीय स्टेट बैंक (SBI)', 'केवल वित्त मंत्रालय', 'सेबी (SEBI)'],
      correctOptionIndex: 0,
      explanation: 'In India, the Reserve Bank of India (RBI) issues currency notes on behalf of the central government.',
      explanationHi: 'भारत में भारतीय रिजर्व बैंक (RBI) केंद्रीय सरकार की ओर से करेंसी नोट जारी करता है।',
      marks: 1,
      status: 'published',
      createdAt: new Date().toISOString()
    }
  ];

  // Comprehensive tests across ALL subjects and ALL boards
  const defaultTests: OnlineTest[] = [
    // 1. Mathematics Test (CBSE & All Boards)
    {
      id: 't_mat_10_board',
      title: 'Class 10 Mathematics Board Mastery Test 2026',
      titleHi: 'कक्षा 10 गणित सम्पूर्ण बोर्ड परीक्षा विशेष मॉक 2026',
      description: 'Comprehensive mathematics test covering Quadratic Equations, Trigonometry, Real Numbers, and Arithmetic Progressions.',
      descriptionHi: 'द्विघात समीकरण, त्रिकोणमिति, वास्तविक संख्याएँ और समांतर श्रेढ़ी पर आधारित संपूर्ण परीक्षा।',
      categoryId: 'board_exam',
      classNum: 10,
      subject: 'Mathematics',
      board: 'BIHAR_BOARD',
      difficulty: 'medium',
      durationMinutes: 15,
      totalMarks: 4,
      passingPercentage: 40,
      hasNegativeMarking: true,
      negativeMarkingValue: 0.25,
      shuffleQuestions: true,
      questionIds: ['q_mat_10_01', 'q_mat_10_02', 'q_mat_10_03', 'q_mat_10_04'],
      status: 'published',
      certificateEnabled: true,
      attemptLimit: 0,
      createdAt: new Date().toISOString()
    },

    // 2. Social Science Test (UP Board & CBSE)
    {
      id: 't_soc_10_exam',
      title: 'Class 10 Social Science Board Exam Preparation',
      titleHi: 'कक्षा 10 सामाजिक विज्ञान बोर्ड परीक्षा विशेष अभ्यास',
      description: 'Curated board questions on European Nationalism, Regur Soils, Federalism, and Economic Sectors.',
      descriptionHi: 'यूरोप में राष्ट्रवाद, भारत की मृदा, संघवाद और भारतीय अर्थव्यवस्था के क्षेत्रक।',
      categoryId: 'subject_test',
      classNum: 10,
      subject: 'Social Science',
      board: 'BIHAR_BOARD',
      difficulty: 'medium',
      durationMinutes: 15,
      totalMarks: 4,
      passingPercentage: 40,
      hasNegativeMarking: false,
      negativeMarkingValue: 0,
      shuffleQuestions: true,
      questionIds: ['q_soc_10_01', 'q_soc_10_02', 'q_soc_10_03', 'q_soc_10_04'],
      status: 'published',
      certificateEnabled: true,
      attemptLimit: 0,
      createdAt: new Date().toISOString()
    },

    // 3. Hindi Test (Bihar Board & UP Board)
    {
      id: 't_hin_10_exam',
      title: 'कक्षा 10 हिन्दी: व्याकरण एवं साहित्य विशेष परीक्षा',
      titleHi: 'कक्षा 10 हिन्दी: व्याकरण एवं साहित्य विशेष परीक्षा (बिहार बोर्ड)',
      description: 'Comprehensive Hindi paper covering Samas, Sandhi, Idioms, and Grammar rules.',
      descriptionHi: 'समास, संधि, मुहावरे और व्याकरण नियमों पर आधारित विशेष परीक्षा।',
      categoryId: 'subject_test',
      classNum: 10,
      subject: 'Hindi',
      board: 'BIHAR_BOARD',
      difficulty: 'medium',
      durationMinutes: 12,
      totalMarks: 3,
      passingPercentage: 40,
      hasNegativeMarking: false,
      negativeMarkingValue: 0,
      shuffleQuestions: true,
      questionIds: ['q_hin_10_01', 'q_hin_10_02', 'q_hin_10_03'],
      status: 'published',
      certificateEnabled: true,
      attemptLimit: 0,
      createdAt: new Date().toISOString()
    },

    // 4. English Test (Bihar Board)
    {
      id: 't_eng_10_exam',
      title: 'Class 10 English: Grammar, Reported Speech & Comprehension',
      titleHi: 'कक्षा 10 अंग्रेजी: व्याकरण, नरेशन और प्रीपोजिशन अभ्यास',
      description: 'Bihar Board pattern grammar test covering indirect speech, prepositions, and tenses.',
      descriptionHi: 'इनडायरेक्ट स्पीच, प्रीपोजिशन और टेंस पर आधारित अंग्रेजी परीक्षा।',
      categoryId: 'chapter_quiz',
      classNum: 10,
      subject: 'English',
      board: 'BIHAR_BOARD',
      difficulty: 'medium',
      durationMinutes: 10,
      totalMarks: 2,
      passingPercentage: 40,
      hasNegativeMarking: true,
      negativeMarkingValue: 0.25,
      shuffleQuestions: true,
      questionIds: ['q_eng_10_01', 'q_eng_10_02'],
      status: 'published',
      certificateEnabled: true,
      attemptLimit: 0,
      createdAt: new Date().toISOString()
    },

    // 5. Science Test (CBSE / State)
    {
      id: 't_sci_10_optics',
      title: 'Class 10 Science: Optics & Chemical Reactions Mastery',
      titleHi: 'कक्षा 10 विज्ञान: प्रकाशिकी एवं रासायनिक अभिक्रियाएँ',
      description: 'Mirror equations, convex lenses, and chemical combination reaction drills.',
      descriptionHi: 'दर्पण सूत्र, अपवर्तन और रासायनिक अभिक्रियाओं पर आधारित टेस्ट।',
      categoryId: 'chapter_quiz',
      classNum: 10,
      subject: 'Science',
      board: 'BIHAR_BOARD',
      difficulty: 'medium',
      durationMinutes: 10,
      totalMarks: 3,
      passingPercentage: 40,
      hasNegativeMarking: true,
      negativeMarkingValue: 0.25,
      shuffleQuestions: true,
      questionIds: ['q_sci_10_01', 'q_sci_10_02', 'q_sci_10_03'],
      status: 'published',
      certificateEnabled: true,
      attemptLimit: 0,
      createdAt: new Date().toISOString()
    },

    // 6. Computer Science Test
    {
      id: 't_cs_10_exam',
      title: 'Class 10 Computer Science: Python & Web IT Basics',
      titleHi: 'कक्षा 10 कंप्यूटर विज्ञान: पायथन और वेब बेसिक्स',
      description: 'Foundation test covering immutable Python tuples and essential HTML anchor tags.',
      descriptionHi: 'पायथन डेटा प्रकार और एचटीएमएल टैग्स पर आधारित कंप्यूटर टेस्ट।',
      categoryId: 'chapter_quiz',
      classNum: 10,
      subject: 'Computer Science',
      board: 'BIHAR_BOARD',
      difficulty: 'easy',
      durationMinutes: 8,
      totalMarks: 2,
      passingPercentage: 40,
      hasNegativeMarking: false,
      negativeMarkingValue: 0,
      shuffleQuestions: true,
      questionIds: ['q_cs_10_01', 'q_cs_10_02'],
      status: 'published',
      certificateEnabled: true,
      attemptLimit: 0,
      createdAt: new Date().toISOString()
    },

    // 7. Senior Secondary Physics & Chemistry (Class 12)
    {
      id: 't_phy_12_adv',
      title: 'Class 12 Physics & Chemistry Entrance Drill',
      titleHi: 'कक्षा 12 भौतिकी व रसायन विज्ञान उच्चस्तरीय मॉक',
      description: 'Electric flux units, kinetics rate constants, and electrostatics.',
      descriptionHi: 'विद्युत फ्लक्स और रासायनिक बलगतिकी पर आधारित उच्चस्तरीय टेस्ट।',
      categoryId: 'mock_test',
      classNum: 12,
      subject: 'Physics',
      board: 'BIHAR_BOARD',
      difficulty: 'hard',
      durationMinutes: 15,
      totalMarks: 2,
      passingPercentage: 50,
      hasNegativeMarking: true,
      negativeMarkingValue: 0.25,
      shuffleQuestions: true,
      questionIds: ['q_phy_12_01', 'q_chem_12_01'],
      status: 'published',
      certificateEnabled: true,
      attemptLimit: 0,
      createdAt: new Date().toISOString()
    },

    // 8. Class 9 Science & Math Foundation Quiz
    {
      id: 't_sci_9_foundation',
      title: 'Class 9 Foundation: Science & Mathematics Quick Quiz',
      titleHi: 'कक्षा 9 आधारभूत परीक्षा: विज्ञान एवं गणित क्विज़',
      description: 'Essential Class 9 test covering Force & Laws of Motion and Linear Equations.',
      descriptionHi: 'बल व गति के नियम तथा रैखिक समीकरणों पर आधारित कक्षा 9 की विशेष परीक्षा।',
      categoryId: 'chapter_quiz',
      classNum: 9,
      subject: 'Science',
      board: 'BIHAR_BOARD',
      difficulty: 'easy',
      durationMinutes: 10,
      totalMarks: 2,
      passingPercentage: 40,
      hasNegativeMarking: false,
      negativeMarkingValue: 0,
      shuffleQuestions: false,
      questionIds: ['q_sci_9_01', 'q_mat_9_01'],
      status: 'published',
      certificateEnabled: true,
      attemptLimit: 0,
      createdAt: new Date().toISOString()
    },

    // 9. Class 11 Physics & Mathematics Foundation Test
    {
      id: 't_phy_11_prep',
      title: 'Class 11 Physics & Maths: Kinematics and Sets Quiz',
      titleHi: 'कक्षा 11 भौतिक विज्ञान एवं गणित: विमा और समुच्चय परीक्षा',
      description: 'Essential Class 11 test covering Dimensional Analysis and Set Theory fundamentals.',
      descriptionHi: 'विमीय सूत्र और समुच्चय सिद्धांत पर आधारित कक्षा 11 की विशेष परीक्षा।',
      categoryId: 'chapter_quiz',
      classNum: 11,
      subject: 'Physics',
      board: 'BIHAR_BOARD',
      difficulty: 'medium',
      durationMinutes: 10,
      totalMarks: 2,
      passingPercentage: 40,
      hasNegativeMarking: false,
      negativeMarkingValue: 0,
      shuffleQuestions: true,
      questionIds: ['q_phy_11_01', 'q_mat_11_01'],
      status: 'published',
      certificateEnabled: true,
      attemptLimit: 0,
      createdAt: new Date().toISOString()
    },

    // 10. Chemistry Test (Science Branch)
    {
      id: 't_chem_10_quiz',
      title: 'Chemistry Mastery: Chemical Reactions & Kinetics',
      titleHi: 'रसायन विज्ञान: रासायनिक अभिक्रियाएँ एवं बलगतिकी',
      description: 'Core chemistry test covering combination reactions and rate constant units.',
      descriptionHi: 'संयोजन अभिक्रियाओं और रासायनिक बलगतिकी पर आधारित रसायन विज्ञान परीक्षा।',
      categoryId: 'chapter_quiz',
      classNum: 10,
      subject: 'Chemistry',
      board: 'BIHAR_BOARD',
      difficulty: 'medium',
      durationMinutes: 10,
      totalMarks: 2,
      passingPercentage: 40,
      hasNegativeMarking: false,
      negativeMarkingValue: 0,
      shuffleQuestions: true,
      questionIds: ['q_sci_10_03', 'q_chem_12_01'],
      status: 'published',
      certificateEnabled: true,
      attemptLimit: 0,
      createdAt: new Date().toISOString()
    },

    // 11. Biology Test (Science Branch)
    {
      id: 't_bio_10_quiz',
      title: 'Biology Mastery: Life Processes & Brain Coordination',
      titleHi: 'जीव विज्ञान: जैव प्रक्रम एवं मस्तिष्क नियंत्रण',
      description: 'Interactive biology quiz on cell organelles (Mitochondria) and nervous coordination.',
      descriptionHi: 'कोशिकांग (माइटोकॉन्ड्रिया) और मानव मस्तिष्क के कार्यों पर आधारित जीव विज्ञान क्विज़।',
      categoryId: 'chapter_quiz',
      classNum: 10,
      subject: 'Biology',
      board: 'BIHAR_BOARD',
      difficulty: 'easy',
      durationMinutes: 10,
      totalMarks: 2,
      passingPercentage: 40,
      hasNegativeMarking: false,
      negativeMarkingValue: 0,
      shuffleQuestions: true,
      questionIds: ['q_bio_10_01', 'q_bio_10_02'],
      status: 'published',
      certificateEnabled: true,
      attemptLimit: 0,
      createdAt: new Date().toISOString()
    },

    // 12. History (Social Science Book)
    {
      id: 't_his_10_quiz',
      title: 'History: Nationalism in Europe & India',
      titleHi: 'इतिहास (History): यूरोप और भारत में राष्ट्रवाद',
      description: 'Key board history quiz covering Treaty of Constantinople and Non-Cooperation Movement.',
      descriptionHi: 'कुस्तुंतुनिया की संधि और असहयोग आंदोलन पर आधारित इतिहास परीक्षा।',
      categoryId: 'chapter_quiz',
      classNum: 10,
      subject: 'History',
      board: 'BIHAR_BOARD',
      difficulty: 'medium',
      durationMinutes: 10,
      totalMarks: 2,
      passingPercentage: 40,
      hasNegativeMarking: false,
      negativeMarkingValue: 0,
      shuffleQuestions: true,
      questionIds: ['q_his_10_01', 'q_soc_10_01'],
      status: 'published',
      certificateEnabled: true,
      attemptLimit: 0,
      createdAt: new Date().toISOString()
    },

    // 13. Geography (Social Science Book)
    {
      id: 't_geo_10_quiz',
      title: 'Geography: Resources, Soils & Indian Agriculture',
      titleHi: 'भूगोल (Geography): संसाधन, मृदा और कृषि',
      description: 'Geography practice covering Black Regur soil and Rabi/Kharif cropping patterns.',
      descriptionHi: 'रेगुर (काली) मिट्टी और भारत की रबी फसलों पर आधारित भूगोल परीक्षा।',
      categoryId: 'chapter_quiz',
      classNum: 10,
      subject: 'Geography',
      board: 'BIHAR_BOARD',
      difficulty: 'easy',
      durationMinutes: 10,
      totalMarks: 2,
      passingPercentage: 40,
      hasNegativeMarking: false,
      negativeMarkingValue: 0,
      shuffleQuestions: true,
      questionIds: ['q_geo_10_01', 'q_soc_10_02'],
      status: 'published',
      certificateEnabled: true,
      attemptLimit: 0,
      createdAt: new Date().toISOString()
    },

    // 14. Political Science / Civics (Social Science Book)
    {
      id: 't_pol_10_quiz',
      title: 'Political Science (Civics): Federalism & Constitution',
      titleHi: 'नागरिक शास्त्र / राजनीति विज्ञान: संघवाद और संविधान',
      description: 'Civics & Democratic Politics test on power sharing and Supreme Court powers.',
      descriptionHi: 'सत्ता की साझेदारी, संघवाद और सर्वोच्च न्यायालय पर आधारित नागरिक शास्त्र परीक्षा।',
      categoryId: 'chapter_quiz',
      classNum: 10,
      subject: 'Political Science',
      board: 'BIHAR_BOARD',
      difficulty: 'easy',
      durationMinutes: 10,
      totalMarks: 2,
      passingPercentage: 40,
      hasNegativeMarking: false,
      negativeMarkingValue: 0,
      shuffleQuestions: true,
      questionIds: ['q_pol_10_01', 'q_soc_10_03'],
      status: 'published',
      certificateEnabled: true,
      attemptLimit: 0,
      createdAt: new Date().toISOString()
    },

    // 15. Economics (Social Science Book)
    {
      id: 't_eco_10_quiz',
      title: 'Economics: Money, Credit & Indian Economy Sectors',
      titleHi: 'अर्थशास्त्र (Economics): मुद्रा, साख एवं भारतीय अर्थव्यवस्था',
      description: 'Economics quiz covering RBI currency issuance and primary/secondary sectors.',
      descriptionHi: 'भारतीय रिजर्व बैंक (RBI) और अर्थव्यवस्था के प्राथमिक क्षेत्रक पर आधारित परीक्षा।',
      categoryId: 'chapter_quiz',
      classNum: 10,
      subject: 'Economics',
      board: 'BIHAR_BOARD',
      difficulty: 'easy',
      durationMinutes: 10,
      totalMarks: 2,
      passingPercentage: 40,
      hasNegativeMarking: false,
      negativeMarkingValue: 0,
      shuffleQuestions: true,
      questionIds: ['q_eco_10_01', 'q_soc_10_04'],
      status: 'published',
      certificateEnabled: true,
      attemptLimit: 0,
      createdAt: new Date().toISOString()
    }
  ];

  const defaultLinks: StudyLink[] = [
    {
      id: 'link_1',
      title: 'Official NCERT Digital E-Books (All Subjects Class 9-12)',
      titleHi: 'एनसीईआरटी आधिकारिक ई-पुस्तकालय (सभी विषय कक्षा 9-12)',
      category: 'website',
      url: 'https://ncert.nic.in/textbook.php',
      description: 'Free access to complete textbooks for Mathematics, Science, Social Science, Hindi, and English.',
      targetClass: 'all',
      isActive: true,
      iconName: 'Book'
    },
    {
      id: 'link_2',
      title: 'Khan Academy India STEM & Social Science Video Lectures',
      titleHi: 'खान एकेडमी इंडिया वीडियो व्याख्यानमाला',
      category: 'youtube',
      url: 'https://www.youtube.com/c/KhanAcademyIndia',
      description: 'Video lessons in English and Hindi covering Class 9-12 Bihar Board (BSEB) & NCERT syllabus.',
      targetClass: 'all',
      isActive: true,
      iconName: 'Youtube'
    },
    {
      id: 'link_3',
      title: 'Bihar Board Model Papers & Formula Sheets (PDF)',
      titleHi: 'बिहार बोर्ड पिछले वर्ष के प्रश्न पत्र और सूत्र पुस्तिका (पीडीएफ)',
      category: 'notes_pdf',
      url: 'https://biharboardonline.bihar.gov.in',
      description: 'Revision handbooks for Mathematics, Science, and Social Science.',
      targetClass: 10,
      isActive: true,
      iconName: 'FileText'
    },
    {
      id: 'link_4',
      title: 'Academic Helpline & Doubt Clearing Support',
      titleHi: 'शैक्षणिक हेल्पलाइन और संदेह समाधान सहायता',
      category: 'support',
      url: 'mailto:support@medhatest.edu',
      description: 'Direct inquiry channel for syllabus questions, technical test support, and feedback.',
      targetClass: 'all',
      isActive: true,
      iconName: 'HelpCircle'
    }
  ];

  const defaultNotifications: AppNotification[] = [
    {
      id: 'notif_1',
      title: 'All Subjects Online Tests Active (Maths, Science, Hindi, Social Science, English)',
      titleHi: 'सभी विषयों के ऑनलाइन टेस्ट सक्रिय (गणित, विज्ञान, हिन्दी, सामाजिक विज्ञान, अंग्रेजी)',
      message: 'Practice tests for Bihar Board (BSEB) Class 9-12 are live with bilingual English + Hindi questions.',
      messageHi: 'बिहार बोर्ड (BSEB) कक्षा 9 से 12 के लिए द्विभाषी (अंग्रेजी + हिन्दी) प्रश्न पत्र उपलब्ध हैं।',
      type: 'exam',
      targetClass: 'all',
      createdAt: new Date().toISOString()
    },
    {
      id: 'notif_2',
      title: 'Simultaneous Bilingual Question View Enabled',
      titleHi: 'द्विभाषी प्रश्न प्रदर्शन (English + हिंदी साथ-साथ)',
      message: 'Questions and options now display in both English and Hindi at the same time for complete clarity.',
      messageHi: 'अब प्रत्येक प्रश्न और उसके चारों विकल्प अंग्रेजी और हिन्दी दोनों भाषाओं में एक साथ प्रदर्शित होंगे।',
      type: 'info',
      targetClass: 'all',
      createdAt: new Date(Date.now() - 3600000 * 2).toISOString()
    }
  ];

  const defaultSettings: AppSettings = {
    appName: 'My Test',
    tagline: 'Bihar Board (BSEB) Class 9-12 Examination Portal',
    logoUrl: '/src/assets/images/crest_academic_gold_1796534666551.jpg',
    heroBannerUrl: '/src/assets/images/hero_students_exam_1796534667540.jpg',
    announcementText: '📢 Bihar Board (BSEB) Class 9 to 12 All Subjects Tests now Live with Bilingual Questions!',
    primaryColor: '#4f46e5',
    passingPercentage: 40,
    defaultNegativeMarking: 0.25,
    allowGuestPractice: true
  };

  const defaultUsers: (User & { passwordHash: string })[] = [
    {
      id: 'usr_admin_owner',
      name: 'Admin (My Test)',
      email: 'ayushkumartanti4@gmail.com',
      passwordHash: hashPassword(process.env.ADMIN_DEFAULT_PASSWORD || 'admin123'),
      role: 'admin',
      schoolName: 'My Test Portal',
      isActive: true,
      createdAt: new Date().toISOString()
    },
    {
      id: adminId,
      name: 'Dr. Rajesh Sharma (Admin)',
      email: 'admin@medhatest.edu',
      passwordHash: hashPassword(process.env.ADMIN_DEFAULT_PASSWORD || 'admin123'),
      role: 'admin',
      schoolName: 'Central Academic Board',
      isActive: true,
      createdAt: new Date().toISOString()
    },
    {
      id: student1Id,
      name: 'Aarav Sharma',
      email: 'aarav@student.in',
      passwordHash: hashPassword('student123'),
      role: 'student',
      studentClass: 10,
      board: 'BIHAR_BOARD',
      schoolName: 'Delhi Public Academy',
      phone: '+91 98765 43210',
      isActive: true,
      createdAt: new Date().toISOString()
    },
    {
      id: student2Id,
      name: 'Priya Patel',
      email: 'priya@student.in',
      passwordHash: hashPassword('student123'),
      role: 'student',
      studentClass: 12,
      board: 'BIHAR_BOARD',
      schoolName: 'Kendriya Vidyalaya',
      phone: '+91 98111 22334',
      isActive: true,
      createdAt: new Date().toISOString()
    }
  ];

  return {
    users: defaultUsers,
    questions: defaultQuestions,
    tests: defaultTests,
    categories: defaultCategories,
    attempts: [],
    links: defaultLinks,
    notifications: defaultNotifications,
    bookmarks: [],
    settings: defaultSettings,
    sessions: [],
    loginLogs: []
  };
}

export class Database {
  private data: DatabaseSchema;

  constructor() {
    this.ensureDirectory();
    this.data = this.load();
  }

  private ensureDirectory() {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
  }

  private load(): DatabaseSchema {
    try {
      if (fs.existsSync(DB_FILE)) {
        const raw = fs.readFileSync(DB_FILE, 'utf-8');
        const parsed = JSON.parse(raw);
        // If parsed db exists and has rich multi-subject questions
        if (parsed.users && parsed.questions && parsed.tests && parsed.questions.length >= 10) {
          const ownerEmail = 'ayushkumartanti4@gmail.com';
          const existingOwner = parsed.users.find((u: User) => u.email.toLowerCase() === ownerEmail);
          let needsSave = false;
          if (!existingOwner) {
            parsed.users.unshift({
              id: 'usr_admin_owner',
              name: 'Admin (My Test)',
              email: ownerEmail,
              passwordHash: hashPassword(process.env.ADMIN_DEFAULT_PASSWORD || 'admin123'),
              role: 'admin',
              schoolName: 'My Test Portal',
              isActive: true,
              createdAt: new Date().toISOString()
            });
            needsSave = true;
          } else if (existingOwner.role !== 'admin') {
            existingOwner.role = 'admin';
            existingOwner.isActive = true;
            needsSave = true;
          }
          if (!Array.isArray(parsed.loginLogs)) {
            parsed.loginLogs = [];
            needsSave = true;
          }

          // Restrict classes strictly to 9 to 12 across existing persisted db.json
          const filteredQuestions = parsed.questions.filter((q: Question) => q.classNum >= 9 && q.classNum <= 12);
          if (filteredQuestions.length !== parsed.questions.length) {
            parsed.questions = filteredQuestions;
            needsSave = true;
          }
          const filteredTests = parsed.tests.filter((t: OnlineTest) => t.classNum >= 9 && t.classNum <= 12);
          if (filteredTests.length !== parsed.tests.length) {
            parsed.tests = filteredTests;
            needsSave = true;
          }
          const seedRef = getInitialData();
          for (const seedQ of seedRef.questions) {
            if (!parsed.questions.some((q: Question) => q.id === seedQ.id)) {
              parsed.questions.push(seedQ);
              needsSave = true;
            }
          }
          for (const seedT of seedRef.tests) {
            if (!parsed.tests.some((t: OnlineTest) => t.id === seedT.id)) {
              parsed.tests.push(seedT);
              needsSave = true;
            }
          }
          if (Array.isArray(parsed.links)) {
            parsed.links = parsed.links.map((l: StudyLink) => {
              if (l.id === 'link_1' && (l.title.includes('1-12') || (l.titleHi || '').includes('1-12'))) {
                needsSave = true;
                return {
                  ...l,
                  title: l.title.replace('1-12', '9-12'),
                  titleHi: (l.titleHi || '').replace('1-12', '9-12')
                };
              }
              return l;
            });
          }
          if (parsed.settings?.tagline && (parsed.settings.tagline.includes('1-12') || parsed.settings.tagline.includes('1 to 12') || parsed.settings.tagline.includes('All Boards'))) {
            parsed.settings.tagline = 'Bihar Board (BSEB) Class 9-12 Examination Portal';
            needsSave = true;
          }
          if (parsed.settings?.announcementText && parsed.settings.announcementText.includes('All Boards')) {
            parsed.settings.announcementText = '📢 Bihar Board (BSEB) Class 9 to 12 All Subjects Tests now Live with Bilingual Questions!';
            needsSave = true;
          }

          // Normalize all boards in existing db.json to BIHAR_BOARD
          parsed.questions = parsed.questions.map((q: Question) => {
            if (q.board !== 'BIHAR_BOARD') {
              needsSave = true;
              return { ...q, board: 'BIHAR_BOARD' };
            }
            return q;
          });
          parsed.tests = parsed.tests.map((t: OnlineTest) => {
            if (t.board !== 'BIHAR_BOARD') {
              needsSave = true;
              return { ...t, board: 'BIHAR_BOARD' };
            }
            return t;
          });
          parsed.users = parsed.users.map((u: User) => {
            if (u.role === 'student' && u.board !== 'BIHAR_BOARD') {
              needsSave = true;
              return { ...u, board: 'BIHAR_BOARD' };
            }
            return u;
          });
          if (Array.isArray(parsed.loginLogs)) {
            parsed.loginLogs = parsed.loginLogs.map((l: StudentLoginLog) => {
              if (l.board !== 'BIHAR_BOARD') {
                needsSave = true;
                return { ...l, board: 'BIHAR_BOARD' };
              }
              return l;
            });
          }
          if (Array.isArray(parsed.notifications)) {
            parsed.notifications = parsed.notifications.map((n: AppNotification) => {
              if (n.id === 'notif_1' && n.message.includes('CBSE')) {
                needsSave = true;
                return {
                  ...n,
                  message: 'Practice tests for Bihar Board (BSEB) Class 9-12 are live with bilingual English + Hindi questions.',
                  messageHi: 'बिहार बोर्ड (BSEB) कक्षा 9 से 12 के लिए द्विभाषी (अंग्रेजी + हिन्दी) प्रश्न पत्र उपलब्ध हैं।'
                };
              }
              return n;
            });
          }

          if (needsSave) {
            this.save(parsed);
          }
          return parsed;
        }
      }
    } catch (err) {
      console.warn('Failed to parse db.json, generating default initial dataset', err);
    }
    const initial = getInitialData();
    this.save(initial);
    return initial;
  }

  private save(dataToSave?: DatabaseSchema) {
    try {
      this.ensureDirectory();
      const content = JSON.stringify(dataToSave || this.data, null, 2);
      fs.writeFileSync(DB_FILE, content, 'utf-8');
    } catch (err) {
      console.error('Error saving db.json:', err);
    }
  }

  // Force reseed if requested
  reseedInitialData() {
    const fresh = getInitialData();
    this.data = fresh;
    this.save(fresh);
    return fresh;
  }

  // User Auth
  findUserByEmail(email: string) {
    return this.data.users.find(u => u.email.toLowerCase() === email.toLowerCase());
  }

  findUserByPhone(phone: string) {
    const normalized = phone.replace(/\D/g, '').slice(-10);
    if (normalized.length < 10) return undefined;
    return this.data.users.find(u => (u.phone || '').replace(/\D/g, '').slice(-10) === normalized);
  }

  findUserById(id: string) {
    const u = this.data.users.find(user => user.id === id);
    if (!u) return null;
    const { passwordHash: _, ...safeUser } = u;
    return safeUser;
  }

  createUser(userData: Omit<User, 'id' | 'createdAt' | 'isActive'> & { password: string }) {
    const id = 'usr_' + crypto.randomUUID().slice(0, 8);
    const newUser = {
      id,
      name: userData.name,
      email: userData.email.toLowerCase(),
      passwordHash: hashPassword(userData.password),
      role: userData.role,
      studentClass: userData.studentClass,
      board: userData.board || 'ALL',
      schoolName: userData.schoolName,
      phone: userData.phone,
      isActive: true,
      createdAt: new Date().toISOString()
    };
    this.data.users.push(newUser);
    this.save();
    const { passwordHash: _, ...safeUser } = newUser;
    return safeUser;
  }

  updateUser(id: string, updates: Partial<User>) {
    const userIndex = this.data.users.findIndex(u => u.id === id);
    if (userIndex === -1) return null;
    this.data.users[userIndex] = { ...this.data.users[userIndex], ...updates };
    this.save();
    const { passwordHash: _, ...safeUser } = this.data.users[userIndex];
    return safeUser;
  }

  updateUserPassword(id: string, newPassword: string) {
    const userIndex = this.data.users.findIndex(u => u.id === id);
    if (userIndex === -1) return false;
    this.data.users[userIndex].passwordHash = hashPassword(newPassword);
    this.save();
    return true;
  }

  getAllStudents() {
    return this.data.users
      .filter(u => u.role === 'student')
      .map(({ passwordHash: _, ...u }) => u);
  }

  recordStudentLogin(entry: Omit<StudentLoginLog, 'id' | 'loggedInAt'>) {
    if (!Array.isArray(this.data.loginLogs)) {
      this.data.loginLogs = [];
    }
    const log: StudentLoginLog = {
      ...entry,
      id: 'log_' + crypto.randomUUID().slice(0, 8),
      loggedInAt: new Date().toISOString()
    };
    this.data.loginLogs.unshift(log);
    if (this.data.loginLogs.length > 200) {
      this.data.loginLogs = this.data.loginLogs.slice(0, 200);
    }
    this.save();
    return log;
  }

  getStudentLoginLogs() {
    return this.data.loginLogs || [];
  }

  // Session Token
  createSession(userId: string) {
    const token = generateToken();
    const expiresAt = Date.now() + 30 * 24 * 60 * 60 * 1000;
    this.data.sessions.push({ token, userId, expiresAt });
    this.save();
    return token;
  }

  getUserFromSession(token: string) {
    const session = this.data.sessions.find(s => s.token === token && s.expiresAt > Date.now());
    if (!session) return null;
    return this.findUserById(session.userId);
  }

  deleteSession(token: string) {
    this.data.sessions = this.data.sessions.filter(s => s.token !== token);
    this.save();
  }

  // Categories
  getCategories() {
    return this.data.categories;
  }

  saveCategory(category: TestCategory) {
    const index = this.data.categories.findIndex(c => c.id === category.id);
    if (index >= 0) {
      this.data.categories[index] = category;
    } else {
      this.data.categories.push(category);
    }
    this.save();
    return category;
  }

  deleteCategory(id: string) {
    this.data.categories = this.data.categories.filter(c => c.id !== id);
    this.save();
  }

  // Questions
  getQuestions(filter?: { classNum?: number; subject?: string; chapter?: string; difficulty?: string; status?: string; search?: string; board?: string }) {
    return this.data.questions.filter(q => {
      if (filter?.classNum && q.classNum !== filter.classNum) return false;
      if (filter?.subject && filter.subject !== 'all' && q.subject.toLowerCase() !== filter.subject.toLowerCase()) return false;
      if (filter?.chapter && q.chapter.toLowerCase() !== filter.chapter.toLowerCase()) return false;
      if (filter?.difficulty && filter.difficulty !== 'all' && q.difficulty !== filter.difficulty) return false;
      if (filter?.status && filter.status !== 'all' && q.status !== filter.status) return false;
      if (filter?.board && filter.board !== 'ALL' && q.board && q.board !== 'ALL' && q.board !== filter.board) return false;
      if (filter?.search) {
        const query = filter.search.toLowerCase();
        const matchesEn = q.questionText.toLowerCase().includes(query);
        const matchesHi = q.questionTextHi?.toLowerCase().includes(query) || false;
        const matchesChapter = q.chapter.toLowerCase().includes(query);
        const matchesSubject = q.subject.toLowerCase().includes(query);
        if (!matchesEn && !matchesHi && !matchesChapter && !matchesSubject) return false;
      }
      return true;
    });
  }

  getQuestionById(id: string) {
    return this.data.questions.find(q => q.id === id);
  }

  createQuestion(qData: Omit<Question, 'id' | 'createdAt'>) {
    const id = 'q_' + crypto.randomUUID().slice(0, 8);
    const newQ: Question = {
      ...qData,
      id,
      board: qData.board || 'ALL',
      createdAt: new Date().toISOString()
    };
    this.data.questions.push(newQ);
    this.save();
    return newQ;
  }

  updateQuestion(id: string, updates: Partial<Question>) {
    const idx = this.data.questions.findIndex(q => q.id === id);
    if (idx === -1) return null;
    this.data.questions[idx] = {
      ...this.data.questions[idx],
      ...updates,
      updatedAt: new Date().toISOString()
    };
    this.save();
    return this.data.questions[idx];
  }

  deleteQuestion(id: string) {
    this.data.questions = this.data.questions.filter(q => q.id !== id);
    this.data.tests.forEach(t => {
      t.questionIds = t.questionIds.filter(qid => qid !== id);
    });
    this.save();
    return true;
  }

  findDuplicateQuestions(text: string, excludeId?: string) {
    const normalized = text.trim().toLowerCase().replace(/[^\w\s]/g, '');
    return this.data.questions.filter(q => {
      if (excludeId && q.id === excludeId) return false;
      const other = q.questionText.trim().toLowerCase().replace(/[^\w\s]/g, '');
      return other === normalized || (other.length > 20 && normalized.includes(other));
    });
  }

  bulkAddQuestions(questions: Omit<Question, 'id' | 'createdAt'>[]) {
    const added: Question[] = [];
    questions.forEach(q => {
      const id = 'q_' + crypto.randomUUID().slice(0, 8);
      const newQ: Question = {
        ...q,
        id,
        board: q.board || 'ALL',
        createdAt: new Date().toISOString()
      };
      this.data.questions.push(newQ);
      added.push(newQ);
    });
    this.save();
    return added;
  }

  // Tests
  getTests(filter?: { classNum?: number; subject?: string; categoryId?: string; status?: string; search?: string; board?: string }) {
    return this.data.tests.filter(t => {
      if (filter?.classNum && t.classNum !== filter.classNum) return false;
      if (filter?.subject && filter.subject !== 'all' && t.subject.toLowerCase() !== filter.subject.toLowerCase()) return false;
      if (filter?.categoryId && filter.categoryId !== 'all' && t.categoryId !== filter.categoryId) return false;
      if (filter?.status && filter.status !== 'all' && t.status !== filter.status) return false;
      if (filter?.board && filter.board !== 'ALL' && t.board && t.board !== 'ALL' && t.board !== filter.board) return false;
      if (filter?.search) {
        const query = filter.search.toLowerCase();
        const mTitle = t.title.toLowerCase().includes(query);
        const mTitleHi = t.titleHi?.toLowerCase().includes(query) || false;
        const mDesc = t.description.toLowerCase().includes(query);
        const mSub = t.subject.toLowerCase().includes(query);
        if (!mTitle && !mTitleHi && !mDesc && !mSub) return false;
      }
      return true;
    });
  }

  getTestById(id: string) {
    return this.data.tests.find(t => t.id === id);
  }

  createTest(testData: Omit<OnlineTest, 'id' | 'createdAt'>) {
    const id = 't_' + crypto.randomUUID().slice(0, 8);
    const newTest: OnlineTest = {
      ...testData,
      id,
      board: testData.board || 'ALL',
      createdAt: new Date().toISOString()
    };
    this.data.tests.push(newTest);
    this.save();
    return newTest;
  }

  updateTest(id: string, updates: Partial<OnlineTest>) {
    const idx = this.data.tests.findIndex(t => t.id === id);
    if (idx === -1) return null;
    this.data.tests[idx] = {
      ...this.data.tests[idx],
      ...updates,
      updatedAt: new Date().toISOString()
    };
    this.save();
    return this.data.tests[idx];
  }

  deleteTest(id: string) {
    this.data.tests = this.data.tests.filter(t => t.id !== id);
    this.save();
    return true;
  }

  // Test Attempts & Results
  saveAttempt(attempt: Omit<TestAttemptResult, 'id' | 'completedAt'>) {
    const id = 'att_' + crypto.randomUUID().slice(0, 8);
    const newAttempt: TestAttemptResult = {
      ...attempt,
      id,
      completedAt: new Date().toISOString(),
      certificateId: attempt.isPassed ? `CERT-${new Date().getFullYear()}-MEDHA-${Math.floor(1000 + Math.random() * 9000)}` : undefined
    };
    this.data.attempts.push(newAttempt);
    this.save();
    return newAttempt;
  }

  getAttempts(filter?: { studentId?: string; testId?: string; studentClass?: number }) {
    return this.data.attempts
      .filter(a => {
        if (filter?.studentId && a.studentId !== filter.studentId) return false;
        if (filter?.testId && a.testId !== filter.testId) return false;
        if (filter?.studentClass && a.studentClass !== filter.studentClass) return false;
        return true;
      })
      .sort((a, b) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime());
  }

  getAttemptById(id: string) {
    return this.data.attempts.find(a => a.id === id);
  }

  // Bookmarks
  getBookmarks(studentId: string) {
    return this.data.bookmarks.filter(b => b.studentId === studentId);
  }

  toggleBookmark(studentId: string, questionId: string) {
    const existingIdx = this.data.bookmarks.findIndex(b => b.studentId === studentId && b.questionId === questionId);
    if (existingIdx >= 0) {
      this.data.bookmarks.splice(existingIdx, 1);
      this.save();
      return { bookmarked: false };
    } else {
      const id = 'bm_' + crypto.randomUUID().slice(0, 8);
      this.data.bookmarks.push({ id, studentId, questionId, createdAt: new Date().toISOString() });
      this.save();
      return { bookmarked: true };
    }
  }

  // Study Links
  getLinks(filter?: { category?: string; targetClass?: number }) {
    return this.data.links.filter(l => {
      if (filter?.category && l.category !== filter.category) return false;
      if (filter?.targetClass && l.targetClass !== 'all' && l.targetClass !== filter.targetClass) return false;
      return true;
    });
  }

  saveLink(link: StudyLink) {
    const idx = this.data.links.findIndex(l => l.id === link.id);
    if (idx >= 0) {
      this.data.links[idx] = link;
    } else {
      this.data.links.push(link);
    }
    this.save();
    return link;
  }

  deleteLink(id: string) {
    this.data.links = this.data.links.filter(l => l.id !== id);
    this.save();
    return true;
  }

  // Notifications
  getNotifications(targetClass?: number) {
    return this.data.notifications.filter(n => {
      if (targetClass && n.targetClass !== 'all' && n.targetClass !== targetClass) return false;
      return true;
    });
  }

  saveNotification(n: AppNotification) {
    const idx = this.data.notifications.findIndex(item => item.id === n.id);
    if (idx >= 0) {
      this.data.notifications[idx] = n;
    } else {
      this.data.notifications.unshift(n);
    }
    this.save();
    return n;
  }

  deleteNotification(id: string) {
    this.data.notifications = this.data.notifications.filter(n => n.id !== id);
    this.save();
    return true;
  }

  // App Settings
  getSettings() {
    return this.data.settings;
  }

  updateSettings(updates: Partial<AppSettings>) {
    this.data.settings = { ...this.data.settings, ...updates };
    this.save();
    return this.data.settings;
  }

  // Leaderboard
  getLeaderboard(testId?: string, classNum?: number) {
    const attempts = this.getAttempts({ testId, studentClass: classNum });
    const studentStats: Record<string, { studentId: string; studentName: string; studentClass: number; totalScore: number; attemptsCount: number; maxScore: number; lastCompleted: string }> = {};

    attempts.forEach(att => {
      if (!studentStats[att.studentId]) {
        studentStats[att.studentId] = {
          studentId: att.studentId,
          studentName: att.studentName,
          studentClass: att.studentClass,
          totalScore: 0,
          attemptsCount: 0,
          maxScore: 0,
          lastCompleted: att.completedAt
        };
      }
      studentStats[att.studentId].totalScore += att.obtainedMarks;
      studentStats[att.studentId].attemptsCount += 1;
      if (att.percentage > studentStats[att.studentId].maxScore) {
        studentStats[att.studentId].maxScore = att.percentage;
      }
    });

    return Object.values(studentStats)
      .sort((a, b) => b.totalScore - a.totalScore || b.maxScore - a.maxScore)
      .slice(0, 50)
      .map((item, index) => ({
        rank: index + 1,
        ...item,
        averageScore: Math.round(item.totalScore / (item.attemptsCount || 1))
      }));
  }

  // Full Backup & Restore
  getFullBackup() {
    const safeData = { ...this.data };
    safeData.sessions = [];
    return safeData;
  }

  restoreBackup(backupData: any) {
    if (!backupData.users || !backupData.questions || !backupData.tests) {
      throw new Error('Invalid backup file schema: missing core collections');
    }
    this.data = {
      ...backupData,
      sessions: []
    };
    this.save();
    return true;
  }
}

export const db = new Database();
