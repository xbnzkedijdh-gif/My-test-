export interface BoardInfo {
  id: string;
  name: string;
  nameHi: string;
  shortCode: string;
}

export const BOARDS: BoardInfo[] = [
  { id: 'BIHAR_BOARD', name: 'Bihar Board (BSEB)', nameHi: 'बिहार बोर्ड (BSEB)', shortCode: 'Bihar Board' },
];

export interface SubjectInfo {
  name: string;
  nameHi: string;
  icon: string;
  chapters: { id: string; name: string; nameHi: string }[];
}

export const ALLOWED_CLASSES = [9, 10, 11, 12] as const;

export interface ClassCurriculum {
  classNum: number;
  label: string;
  labelHi: string;
  levelGroup: 'secondary' | 'senior';
  subjects: SubjectInfo[];
}

export const CURRICULUM: ClassCurriculum[] = [
  {
    classNum: 9,
    label: "Class 9",
    labelHi: "कक्षा 9",
    levelGroup: "secondary",
    subjects: [
      {
        name: "Mathematics",
        nameHi: "गणित",
        icon: "Calculator",
        chapters: [
          { id: "c9-m1", name: "Number Systems", nameHi: "संख्या पद्धति" },
          { id: "c9-m2", name: "Polynomials", nameHi: "बहुपद" },
          { id: "c9-m3", name: "Coordinate Geometry", nameHi: "निर्देशांक ज्यामिति" },
          { id: "c9-m4", name: "Linear Equations in Two Variables", nameHi: "दो चरों वाले रैखिक समीकरण" },
          { id: "c9-m5", name: "Lines, Angles & Triangles", nameHi: "रेखाएँ, कोण एवं त्रिभुज" },
          { id: "c9-m6", name: "Surface Areas and Volumes & Statistics", nameHi: "पृष्ठीय क्षेत्रफल, आयतन और सांख्यिकी" }
        ]
      },
      {
        name: "Science",
        nameHi: "विज्ञान",
        icon: "FlaskConical",
        chapters: [
          { id: "c9-s1", name: "Matter in Our Surroundings & Is It Pure?", nameHi: "हमारे आस-पास के पदार्थ एवं क्या यह शुद्ध हैं?" },
          { id: "c9-s2", name: "Atoms and Molecules & Atomic Structure", nameHi: "परमाणु एवं अणु तथा परमाणु की संरचना" },
          { id: "c9-s3", name: "The Fundamental Unit of Life (Cell) & Tissues", nameHi: "जीवन की मौलिक इकाई व ऊतक" },
          { id: "c9-s4", name: "Motion, Force and Laws of Motion", nameHi: "गति, बल तथा गति के नियम" },
          { id: "c9-s5", name: "Gravitation & Work and Energy", nameHi: "गुरुत्वाकर्षण तथा कार्य और ऊर्जा" },
          { id: "c9-s6", name: "Sound & Improvement in Food Resources", nameHi: "ध्वनि एवं खाद्य संसाधनों में सुधार" }
        ]
      },
      {
        name: "Social Science",
        nameHi: "सामाजिक विज्ञान",
        icon: "Globe",
        chapters: [
          { id: "c9-ss1", name: "The French Revolution & Russian Revolution", nameHi: "फ्रांसीसी क्रांति एवं रूसी क्रांति" },
          { id: "c9-ss2", name: "India - Size and Location & Physical Features", nameHi: "भारत - आकार और स्थिति व भौतिक स्वरूप" },
          { id: "c9-ss3", name: "What is Democracy? Why Democracy?", nameHi: "लोकतंत्र क्या? लोकतंत्र क्यों?" },
          { id: "c9-ss4", name: "Economics: Story of Village Palampur & Poverty", nameHi: "पालमपुर गाँव की कहानी एवं निर्धनता" }
        ]
      },
      {
        name: "English",
        nameHi: "अंग्रेजी",
        icon: "BookOpen",
        chapters: [
          { id: "c9-eng1", name: "Beehive: The Fun They Had & Sound of Music", nameHi: "गद्य पाठ एवं पद्य" },
          { id: "c9-eng2", name: "Grammar: Modals, Determiners, Clauses", nameHi: "व्याकरण और रचना" }
        ]
      }
    ]
  },
  {
    classNum: 10,
    label: "Class 10 (Board)",
    labelHi: "कक्षा 10 (बोर्ड)",
    levelGroup: "secondary",
    subjects: [
      {
        name: "Mathematics",
        nameHi: "गणित",
        icon: "Calculator",
        chapters: [
          { id: "c10-m1", name: "Real Numbers", nameHi: "वास्तविक संख्याएँ" },
          { id: "c10-m2", name: "Polynomials & Pair of Linear Equations", nameHi: "बहुपद और दो चर वाले रैखिक समीकरण युग्म" },
          { id: "c10-m3", name: "Quadratic Equations & Arithmetic Progressions", nameHi: "द्विघात समीकरण और समांतर श्रेढियाँ" },
          { id: "c10-m4", name: "Triangles & Coordinate Geometry", nameHi: "त्रिभुज और निर्देशांक ज्यामिति" },
          { id: "c10-m5", name: "Introduction to Trigonometry & Applications", nameHi: "त्रिकोणमिति का परिचय एवं अनुप्रयोग" },
          { id: "c10-m6", name: "Circles, Areas & Surface Volumes", nameHi: "वृत्त, संबंधित क्षेत्रफल और पृष्ठीय आयतन" },
          { id: "c10-m7", name: "Statistics and Probability", nameHi: "सांख्यिकी और प्रायिकता" }
        ]
      },
      {
        name: "Science",
        nameHi: "विज्ञान",
        icon: "FlaskConical",
        chapters: [
          { id: "c10-s1", name: "Chemical Reactions and Equations", nameHi: "रासायनिक अभिक्रियाएँ एवं समीकरण" },
          { id: "c10-s2", name: "Acids, Bases and Salts & Metals and Non-metals", nameHi: "अम्ल, क्षारक व लवण एवं धातु व अधातु" },
          { id: "c10-s3", name: "Carbon and its Compounds", nameHi: "कार्बन एवं उसके यौगिक" },
          { id: "c10-s4", name: "Life Processes (Nutrition, Respiration, Transport)", nameHi: "जैव प्रक्रम (पोषण, श्वसन, वहन)" },
          { id: "c10-s5", name: "Control and Coordination & Reproduction", nameHi: "नियंत्रण एवं समन्वय और जनन" },
          { id: "c10-s6", name: "Heredity and Evolution", nameHi: "आनुवंशिकता एवं जैव विकास" },
          { id: "c10-s7", name: "Light - Reflection and Refraction", nameHi: "प्रकाश - परावर्तन तथा अपवर्तन" },
          { id: "c10-s8", name: "Human Eye and the Colorful World", nameHi: "मानव नेत्र तथा रंगबिरंगा संसार" },
          { id: "c10-s9", name: "Electricity and Magnetic Effects of Current", nameHi: "विद्युत तथा विद्युत धारा के चुंबकीय प्रभाव" },
          { id: "c10-s10", name: "Our Environment & Natural Resources", nameHi: "हमारा पर्यावरण" }
        ]
      },
      {
        name: "Social Science",
        nameHi: "सामाजिक विज्ञान",
        icon: "Globe",
        chapters: [
          { id: "c10-ss1", name: "The Rise of Nationalism in Europe & India", nameHi: "यूरोप और भारत में राष्ट्रवाद का उदय" },
          { id: "c10-ss2", name: "Resources and Development & Agriculture", nameHi: "संसाधन एवं विकास और कृषि" },
          { id: "c10-ss3", name: "Power Sharing and Federalism", nameHi: "सत्ता की साझेदारी और संघवाद" },
          { id: "c10-ss4", name: "Development & Sectors of the Indian Economy", nameHi: "विकास और भारतीय अर्थव्यवस्था के क्षेत्रक" }
        ]
      },
      {
        name: "English",
        nameHi: "अंग्रेजी",
        icon: "BookOpen",
        chapters: [
          { id: "c10-eng1", name: "First Flight: Prose & Poetry", nameHi: "गद्य और पद्य" },
          { id: "c10-eng2", name: "Grammar, Reported Speech & Writing Skills", nameHi: "व्याकरण, रिपोर्टेड स्पीच और लेखन" }
        ]
      }
    ]
  },
  {
    classNum: 11,
    label: "Class 11",
    labelHi: "कक्षा 11",
    levelGroup: "senior",
    subjects: [
      {
        name: "Physics",
        nameHi: "भौतिक विज्ञान",
        icon: "Atom",
        chapters: [
          { id: "c11-p1", name: "Units, Measurements and Kinematics", nameHi: "मात्रक, मापन और शुद्धगतिकी" },
          { id: "c11-p2", name: "Laws of Motion & Work, Energy and Power", nameHi: "गति के नियम, कार्य, ऊर्जा और शक्ति" },
          { id: "c11-p3", name: "System of Particles & Rotational Motion", nameHi: "कणों के निकाय तथा घूर्णी गति" },
          { id: "c11-p4", name: "Gravitation & Properties of Bulk Matter", nameHi: "गुरुत्वाकर्षण तथा द्रव्य के तापीय व यांत्रिक गुण" },
          { id: "c11-p5", name: "Thermodynamics and Kinetic Theory", nameHi: "ऊष्मागतिकी और अणुगति सिद्धांत" },
          { id: "c11-p6", name: "Oscillations and Waves", nameHi: "दोलन तथा तरंगें" }
        ]
      },
      {
        name: "Chemistry",
        nameHi: "रसायन विज्ञान",
        icon: "FlaskConical",
        chapters: [
          { id: "c11-c1", name: "Some Basic Concepts of Chemistry & Structure of Atom", nameHi: "रसायन विज्ञान की मूल अवधारणाएं व परमाणु संरचना" },
          { id: "c11-c2", name: "Classification of Elements & Chemical Bonding", nameHi: "तत्वों का वर्गीकरण एवं रासायनिक आबंधन" },
          { id: "c11-c3", name: "Chemical Thermodynamics and Equilibrium", nameHi: "ऊष्मागतिकी और साम्यावस्था" },
          { id: "c11-c4", name: "Redox Reactions and Organic Chemistry Basics", nameHi: "अपचयोपचय अभिक्रियाएं और कार्बनिक रसायन के सिद्धांत" },
          { id: "c11-c5", name: "Hydrocarbons", nameHi: "हाइड्रोकार्बन" }
        ]
      },
      {
        name: "Mathematics",
        nameHi: "गणित",
        icon: "Calculator",
        chapters: [
          { id: "c11-m1", name: "Sets, Relations and Functions", nameHi: "समुच्चय, संबंध और फलन" },
          { id: "c11-m2", name: "Trigonometric Functions", nameHi: "त्रिकोणमितीय फलन" },
          { id: "c11-m3", name: "Complex Numbers and Quadratic Equations", nameHi: "सम्मिश्र संख्याएं और द्विघात समीकरण" },
          { id: "c11-m4", name: "Permutations and Combinations & Binomial Theorem", nameHi: "क्रमचय, संचय और द्विपद प्रमेय" },
          { id: "c11-m5", name: "Sequences, Series & Straight Lines", nameHi: "अनुक्रम और श्रेणी तथा सरल रेखाएं" },
          { id: "c11-m6", name: "Limits and Derivatives", nameHi: "सीमा और अवकलज" }
        ]
      },
      {
        name: "Biology",
        nameHi: "जीव विज्ञान",
        icon: "Dna",
        chapters: [
          { id: "c11-b1", name: "Diversity in the Living World", nameHi: "जीव जगत में विविधता" },
          { id: "c11-b2", name: "Structural Organisation in Animals and Plants", nameHi: "पादप एवं प्राणियों में संरचनात्मक संगठन" },
          { id: "c11-b3", name: "Cell: Structure and Functions & Biomolecules", nameHi: "कोशिका संरचना व जैव-अणु" },
          { id: "c11-b4", name: "Plant Physiology & Photosynthesis", nameHi: "पादप कार्यिकी" },
          { id: "c11-b5", name: "Human Physiology: Digestion, Respiration, Circulation", nameHi: "मानव शरीर क्रिया विज्ञान" }
        ]
      }
    ]
  },
  {
    classNum: 12,
    label: "Class 12 (Board & Entrance)",
    labelHi: "कक्षा 12 (बोर्ड व प्रवेश परीक्षा)",
    levelGroup: "senior",
    subjects: [
      {
        name: "Physics",
        nameHi: "भौतिक विज्ञान",
        icon: "Atom",
        chapters: [
          { id: "c12-p1", name: "Electric Charges, Fields and Potential", nameHi: "विद्युत आवेश, क्षेत्र तथा स्थिरवैद्युत विभव" },
          { id: "c12-p2", name: "Current Electricity", nameHi: "विद्युत धारा" },
          { id: "c12-p3", name: "Moving Charges, Magnetism and Matter", nameHi: "गतिमान आवेश, चुंबकत्व और द्रव्य" },
          { id: "c12-p4", name: "Electromagnetic Induction & Alternating Current", nameHi: "विद्युतचुंबकीय प्रेरण तथा प्रत्यावर्ती धारा" },
          { id: "c12-p5", name: "Electromagnetic Waves & Ray/Wave Optics", nameHi: "विद्युतचुंबकीय तरंगें और किरण/तरंग प्रकाशिकी" },
          { id: "c12-p6", name: "Dual Nature of Radiation & Atoms and Nuclei", nameHi: "विकिरण की द्वैत प्रकृति, परमाणु और नाभिक" },
          { id: "c12-p7", name: "Semiconductor Electronics", nameHi: "अर्धचालक इलेक्ट्रॉनिकी" }
        ]
      },
      {
        name: "Chemistry",
        nameHi: "रसायन विज्ञान",
        icon: "FlaskConical",
        chapters: [
          { id: "c12-c1", name: "Solutions and Electrochemistry", nameHi: "विलयन और विद्युत रसायन" },
          { id: "c12-c2", name: "Chemical Kinetics", nameHi: "रासायनिक बलगतिकी" },
          { id: "c12-c3", name: "d and f-Block Elements & Coordination Compounds", nameHi: "d एवं f-ब्लॉक के तत्व व उपसहसंयोजन यौगिक" },
          { id: "c12-c4", name: "Haloalkanes and Haloarenes", nameHi: "हैलोऐल्केन तथा हैलोऐरीन" },
          { id: "c12-c5", name: "Alcohols, Phenols and Ethers", nameHi: "ऐल्कोहॉल, फीनॉल एवं ईथर" },
          { id: "c12-c6", name: "Aldehydes, Ketones and Carboxylic Acids", nameHi: "ऐल्डिहाइड, कीटोन एवं कार्बोक्सिलिक अम्ल" },
          { id: "c12-c7", name: "Amines and Biomolecules", nameHi: "ऐमीन तथा जैव-अणु" }
        ]
      },
      {
        name: "Mathematics",
        nameHi: "गणित",
        icon: "Calculator",
        chapters: [
          { id: "c12-m1", name: "Relations and Functions & Inverse Trigonometry", nameHi: "संबंध एवं फलन और प्रतिलोम त्रिकोणमितीय फलन" },
          { id: "c12-m2", name: "Matrices and Determinants", nameHi: "आव्यूह और सारणिक" },
          { id: "c12-m3", name: "Continuity, Differentiability and Applications", nameHi: "सांतत्य, अवकलनीयता तथा अवकलज के अनुप्रयोग" },
          { id: "c12-m4", name: "Integrals and Applications of Integrals", nameHi: "समाकलन तथा समाकलनों के अनुप्रयोग" },
          { id: "c12-m5", name: "Differential Equations", nameHi: "अवकल समीकरण" },
          { id: "c12-m6", name: "Vector Algebra and Three Dimensional Geometry", nameHi: "सदिश बीजगणित और त्रिविमीय ज्यामिति" },
          { id: "c12-m7", name: "Linear Programming and Probability", nameHi: "रैखिक प्रोग्रामन तथा प्रायिकता" }
        ]
      },
      {
        name: "Biology",
        nameHi: "जीव विज्ञान",
        icon: "Dna",
        chapters: [
          { id: "c12-b1", name: "Sexual Reproduction in Flowering Plants & Humans", nameHi: "पुष्पी पादपों और मानव में लैंगिक जनन" },
          { id: "c12-b2", name: "Principles of Inheritance and Molecular Basis", nameHi: "वंशागति के सिद्धांत और आणविक आधार" },
          { id: "c12-b3", name: "Evolution and Human Health and Disease", nameHi: "विकास और मानव स्वास्थ्य तथा रोग" },
          { id: "c12-b4", name: "Biotechnology: Principles and Applications", nameHi: "जैव प्रौद्योगिकी: सिद्धांत व अनुप्रयोग" },
          { id: "c12-b5", name: "Organisms, Populations and Ecosystem", nameHi: "जीव, समष्टियाँ और पारितंत्र" }
        ]
      }
    ]
  }
];
