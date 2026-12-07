/**
 * Vocabulary used by the matching engine. Deliberately small and readable: every
 * match the engine reports can be traced to one of these lists and to the exact
 * words it found on each side.
 *
 * - `userTerms`: words in a user's skills / project tech / experience that show
 *   ability in an area.
 * - `companyTerms`: words in a company's description, tags or sourced claims that
 *   show the company works in that area. Only explicit wording counts.
 */

export type TechArea = { id: string; label: string; userTerms: readonly string[]; companyTerms: readonly string[] };

export const TECH_AREAS: readonly TechArea[] = [
  {
    id: "ai_ml",
    label: "AI and machine learning",
    userTerms: [
      "machine learning", "ml", "deep learning", "artificial intelligence", "ai", "pytorch", "tensorflow", "keras",
      "scikit learn", "sklearn", "nlp", "natural language processing", "llm", "large language models", "computer vision",
      "transformers", "hugging face", "langchain", "generative ai", "data science", "reinforcement learning",
      "speech recognition", "rag", "fine tuning",
    ],
    companyTerms: [
      "ai", "artificial intelligence", "machine learning", "llm", "large language model", "language model", "nlp",
      "multimodal", "conversational ai", "voice ai", "gpu", "deep learning", "computer vision",
    ],
  },
  {
    id: "backend",
    label: "backend systems and APIs",
    userTerms: [
      "backend", "back end", "node.js", "nodejs", "express", "django", "flask", "fastapi", "spring", "spring boot", "java",
      "golang", "go", "rust", "ruby on rails", "php", "laravel", ".net", "c#", "postgresql", "postgres", "mysql", "mongodb",
      "redis", "kafka", "rabbitmq", "microservices", "rest api", "graphql", "grpc", "system design", "distributed systems",
    ],
    companyTerms: ["api", "payments infrastructure", "payment orchestration", "infrastructure", "orchestration"],
  },
  {
    id: "cloud_devops",
    label: "cloud and DevOps",
    userTerms: [
      "aws", "gcp", "google cloud", "azure", "docker", "kubernetes", "k8s", "terraform", "ci cd", "jenkins",
      "github actions", "devops", "linux", "ansible", "helm", "sre", "cloud computing",
    ],
    companyTerms: ["cloud", "gpu compute", "ai workloads", "devops", "kubernetes"],
  },
  {
    id: "web",
    label: "web products",
    userTerms: [
      "react", "react.js", "next.js", "nextjs", "vue", "vue.js", "angular", "svelte", "javascript", "typescript", "html",
      "css", "tailwind", "frontend", "front end", "web development", "full stack", "redux",
    ],
    companyTerms: [
      "website", "web", "online store", "storefront", "dashboard", "online marketplace", "online platform", "e commerce",
      "browser", "online",
    ],
  },
  {
    id: "mobile",
    label: "mobile apps",
    userTerms: ["android", "kotlin", "swift", "swiftui", "ios", "flutter", "react native", "dart", "jetpack compose", "mobile development"],
    companyTerms: ["app", "mobile", "android", "ios"],
  },
  {
    id: "data",
    label: "data and analytics",
    userTerms: [
      "data analysis", "data analytics", "analytics", "pandas", "numpy", "spark", "pyspark", "hadoop", "etl",
      "data engineering", "airflow", "dbt", "tableau", "power bi", "statistics", "sql", "bigquery", "snowflake",
      "data visualization",
    ],
    companyTerms: ["analytics", "data driven", "data", "insights"],
  },
  {
    id: "devtools",
    label: "developer tooling",
    userTerms: ["git", "cli", "sdk", "open source", "developer tools", "compilers", "build tools", "api design", "postman"],
    companyTerms: ["developer", "developer friendly", "developer platform", "api platform", "sdk", "apis"],
  },
  {
    id: "testing",
    label: "software testing and QA",
    userTerms: ["selenium", "cypress", "playwright", "jest", "pytest", "testing", "test automation", "qa", "quality assurance", "unit testing"],
    companyTerms: ["testing", "qa", "test"],
  },
  {
    id: "imaging",
    label: "imaging and computer vision",
    userTerms: ["computer vision", "opencv", "image processing", "remote sensing", "gis", "satellite imagery", "medical imaging", "hyperspectral"],
    companyTerms: ["imaging", "hyperspectral", "earth observation", "computer vision"],
  },
  {
    id: "embedded",
    label: "hardware and embedded systems",
    userTerms: [
      "embedded", "embedded systems", "embedded c", "arduino", "raspberry pi", "iot", "firmware", "microcontrollers", "pcb",
      "pcb design", "vlsi", "verilog", "fpga", "rtos", "sensors", "electronics", "circuit design",
    ],
    companyTerms: ["hardware", "sensors", "iot", "devices", "electronics"],
  },
  {
    id: "mechanical",
    label: "mechanical design and manufacturing",
    userTerms: [
      "solidworks", "autocad", "catia", "cad", "ansys", "fea", "cfd", "mechanical engineering", "manufacturing",
      "3d printing", "additive manufacturing", "thermodynamics", "fluid mechanics", "creo", "fusion 360",
    ],
    companyTerms: ["manufacturing", "manufacturer", "3d printed", "engines"],
  },
  {
    id: "ev_power",
    label: "electric vehicles and power systems",
    userTerms: [
      "battery", "battery management", "bms", "power electronics", "electric vehicles", "ev", "motor control", "charging",
      "lithium ion",
    ],
    companyTerms: ["electric", "ev", "battery", "charging", "electric vehicle", "scooters", "two wheeler"],
  },
  {
    id: "aerospace",
    label: "aerospace and space systems",
    userTerms: [
      "aerospace", "aerospace engineering", "propulsion", "rocketry", "rocket", "avionics", "orbital mechanics",
      "satellite", "spacecraft", "gnc", "astrodynamics", "cubesat",
    ],
    companyTerms: ["aerospace", "launch vehicles", "launch", "rockets", "satellites", "space", "orbit", "propulsion", "engines"],
  },
];

/** Words that show a connection to an industry (company side and the user's experience/projects). */
export const INDUSTRY_TERMS: Record<string, readonly string[]> = {
  Fintech: [
    "fintech", "payments", "payment", "banking", "bank", "lending", "loans", "credit", "upi", "finance", "financial",
    "trading", "stock market", "investing", "investment", "mutual funds", "insurance", "reconciliation", "accounting",
    "wallet",
  ],
  // Not bare "learning": it would match "machine learning" / "deep learning".
  Edtech: [
    "edtech", "education", "online learning", "e learning", "learning platform", "learners", "teaching", "tutoring",
    "students", "courses", "exam preparation", "lms", "upskilling",
  ],
  Healthtech: [
    "healthtech", "health", "healthcare", "medical", "hospital", "clinic", "doctors", "patients", "pharmacy",
    "diagnostics", "radiology", "telemedicine",
  ],
  Agritech: ["agritech", "agriculture", "farmers", "farm", "farming", "crops", "crop", "mandi", "agri"],
  "Developer Tools": ["developer tools", "devtools", "developer experience", "apis", "sdk", "open source", "cli", "ci cd"],
  "Artificial Intelligence": ["artificial intelligence", "machine learning", "llm", "nlp", "deep learning", "generative ai"],
  "B2B SaaS": ["saas", "b2b", "enterprise software", "crm", "erp"],
  Consumer: ["consumer", "food delivery", "e commerce", "marketplace", "ride hailing", "quick commerce"],
  "Retail Tech": ["retail", "kirana", "merchants", "e commerce", "online store", "inventory", "point of sale"],
  // Not bare "delivery": it would match "continuous delivery".
  Logistics: [
    "logistics", "supply chain", "shipping", "parcel delivery", "last mile delivery", "freight", "fleet", "warehouse",
    "last mile", "fulfilment", "fulfillment",
  ],
  "Climate & EV": ["climate", "electric vehicles", "ev", "renewable", "solar", "battery", "sustainability", "clean energy", "emissions"],
  Spacetech: ["spacetech", "space", "aerospace", "satellite", "rocket", "launch vehicle", "orbit"],
  "Media & Content": ["media", "content", "audio", "podcast", "video", "social media", "publishing", "creator", "entertainment", "streaming"],
};

/**
 * Industries close enough that a preference for one is a weak signal for the other.
 * A heuristic, shown to the user as "adjacent to", never as a direct match.
 */
export const ADJACENT_INDUSTRIES: Record<string, readonly string[]> = {
  Fintech: ["B2B SaaS", "Retail Tech"],
  Edtech: ["Media & Content"],
  Healthtech: ["Artificial Intelligence"],
  Agritech: ["Logistics", "Retail Tech"],
  "Developer Tools": ["B2B SaaS", "Artificial Intelligence"],
  "Artificial Intelligence": ["Developer Tools", "B2B SaaS", "Healthtech"],
  "B2B SaaS": ["Developer Tools", "Fintech"],
  Consumer: ["Retail Tech", "Media & Content", "Logistics"],
  "Retail Tech": ["Consumer", "Logistics", "Fintech"],
  Logistics: ["Retail Tech", "Consumer", "Climate & EV"],
  "Climate & EV": ["Logistics", "Spacetech"],
  Spacetech: ["Climate & EV"],
  "Media & Content": ["Consumer", "Edtech"],
};

/** Interest phrasings that should be treated as the same topic. */
export const INTEREST_SYNONYMS: Record<string, readonly string[]> = {
  "indic languages": ["indian languages", "indic"],
  "indian languages": ["indic languages", "indic"],
  "open source": ["open source"],
  ev: ["electric vehicles", "electric"],
  "electric vehicles": ["ev", "electric"],
  "climate tech": ["climate", "electric vehicles"],
  "space tech": ["spacetech", "space"],
  spacetech: ["space"],
  devtools: ["developer tools", "developer"],
  "developer tools": ["developer"],
  ml: ["machine learning"],
  "gen ai": ["generative ai"],
  "generative ai": ["llm", "large language model"],
  llms: ["large language model"],
  "e commerce": ["e commerce", "marketplace"],
  healthcare: ["health"],
};

/** City spellings → the canonical names used in the catalog. */
export const CITY_ALIASES: Record<string, string> = {
  bangalore: "Bengaluru",
  bengaluru: "Bengaluru",
  bombay: "Mumbai",
  mumbai: "Mumbai",
  delhi: "Delhi NCR",
  "new delhi": "Delhi NCR",
  "delhi ncr": "Delhi NCR",
  ncr: "Delhi NCR",
  gurgaon: "Delhi NCR",
  gurugram: "Delhi NCR",
  noida: "Delhi NCR",
  hyderabad: "Hyderabad",
  pune: "Pune",
  chennai: "Chennai",
  madras: "Chennai",
  kolkata: "Kolkata",
  calcutta: "Kolkata",
  ahmedabad: "Ahmedabad",
};

/** Abbreviations of Indian institutions, expanded both ways when comparing education. */
export const INSTITUTION_ABBREVIATIONS: readonly [string, string][] = [
  ["iit", "indian institute of technology"],
  ["iiit", "international institute of information technology"],
  ["nit", "national institute of technology"],
  ["iim", "indian institute of management"],
  ["iisc", "indian institute of science"],
  ["bits", "birla institute of technology and science"],
];
