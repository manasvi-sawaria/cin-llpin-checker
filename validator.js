// ==================================================
// IDENTIFICATION PATTERNS AND THRESHOLDS
// ==================================================

// L represents an English letter.
// D represents a numerical digit.

const CIN_PATTERN = "LDDDDDLLDDDDLLLDDDDDD";
const LLPIN_PATTERN = "LLLDDDD";

// Experimental thresholds for identifying malformed inputs.

const CIN_MAX_DISTANCE = 4;
const LLPIN_MAX_DISTANCE = 2;


// ==================================================
// 1. NORMALIZE INPUT
// ==================================================

function normalizeInput(input) {

    const originalInput = input;

    // Convert only lowercase English letters to uppercase.
    // Preserve internal spaces and special characters.

    const normalizedInput = input.trim().replace(
        /[a-z]/g,
        function (letter) {
            return letter.toUpperCase();
        }
    );

    return {
        originalInput: originalInput,
        normalizedInput: normalizedInput
    };
}


// ==================================================
// 2. CHECK FOR DIGITS
// ==================================================

function isDigits(value) {
    return /^[0-9]+$/.test(value);
}


// ==================================================
// 3. CHECK FOR ENGLISH LETTERS
// ==================================================

function isLetters(value) {
    return /^[A-Z]+$/.test(value);
}


// ==================================================
// 4. GENERATE THE SIMPLIFIED CHARACTER PATTERN
// ==================================================

function getPattern(identifier) {

    let pattern = "";

    for (let i = 0; i < identifier.length; i++) {

        const character = identifier[i];

        if (isLetters(character)) {
            pattern += "L";
        } else if (isDigits(character)) {
            pattern += "D";
        }
    }

    // Spaces and special characters are ignored only
    // while identifying the likely identifier type.

    return pattern;
}


// ==================================================
// 5. CALCULATE LEVENSHTEIN DISTANCE
// ==================================================

function levenshteinDistance(first, second) {

    const rows = first.length + 1;
    const columns = second.length + 1;

    const matrix = [];

    // Create the matrix and initialize the first column.

    for (let i = 0; i < rows; i++) {

        matrix[i] = [];
        matrix[i][0] = i;
    }

    // Initialize the first row.

    for (let j = 0; j < columns; j++) {

        matrix[0][j] = j;
    }

    // Calculate the minimum number of edits.

    for (let i = 1; i < rows; i++) {

        for (let j = 1; j < columns; j++) {

            if (first[i - 1] === second[j - 1]) {

                matrix[i][j] = matrix[i - 1][j - 1];

            } else {

                const deletion = matrix[i - 1][j] + 1;

                const insertion = matrix[i][j - 1] + 1;

                const substitution = matrix[i - 1][j - 1] + 1;

                matrix[i][j] = Math.min(
                    deletion,
                    insertion,
                    substitution
                );
            }
        }
    }

    return matrix[first.length][second.length];
}


// ==================================================
// 6. IDENTIFY THE LIKELY IDENTIFIER TYPE
// ==================================================

function identifyType(identifier) {

    if (identifier === "") {
        return "UNKNOWN";
    }


    // ---------- Legacy registration numbers ----------

    if (/^[0-9]{1,2}-[0-9]{4,6}$/.test(identifier)) {
        return "LEGACY";
    }


    // ---------- Generate simplified pattern ----------

    const pattern = getPattern(identifier);


    // ---------- Exact structural matches ----------

    if (pattern === CIN_PATTERN) {
        return "CIN";
    }

    if (pattern === LLPIN_PATTERN) {
        return "LLPIN";
    }


    // ---------- Calculate length differences ----------

    const cinLengthDifference = Math.abs(
        pattern.length - CIN_PATTERN.length
    );

    const llpinLengthDifference = Math.abs(
        pattern.length - LLPIN_PATTERN.length
    );


    // ---------- Possible CIN ----------

    if (cinLengthDifference <= CIN_MAX_DISTANCE) {

        const distance = levenshteinDistance(
            pattern,
            CIN_PATTERN
        );

        if (distance <= CIN_MAX_DISTANCE) {
            return "CIN";
        }
    }


    // ---------- Possible LLPIN ----------

    if (llpinLengthDifference <= LLPIN_MAX_DISTANCE) {

        const distance = levenshteinDistance(
            pattern,
            LLPIN_PATTERN
        );

        if (distance <= LLPIN_MAX_DISTANCE) {
            return "LLPIN";
        }
    }


    // ---------- Strong LLPIN separator clues ----------

    // Recognize an attempted LLPIN even when an entire
    // portion is missing or contains incorrect characters.

    if (
        /^[A-Z]{3}-$/.test(identifier) ||
        /^-[0-9]{4}$/.test(identifier) ||
        /^[A-Z0-9]{3}-[A-Z0-9]{4}$/.test(identifier)
    ) {
        return "LLPIN";
    }


    return "UNKNOWN";
}


// ==================================================
// 7. CREATE A STANDARD RESULT OBJECT
// ==================================================

function createResult(type, entity) {

    return {
        type: type,
        entity: entity,

        originalInput: null,
        identifier: null,

        isValid: false,

        listingStatus: null,
        industryCode: null,
        stateCode: null,
        state: null,
        year: null,
        companyTypeCode: null,
        companyType: null,
        registrationNumber: null,

        errors: [],
        warnings: [],
        suggestion: null,

        lineNumber: null,
        isDuplicate: false,
        duplicateOf: null
    };
}


// ==================================================
// 8. CHECK FOR INVALID CHARACTERS
// ==================================================

const POSITION_LIMIT = 10;

function formatPositions(items, total) {
    const remaining = total - items.length;
    let text = items.join(", ");

    if (remaining > 0) {
        text += " (and " + remaining + " more)";
    }

    return text;
}

// Keep position and length calculations consistent for non-BMP characters.
function characterCount(value) {
    let length = 0;
    for (const character of value) {
        length++;
    }
    return length;
}

function previewText(value) {
    let text = "";
    let length = 0;

    for (const character of value) {
        length++;
        if (length <= 100) {
            text += character;
        }
    }

    return { text, length, shortened: length > 100 };
}

function errorValue(value) {
    const preview = previewText(value);
    if (preview.shortened) {
        return preview.text + "… (" + preview.length + " characters)";
    }
    return value;
}

function checkInvalidCharacters(identifier, type, result) {

    const spacePositions = [];
    const invalidCharacters = [];
    let spaceCount = 0;
    let invalidCount = 0;

    // Use the character positions in the trimmed input,
    // before removing any internal formatting mistakes.

    const characters = Array.from(identifier);

    for (let i = 0; i < characters.length; i++) {

        const character = characters[i];
        const position = i + 1;

        if (isLetters(character) || isDigits(character)) {
            continue;
        }

        // A standard hyphen is allowed in LLPINs.
        // Its count and position are checked separately.

        if (type === "LLPIN" && character === "-") {
            continue;
        }

        if (/\s/.test(character)) {

            spaceCount++;
            if (spaceCount <= POSITION_LIMIT) {
                spacePositions.push(position);
            }

        } else {

            invalidCount++;
            if (invalidCount <= POSITION_LIMIT) {
                invalidCharacters.push(`"${character}" at position ${position}`);
            }
        }
    }


    // Report whitespace positions together.

    if (spacePositions.length > 0) {

        result.errors.push(
            `Unexpected whitespace at position(s) ${formatPositions(spacePositions, spaceCount)}.`
        );
    }


    // Report special characters together.

    if (invalidCharacters.length > 0) {

        result.errors.push(
            `Invalid character(s): ${formatPositions(invalidCharacters, invalidCount)}.`
        );
    }
}


// ==================================================
// 9. GROUP CONSECUTIVE LETTERS AND DIGITS
// ==================================================

function getCharacterGroups(identifier) {

    const groups = [];

    let currentGroup = "";
    let currentType = "";

    for (let i = 0; i < identifier.length; i++) {

        const character = identifier[i];

        let characterType = "";

        if (isLetters(character)) {

            characterType = "L";

        } else if (isDigits(character)) {

            characterType = "D";

        } else {

            // Grouping is unreliable when unexpected
            // characters interrupt the identifier.

            return [];
        }


        // Start a new group when the character type changes.

        if (characterType !== currentType) {

            if (currentGroup !== "") {

                groups.push({
                    type: currentType,
                    value: currentGroup
                });
            }

            currentGroup = character;
            currentType = characterType;

        } else {

            currentGroup += character;
        }
    }


    // Add the final group.

    if (currentGroup !== "") {

        groups.push({
            type: currentType,
            value: currentGroup
        });
    }

    return groups;
}


// ==================================================
// 10. VALIDATE AND DECODE A CIN
// ==================================================

function validateCIN(identifier) {

    const result = createResult("CIN", "Company");

    const length = characterCount(identifier);


    // ---------- Overall length ----------

    if (length !== 21) {

        result.errors.push(
            `CIN must contain exactly 21 characters. Received ${length}.`
        );
    }


    // ---------- Unexpected characters ----------

    checkInvalidCharacters(identifier, "CIN", result);


    // ---------- Expected component structure ----------

    const expectedTypes = ["L", "D", "L", "D", "L", "D"];

    const expectedLengths = [1, 5, 2, 4, 3, 6];

    const fieldNames = [
        "Listing status",
        "Industry code",
        "State code",
        "Incorporation year",
        "Company type",
        "Registration number"
    ];


    // ---------- Analyze the observed structure ----------

    const pattern = getPattern(identifier);

    const groups = getCharacterGroups(identifier);

    let recognizableGroups = groups.length === 6;

    if (recognizableGroups) {

        for (let i = 0; i < groups.length; i++) {

            if (groups[i].type !== expectedTypes[i]) {

                recognizableGroups = false;
                break;
            }
        }
    }


    // Count mismatched character positions for an identifier
    // containing exactly 21 alphanumeric characters.

    let positionMismatches = 0;

    if (length === 21 && pattern.length === 21) {

        for (let i = 0; i < CIN_PATTERN.length; i++) {

            if (pattern[i] !== CIN_PATTERN[i]) {
                positionMismatches++;
            }
        }
    }


    // Use grouping when boundaries appear shifted.
    // A single incorrect character is better handled
    // through normal positional validation.

    const useGroups =
        recognizableGroups &&
        (
            length !== 21 ||
            positionMismatches > 1
        );


    let fields = [];


    // ---------- Group-based extraction ----------

    if (useGroups) {

        for (let i = 0; i < groups.length; i++) {

            const value = groups[i].value;

            if (value.length !== expectedLengths[i]) {

                result.errors.push(
                    `${fieldNames[i]} appears to contain ${value.length} characters. Expected ${expectedLengths[i]}.`
                );

                // Avoid decoding an incorrectly sized field.

                fields.push(null);

            } else {

                fields.push(value);
            }
        }


    // ---------- Normal positional extraction ----------

    } else if (length === 21) {

        // Array.from keeps positions consistent for
        // unexpected Unicode characters.

        const characters = Array.from(identifier);

        fields = [
            characters.slice(0, 1).join(""),
            characters.slice(1, 6).join(""),
            characters.slice(6, 8).join(""),
            characters.slice(8, 12).join(""),
            characters.slice(12, 15).join(""),
            characters.slice(15, 21).join("")
        ];


    // ---------- Ambiguous structure ----------

    } else {

        result.errors.push(
            "The CIN components could not be separated reliably. Check for missing, extra or misplaced characters."
        );

        return result;
    }


    // ---------- Assign extracted components ----------

    const listingCode = fields[0];
    const industryCode = fields[1];
    const stateCode = fields[2];
    const yearString = fields[3];
    const companyTypeCode = fields[4];
    const registrationNumber = fields[5];


    // ---------- Listing status ----------

    if (listingCode !== null) {

        if (listingCode === "L" || listingCode === "U") {

            result.listingStatus = listingStatus[listingCode];

        } else {

            result.errors.push(
                `Invalid listing status "${listingCode}". The first character must be L (listed) or U (unlisted).`
            );
        }
    }


    // ---------- Industry code ----------

    if (industryCode !== null) {

        if (isDigits(industryCode)) {

            result.industryCode = industryCode;

        } else {

            result.errors.push(
                `Invalid industry code "${industryCode}". Characters 2-6 must contain five digits.`
            );
        }
    }


    // ---------- State code ----------

    if (stateCode !== null) {

        result.stateCode = stateCode;

        if (!isLetters(stateCode)) {

            result.errors.push(
                `Invalid state code "${stateCode}". Characters 7-8 must contain two English letters.`
            );

        } else if (stateCodes[stateCode] !== undefined) {

            result.state = stateCodes[stateCode];

        } else if (undocumentedStateCodes.includes(stateCode)) {

            result.warnings.push(
                `State code "${stateCode}" appears in MCA records, but its jurisdiction could not be confirmed.`
            );

        } else {

            result.warnings.push(
                `Unrecognized state code "${stateCode}". Check the original CIN or verify it with MCA.`
            );
        }
    }


    // ---------- Incorporation year ----------

    if (yearString !== null) {
        const currentYear = new Date().getFullYear();

        if (!/^[0-9]{4}$/.test(yearString)) {
            result.errors.push(
                `Invalid incorporation year "${yearString}". Characters 9-12 must contain four digits.`
            );
        } else {
            const year = Number(yearString);
            result.year = year;

            const format = `The year "${yearString}" follows the required four-digit format.`;
            const earliest = `The earliest incorporation year observed in the MCA records examined was ${EARLIEST_RECORDED_YEAR}.`;
            const check = "Please verify this year against official MCA records.";

            if (year < MIN_YEAR) {
                result.warnings.push(
                    `${format} However, India introduced its first law for registering joint-stock companies in ${MIN_YEAR}. ${earliest} ${check}`
                );
            } else if (year < EARLIEST_RECORDED_YEAR) {
                result.warnings.push(`${format} ${earliest} ${check}`);
            } else if (year > currentYear) {
                result.warnings.push(
                    `${format} However, it is later than the current year (${currentYear}). ${check}`
                );
            }
        }
    }

    // ---------- Company type ----------

    if (companyTypeCode !== null) {

        result.companyTypeCode = companyTypeCode;

        if (!isLetters(companyTypeCode)) {

            result.errors.push(
                `Invalid company type "${companyTypeCode}". Characters 13-15 must contain three English letters.`
            );

        } else if (companyTypes[companyTypeCode] !== undefined) {

            result.companyType = companyTypes[companyTypeCode];

        } else if (
            undocumentedCompanyTypes.includes(companyTypeCode)
        ) {

            result.warnings.push(
                `Company type code "${companyTypeCode}" appears in MCA records, but its meaning could not be confirmed.`
            );

        } else {

            result.warnings.push(
                `Unrecognized company type code "${companyTypeCode}". Check the original CIN or verify it with MCA.`
            );
        }
    }


    // ---------- Registration number ----------

    if (registrationNumber !== null) {

        if (isDigits(registrationNumber)) {

            result.registrationNumber = registrationNumber;

        } else {

            result.errors.push(
                `Invalid registration number "${registrationNumber}". Characters 16-21 must contain six digits.`
            );
        }
    }


    // ---------- Final validity ----------

    result.isValid = result.errors.length === 0;

    return result;
}


// ==================================================
// 11. VALIDATE AN LLPIN
// ==================================================

function validateLLPIN(identifier) {

    const result = createResult("LLPIN", "LLP");

    const length = characterCount(identifier);


    // ---------- Overall length ----------

    if (length !== 8) {

        result.errors.push(
            `LLPIN must contain exactly 8 characters. Received ${length}.`
        );
    }


    // ---------- Unexpected characters ----------

    checkInvalidCharacters(identifier, "LLPIN", result);


    // ---------- Locate hyphens ----------

    const hyphenPositions = [];
    let hyphenCount = 0;

    const characters = Array.from(identifier);

    for (let i = 0; i < characters.length; i++) {

        if (characters[i] === "-") {
            hyphenCount++;
            if (hyphenCount <= POSITION_LIMIT) {
                hyphenPositions.push(i + 1);
            }
        }
    }


    // Use a temporary copy for diagnosing the components.
    // Whitespace errors have already been recorded.

    const compact = identifier.replace(/\s/g, "");

    let letters = "";
    let digits = "";


    // ---------- Exactly one hyphen ----------

    if (hyphenCount === 1) {

        const parts = compact.split("-");

        letters = parts[0];
        digits = parts[1];

        if (hyphenPositions[0] !== 4) {

            result.errors.push(
                `Hyphen found at position ${hyphenPositions[0]}. Expected it at position 4.`
            );
        }


    // ---------- Multiple hyphens ----------

    } else if (hyphenCount > 1) {

        result.errors.push(
            `Expected exactly one hyphen. Found ${hyphenCount} at positions ${formatPositions(hyphenPositions, hyphenCount)}.`
        );

        // Consecutive hyphens can provide a recognizable boundary.

        const parts = compact.split(/-+/);

        if (parts.length === 2) {

            letters = parts[0];
            digits = parts[1];

        } else {

            // Multiple separate boundaries are ambiguous.

            return result;
        }


    // ---------- Missing or incorrect separator ----------

    } else {

        const separatorIndex = compact.search(/[^A-Z0-9]/);

        if (separatorIndex !== -1) {

            result.errors.push(
                "Use a standard hyphen (-) after the first three letters."
            );

            const parts = compact.split(/[^A-Z0-9]+/);

            if (parts.length === 2) {

                letters = parts[0];
                digits = parts[1];

            } else {

                return result;
            }

        } else {

            result.errors.push(
                "Missing hyphen after the first three letters."
            );

            // Use recognizable letter and digit groups
            // where possible.

            const groups = getCharacterGroups(compact);

            if (
                groups.length === 2 &&
                groups[0].type === "L" &&
                groups[1].type === "D"
            ) {

                letters = groups[0].value;
                digits = groups[1].value;

            } else {

                letters = compact.slice(0, 3);
                digits = compact.slice(3);
            }
        }
    }


    // ---------- Alphabetic portion ----------

    const letterCount = characterCount(letters);
    const digitCount = characterCount(digits);

    if (letterCount !== 3) {

        result.errors.push(
            `Expected three letters before the hyphen. Received ${letterCount} characters.`
        );
    }

    if (letterCount > 0 && !isLetters(letters)) {

        result.errors.push(
            `Invalid alphabetic portion "${errorValue(letters)}". Only English letters are allowed before the hyphen.`
        );
    }


    // ---------- Numeric portion ----------

    if (digitCount !== 4) {

        result.errors.push(
            `Expected four digits after the hyphen. Received ${digitCount} characters.`
        );
    }

    if (digitCount > 0 && !isDigits(digits)) {

        result.errors.push(
            `Invalid numeric portion "${errorValue(digits)}". Only digits are allowed after the hyphen.`
        );
    }


    // ---------- Suggested correction ----------

    // Suggest a correction only when the letters and digits
    // are already valid and the issue is formatting.

    if (
        result.errors.length > 0 &&
        letterCount === 3 &&
        digitCount === 4 &&
        isLetters(letters) &&
        isDigits(digits)
    ) {

        result.suggestion = letters + "-" + digits;
    }


    // ---------- Unusual numeric suffix ----------

    if (digits === "0000") {

        result.warnings.push(
            'The suffix "0000" was not found among the 607,837 LLPINs examined. Please verify this identifier with MCA.'
        );
    }


    // ---------- Final validity ----------

    result.isValid = result.errors.length === 0;

    return result;
}


// ==================================================
// 12. VALIDATE A SINGLE IDENTIFIER
// ==================================================

function validateIdentifier(input) {

    const normalized = normalizeInput(input);

    const identifier = normalized.normalizedInput;

    const type = identifyType(identifier);

    let result;


    if (type === "CIN") {

        result = validateCIN(identifier);

    } else if (type === "LLPIN") {

        result = validateLLPIN(identifier);

    } else if (type === "LEGACY") {

        result = createResult("LEGACY", null);

        result.errors.push(
            "This may be a legacy company registration number. Enter the complete 21-character CIN."
        );

    } else {

        result = createResult("UNKNOWN", null);

        if (identifier === "") {

            result.errors.push(
                "Please enter a CIN or LLPIN."
            );

        } else {

            result.errors.push(
                "Unrecognized identifier. Expected a 21-character CIN or an LLPIN in the format AAA-1234."
            );
        }
    }


    // Preserve both versions of the input.

    result.originalInput = normalized.originalInput;

    result.identifier = identifier;

    return result;
}


// ==================================================
// 13. VALIDATE MULTIPLE IDENTIFIERS
// ==================================================

function validateList(input) {

    const lines = input.split(/\r\n|\n|\r/);

    const results = [];

    const seenIdentifiers = new Map();

    let validCount = 0;
    let invalidCount = 0;
    let duplicateCount = 0;
    let warningCount = 0;


    for (let i = 0; i < lines.length; i++) {

        const line = lines[i];

        // Ignore blank lines.

        if (line.trim() === "") {
            continue;
        }

        const result = validateIdentifier(line);

        result.lineNumber = i + 1;


        // ---------- Duplicate detection ----------

        if (seenIdentifiers.has(result.identifier)) {

            result.isDuplicate = true;

            result.duplicateOf =
                seenIdentifiers.get(result.identifier);

            duplicateCount++;

        } else {

            seenIdentifiers.set(
                result.identifier,
                result.lineNumber
            );
        }


        // ---------- Summary counts ----------

        if (result.isValid) {
            validCount++;
        } else {
            invalidCount++;
        }

        if (result.warnings.length > 0) {
            warningCount++;
        }

        results.push(result);
    }


    return {
        results: results,

        summary: {
            total: results.length,
            valid: validCount,
            invalid: invalidCount,
            duplicates: duplicateCount,
            withWarnings: warningCount
        }
    };
}