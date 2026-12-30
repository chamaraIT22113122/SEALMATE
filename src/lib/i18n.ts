export type Language = "en" | "si";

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
      "Filter by Sri Lanka district & city, compare Economy / Standard / Premium membranes, chat directly with verified contractors, and export itemized LKR PDF quotes.",
    discoverSearchPlaceholder: "Search PU membranes, roof slabs, bathrooms, SikaTech...",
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
      "දිස්ත්‍රික්කය සහ නගරය අනුව ආයතන සොයන්න, Economy / Standard / Premium නිෂ්පාදන සසඳන්න, සෘජුවම කතාබස් කර රුපියල් PDF මිල ගණන් ලබාගන්න.",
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
};

export const SERVICE_NAMES_SI: Record<string, string> = {
  "srv-waterproofing": "වහල ස්ලැබ් ජල ආරක්ෂණය",
  "srv-bathroom-wp": "නාන කාමර ජල ආරක්ෂණය",
  "srv-terrace-wp": "බැල්කනි සහ ටෙරස් සීලිං",
  "srv-wall-wp": "පිටත බිත්ති තෙතමනය වැළැක්වීම",
  "srv-basement-wp": "බේස්මන්ට් සහ රඳවන බිත්ති",
  "srv-tank-wp": "ජල ටැංකි සහ සම්ප් ආලේපනය",
};

export function getServiceLabel(
  serviceId: string,
  fallbackEn: string,
  lang: Language
): string {
  if (lang === "si" && SERVICE_NAMES_SI[serviceId]) {
    return SERVICE_NAMES_SI[serviceId];
  }
  return fallbackEn;
}
