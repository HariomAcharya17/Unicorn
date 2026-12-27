export const EMAIL = "charmi.padh030206@gmail.com";
export const RESUME = "/resume/Charmi_Padh_Resume.pdf";

export const profiles = [
  { label: "LinkedIn", href: "https://www.linkedin.com/in/charmi-padh" },
  { label: "GitHub", href: "https://github.com/CharmiPadh03" },
  { label: "Google Scholar", href: "https://scholar.google.com/citations?user=v6bOJ5wAAAAJ" },
  { label: "ORCID", href: "https://orcid.org/0009-0009-0701-955X" },
];

/** Every page, in menu order. Colours are in index.css under the same `id`. */
export const pages = [
  { id: "home", path: "/", label: "Home", title: "Charmi Padh, machine learning researcher and engineer", blurb: "Start here" },
  { id: "about", path: "/about", label: "About", title: "About", blurb: "Background, approach and skills" },
  { id: "projects", path: "/projects", label: "Projects", title: "Projects", blurb: "Eight case studies with method, data and results" },
  { id: "research", path: "/research", label: "Research", title: "Research", blurb: "Six papers, four of them published" },
  { id: "experience", path: "/experience", label: "Experience", title: "Experience", blurb: "Plasma research, industry and campus" },
  { id: "certificates", path: "/certificates", label: "Certificates", title: "Certificates and awards", blurb: "Grants, talks, courses and hackathons" },
  { id: "resume", path: "/resume", label: "Resume", title: "Resume", blurb: "One page, also as a PDF" },
  { id: "contact", path: "/contact", label: "Contact", title: "Contact", blurb: "Research, internships and collaboration" },
];

/** Pictures drawn in Cover.tsx. */
export type CoverName = "call" | "atom" | "face" | "pill" | "shield" | "road" | "voice" | "outlier" | "hexes" | "windows" | "chip";

export interface Photo {
  src: string;
  alt: string;
}

export const topics = ["Vision", "Speech", "IoT", "Quantum", "Health"] as const;

export interface Paper {
  title: string;
  full: string;
  topic: (typeof topics)[number];
  summary: string;
  /** Main findings, one short line each. */
  findings: string[];
  authors?: string[];
  /** Picture beside the paper. */
  cover: CoverName;
  /** Main results as figures. */
  figures?: { value: string; label: string }[];
  venue: string;
  doi?: string;
  bibtex?: string;
  /** Slug of the matching case study. */
  project?: string;
}

/** A paper with a `doi` is published; without one it is under review. */
export const papers: Paper[] = [
  {
    title: "SecureSamvaad",
    full: "A Multimodal Fusion Approach for Real-Time Telecom Fraud Detection",
    topic: "Speech",
    summary: "Spots fraud calls while they are still happening by reading how a call sounds and what is said, without depending on a large online model.",
    findings: ["Fastest of the models tested", "New English dataset with added noise"],
    authors: ["Prem Raichura", "Charmi Padh", "Himani Trivedi"],
    cover: "call",
    figures: [{ value: "96.09%", label: "accuracy" }, { value: "0.0213 s", label: "per inference" }],
    venue: "IEEE CICON, 2026",
    doi: "10.1109/CICON71191.2026.11822839",
    project: "securesamvaad",
    bibtex: `@inproceedings{Raichura_2026,
  title     = {SecureSamvaad: A Multimodal Fusion Approach For Real-Time Telecom Fraud Detection},
  author    = {Raichura, Prem and Padh, Charmi and Trivedi, Himani},
  booktitle = {2026 International Conference on Converging Intelligence (CICON)},
  publisher = {IEEE},
  year      = {2026},
  month     = oct,
  pages     = {1--6},
  doi       = {10.1109/CICON71191.2026.11822839}
}`,
  },
  {
    title: "SecurePark",
    full: "Real Time Edge AI and IoT Based Vehicle Parking Ecosystem",
    topic: "IoT",
    summary: "One upright magnetometer watches two parking slots at once, which cuts the hardware a smart car park needs.",
    findings: ["Built with one MMC5983A sensor and an ESP32", "Decision-tree rules classify each slot in the cloud"],
    authors: ["Parva Kumar", "Charmi Padh", "Prem Raichura", "Dhairya Darji", "Hetarth Bhatt", "Kunj Darji", "Himani Trivedi"],
    cover: "chip",
    figures: [{ value: "≈ 80%", label: "accuracy, nine test cases" }, { value: "2", label: "slots per sensor" }],
    venue: "IEEE CICON, 2026",
    doi: "10.1109/CICON71191.2026.11823076",
    project: "securepark",
    bibtex: `@inproceedings{Kumar_2026,
  title     = {SecurePark: Real Time Edge AI and IOT Based Vehicle Parking Ecosystem},
  author    = {Kumar, Parva and Padh, Charmi and Raichura, Prem and Darji, Dhairya and Bhatt, Hetarth and Darji, Kunj and Trivedi, Himani},
  booktitle = {2026 International Conference on Converging Intelligence (CICON)},
  publisher = {IEEE},
  year      = {2026},
  month     = oct,
  pages     = {1--6},
  doi       = {10.1109/CICON71191.2026.11823076}
}`,
  },
  {
    title: "TrafficEye",
    full: "Intelligent Traffic Optimization Using Deep Learning Approach",
    topic: "Vision",
    summary: "Compares four YOLO models on Indian road footage to find the one best suited to adaptive traffic signals.",
    findings: ["All models tested on the same data", "Trained on IITM-HeTra, recorded on Indian roads"],
    authors: ["Zalak Vachhani", "Rohan Thakar", "Charmi Padh", "Prem Raichura", "Himani Trivedi"],
    cover: "road",
    figures: [{ value: "71%", label: "accuracy, YOLOv5s" }, { value: "4", label: "YOLO models compared" }],
    venue: "IEEE AIMV, 2025",
    doi: "10.1109/AIMV66517.2025.11203522",
    project: "trafficeye",
    bibtex: `@inproceedings{Vachhani_2025,
  title     = {TrafficEye: Intelligent Traffic Optimization Using Deep Learning Approach},
  author    = {Vachhani, Zalak and Thakar, Rohan and Padh, Charmi and Raichura, Prem and Trivedi, Himani},
  booktitle = {2025 International Conference on Artificial Intelligence and Machine Vision (AIMV)},
  publisher = {IEEE},
  year      = {2025},
  month     = aug,
  pages     = {1--6},
  doi       = {10.1109/AIMV66517.2025.11203522}
}`,
  },
  {
    title: "Quantum Simulation Tools",
    full: "A Comprehensive Survey",
    topic: "Quantum",
    summary: "A book chapter that compares platforms such as Qiskit, Cirq and Azure Quantum.",
    findings: ["Compares architecture, performance and limits", "Chapter in Quantum Computing, Sensing and Communications for IoT", "Pages 265 to 307"],
    authors: ["Zenisha Devani", "Zeel Kanudawala", "Rohan Thakar", "Charmi Padh", "Himani Trivedi"],
    cover: "atom",
    venue: "Springer, 2026",
    doi: "10.1007/978-981-95-6276-3_7",
    bibtex: `@inbook{Devani_2026,
  title     = {Quantum Simulation Tools: A Comprehensive Survey},
  author    = {Devani, Zenisha and Kanudawala, Zeel and Thakar, Rohan and Padh, Charmi and Trivedi, Himani},
  booktitle = {Quantum Computing, Sensing and Communications for IoT},
  publisher = {Springer Nature Singapore},
  year      = {2026},
  pages     = {265--307},
  doi       = {10.1007/978-981-95-6276-3_7}
}`,
  },
  {
    title: "Deepfake Detection",
    full: "From Theory to Practice: A Survey and Case-Based Analysis of Face-Swapping Deepfake Detection Models",
    topic: "Vision",
    summary: "Where face-swap detectors work, and where they break down in practice.",
    findings: ["Surveys current face-swap detectors", "Tests them case by case", "Maps the gap between paper scores and real use"],
    cover: "face",
    venue: "Under review",
  },
  {
    title: "PharmaADR-AI",
    full: "A Pharmacovigilance-Driven Explainable Ensemble Framework for Opioid Adverse Drug Reaction Prediction",
    topic: "Health",
    summary: "Predicts adverse reactions to opioids from drug-safety reports and explains every prediction.",
    findings: ["Ensemble of machine learning models", "Built on pharmacovigilance data", "Each prediction comes with its reasons"],
    cover: "pill",
    venue: "Under review",
  },
];

export interface Metric {
  value: number;
  /** Digits after the point. */
  digits?: number;
  prefix?: string;
  suffix?: string;
  label: string;
}

export interface Project {
  slug: string;
  title: string;
  kind: string;
  summary: string;
  cover: CoverName;
  problem: string;
  /** The method, in order. */
  approach: { step: string; detail: string }[];
  dataset?: { name: string; detail: string; split?: [string, number][] };
  metrics: Metric[];
  /** Bars, in percent. The first row is highlighted. */
  chart?: { title: string; rows: [string, number][] };
  /** Where the numbers come from. */
  source?: string;
  tech: string[];
  links: { label: string; href: string }[];
  photo?: Photo;
  /** Shows the small in-browser demo. */
  demo?: boolean;
}

const GH = "https://github.com/CharmiPadh03";

/**
 * Only add numbers that are published or measured. Leave `dataset`, `metrics` or `chart` out
 * (or empty) when there are none yet: the page hides that part.
 */
export const projects: Project[] = [
  {
    slug: "securesamvaad",
    title: "SecureSamvaad",
    kind: "Speech and text",
    summary: "Catches phone fraud during the call by listening to the voice and reading the words together.",
    cover: "call",
    problem: "Phone scams are hard to stop because they have to be caught mid-call. Existing systems often need the internet to run a large model, which raises privacy concerns, and language models alone miss the acoustic clues in a caller’s voice.",
    approach: [
      { step: "Collect", detail: "Take a subset of TeleAntiFraud-28k and translate it from Mandarin to English." },
      { step: "Roughen", detail: "Build a new dataset by adding white Gaussian noise, so the audio is less clean than a studio recording." },
      { step: "Encode", detail: "One encoder learns acoustic patterns, a second learns language patterns." },
      { step: "Fuse", detail: "The Dual-Encoder Fusion model joins both views into a single decision." },
      { step: "Compare", detail: "Test it against other models, including a CNN-BiLSTM." },
    ],
    dataset: { name: "TeleAntiFraud-28k subset and a new noisy dataset", detail: "Real and fraudulent call audio, translated to English. The team’s own version adds noise by hand." },
    metrics: [
      { value: 96.09, digits: 2, suffix: "%", label: "Accuracy, Dual-Encoder Fusion" },
      { value: 0.0213, digits: 4, suffix: " s", label: "Inference time" },
    ],
    source: "Results on the proposed dataset, from the IEEE CICON 2026 paper.",
    tech: ["Dual-Encoder Fusion", "CNN-BiLSTM", "Audio features", "Text features"],
    links: [{ label: "Read paper", href: "https://doi.org/10.1109/CICON71191.2026.11822839" }],
  },
  {
    slug: "trafficeye",
    title: "TrafficEye",
    kind: "Computer vision",
    summary: "Detects vehicles on Indian roads in real time and estimates how congested each road is.",
    cover: "road",
    problem: "Fixed traffic signals cannot react to the road. An adaptive signal needs a detector that copes with mixed Indian traffic, where autos, bikes, cars and buses share one lane.",
    approach: [
      { step: "Data", detail: "Use IITM-HeTra, recorded on Indian roads." },
      { step: "Train", detail: "Train Scaled-YOLOv4, YOLOv5s, YOLOv7 and YOLOv8 on the same data." },
      { step: "Compare", detail: "Weigh accuracy against inference time." },
      { step: "Estimate", detail: "Turn vehicle counts into a density level for each road." },
      { step: "Ship", detail: "Serve the best model with FastAPI behind a React dashboard." },
    ],
    dataset: { name: "IITM-HeTra", detail: "Mixed Indian traffic from IIT Madras, with many vehicle types sharing the road." },
    metrics: [
      { value: 71, suffix: "%", label: "Accuracy, YOLOv5s" },
      { value: 4, label: "YOLO models compared" },
    ],
    chart: { title: "Accuracy on IITM-HeTra", rows: [["YOLOv5s", 71], ["YOLOv8", 68], ["Scaled-YOLOv4", 67], ["YOLOv7", 67]] },
    source: "Results from the IEEE AIMV 2025 paper.",
    tech: ["YOLOv5", "FastAPI", "React"],
    links: [
      { label: "Read paper", href: "https://doi.org/10.1109/AIMV66517.2025.11203522" },
      { label: "View code", href: `${GH}/TrafficEye` },
    ],
    photo: { src: "/achievements/aimv2025/conference3.jpg", alt: "Charmi receiving the TrafficEye presentation certificate at AIMV 2025" },
  },
  {
    slug: "prompt-injection-guard",
    title: "Prompt-Injection Guard",
    kind: "AI safety",
    summary: "A trained guard model checks every prompt and blocks injection attempts before they reach the LLM.",
    cover: "shield",
    problem: "A chatbot can be talked into ignoring its own rules. The guard sits in front of the language model as a wall, so a prompt it rejects never reaches the model at all.",
    approach: [
      { step: "Clean", detail: "Normalise the text, drop duplicates and keep upper case, since attacks often shout." },
      { step: "Baseline", detail: "TF-IDF on words and characters with logistic regression, to catch spaced-out tricks." },
      { step: "Fine-tune", detail: "Train DistilBERT for three epochs to catch reworded and new attacks." },
      { step: "Set the bar", detail: "Tune the threshold on validation data for at least 97% injection recall." },
      { step: "Fail closed", detail: "If the guard is ever down, everything is blocked. Safe prompts go on to Llama." },
    ],
    dataset: {
      name: "174,220 labelled prompts",
      detail: "About 60% safe and 40% injection.",
      split: [["Train", 121948], ["Validation", 26134], ["Test", 26138]],
    },
    metrics: [
      { value: 98.32, digits: 2, suffix: "%", label: "Accuracy, hybrid version with rule filters" },
      { value: 97, prefix: "≥ ", suffix: "%", label: "Injection recall targeted when tuning" },
    ],
    source: "Accuracy as reported on my resume. Dataset and recall target from the project’s model notes.",
    tech: ["DistilBERT", "Hugging Face", "scikit-learn", "FastAPI", "Node.js", "React", "Three.js"],
    links: [{ label: "View code", href: `${GH}/Prompt-Injection-Prevention-Application` }],
    demo: true,
  },
  {
    slug: "securepark",
    title: "SecurePark",
    kind: "Edge AI and IoT",
    summary: "Finds free parking slots with a single magnetic sensor between two cars.",
    cover: "chip",
    problem: "Smart parking usually needs a camera or a sensor for every slot, plus the computing power to match. That makes it expensive and hard to move to a new car park.",
    approach: [
      { step: "Sense", detail: "Stand an MMC5983A three-axis magnetometer upright between two slots." },
      { step: "Read", detail: "An ESP32 streams how each parked car bends the magnetic field." },
      { step: "Derive", detail: "Turn raw readings into features measured against an empty baseline." },
      { step: "Classify", detail: "A decision-tree approach on the cloud server labels each slot free or taken." },
    ],
    dataset: { name: "Nine field test cases", detail: "Different car placements around one sensor standing between two vehicles." },
    metrics: [
      { value: 80, prefix: "≈ ", suffix: "%", label: "Accuracy across all test cases" },
      { value: 2, label: "Slots covered by one sensor" },
      { value: 69017, prefix: "₹", label: "Research grant from KSV" },
    ],
    source: "Results from the IEEE CICON 2026 paper.",
    tech: ["ESP32", "MMC5983A magnetometer", "Decision tree", "Cloud server"],
    links: [{ label: "Read paper", href: "https://doi.org/10.1109/CICON71191.2026.11823076" }],
    photo: { src: "/achievements/securepark/securepark4.jpg", alt: "The SecurePark team with their research grant letter" },
  },
  {
    slug: "entropy",
    title: "Entropy",
    kind: "Fraud detection",
    summary: "A multi-step pipeline that flags fraudulent transactions in real time.",
    cover: "outlier",
    problem: "A single transaction can look normal while the pattern around it does not. Entropy, built for the InnovAItion hackathon, looks at both.",
    approach: [
      { step: "Score", detail: "XGBoost judges each transaction on its own features." },
      { step: "Remember", detail: "An LSTM reads the sequence of transactions for unusual behaviour." },
      { step: "Decide", detail: "The steps run as one pipeline, so a payment can be flagged in real time." },
    ],
    metrics: [{ value: 185, label: "Teams at InnovAItion, where Entropy was fourth runner-up" }],
    tech: ["XGBoost", "LSTM"],
    links: [],
  },
  {
    slug: "voicescript-studio",
    title: "VoiceScript Studio",
    kind: "Speech tools",
    summary: "Turns audio and video from YouTube, Drive or a file into structured transcripts and translations.",
    cover: "voice",
    problem: "Recordings live everywhere, and most transcription tools accept only one kind. VoiceScript works out where a link comes from and handles the rest.",
    approach: [
      { step: "Detect", detail: "Recognise whether the source is YouTube, Drive or a direct file." },
      { step: "Extract", detail: "Pull out the audio track." },
      { step: "Transcribe", detail: "Produce a structured transcript and a translation." },
      { step: "Export", detail: "Download the result from a responsive web app." },
    ],
    metrics: [],
    tech: ["FastAPI", "React"],
    links: [{ label: "Open live app", href: "https://voicescript-studio.vercel.app" }],
  },
  {
    slug: "parkvue",
    title: "ParkVue",
    kind: "Geospatial AI",
    summary: "Parking analysis on a hexagonal map grid, with predictions that explain themselves.",
    cover: "hexes",
    problem: "Parking data is scattered points on a map. Grouping it into equal hexagons makes areas fair to compare, and explainable predictions show why an area is busy.",
    approach: [
      { step: "Grid", detail: "Assign every record to a hexagon with Uber H3." },
      { step: "Predict", detail: "Model parking for each cell." },
      { step: "Explain", detail: "Show which factors drove each prediction." },
    ],
    metrics: [],
    tech: ["Python", "Uber H3", "Explainable AI"],
    links: [],
  },
  {
    slug: "portos",
    title: "PortOS",
    kind: "Web platform",
    summary: "A portfolio platform with its own admin dashboard, API keys and analytics.",
    cover: "windows",
    problem: "Updating a portfolio should not need a code change. PortOS keeps the content behind an API with an admin dashboard on top.",
    approach: [
      { step: "Store", detail: "Prisma manages the data, Cloudinary holds the images." },
      { step: "Protect", detail: "JWT sign-in for admins, API keys for the sites that read from it." },
      { step: "Queue", detail: "Redis and BullMQ run slow jobs in the background." },
      { step: "Measure", detail: "Built-in analytics, all packed with Docker." },
    ],
    metrics: [],
    tech: ["Node.js", "React", "Prisma", "Redis", "BullMQ", "Docker"],
    links: [
      { label: "View code", href: `${GH}/Portfolio.admin` },
      { label: "Open live app", href: "https://portfolio-admin-pcrz.vercel.app" },
    ],
  },
];

export interface Job {
  period: string;
  org: string;
  role: string;
  detail: string[];
  tags: string[];
  photo?: Photo;
}

export const experience: Job[] = [
  {
    period: "Dec 2025 to May 2026",
    org: "Institute for Plasma Research",
    role: "AI/ML project intern",
    detail: [
      "Built offline reinforcement learning algorithms that learn from data already collected, without live trial and error.",
      "Improved training stability when data is scarce.",
    ],
    tags: ["Offline reinforcement learning", "Policy learning", "Model pipelines"],
  },
  {
    period: "May to June 2025",
    org: "Reliance Industries",
    role: "AI/ML intern",
    detail: [
      "Predicted the remaining life of gasifier refractory bricks from IP21 plant data and LIMS lab data.",
      "Used CNN-LSTM models with feature and time attention to follow how the bricks wear.",
    ],
    tags: ["CNN-LSTM", "Attention", "Remaining useful life", "Time series"],
    photo: { src: "/achievements/reliance/internship.jpg", alt: "Charmi receiving the internship certificate at Reliance Industries" },
  },
  {
    period: "2025 to present",
    org: "Students Research Lab, KSV",
    role: "Student researcher",
    detail: ["Interdisciplinary AI and machine learning research with faculty and fellow students.", "Work from this period includes TrafficEye, SecurePark and SecureSamvaad."],
    tags: ["Computer vision", "Speech", "Edge AI", "Paper writing"],
    photo: { src: "/achievements/securepark/securepark3.jpg", alt: "The SecurePark team with their faculty guide" },
  },
  {
    period: "Aug 2024 to Jan 2025",
    org: "IEEE LDRP-ITR Student Branch",
    role: "Digital and design committee, student volunteer",
    detail: [
      "Designed digital and print material for student branch events.",
      "Helped run a short training programme on mathematics-driven machine learning in December 2024.",
    ],
    tags: ["Canva", "Illustrator", "Figma", "Event support"],
  },
];

export const education = {
  period: "2023 to 2027",
  org: "LDRP Institute of Technology and Research, KSV",
  role: "B.E. in Computer Engineering",
  detail: "Gandhinagar, Gujarat. CPI 8.35 up to semester 5.",
};

export interface Award {
  title: string;
  detail: string;
  photos?: Photo[];
}

const A = "/achievements";

export const awards: Award[] = [
  {
    title: "₹69,017 research grant",
    detail: "From KSV’s student research project cell, for SecurePark.",
    photos: [
      { src: `${A}/securepark/securepark.jpg`, alt: "The SecurePark team receiving the grant letter at KSV" },
      { src: `${A}/securepark/securepark3.jpg`, alt: "The SecurePark team with their faculty guide" },
      { src: `${A}/securepark/letter.jpg`, alt: "SecurePark grant letter" },
    ],
  },
  {
    title: "Paper presented at AIMV 2025",
    detail: "Presented TrafficEye at the 2nd IEEE AIMV conference, supported by a ₹2,500 grant.",
    photos: [
      { src: `${A}/aimv2025/aimvcertificate.jpg`, alt: "AIMV 2025 presentation certificate" },
      { src: `${A}/aimv2025/conference3.jpg`, alt: "Charmi receiving the presentation certificate at AIMV 2025" },
      { src: `${A}/conferencegrant/conferencegrant.jpg`, alt: "Announcement of the conference grant" },
    ],
  },
  {
    title: "NPTEL Elite certificate",
    detail: "Introduction to Algorithms and Analysis, IIT Kharagpur, 2025.",
    photos: [{ src: `${A}/nptel/nptelcertificate.jpg`, alt: "NPTEL Elite certificate" }],
  },
  {
    title: "Reliance internship",
    detail: "Project on predicting gasifier refractory lifespan, June 2025.",
    photos: [
      { src: `${A}/reliance/internship.jpg`, alt: "Charmi receiving the internship certificate at Reliance Industries" },
      { src: `${A}/reliance/certificate.jpg`, alt: "Reliance Industries internship certificate" },
    ],
  },
  {
    title: "Bharatiya Antariksh Hackathon 2024",
    detail: "Certificate of participation. Presented by ISRO with Hack2skill.",
    photos: [{ src: `${A}/isro/certificate_isro.jpg`, alt: "Bharatiya Antariksh Hackathon 2024 certificate of participation" }],
  },
  {
    title: "Fourth runner-up among 185 teams",
    detail: "InnovAItion hackathon, Dhirubhai Ambani University, for the fraud detection system Entropy.",
  },
  {
    title: "Finalist, ANRF AISE Hack 2026",
    detail: "Organised by IBM and IIIT Hyderabad. Fine-tuned the Prithvi-100M model.",
  },
  {
    title: "Finalist, Tic-Tech-Toe 2024",
    detail: "Dhirubhai Ambani University, for the classroom app EduMate.",
  },
];

export const tools = [
  { group: "Machine learning", items: ["PyTorch", "TensorFlow", "Keras", "scikit-learn", "OpenCV", "YOLO", "XGBoost", "Pandas", "NumPy"] },
  { group: "Languages", items: ["Python", "C++", "C", "Java", "TypeScript", "JavaScript", "SQL"] },
  { group: "Web", items: ["FastAPI", "Flask", "Django", "Node.js", "React", "Tailwind CSS"] },
  { group: "Data and workflow", items: ["PostgreSQL", "MySQL", "Power BI", "Git", "GitHub"] },
];
