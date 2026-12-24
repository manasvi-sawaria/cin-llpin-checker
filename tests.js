// LOAD DATA AND VALIDATOR
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const assert = require("node:assert/strict");

const dataCode = fs.readFileSync(path.join(__dirname, "data.js"), "utf8");
const validatorCode = fs.readFileSync(path.join(__dirname, "validator.js"), "utf8");

const context = vm.createContext({});

vm.runInContext(dataCode, context);
vm.runInContext(validatorCode, context);

const {
    validateIdentifier,
    validateList,
    identifyType,
    getPattern,
    levenshteinDistance
} = context;



// SIMPLE TEST RUNNER


let passed = 0;
let failed = 0;

function test(name, check) {
    try {
        check();
        passed++;
    } catch (error) {
        failed++;
        console.log(`\nFAIL: ${name}`);
        console.log(error.message);
    }
}



// 1. PATTERN GENERATION

const patternTests = [
    ["L17110MH1973PLC019786", "LDDDDDLLDDDDLLLDDDDDD"],
    ["AAA-1234", "LLLDDDD"],
    ["AAA1234", "LLLDDDD"],
    ["AAA--1234", "LLLDDDD"],
    ["AA A-12 34", "LLLDDDD"],
    ["A1A_12B4", "LDLDDLD"]
];

for (const [input, expected] of patternTests) {
    test(`Pattern: ${input}`, function () {
        assert.equal(getPattern(input), expected);
    });
}


// 2. LEVENSHTEIN DISTANCE


const distanceTests = [
    ["LLLDDDD", "LLLDDDD", 0],
    ["LLDDDD", "LLLDDDD", 1],
    ["LLLLDDDD", "LLLDDDD", 1],
    ["LDLDDDD", "LLLDDDD", 1],
    ["LDLDDLD", "LLLDDDD", 2],
    ["DDDDDDD", "LLLDDDD", 3],
    ["", "ABC", 3],
    ["", "", 0],
    ["kitten", "sitting", 3]
];

for (const [first, second, expected] of distanceTests) {
    test(`Distance: ${first} to ${second}`, function () {
        assert.equal(levenshteinDistance(first, second), expected);
    });
}


// 3. IDENTIFICATION AND DISTANCE THRESHOLDS


const identificationTests = [
    ["L17110MH1973PLC019786", "CIN"],
    ["X17110MH1973PLC019786", "CIN"],
    ["L1711MH1973PLC019786", "CIN"],
    ["L171100MH1973PLC019786", "CIN"],

    // CIN distance boundary: 4 edits accepted, 5 rejected
    ["LABCD0MH1973PLC019786", "CIN"],
    ["LABCDEMH1973PLC019786", "UNKNOWN"],

    ["AAA-1234", "LLPIN"],
    ["AAA1234", "LLPIN"],
    ["AAA--1234", "LLPIN"],
    ["A1A_12B4", "LLPIN"],

    // LLPIN distance boundary: 2 edits accepted, 3 rejected
    ["A121234", "LLPIN"],
    ["1234567", "UNKNOWN"],

    ["11-57679", "LEGACY"],
    ["HELLO", "UNKNOWN"],
    ["ABCDEFGHIJKLMNOPQRSTU", "UNKNOWN"],
    ["123456789012345678901", "UNKNOWN"],
    ["A12345678901234567890", "UNKNOWN"],
    ["AB12CD34EF56GH78IJ90K", "UNKNOWN"],
    ["", "UNKNOWN"]
];

for (const [input, expected] of identificationTests) {
    test(`Identify: ${input}`, function () {
        assert.equal(identifyType(input), expected);
    });
}


// 4. VALID CINs AND REAL MCA EXAMPLES


// Input, expected state, year, company type and listing status

const validCINs = [
    ["L17110MH1973PLC019786", "Maharashtra", 1973, "PLC", "Listed"],
    ["L65993PN2007PLC130076", "Maharashtra", 2007, "PLC", "Listed"],
    ["L99999MH1863PLC000002", "Maharashtra", 1863, "PLC", "Listed"],
    ["U74999RJ1857PLC000649", "Rajasthan", 1857, "PLC", "Unlisted"],
    ["U85110CT2010SGC022089", "Chhattisgarh", 2010, "SGC", "Unlisted"],
    ["U72900TN2016OPC112987", "Tamil Nadu", 2016, "OPC", "Unlisted"],
    ["U85320OR2022NPL038973", "Odisha", 2022, "NPL", "Unlisted"],
    ["L70109KA2021GOI149486", "Karnataka", 2021, "GOI", "Listed"],
    ["U65993TG1968PTC001224", "Telangana", 1968, "PTC", "Unlisted"],
    ["U62020TS2023PTC175114", "Telangana", 2023, "PTC", "Unlisted"],
    ["U60231TZ1972SGC003001", "Tamil Nadu", 1972, "SGC", "Unlisted"],
    ["U74999LH2021GOI011282", "Ladakh", 2021, "GOI", "Unlisted"],
    ["U64199AN2023PLN006018", "Andaman and Nicobar Islands", 2023, "PLN", "Unlisted"]
];

for (const [input, state, year, code, listing] of validCINs) {

    test(`Valid CIN: ${input}`, function () {

        const result = validateIdentifier(input);

        assert.equal(result.isValid, true);
        assert.equal(result.type, "CIN");
        assert.equal(result.entity, "Company");
        assert.equal(result.state, state);
        assert.equal(result.year, year);
        assert.equal(result.companyTypeCode, code);
        assert.ok(result.companyType);
        assert.equal(result.listingStatus, listing);
        assert.equal(result.warnings.length, 0);
    });
}

test("Preserve leading zeros", function () {

    const result = validateIdentifier("L17110MH1973PLC019786");

    assert.equal(result.registrationNumber, "019786");
    assert.equal(result.industryCode, "17110");
    assert.equal(result.companyType, "Public Limited Company");
});

test("Accept all-zero registration number", function () {

    const result = validateIdentifier("U99999MH1976PLC000000");

    assert.equal(result.isValid, true);
    assert.equal(result.registrationNumber, "000000");
});

test("Accept historical industry code 00000", function () {

    const result = validateIdentifier("U00000MH2000PTC012345");

    assert.equal(result.isValid, true);
    assert.equal(result.industryCode, "00000");
});

// 5. VALIDATION ERRORS


// Input and expected words in the error message

const errorTests = [
    ["X17110MH1973PLC019786", "listing status"],
    ["L17A10MH1973PLC019786", "industry code"],
    ["L17110M11973PLC019786", "state code"],
    ["L17110MH19A3PLC019786", "incorporation year"],
    ["L17110MH1973PT0019786", "company type"],
    ["L17110MH1973PLC01978A", "registration number"],
    ["L17110MH1973PLC01978", "21 characters"],
    ["L17110MH1973PLC0197867", "21 characters"],
    ["L17110 MH1973PLC019786", "whitespace"],
    ["L17110MH19@73PLC019786", "@"],

    ["AAA1234", "hyphen"],
    ["AAA--1234", "hyphen"],
    ["AAA_1234", "hyphen"],
    ["AAA–1234", "hyphen"],
    ["AA A-1234", "whitespace"],
    ["AAA-12 34", "whitespace"],
    ["AA-1234", "three letters"],
    ["AAAA-1234", "three letters"],
    ["AAA-123", "four digits"],
    ["AAA-12345", "four digits"],
    ["A1A-1234", "alphabetic"],
    ["AAA-12B4", "numeric"],
    ["123-4567", "alphabetic"],
    ["AAA-ABCD", "numeric"],

    ["11-57679", "legacy"],
    ["hello", "unrecognized"],
    ["@#$%", "unrecognized"],
    ["", "enter"]
];

for (const [input, expectedError] of errorTests) {

    test(`Invalid input: ${input}`, function () {

        const result = validateIdentifier(input);
        const errors = result.errors.join(" ").toLowerCase();

        assert.equal(result.isValid, false);

        assert.ok(
            errors.includes(expectedError),
            `Expected "${expectedError}", received "${errors}"`
        );
    });
}



// 6. INCORPORATION YEAR BOUNDARIES


const currentYear = new Date().getFullYear();

// Year, expected validity, expected warning

const yearTests = [
    ["0000", true, true],
    ["0001", true, true],
    ["1200", true, true],
    ["1849", true, true],
    ["1850", true, true],
    ["1856", true, true],
    ["1857", true, false],
    ["1973", true, false],
    [String(currentYear), true, false],
    [String(currentYear + 1), true, true],
    ["9999", true, true]
];

for (const [year, valid, warning] of yearTests) {

    test(`Incorporation year: ${year}`, function () {

        const result = validateIdentifier(
            `U12345MH${year}PTC123456`
        );

        assert.equal(result.isValid, valid);
        assert.equal(result.warnings.length > 0, warning);
        assert.equal(result.year, valid ? Number(year) : null);
    });
}


// ==================================================
// 7. UNKNOWN AND UNDOCUMENTED CODES
// ==================================================

const warningTests = [
    ["L17110ZZ1973PLC019786", "unrecognized state"],
    ["L17110MH1973XYZ019786", "unrecognized company"],

    ["U65191DH1888PLC000008", "mca records"],
    ["U01407LA1997PTC011730", "mca records"],
    ["U63010RH2012PLC040995", "mca records"],

    ["U72400AP2000UTC035934", "mca records"],
    ["U55101AP2002PTL039499", "mca records"],
    ["U25209GJ1993NIL019235", "mca records"],
    ["U72900PN2014SFC151895", "mca records"],

    ["AAA-0000", "607,837"]
];

for (const [input, expectedWarning] of warningTests) {

    test(`Warning: ${input}`, function () {

        const result = validateIdentifier(input);
        const warnings = result.warnings.join(" ").toLowerCase();

        assert.equal(result.isValid, true);
        assert.equal(result.errors.length, 0);
        assert.ok(warnings.includes(expectedWarning));
    });
}

test("Two unknown codes generate two warnings", function () {

    const result = validateIdentifier("L17110ZZ1973XYZ019786");

    assert.equal(result.isValid, true);
    assert.equal(result.warnings.length, 2);
    assert.equal(result.state, null);
    assert.equal(result.companyType, null);
});

test("Errors and warnings can coexist", function () {

    const result = validateIdentifier("X17110ZZ1973PLC019786");

    assert.equal(result.isValid, false);
    assert.equal(result.errors.length, 1);
    assert.equal(result.warnings.length, 1);
});


// 8. SHIFTED COMPONENTS AND MULTIPLE ERRORS


test("Missing industry digit", function () {

    const result = validateIdentifier("L1711MH1973PLC019786");

    assert.equal(result.isValid, false);
    assert.equal(result.industryCode, null);
    assert.equal(result.state, "Maharashtra");
    assert.equal(result.year, 1973);
});

test("Shifted components with correct total length", function () {

    const result = validateIdentifier("L1711MH1973PLC0197860");

    assert.equal(result.isValid, false);
    assert.equal(result.industryCode, null);
    assert.equal(result.registrationNumber, null);
    assert.equal(result.state, "Maharashtra");
    assert.equal(result.year, 1973);
    assert.equal(result.errors.length, 2);
});

test("Retain independently valid CIN fields", function () {

    const result = validateIdentifier("L17110MH1973PLC01978A");

    assert.equal(result.state, "Maharashtra");
    assert.equal(result.year, 1973);
    assert.equal(result.listingStatus, "Listed");
    assert.equal(result.registrationNumber, null);
});

test("Report multiple independent CIN errors", function () {

    const result = validateIdentifier("X17A10M12099PT001978B");

    const errors = result.errors.join(" ").toLowerCase();

    assert.equal(result.type, "CIN");
    assert.equal(result.isValid, false);

    assert.match(result.warnings.join(" "), /2099.*later than the current year/);

    const fields = [
        "listing status",
        "industry code",
        "state code",
        "company type",
        "registration number"
    ];

    for (const field of fields) {
        assert.ok(errors.includes(field), `Missing error for ${field}`);
    }
});

test("Report unexpected character positions", function () {

    const result = validateIdentifier("L17110 MH19@73PLC019786");

    const errors = result.errors.join(" ");

    assert.ok(errors.includes("position(s) 7"));
    assert.ok(errors.includes("position 12"));
});

test("Report multiple independent LLPIN errors", function () {

    const result = validateIdentifier("A1A_12B4");

    const errors = result.errors.join(" ").toLowerCase();

    assert.equal(result.isValid, false);
    assert.ok(errors.includes("alphabetic"));
    assert.ok(errors.includes("numeric"));
    assert.ok(errors.includes("hyphen"));
    assert.equal(result.suggestion, null);
});


// 9. LLPIN VALIDATION AND CORRECTIONS


const validLLPINs = [
    "AAA-0001",
    "AAA-1234",
    "ABC-9876",
    "SIE-0001",
    "aaa-1234",
    "  AAA-1234  "
];

for (const input of validLLPINs) {

    test(`Valid LLPIN: ${input}`, function () {

        const result = validateIdentifier(input);

        assert.equal(result.isValid, true);
        assert.equal(result.entity, "LLP");
        assert.equal(result.type, "LLPIN");
        assert.equal(result.state, null);
        assert.equal(result.year, null);
        assert.equal(result.listingStatus, null);
        assert.equal(result.originalInput, input);
    });
}

const correctionTests = [
    ["AAA1234", "AAA-1234"],
    ["AAA--1234", "AAA-1234"],
    ["AAA_1234", "AAA-1234"],
    ["AAA–1234", "AAA-1234"],
    ["AA A-1234", "AAA-1234"],
    ["AAA-12 34", "AAA-1234"],
    ["AAA - 1234", "AAA-1234"],
    ["A1A-1234", null],
    ["AAA-12B4", null],
    ["AA-1234", null]
];

for (const [input, suggestion] of correctionTests) {

    test(`Correction: ${input}`, function () {

        const result = validateIdentifier(input);

        assert.equal(result.isValid, false);
        assert.equal(result.originalInput, input);
        assert.equal(result.suggestion, suggestion);
    });
}


// ==================================================
// 10. BULK INPUT AND DUPLICATES
// ==================================================

test("Empty and whitespace-only input", function () {

    const output = validateList("\n   \n\t\n");

    assert.equal(output.results.length, 0);
    assert.equal(output.summary.total, 0);
});

test("Normalize input while preserving the original", function () {

    const input = "  l17110mh1973plc019786  ";
    const result = validateIdentifier(input);

    assert.equal(result.isValid, true);
    assert.equal(result.originalInput, input);
    assert.equal(result.identifier, "L17110MH1973PLC019786");
});

test("Duplicates ignore capitalization and outer whitespace", function () {

    const output = validateList("AAA-1234\naaa-1234\n  AAA-1234  ");

    assert.equal(output.summary.valid, 3);
    assert.equal(output.summary.duplicates, 2);

    assert.equal(output.results[0].isDuplicate, false);
    assert.equal(output.results[1].duplicateOf, 1);
    assert.equal(output.results[2].duplicateOf, 1);
});

test("Duplicate invalid identifiers remain invalid", function () {

    const output = validateList("AAA1234\nAAA1234");

    assert.equal(output.summary.invalid, 2);
    assert.equal(output.summary.duplicates, 1);
});

test("Preserve line numbers and support Windows line endings", function () {

    const output = validateList("\r\nAAA-1234\r\n\r\nAAA-1234");

    assert.equal(output.results[0].lineNumber, 2);
    assert.equal(output.results[1].lineNumber, 4);
    assert.equal(output.results[1].duplicateOf, 2);
});

test("Correct summary for mixed input", function () {

    const input = [
        "L17110MH1973PLC019786",
        "",
        "AAA-1234",
        "aaa-1234",
        "AAA1234",
        "U25209GJ1993NIL019235",
        "hello"
    ].join("\n");

    const output = validateList(input);

    assert.equal(output.summary.total, 6);
    assert.equal(output.summary.valid, 4);
    assert.equal(output.summary.invalid, 2);
    assert.equal(output.summary.duplicates, 1);
    assert.equal(output.summary.withWarnings, 1);
});

test("Multiple warnings count as one affected identifier", function () {

    const output = validateList("L17110ZZ1973XYZ019786");

    assert.equal(output.results[0].warnings.length, 2);
    assert.equal(output.summary.withWarnings, 1);
});


// Long input and Unicode regression checks

for (const input of ["AA😀-1234", "AAA-12😀4"]) {
    test("Count Unicode characters consistently in " + input, function () {
        const result = validateIdentifier(input);
        assert.equal(result.isValid, false);
        assert.equal(result.errors.length, 2);
        assert.ok(result.errors[0].includes("😀"));
        assert.ok(result.errors[1].includes("portion"));
    });
}

for (const separator of ["!", " ", "-"]) {
    test("Limit repeated positions for " + JSON.stringify(separator), function () {
        const input = "AAA" + separator.repeat(2000) + "1234";
        const result = validateIdentifier(input);
        const errors = result.errors.join(" ");
        assert.equal(result.isValid, false);
        assert.equal(result.originalInput, input);
        assert.ok(errors.includes("1990 more"));
        assert.ok(errors.length < 600);
        assert.equal(result.suggestion, "AAA-1234");
    });
}

test("Keep long invalid portions concise", function () {
    const result = validateIdentifier("AAA-" + "!".repeat(2000) + "1234");
    assert.equal(result.isValid, false);
    assert.ok(result.errors.join(" ").length < 800);
});

for (const size of [100, 101]) {
    test("Preview at " + size + " Unicode characters", function () {
        const input = "A".repeat(99) + "😀" + "B".repeat(size - 100);
        const preview = context.previewText(input);
        assert.equal(preview.length, size);
        assert.equal(preview.shortened, size > 100);
        assert.equal(preview.text, "A".repeat(99) + "😀");
    });
}

test("Matching previews do not cause false duplicates", function () {
    const prefix = "A".repeat(100);
    const output = validateList(prefix + "1\n" + prefix + "2");
    assert.equal(output.summary.duplicates, 0);
});

// FINAL TEST SUMMARY

const total = passed + failed;

console.log("\n---------- TEST SUMMARY ----------");
console.log("Total:", total);
console.log("Passed:", passed);
console.log("Failed:", failed);
console.log("Pass rate:", ((passed / total) * 100).toFixed(2) + "%");

if (failed > 0) {
    process.exitCode = 1;
}