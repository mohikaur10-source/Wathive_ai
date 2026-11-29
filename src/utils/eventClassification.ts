import { EventCategory, OrganizerType, UWFaculty } from '../types';

export interface ClassifiableEventInput {
  title: string;
  description?: string;
  organizer?: string;
  rawCategory?: string;
  explicitCategory?: EventCategory;
  facultyAffiliation?: string;
  isResearchStudy?: boolean;
}

interface WeightedPattern {
  pattern: RegExp;
  weight: number;
}

const VALID_WATHIVE_CATEGORIES = new Set<EventCategory>([
  'Arts and culture',
  'Technology',
  'Career and networking',
  'Sports and recreation',
  'Social events',
  'Volunteering',
  'Academic workshops',
  'Research participation'
]);

const VALID_UW_FACULTIES = new Set<UWFaculty>([
  'Engineering',
  'Mathematics',
  'Science',
  'Arts',
  'Environment',
  'Health'
]);

// Acronym helper: matches uppercase tech acronyms as standalone tokens (never inside words like "entertainment")
const TECH_ACRONYMS_CASE_SENSITIVE =
  /(?:^|[\s(/\-–—"'`])(?:AI|ML|A\.I\.|M\.L\.|LLM|LLMs|NLP|VR|AR|XR|IoT|UI\/UX|UX\/UI|API|APIs|SDK|SaaS|AWS|GCP|SQL|NoSQL|CTF|PCB|CAD|WiCS|CS|CSC|GDSC|IEEE|SWE)(?=[\s),.;:!?/\-–—"'`]|$)/;

const CATEGORY_RULES: Record<EventCategory, WeightedPattern[]> = {
  Technology: [
    {
      pattern:
        /\b(?:tech|technology|technologies|tech[-\s]?talk|tech\+|tech\s+plus|fintech|edtech|biotech|medtech|cleantech|agritech|deep[-\s]?tech)\b/i,
      weight: 2
    },
    {
      pattern:
        /\b(?:hackathon|hackathons|hack\s+the\s+north|codeathon|datathon|ideathon|capture\s+the\s+flag)\b/i,
      weight: 3
    },
    {
      pattern:
        /\b(?:software|hardware|programming|coding|coder|coders|developer|developers|devops|full[-\s]?stack|front[-\s]?end|back[-\s]?end|open[-\s]?source|github|git\b)\b/i,
      weight: 2
    },
    {
      pattern:
        /\b(?:artificial\s+intelligence|machine\s+learning|deep\s+learning|neural\s+networks?|large\s+language\s+models?|gen[-\s]?ai|genai|computer\s+vision|data\s+science|data\s+analytics|big\s+data|quantum\s+computing)\b/i,
      weight: 3
    },
    {
      pattern:
        /\b(?:cybersecurity|infosec|blockchain|web3|robotics|robot|robots|drone|drones|microcontroller|arduino|raspberry\s+pi|embedded\s+systems?|3d\s+print(?:ing|er)|cloud\s+computing|web\s+dev(?:elopment)?|app\s+dev(?:elopment)?|mobile\s+dev(?:elopment)?)\b/i,
      weight: 2
    },
    {
      pattern:
        /\b(?:python|javascript|typescript|reactjs|react\.js|node\.?js|next\.?js|golang|pytorch|tensorflow|kubernetes|docker|linux|figma|computer\s+science|software\s+engineering|computer\s+engineering|mechatronics|wat\.?ai|uw\s+blueprint|waterloo\s+blockchain|cs\s+club|google\s+developer)\b/i,
      weight: 2
    },
    {
      pattern: /(?:^|[\s(/\-–—"'`])C\+\+(?=[\s),.;:!?/\-–—"'`]|$)/i,
      weight: 2
    },
    {
      pattern: TECH_ACRONYMS_CASE_SENSITIVE,
      weight: 2
    }
  ],

  'Career and networking': [
    {
      pattern:
        /\b(?:career|careers|networking|co-?op|internship|internships|employer|employers|recruiter|recruiters|recruiting|recruitment|resume|resumes|job\s+fair|career\s+fair|pathway\s+night|industry\s+(?:night|panel|mixer)|info\s+session|professional\s+(?:development|opportunity|networking|panel))\b/i,
      weight: 2
    },
    {
      pattern:
        /\b(?:mentorship|mentor|mentors|alumni|entrepreneur(?:ship|ial)?|startup|startups|pitch\s+(?:competition|night)|dragon['’]s\s+den|shark\s+tank|case\s+competition|consulting|accounting\s+conference)\b/i,
      weight: 2
    },
    {
      pattern:
        /\b(?:wusa\s+elections?|elections?|nomination|nominations|advocacy|leadership\s+(?:skills|experience|conference|summit)|student\s+government|run\s+for\s+wusa)\b/i,
      weight: 2
    },
    {
      pattern: /\b(?:interview|interviews|coffee\s+chat|coffee\s+chats|funding|linkedin|portfolio\s+review)\b/i,
      weight: 1
    }
  ],

  'Arts and culture': [
    {
      pattern:
        /\b(?:arts?\s+(?:and|&)\s+culture|cultural\s+(?:night|festival|celebration|showcase|event)|celebrat(?:e|ing)\s+[\w\s'-]{1,24}\s+culture|traditional\s+[\w\s'-]{1,20}\s+music|live\s+[\w\s'-]{1,20}\s+music|hafez\s+khani|yalda\s+night|diwali|nowruz|lunar\s+new\s+year|holi\b|bhangra|bollywood|punjabi\s+culture)\b/i,
      weight: 3
    },
    {
      pattern:
        /\b(?:craft|crafts|crafting|decoden|pottery|ceramics|painting|watercolou?r|sketch(?:ing)?|drawing|origami|crochet|knitting|embroidery|collage|sculpture|printmaking|calligraphy|art\s+(?:gallery|exhibition|show|night|workshop)|museum|theatre|theater|improv|comedy\s+show|concert|concerts|choir|orchestra|symphony|open\s+mic|film\s+(?:screening|festival)|movie\s+(?:night|screening)|poetry|spoken\s+word|photography|fashion\s+show)\b/i,
      weight: 2
    },
    {
      pattern: /\b(?:music|cinema|film|drama|dance\s+(?:workshop|class|showcase|performance)|culture|heritage|book\s+club|literature|anime|cosplay|k-?pop)\b/i,
      weight: 1
    }
  ],

  'Sports and recreation': [
    {
      pattern:
        /\b(?:5k|10k|marathon|(?:fun|social|charity|group|morning)\s+run|running\s+club|athletics?|intramurals?|varsity|badminton|basketball|volleyball|soccer|football|hockey|baseball|softball|tennis|squash|pickleball|table\s+tennis|ping\s+pong|ultimate\s+frisbee|dodgeball|cricket|rugby|swimming|rock\s+climbing|bouldering|hiking|cycling|ice\s+skating|skiing|snowboarding|kayaking|archery|martial\s+arts|karate|taekwondo|judo|boxing|kickboxing|fencing|yoga|pilates|zumba|fitness|workout|weightlifting|powerlifting|calisthenics|esports|e-?sports)\b/i,
      weight: 2
    },
    {
      pattern: /\b(?:chess\s+(?:club|championship|tournament|meetup)|classical\s+chess|chess)\b/i,
      weight: 2
    },
    {
      pattern: /\b(?:sports?|recreation|recreational|tubing|gym|wellness\s+walk|hike|climbing)\b/i,
      weight: 1
    }
  ],

  Volunteering: [
    {
      pattern:
        /\b(?:volunteer|volunteers|volunteering|charity|charities|charitable|crafts4charity|crafts\s+4\s+charity|fundraiser|fundraising|food\s+bank|food\s+drive|food\s+support|soup\s+kitchen|animal\s+shelter|homeless\s+shelter|community\s+service|community\s+outreach|retirement\s+(?:home|residence)\s+visit|senior\s+home|blood\s+drive|clothing\s+drive|coat\s+drive|free\s+essentials|wusa\s+thrift|non-?profit|philanthropy|giving\s+back|park\s+cleanup|habitat\s+for\s+humanity)\b/i,
      weight: 2
    },
    {
      pattern: /\b(?:donate|donated|donation|donations|thrift|community\s+support)\b/i,
      weight: 2
    }
  ],

  'Academic workshops': [
    {
      pattern:
        /\b(?:workshop|workshops|seminar|seminars|colloquium|symposium|lecture|lectures|tutorial|tutorials|boot\s*camp|study\s+(?:session|night|group|jam)|exam\s+(?:review|prep|cram)|midterm\s+(?:review|prep)|final\s+(?:review|prep)|review\s+session|hands-?on\s+(?:session|training|lab|workshop)|academic\s+(?:opportunity|workshop|conference|panel|competition)|mock\s+trial|debate\s+(?:tournament|workshop|club)|model\s+un|writing\s+(?:workshop|clinic)|pathway\s+night)\b/i,
      weight: 2
    },
    {
      pattern:
        /\b(?:grad\s+school|medical\s+school|med\s+school|law\s+school|application\s+process|mcat|lsat|gmat|gre|case\s+study|public\s+speaking|academic)\b/i,
      weight: 1
    }
  ],

  'Research participation': [
    {
      pattern:
        /\b(?:research\s+(?:study|studies|participant|participants|participation|survey|experiment|lab|opportunity|symposium|showcase)|participate\s+in\s+(?:a|our)\s+(?:study|research|experiment)|paid\s+study|clinical\s+trial|ethics\s+(?:clearance|board|approved)|sona\s+credits?|cognitive\s+lab|neuroscience\s+study|psychology\s+study|user\s+study|usability\s+study|focus\s+group\s+study)\b/i,
      weight: 3
    }
  ],

  'Social events': [
    {
      pattern:
        /\b(?:social\s+(?:event|night|run|gathering|experience|mixer)|christmas\s+social|holiday\s+dinner|winter\s+banquet|banquet|gala|gradball|grad\s+ball|semi-?formal|formal\s+night|trivia\s+night|trivia|board\s+games?|game\s+night|karaoke|bowling|cookie\s+decorating|gingerbread|potluck|bbq|barbecue|picnic|mixer|mingler|hang\s+out|hangout|celebration|orientation|welcome\s+week|phrosh|frosh|o-?week|pub\s+night|club\s+night|bonfire|campfire)\b/i,
      weight: 2
    },
    {
      pattern:
        /\b(?:socialize|social|friends\s+and\s+peers|decompress|hot\s+chocolate|snacks|refreshments|party|dancing|dinner|food\s+event|entertainment)\b/i,
      weight: 1
    }
  ]
};

const FACULTY_RULES: Record<UWFaculty, WeightedPattern[]> = {
  Engineering: [
    {
      pattern:
        /\b(?:engineering|engsoc|engineer|engineers|mechatronics|robotics|robohub|ideas\s+clinic|software\s+engineering|computer\s+engineering|mechanical\s+engineering|civil\s+engineering|chemical\s+engineering|biomedical\s+engineering|electrical\s+engineering|nanotechnology\s+engineering|management\s+engineering|architectural\s+engineering|environmental\s+engineering|geological\s+engineering|women\s+in\s+engineering|design\s+team|formula\s+sae|midnight\s+sun|watonomous|rocketry|iron\s+ring|hackathon|hardware|embedded\s+systems?)\b/i,
      weight: 2
    },
    {
      pattern: /(?:^|[\s(/\-–—"'`])(?:ECE|SYDE|WIE|IEEE|PCB|CAD|BME|CHE|CIVE|ME|MTE|NE|SE)(?=[\s),.;:!?/\-–—"'`]|$)/,
      weight: 2
    }
  ],

  Mathematics: [
    {
      pattern:
        /\b(?:mathematics|mathsoc|faculty\s+of\s+math|math\s+faculty|computer\s+science|cs\s+club|women\s+in\s+computer\s+science|women\s+in\s+math|combinatorics|optimization|actuarial|actsci|statistics|data\s+science|computational\s+math|pure\s+math|applied\s+math|math\s+and\s+business|software\s+engineering|algorithms?|coding|programming|typescript|python|machine\s+learning|artificial\s+intelligence|quantum\s+computing)\b/i,
      weight: 2
    },
    {
      pattern: /(?:^|[\s(/\-–—"'`])(?:WiCS|WiM|CSC|CFM|FARM|CS|AI|ML)(?=[\s),.;:!?/\-–—"'`]|$)/,
      weight: 2
    }
  ],

  Science: [
    {
      pattern:
        /\b(?:faculty\s+of\s+science|scisoc|science\s+society|biology|biochemistry|chemistry|physics|astronomy|astrophysics|zoology|pharmacy|pharmd|school\s+of\s+pharmacy|optometry|earth\s+sciences?|biomedical\s+sciences?|microbiology|genetics|neuroscience|materials\s+science|nanoscience|pre-?med|pre-?pa|physician\s+assistant)\b/i,
      weight: 2
    }
  ],

  Arts: [
    {
      pattern:
        /\b(?:faculty\s+of\s+arts|arts\s+student\s+union|accounting\s*(?:&|and)\s*finance|school\s+of\s+accounting|economics|psychology|sociology|anthropology|political\s+science|history\s+department|philosophy|english\s+literature|fine\s+arts|theatre|theater|legal\s+studies|pre-?law|mock\s+trial|global\s+business|stratford\s+school|communication\s+arts|humanities|liberal\s+studies)\b/i,
      weight: 2
    },
    {
      pattern: /(?:^|[\s(/\-–—"'`])(?:AFSA|AFM|SAF|GBDA|ASU)(?=[\s),.;:!?/\-–—"'`]|$)/,
      weight: 2
    }
  ],

  Environment: [
    {
      pattern:
        /\b(?:faculty\s+of\s+environment|environment\s+students?\s+society|sustainability|sustainable|climate\s+(?:change|action|justice)|environmental|ecology|ecological|urban\s+planning|school\s+of\s+planning|geography|geomatics|knowledge\s+integration|environment\s+and\s+business|enbus|green\s+campus|conservation|biodiversity|zero\s+waste|earth\s+day)\b/i,
      weight: 2
    },
    {
      pattern: /(?:^|[\s(/\-–—"'`])(?:ESS|GIS|ERS|ENV)(?=[\s),.;:!?/\-–—"'`]|$)/,
      weight: 2
    }
  ],

  Health: [
    {
      pattern:
        /\b(?:faculty\s+of\s+health|applied\s+health|health\s+studies|public\s+health|health\s+sciences?|kinesiology|recreation\s+and\s+leisure|pharmacy|pharmd|school\s+of\s+pharmacy|physician\s+assistant|pre-?pa|pre-?med|medical\s+school|healthcare|health\s+care|nursing|nutrition|mental\s+health|clinical|patient\s+care|gerontology|epidemiology|physiotherapy|occupational\s+therapy)\b/i,
      weight: 2
    },
    {
      pattern: /(?:^|[\s(/\-–—"'`])(?:AHS|KIN|PA)(?=[\s),.;:!?/\-–—"'`]|$)/,
      weight: 1
    }
  ]
};

// Priority order used ONLY to break exact score ties when picking the single display category
const PRIMARY_CATEGORY_TIEBREAKER: EventCategory[] = [
  'Research participation',
  'Technology',
  'Volunteering',
  'Sports and recreation',
  'Academic workshops',
  'Career and networking',
  'Arts and culture',
  'Social events'
];

function scorePatterns(text: string, rules: WeightedPattern[]): number {
  if (!text) return 0;
  let score = 0;
  for (const rule of rules) {
    if (rule.pattern.test(text)) {
      score += rule.weight;
    }
  }
  return score;
}

/**
 * Checks whether an event's description explicitly mentions virtual/online attendance
 * (e.g., hybrid Zoom link), while avoiding false positives like "online poll".
 */
export function hasOnlineAttendanceInDescription(description?: string): boolean {
  if (!description) return false;
  return /\b(?:online\s+via\s+(?:zoom|teams|microsoft\s+teams|google\s+meet|discord|webex)|attend\s+(?:in-?person\s+or\s+)?online|join\s+(?:us\s+)?(?:online|virtually|on\s+zoom|via\s+zoom|on\s+discord|via\s+teams)|virtual\s+(?:event|session|workshop|meeting|webinar)|held\s+(?:online|virtually)|hosted\s+(?:online|virtually|on\s+zoom|on\s+discord)|zoom\s+(?:link|meeting|webinar|session)|livestream(?:ed|ing)?)\b/i.test(
    description
  );
}

/**
 * Implicitly infers WatHive categories by reading title, organizer, description, and raw taxonomy.
 * Title & organizer matches carry a stronger boost so the core subject of an event always wins.
 */
export function inferEventCategories(input: ClassifiableEventInput): {
  primaryCategory: EventCategory;
  categories: EventCategory[];
} {
  const titleText = (input.title || '').trim();
  const organizerText = (input.organizer || '').trim();
  const descText = (input.description || '').trim();
  const rawCatText = (input.rawCategory || '').trim();

  // Only pass rawCategory into scoring if it's a meaningful domain label (not generic WUSA catch-alls)
  const genericRawCategories = new Set([
    'clubs events',
    'club events',
    'campus life',
    'icsn',
    'change engine',
    'events',
    'general',
    'other'
  ]);
  const usableRawCat = genericRawCategories.has(rawCatText.toLowerCase()) ? '' : rawCatText;

  const scores = new Map<EventCategory, number>();

  for (const cat of Object.keys(CATEGORY_RULES) as EventCategory[]) {
    const rules = CATEGORY_RULES[cat];
    // Title & organizer carry higher signal than body description
    const titleScore = scorePatterns(titleText, rules) * 1.5;
    const organizerScore = scorePatterns(organizerText, rules) * 1.25;
    const descScore = scorePatterns(descText, rules);
    const rawCatScore = usableRawCat ? scorePatterns(usableRawCat, rules) : 0;

    let total = titleScore + organizerScore + descScore + rawCatScore;

    if (cat === 'Research participation' && input.isResearchStudy) {
      total += 6;
    }

    // Explicit direct WatHive category (from user-created or community CSV/ICS) gets a clear baseline
    if (input.explicitCategory && input.explicitCategory === cat && VALID_WATHIVE_CATEGORIES.has(cat)) {
      total = Math.max(total, 3);
    }

    scores.set(cat, total);
  }

  // Filter categories that meet the confidence threshold (>= 2)
  const matched = (Object.keys(CATEGORY_RULES) as EventCategory[]).filter(
    (cat) => (scores.get(cat) || 0) >= 2
  );

  // Guard: If strong non-social categories matched AND Social events only matched weakly (e.g. a single
  // generic word like "refreshments" or "food" inside a pitch competition), drop Social events unless
  // it scored strongly (>= 3) or was explicitly specified.
  const nonSocialMatched = matched.filter((c) => c !== 'Social events');
  let finalCategories = matched;
  if (
    nonSocialMatched.length > 0 &&
    matched.includes('Social events') &&
    input.explicitCategory !== 'Social events' &&
    (scores.get('Social events') || 0) < 3
  ) {
    finalCategories = nonSocialMatched;
  }

  if (finalCategories.length === 0) {
    const fallback: EventCategory =
      input.explicitCategory && VALID_WATHIVE_CATEGORIES.has(input.explicitCategory)
        ? input.explicitCategory
        : 'Social events';
    return {
      primaryCategory: fallback,
      categories: [fallback]
    };
  }

  // Sort matched categories by descending score, then tiebreaker order
  const sorted = [...finalCategories].sort((a, b) => {
    const diff = (scores.get(b) || 0) - (scores.get(a) || 0);
    if (Math.abs(diff) > 0.01) return diff;
    return PRIMARY_CATEGORY_TIEBREAKER.indexOf(a) - PRIMARY_CATEGORY_TIEBREAKER.indexOf(b);
  });

  // If an explicit community/user category was given, keep it as primaryCategory while retaining
  // all implicitly inferred categories for accurate filtering.
  const primaryCategory =
    input.explicitCategory && VALID_WATHIVE_CATEGORIES.has(input.explicitCategory)
      ? input.explicitCategory
      : sorted[0];

  const uniqueCategories = Array.from(new Set<EventCategory>([primaryCategory, ...sorted]));

  return {
    primaryCategory,
    categories: uniqueCategories
  };
}

/**
 * Implicitly infers UW faculty relevance from explicit facultyAffiliation, title, organizer, and description.
 * Deliberately ignores room/building location alone (e.g., Chess Club in E7 is NOT an Engineering event).
 */
export function inferEventFaculties(input: ClassifiableEventInput): UWFaculty[] {
  const matched = new Set<UWFaculty>();

  if (
    input.facultyAffiliation &&
    input.facultyAffiliation !== 'All Faculties' &&
    VALID_UW_FACULTIES.has(input.facultyAffiliation as UWFaculty)
  ) {
    matched.add(input.facultyAffiliation as UWFaculty);
  }

  const titleText = (input.title || '').trim();
  const organizerText = (input.organizer || '').trim();
  const descText = (input.description || '').trim();

  for (const faculty of Object.keys(FACULTY_RULES) as UWFaculty[]) {
    const rules = FACULTY_RULES[faculty];
    const score =
      scorePatterns(titleText, rules) * 1.5 +
      scorePatterns(organizerText, rules) * 1.25 +
      scorePatterns(descText, rules);

    if (score >= 2) {
      matched.add(faculty);
    }
  }

  return Array.from(matched);
}

/**
 * Derives the organizer type consistent with the primary category & source.
 */
export function inferOrganizerType(
  primaryCategory: EventCategory,
  organizer?: string,
  isCommunity?: boolean
): OrganizerType {
  if (isCommunity) return 'Clubs';
  const orgLower = (organizer || '').toLowerCase();
  if (orgLower.includes('wusa') || orgLower.includes('waterloo undergraduate student association')) {
    return 'WUSA';
  }
  if (primaryCategory === 'Research participation') return 'Research studies';
  if (primaryCategory === 'Academic workshops' || primaryCategory === 'Volunteering') {
    return 'Student societies';
  }
  if (primaryCategory === 'Career and networking' && !orgLower.includes('club')) {
    return 'WUSA';
  }
  if (orgLower.includes('society') || orgLower.includes('association') || orgLower.includes('committee')) {
    return 'Student societies';
  }
  if (orgLower.includes('club')) {
    return 'Clubs';
  }
  return primaryCategory === 'Social events' ? 'WUSA' : 'Clubs';
}
