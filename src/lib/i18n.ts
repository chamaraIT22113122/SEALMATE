export type Language = "en" | "si" | "ta";

export const UI_COPY: Record<
  Language,
  {
    brandSubtitle: string;
    searchPlaceholder: string;
    navFeed: string;
    navDiscover: string;
    navTools: string;
    navMessages: string;
    signIn: string;
    join: string;
    accountSettings: string;
    switchAccount: string;
    createAccount: string;
    signOut: string;
    materialCalculator: string;
    aiLeakAdvisor: string;
    directChats: string;
    quotesVisits: string;
    proLeadCrm: string;
    adminConsole: string;
    heroBadge: string;
    heroTitle: string;
    heroSubtitle: string;
    calculateCost: string;
    discoverBadge: string;
    discoverTitle: string;
    discoverSubtitle: string;
    discoverSearchPlaceholder: string;
    filterByLocation: string;
    districtLabel: string;
    cityLabel: string;
    allDistricts: string;
    allCitiesInDistrict: (districtName: string) => string;
    allCitiesIslandwide: string;
    resetLocation: string;
    waterproofingSystems: string;
    allSystems: string;
    waterproofingPros: string;
    membranesProducts: string;
    verifiedCidaOnly: string;
    noProsFound: string;
    footerTagline: string;
  }
> = {
  en: {
    brandSubtitle: "Waterproofing Hub • LKR",
    searchPlaceholder: "Search waterproofing pros, PU membranes...",
    navFeed: "Feed",
    navDiscover: "Discover",
    navTools: "Smart Tools",
    navMessages: "Messages",
    signIn: "Sign In",
    join: "Join",
    accountSettings: "Account Settings",
    switchAccount: "Switch Account",
    createAccount: "Create New Account",
    signOut: "Sign Out",
    materialCalculator: "Material Calculator",
    aiLeakAdvisor: "AI Leak Advisor",
    directChats: "Direct Chats",
    quotesVisits: "Quotes & Visits",
    proLeadCrm: "Pro Lead CRM",
    adminConsole: "Admin Console",
    heroBadge: "Sri Lanka's Verified Waterproofing Network",
    heroTitle: "Leak-free roofs, bathrooms & walls — backed by written warranties.",
    heroSubtitle:
      "Compare CIDA-verified waterproofing specialists across all 25 Sri Lanka districts, calculate exact membrane buckets in LKR, and get 48h pond-tested quotes.",
    calculateCost: "Calculate Cost",
    discoverBadge: "CIDA-Verified Waterproofing Specialists • All 25 Sri Lanka Districts",
    discoverTitle:
      "Find trusted waterproofing pros & the exact membrane system your building needs.",
    discoverSubtitle:
      "Filter by Sri Lanka district & city, compare waterproofing membranes, chat directly with verified contractors, and export itemized LKR PDF quotes.",
    discoverSearchPlaceholder: "Search waterproofing membranes, roof slabs, bathrooms, Megakem...",
    filterByLocation: "Filter by Sri Lanka District & City",
    districtLabel: "District",
    cityLabel: "City / Town",
    allDistricts: "All 25 Districts (Sri Lanka)",
    allCitiesInDistrict: (d) => `All Cities in ${d}`,
    allCitiesIslandwide: "All Cities (Select District First)",
    resetLocation: "Reset location",
    waterproofingSystems: "Waterproofing Systems",
    allSystems: "All Systems",
    waterproofingPros: "Waterproofing Pros",
    membranesProducts: "Membranes & Products",
    verifiedCidaOnly: "Verified CIDA licenses only",
    noProsFound:
      "No waterproofing companies found for this district/city filter. Try selecting All Cities or another district.",
    footerTagline: "CIDA-Verified Waterproofing Specialists • All 25 Sri Lanka Districts",
  },
  si: {
    brandSubtitle: "ජල ආරක්ෂණ මධ්‍යස්ථානය • රු.",
    searchPlaceholder: "ජල ආරක්ෂණ ආයතන, PU ආලේපන සොයන්න...",
    navFeed: "පුවරු",
    navDiscover: "සොයන්න",
    navTools: "ස්මාර්ට් මෙවලම්",
    navMessages: "පණිවිඩ",
    signIn: "පිවිසෙන්න",
    join: "ලියාපදිංචි",
    accountSettings: "ගිණුම් සැකසුම්",
    switchAccount: "ගිණුම මාරු කරන්න",
    createAccount: "නව ගිණුමක් සාදන්න",
    signOut: "ඉවත් වන්න",
    materialCalculator: "ද්‍රව්‍ය ගණක යන්ත්‍රය",
    aiLeakAdvisor: "AI කාන්දු උපදේශක",
    directChats: "සෘජු පණිවිඩ",
    quotesVisits: "මිල ගණන් සහ පරීක්ෂණ",
    proLeadCrm: "ආයතනික CRM",
    adminConsole: "පරිපාලක පුවරුව",
    heroBadge: "ශ්‍රී ලංකාවේ විශ්වාසනීය ජල ආරක්ෂණ ජාලය",
    heroTitle: "කාන්දු නොවන වහල, නාන කාමර සහ බිත්ති — ලිඛිත වගකීම් සහිතව.",
    heroSubtitle:
      "දිස්ත්‍රික්ක 25 පුරා CIDA බලපත්‍රලත් ජල ආරක්ෂණ විශේෂඥයින් සසඳන්න, නිවැරදි ද්‍රව්‍ය ප්‍රමාණය රුපියල් වලින් ගණනය කරන්න, පැය 48 ජල පරීක්ෂණ සහතික ලබාගන්න.",
    calculateCost: "වියදම ගණනය",
    discoverBadge: "CIDA බලපත්‍රලත් ජල ආරක්ෂණ ආයතන • ශ්‍රී ලංකාවේ දිස්ත්‍රික්ක 25ම",
    discoverTitle:
      "විශ්වාසනීය ජල ආරක්ෂණ විශේෂඥයින් සහ ඔබේ ගොඩනැගිල්ලට ගැළපෙන නිෂ්පාදන සොයන්න.",
    discoverSubtitle:
      "දිස්ත්‍රික්කය සහ නගරය අනුව ආයතන සොයන්න, ජල ආරක්ෂණ නිෂ්පාදන සසඳන්න, සෘජුවම කතාබස් කර රුපියල් PDF මිල ගණන් ලබාගන්න.",
    discoverSearchPlaceholder: "PU මෙම්බ්‍රේන්, වහල ස්ලැබ්, නාන කාමර සොයන්න...",
    filterByLocation: "දිස්ත්‍රික්කය සහ නගරය අනුව සොයන්න",
    districtLabel: "දිස්ත්‍රික්කය",
    cityLabel: "නගරය",
    allDistricts: "සියලුම දිස්ත්‍රික්ක 25 (ශ්‍රී ලංකාව)",
    allCitiesInDistrict: (d) => `${d} දිස්ත්‍රික්කයේ සියලුම නගර`,
    allCitiesIslandwide: "සියලුම නගර (පළමුව දිස්ත්‍රික්කය තෝරන්න)",
    resetLocation: "ස්ථානය ඉවත් කරන්න",
    waterproofingSystems: "ජල ආරක්ෂණ පද්ධති",
    allSystems: "සියලුම පද්ධති",
    waterproofingPros: "ජල ආරක්ෂණ ආයතන",
    membranesProducts: "ජල ආරක්ෂණ නිෂ්පාදන",
    verifiedCidaOnly: "CIDA බලපත්‍රලත් ආයතන පමණි",
    noProsFound:
      "මෙම දිස්ත්‍රික්කය/නගරය සඳහා ජල ආරක්ෂණ ආයතන හමු නොවීය. දිස්ත්‍රික්කයේ සියලුම නගර හෝ වෙනත් දිස්ත්‍රික්කයක් තෝරන්න.",
    footerTagline: "CIDA බලපත්‍රලත් ජල ආරක්ෂණ විශේෂඥයින් • ශ්‍රී ලංකාවේ දිස්ත්‍රික්ක 25",
  },
  ta: {
    brandSubtitle: "நீர்ப்புகா மையம் • LKR",
    searchPlaceholder: "நீர்ப்புகா நிபுணர்கள், PU பூச்சுகள் தேடுங்கள்...",
    navFeed: "பதிவுகள்",
    navDiscover: "கண்டறியவும்",
    navTools: "ஸ்மார்ட் கருவிகள்",
    navMessages: "செய்திகள்",
    signIn: "உள்நுழைக",
    join: "இணையவும்",
    accountSettings: "கணக்கு அமைப்புகள்",
    switchAccount: "கணக்கு மாற்றவும்",
    createAccount: "புதிய கணக்கு உருவாக்குக",
    signOut: "வெளியேறு",
    materialCalculator: "பொருள் கணிப்பான்",
    aiLeakAdvisor: "AI கசிவு ஆலோசகர்",
    directChats: "நேரடி உரையாடல்",
    quotesVisits: "மதிப்பீடுகள் & பார்வைகள்",
    proLeadCrm: "நிறுவன CRM",
    adminConsole: "நிர்வாக பலகம்",
    heroBadge: "இலங்கையின் சரிபார்க்கப்பட்ட நீர்ப்புகா வலையமைப்பு",
    heroTitle: "கசிவில்லா கூரைகள், குளியலறைகள் & சுவர்கள் — எழுத்துப்பூர்வ உத்தரவாதத்துடன்.",
    heroSubtitle:
      "இலங்கையின் 25 மாவட்டங்களிலும் CIDA-சரிபார்க்கப்பட்ட நீர்ப்புகா நிபுணர்களை ஒப்பிடுங்கள், LKR செலவை கணக்கிடுங்கள், நேரடியாக உரையாடுங்கள்.",
    calculateCost: "செலவை கணக்கிடு",
    discoverBadge: "CIDA-சரிபார்க்கப்பட்ட நீர்ப்புகா நிபுணர்கள் • இலங்கையின் 25 மாவட்டங்கள்",
    discoverTitle:
      "நம்பகமான நீர்ப்புகா நிபுணர்கள் மற்றும் சரியான பூச்சு தயாரிப்புகளைக் கண்டறியுங்கள்.",
    discoverSubtitle:
      "மாவட்டம் மற்றும் நகரம் வாரியாக நிபுணர்களைத் தேடுங்கள், நீர்ப்புகா பொருட்களை ஒப்பிடுங்கள், நேரடியாக உரையாடுங்கள்.",
    discoverSearchPlaceholder: "நீர்ப்புகா பூச்சுகள், கூரை, குளியலறை, Megakem தேடுங்கள்...",
    filterByLocation: "இலங்கை மாவட்டம் & நகரம் வாரியாக வடிகட்டுக",
    districtLabel: "மாவட்டம்",
    cityLabel: "நகரம்",
    allDistricts: "அனைத்து 25 மாவட்டங்கள் (இலங்கை)",
    allCitiesInDistrict: (d) => `${d} மாவட்டத்தின் அனைத்து நகரங்கள்`,
    allCitiesIslandwide: "அனைத்து நகரங்கள் (முதலில் மாவட்டத்தைத் தேர்ந்தெடுக்கவும்)",
    resetLocation: "இடத்தை மீட்டமை",
    waterproofingSystems: "நீர்ப்புகா அமைப்புகள்",
    allSystems: "அனைத்து அமைப்புகள்",
    waterproofingPros: "நீர்ப்புகா நிபுணர்கள்",
    membranesProducts: "நீர்ப்புகா தயாரிப்புகள்",
    verifiedCidaOnly: "CIDA-சரிபார்க்கப்பட்டவை மட்டும்",
    noProsFound:
      "இந்த மாவட்டம்/நகரத்தில் நீர்ப்புகா நிறுவனங்கள் இல்லை. அனைத்து நகரங்கள் அல்லது வேறு மாவட்டத்தைத் தேர்ந்தெடுக்கவும்.",
    footerTagline: "CIDA-சரிபார்க்கப்பட்ட நீர்ப்புகா நிபுணர்கள் • இலங்கையின் 25 மாவட்டங்கள்",
  },
};

export const SERVICE_NAMES_SI: Record<string, string> = {
  "srv-waterproofing": "වහල ස්ලැබ් ජල ආරක්ෂණය",
  "srv-bathroom-wp": "නාන කාමර ජල ආරක්ෂණය",
  "srv-terrace-wp": "බැල්කනි සහ ටෙරස් සීලිං",
  "srv-wall-wp": "පිටත බිත්ති තෙතමනය වැළැක්වීම",
  "srv-basement-wp": "බේස්මන්ට් සහ රඳවන බිත්ති",
  "srv-tank-wp": "ජල ටැංකි සහ සම්ප් ආලේපනය",
};

export const SERVICE_NAMES_TA: Record<string, string> = {
  "srv-waterproofing": "கூரை ஸ்லாப் நீர்ப்புகாப்பு",
  "srv-bathroom-wp": "குளியலறை நீர்ப்புகாப்பு",
  "srv-terrace-wp": "பால்கனி & மொட்டை மாடி சீலிங்",
  "srv-wall-wp": "வெளிப்புற சுவர் ஈரப்பதம் தடுப்பு",
  "srv-basement-wp": "அடித்தளம் & தடுப்புச் சுவர்",
  "srv-tank-wp": "நீர் தொட்டி & சம்ப் பூச்சு",
};

export function getServiceLabel(
  serviceId: string,
  fallbackEn: string,
  lang: Language
): string {
  if (lang === "si" && SERVICE_NAMES_SI[serviceId]) {
    return SERVICE_NAMES_SI[serviceId];
  }
  if (lang === "ta" && SERVICE_NAMES_TA[serviceId]) {
    return SERVICE_NAMES_TA[serviceId];
  }
  return fallbackEn;
}
