// Reference data for the CIN and LLPIN checker.
// Cross-checked with MCA master data downloaded on 23 December 2026.

// Multiple codes can represent the same state due to historical
// name changes and different registrar jurisdictions.

const stateCodes = {
    AN: "Andaman and Nicobar Islands",
    AP: "Andhra Pradesh",
    AR: "Arunachal Pradesh",
    AS: "Assam",
    BR: "Bihar",
    CH: "Chandigarh",
    CT: "Chhattisgarh",
    DC: "Delhi",
    DD: "Dadra and Nagar Haveli and Daman and Diu",
    DL: "Delhi",
    DN: "Dadra and Nagar Haveli and Daman and Diu",
    GA: "Goa",
    GJ: "Gujarat",
    HP: "Himachal Pradesh",
    HR: "Haryana",
    JH: "Jharkhand",
    JK: "Jammu and Kashmir",
    KA: "Karnataka",
    KL: "Kerala",
    LD: "Lakshadweep",
    LH: "Ladakh",
    ME: "Maharashtra",
    MH: "Maharashtra",
    ML: "Meghalaya",
    MN: "Manipur",
    MP: "Madhya Pradesh",
    MR: "Maharashtra",
    MZ: "Mizoram",
    NL: "Nagaland",
    OD: "Odisha",
    OR: "Odisha", // Formerly Orissa
    PB: "Punjab",
    PN: "Maharashtra", // Associated with Pune
    PY: "Puducherry",
    RJ: "Rajasthan",
    SK: "Sikkim",
    TG: "Telangana",
    TN: "Tamil Nadu",
    TR: "Tripura",
    TS: "Telangana",
    TZ: "Tamil Nadu", // Associated with Coimbatore
    UP: "Uttar Pradesh",
    UR: "Uttarakhand", // Formerly Uttaranchal
    UT: "Uttarakhand",
    UW: "Uttar Pradesh",
    WB: "West Bengal",
    WR: "West Bengal"
};

// COMPANY TYPES 

// Company classification encoded in characters 13-15 of a CIN.

const companyTypes = {
    PLC: "Public Limited Company",
    PTC: "Private Limited Company",
    OPC: "One Person Company",
    GOI: "Central Government Company",
    SGC: "State Government Company",
    NPL: "Non-profit Company",
    PLN: "Nidhi Company",
    FTC: "Private Limited Foreign Company Incorporated in India",
    FLC: "Public Limited Foreign Company Incorporated in India",
    ULL: "Public Unlimited Company",
    ULT: "Private Unlimited Company",
    GAP: "Public Guarantee and Association Company",
    GAT: "Private Guarantee and Association Company"
};

//  LISTING STATUS 

// First character of a CIN.

const listingStatus = {
    L: "Listed",
    U: "Unlisted"
};

// UNDOCUMENTED CODES

// These codes occur in official MCA records, but their general
// meanings could not be confirmed through available documentation.
// They receive informative warnings during validation.

const undocumentedStateCodes = ["DH", "LA", "RH"];

const undocumentedCompanyTypes = ["NIL", "UTC", "PTL", "SFC"];

//  INCORPORATION YEAR 

// Historical plausibility limit based on Act XLIII of 1850,
// India's earliest legislation regulating registered
// joint-stock companies.

const MIN_YEAR = 1850;

// Earliest incorporation year observed in the MCA records examined.

const EARLIEST_RECORDED_YEAR = 1857;

