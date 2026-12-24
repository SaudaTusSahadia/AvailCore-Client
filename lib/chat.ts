export type ChatIntent = "AUTH" | "SERVICE" | "GENERAL";

export type ChatAction = {
  label: string;
  href: string;
};

export type ChatPriceBand = "under-1000" | "1000-2000" | "2000-3000" | "3000-plus";

export type ChatSort = "recommended" | "price-asc" | "price-desc" | "rating" | "duration";

export type ChatQuery = {
  q?: string;
  category?: string;
  area?: string;
  price?: ChatPriceBand;
  sort?: ChatSort;
};

export type ChatHistoryMessage = {
  role: "user" | "assistant";
  content: string;
};

export type ChatReply = {
  reply: string;
  intent: ChatIntent;
  action?: ChatAction;
  query?: ChatQuery;
  source: "rules" | "ai" | "local";
};

export type GuestUsage = {
  used: number;
  limit: number;
  remaining: number;
};

export type ChatMessageResult = ChatReply & {
  guest: GuestUsage | null;
};

export type ChatStatus = {
  authenticated: boolean;
  guest: GuestUsage | null;
  aiEnabled: boolean;
};

export const CHAT_GUEST_LIMIT = 3;
export const CHAT_GUEST_KEY = "availcore.chat.guest.v1";

export function readLocalGuestUsed(): number {
  try {
    const raw = window.localStorage.getItem(CHAT_GUEST_KEY);
    if (!raw) return 0;
    const parsed = JSON.parse(raw) as { used?: unknown };
    const used = typeof parsed.used === "number" && Number.isFinite(parsed.used) ? parsed.used : 0;
    return Math.max(0, Math.min(CHAT_GUEST_LIMIT, Math.floor(used)));
  } catch {
    return 0;
  }
}

export function writeLocalGuestUsed(used: number) {
  try {
    const safe = Math.max(0, Math.min(CHAT_GUEST_LIMIT, Math.floor(used)));
    window.localStorage.setItem(CHAT_GUEST_KEY, JSON.stringify({ used: safe }));
  } catch {
    // Guest counting is best-effort when storage is blocked.
  }
}

/* -------------------------------------------------------------------------- */
/*                    LOCAL FALLBACK WHEN THE API IS OFFLINE                  */
/* -------------------------------------------------------------------------- */

const CATEGORY_LABELS: Record<string, string> = {
  cleaning: "home cleaning",
  plumbing: "plumbing",
  electrical: "electrical repair",
  ac: "AC servicing",
  appliance: "appliance repair",
  painting: "painting",
  carpentry: "carpentry",
  pest: "pest control",
};

const CATEGORY_RULES: Array<{ category: string; pattern: RegExp }> = [
  {
    category: "cleaning",
    pattern: /\b(clean(ing|er)?|deep clean|house clean(ing)?|housekeep(ing)?|maid|kitchen clean|bathroom clean)\b/i,
  },
  {
    category: "plumbing",
    pattern:
      /\b(plumb(er|ing)?|leak(ing|age)?|pipe(s)?|tap|geyser|water heater|drain(age)?|sink|toilet|bathroom fitting(s)?)\b/i,
  },
  {
    category: "ac",
    pattern: /\b(ac|air ?condition(er|ing)?|aircon|air-con|cooling|gas refill|jet service|ac tune[- ]?up)\b/i,
  },
  {
    category: "appliance",
    pattern: /\b(appliance(s)?|washing machine|fridge|refrigerator|oven|microwave|dishwasher)\b/i,
  },
  {
    category: "electrical",
    pattern: /\b(electric(ian|al)?|wiring|switch(board)?|socket|fan|light(s)?|mcb|fuse|power outlet)\b/i,
  },
  {
    category: "painting",
    pattern: /\b(paint(ing|er)?|wall colou?r|texture finish|accent wall)\b/i,
  },
  {
    category: "carpentry",
    pattern: /\b(carpent(er|ry)?|shelf|shelves|cabinet|door|lock|furniture|woodwork)\b/i,
  },
  {
    category: "pest",
    pattern: /\b(pest(s)?|termite(s)?|cockroach(es)?|insect(s)?|mosquito(es)?|rodent(s)?|ant(s)?)\b/i,
  },
];

const TERM_RULES: Array<[RegExp, string]> = [
  [/\bdeep clean(ing)?\b/i, "deep clean"],
  [/\bkitchen\b/i, "kitchen"],
  [/\bbathroom\b/i, "bathroom"],
  [/\bleak(ing|age)?\b/i, "leak"],
  [/\bpipe(s)?\b/i, "pipe"],
  [/\bgeyser|water heater\b/i, "geyser"],
  [/\bwiring\b/i, "wiring"],
  [/\bfan\b/i, "fan"],
  [/\bswitch(board)?\b/i, "switch"],
  [/\bmcb\b/i, "mcb"],
  [/\bgas refill\b/i, "gas refill"],
  [/\bjet service\b/i, "jet"],
  [/\bwashing machine\b/i, "washing machine"],
  [/\bfridge|refrigerator\b/i, "refrigerator"],
  [/\bwall\b/i, "wall"],
  [/\bshelf|shelves\b/i, "shelf"],
  [/\bcabinet\b/i, "cabinet"],
  [/\bdoor\b/i, "door"],
  [/\block\b/i, "lock"],
  [/\btermite\b/i, "termite"],
  [/\binterior\b/i, "interior"],
];

const AVAILABLE_AREAS = [
  "Dhanmondi",
  "Mohammadpur",
  "Jatrabari",
  "Bashundhara",
  "Uttara",
  "Lalmatia",
  "Banani",
  "Gulshan",
  "Baridhara",
  "Mohakhali",
  "Mirpur",
];

const NEAREST_AREA_MAP: Array<[string, string]> = [
  ["Old Dhaka", "Jatrabari"],
  ["New Market", "Dhanmondi"],
  ["Green Road", "Dhanmondi"],
  ["Badda", "Gulshan"],
  ["Rampura", "Gulshan"],
  ["Banasree", "Gulshan"],
  ["Aftabnagar", "Gulshan"],
  ["Niketan", "Gulshan"],
  ["Khilgaon", "Jatrabari"],
  ["Motijheel", "Jatrabari"],
  ["Wari", "Jatrabari"],
  ["Sayedabad", "Jatrabari"],
  ["Demra", "Jatrabari"],
  ["Paltan", "Jatrabari"],
  ["Kakrail", "Jatrabari"],
  ["Lalbagh", "Dhanmondi"],
  ["Azimpur", "Dhanmondi"],
  ["Kalabagan", "Dhanmondi"],
  ["Panthapath", "Dhanmondi"],
  ["Shahbagh", "Dhanmondi"],
  ["Farmgate", "Dhanmondi"],
  ["Zigatala", "Dhanmondi"],
  ["Jigatola", "Dhanmondi"],
  ["Hazaribagh", "Dhanmondi"],
  ["Tejgaon", "Mohakhali"],
  ["Moghbazar", "Mohakhali"],
  ["Malibagh", "Mohakhali"],
  ["Shantinagar", "Mohakhali"],
  ["Shyamoli", "Mohammadpur"],
  ["Adabor", "Mohammadpur"],
  ["Agargaon", "Mohammadpur"],
  ["Kallyanpur", "Mohammadpur"],
  ["Bosila", "Mohammadpur"],
  ["Savar", "Mirpur"],
  ["Pallabi", "Mirpur"],
  ["Kazipara", "Mirpur"],
  ["Shewrapara", "Mirpur"],
  ["Kafrul", "Mirpur"],
  ["Cantonment", "Banani"],
  ["Nikunja", "Uttara"],
  ["Khilkhet", "Uttara"],
  ["Airport", "Uttara"],
  ["Tongi", "Uttara"],
  ["Gazipur", "Uttara"],
  ["Kuril", "Bashundhara"],
  ["Vatara", "Bashundhara"],
  ["Nadda", "Bashundhara"],
];

const PRICE_LABELS: Record<ChatPriceBand, string> = {
  "under-1000": "under ৳1,000",
  "1000-2000": "between ৳1,000 and ৳2,000",
  "2000-3000": "between ৳2,000 and ৳3,000",
  "3000-plus": "over ৳3,000",
};

const SORT_LABELS: Record<ChatSort, string> = {
  recommended: "recommended",
  "price-asc": "lowest price first",
  "price-desc": "highest price first",
  rating: "top rated",
  duration: "quickest first",
};

const AUTH_PATTERN =
  /\b(log ?in|sign ?in|sign ?up|sign ?out|log ?out|register|create (an? )?account|new account|forgot( my)? password|reset( my)? password|password|otp|verification|verify (my )?email|email verification|two[- ]?factor|2fa|authenticat(e|ion)|account (is )?blocked|blocked account|demo login|demo account|demo session)\b/i;

const SERVICE_PATTERN =
  /\b(service(s)?|book(ing)?|hire|clean(ing|er)?|deep clean|plumb(er|ing)?|leak|pipe|tap|geyser|electric(ian|al)?|wiring|switch|socket|fan|light|mcb|\bac\b|air ?condition(er|ing)?|aircon|cooling|gas refill|jet service|appliance|washing machine|fridge|refrigerator|paint(ing|er)?|carpent(er|ry)?|shelf|cabinet|door|lock|furniture|pest|termite|cockroach|insect|mosquito|rodent|repair|fix|maintenance|tune[- ]?up|installation|technician|professional|home help|help at home|sink|drain|toilet)\b/i;

function authActionFor(message: string): ChatAction {
  const text = message.toLowerCase();
  if (/\b(blocked|suspend(ed)?|banned)\b/.test(text)) return { label: "Contact support", href: "/contact" };
  if (/\b(log ?out|sign ?out)\b/.test(text)) return { label: "Open dashboard", href: "/dashboard" };
  if (/\b(register|sign ?up|create (an? )?account|new account)\b/.test(text)) {
    return { label: "Create an account", href: "/register" };
  }
  if (/\b(forgot|forgotten|reset|change).*password\b|\bpassword.*(forgot|forgotten|reset|change)\b/.test(text)) {
    return { label: "Reset your password", href: "/forgot-password" };
  }
  if (/\b(verify|verification|otp|email verification)\b/.test(text)) {
    return { label: "Verify your email", href: "/verify-email" };
  }
  return { label: "Go to login", href: "/login" };
}

function authReplyFor(message: string, action: ChatAction): string {
  const text = message.toLowerCase();
  if (action.href === "/contact") {
    return "If your account has been blocked, sign-in and private actions are disabled for security. Please contact support@availcore.com so the team can review your account and restore access if appropriate.";
  }
  if (action.href === "/dashboard") {
    return "You can end your session at any time with the Sign out button in your dashboard sidebar or header. On a shared device, always sign out after use.";
  }
  if (action.href === "/register") {
    return "Creating an AvailCore account is simple. Select Create an account, enter your name, email and password, then verify the 6-digit code sent to your email. New accounts start as customers; providers and admins are assigned by the AvailCore team.";
  }
  if (action.href === "/forgot-password") {
    return "You can reset your password securely from the Forgot password page. Enter your account email, verify the one-time code we send you, then choose a new password. If the email does not arrive, check your spam folder or request a new code.";
  }
  if (action.href === "/verify-email") {
    return "Please verify your email address with the 6-digit code we sent you. If the code has expired, request a new one from the verification page and enter it promptly.";
  }
  if (/\b(two[- ]?factor|2fa|authenticator)\b/.test(text)) {
    return "Two-factor authentication adds a 6-digit authenticator code after your password. Sign in with your email and password, then enter the current code from your authenticator app to finish signing in.";
  }
  if (/\bdemo\b/.test(text)) {
    return "You can explore AvailCore instantly with the Customer, Provider or Admin demo buttons on the login page. The server signs you in securely with the seeded demo account for that role.";
  }
  return "You can sign in with your email and password on the login page, or create a new account in under a minute. If you have forgotten your password, use the Forgot password link to reset it securely.";
}

function bandForBudget(amount: number): ChatPriceBand {
  if (amount < 1000) return "under-1000";
  if (amount <= 2000) return "1000-2000";
  if (amount <= 3000) return "2000-3000";
  return "3000-plus";
}

function areaBoundaryMatch(lowerText: string, name: string): boolean {
  const escaped = name.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`\\b${escaped}\\b`).test(lowerText);
}

function parseServiceQuery(message: string): { query: ChatQuery; requestedArea?: string } {
  const text = message.toLowerCase();
  const normalized = text.replace(/,/g, "");
  const query: ChatQuery = {};

  const category = CATEGORY_RULES.find((rule) => rule.pattern.test(message))?.category;
  const term = TERM_RULES.find(([pattern]) => pattern.test(message))?.[1];
  const availableArea = [...AVAILABLE_AREAS]
    .sort((a, b) => b.length - a.length)
    .find((item) => areaBoundaryMatch(text, item));
  const mappedArea = !availableArea
    ? [...NEAREST_AREA_MAP]
        .sort((a, b) => b[0].length - a[0].length)
        .find(([unsupported]) => areaBoundaryMatch(text, unsupported))
    : undefined;
  const area = availableArea ?? mappedArea?.[1];
  const requestedArea = mappedArea?.[0];

  if (term) query.q = term;
  if (category) query.category = category;
  if (area) query.area = area;

  const range = normalized.match(/\b(\d{3,6})\s*(?:-|to|and)\s*(\d{3,6})\b/);
  if (range) {
    const low = Number(range[1]);
    const high = Number(range[2]);
    if (Number.isFinite(low) && Number.isFinite(high) && high >= low) {
      if (low < 1000 && high < 1000) query.price = "under-1000";
      else if (low >= 1000 && high <= 2000) query.price = "1000-2000";
      else if (low >= 2000 && high <= 3000) query.price = "2000-3000";
      else if (low >= 3000) query.price = "3000-plus";
      else query.price = bandForBudget(high);
    }
  }

  if (!query.price) {
    const under = normalized.match(
      /\b(?:under|below|less than|max(?:imum)?|within|up ?to|upto|budget(?: of)?|<=?)\s*(?:৳|tk\.?|bdt)?\s*(\d{3,6})\b/,
    );
    const suffix = normalized.match(/\b(\d{3,6})\s*(?:৳|tk\.?|bdt)?\s*(?:or less|max(?:imum)?|budget|limit)\b/);
    const amount = under ? Number(under[1]) : suffix ? Number(suffix[1]) : NaN;
    if (Number.isFinite(amount)) query.price = bandForBudget(amount);
  }

  if (/\b(cheap(est)?|lowest price|low price|budget|affordable|low cost|low-cost)\b/i.test(message)) {
    query.sort = "price-asc";
  } else if (/\b(premium|luxury|high end|high-end|expensive|best quality)\b/i.test(message)) {
    query.sort = "price-desc";
  } else if (/\b(top[- ]?rated|highest rated|best|reliable|trusted|good rating)\b/i.test(message)) {
    query.sort = "rating";
  } else if (/\b(quick(est)?|fast(est)?|urgent|today|shortest|as soon as possible|asap)\b/i.test(message)) {
    query.sort = "duration";
  }

  return requestedArea ? { query, requestedArea } : { query };
}

function serviceHref(query: ChatQuery): string {
  const params = new URLSearchParams();
  if (query.q) params.set("q", query.q);
  if (query.category) params.set("category", query.category);
  if (query.area) params.set("area", query.area);
  if (query.price) params.set("price", query.price);
  if (query.sort && query.sort !== "recommended") params.set("sort", query.sort);
  const search = params.toString();
  return `/services${search ? `?${search}` : ""}`;
}

function serviceReply(query: ChatQuery, requestedArea?: string): ChatReply {
  const href = serviceHref(query);
  const parts: string[] = [];
  if (query.category) parts.push(CATEGORY_LABELS[query.category] ?? query.category);
  else if (query.q) parts.push(query.q);
  if (query.area) parts.push(`in ${query.area}`);
  if (query.price) parts.push(PRICE_LABELS[query.price]);
  if (query.sort && query.sort !== "recommended") parts.push(`sorted by ${SORT_LABELS[query.sort]}`);

  if (parts.length === 0) {
    return {
      reply:
        "Tell me the service type, your area or your budget and I will build a tailored search for you. Opening the full service directory now.",
      intent: "SERVICE",
      action: { label: "Browse services", href },
      query,
      source: "local",
    };
  }
  if (requestedArea && query.area) {
    return {
      reply: `We don't have services in ${requestedArea} yet, so I've selected ${query.area} (nearest available area) for ${parts.join(" ")}. Opening matching services now.`,
      intent: "SERVICE",
      action: { label: `View services in ${query.area}`, href },
      query,
      source: "local",
    };
  }
  return {
    reply: `I have prepared a tailored search for ${parts.join(" ")}. Opening the matching services now.`,
    intent: "SERVICE",
    action: { label: "View matching services", href },
    query,
    source: "local",
  };
}

export function localChatReply(message: string): ChatReply {
  if (AUTH_PATTERN.test(message)) {
    const action = authActionFor(message);
    return { reply: authReplyFor(message, action), intent: "AUTH", action, source: "local" };
  }

  const { query, requestedArea } = parseServiceQuery(message);
  const hasService = SERVICE_PATTERN.test(message);
  const hasPrefs = Boolean(query.q || query.category || query.area || query.price || query.sort);
  const isGeneralFaq = /\b(refund|cancel|cancellation|payment|pay|stripe|card|checkout|charge|receipt|contact|support|human|agent|email|phone)\b/i.test(
    message,
  );
  if (hasPrefs && (hasService || !isGeneralFaq)) return serviceReply(query, requestedArea);
  if (hasService) return serviceReply(query, requestedArea);

  const text = message.toLowerCase();
  if (/\b(refund|cancel|cancellation)\b/.test(text)) {
    return {
      reply:
        "You can cancel from your booking details. Paid bookings cancelled at least 24 hours before the visit can request a full refund, which an admin reviews and processes within 5 to 7 working days.",
      intent: "GENERAL",
      action: { label: "Read how it works", href: "/how-it-works" },
      source: "local",
    };
  }
  if (/\b(payment|pay|stripe|card|checkout|charge|receipt)\b/.test(text)) {
    return {
      reply:
        "AvailCore shows prices up front in BDT. You request a slot first, and payment opens only after the provider accepts. Card payments are verified securely by Stripe before your booking is marked paid.",
      intent: "GENERAL",
      action: { label: "How it works", href: "/how-it-works" },
      source: "local",
    };
  }
  if (/\b(contact|support|human|agent|email|phone)\b/.test(text)) {
    return {
      reply:
        "Our support team can help with account, booking or payment questions. Send a message from the contact page and include your booking reference if your question is about a visit.",
      intent: "GENERAL",
      action: { label: "Contact support", href: "/contact" },
      source: "local",
    };
  }
  if (/^\s*(hi|hello|hey|salam|assalamu alaikum|good (morning|afternoon|evening))\b/i.test(message)) {
    return {
      reply:
        "Hello! I am the AvailCore assistant. Tell me what home service you need, your area or budget, and I will prepare a matching search. I can also help with login and registration.",
      intent: "GENERAL",
      action: { label: "Browse services", href: "/services" },
      source: "local",
    };
  }
  if (/\b(thanks|thank you|thik ache|ok thanks|great)\b/i.test(text)) {
    return {
      reply:
        "You are welcome. Ask anytime if you need help finding a home service or managing your AvailCore account.",
      intent: "GENERAL",
      source: "local",
    };
  }
  return {
    reply:
      "I can help you find a home service by category, area or budget, or guide you through login, registration and password reset. What would you like help with?",
    intent: "GENERAL",
    action: { label: "Browse services", href: "/services" },
    source: "local",
  };
}
