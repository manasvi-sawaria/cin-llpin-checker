// ==================================================
// 1. SELECT HTML ELEMENTS
// ==================================================

const inputBox = document.getElementById("identifier-input");

const validateButton = document.getElementById("validate-btn");
const clearButton = document.getElementById("clear-btn");
const sampleButton = document.getElementById("sample-btn");

const identifierCount = document.getElementById("identifier-count");

const resultsSection = document.getElementById("results-section");
const resultsList = document.getElementById("results-list");

const summaryContainer = document.getElementById("summary");
const invalidFilter = document.getElementById("invalid-filter");

const exportButton = document.getElementById("export-btn");
const exportLabel = document.getElementById("export-label");

const loadMoreButton = document.getElementById("load-more-btn");


// ==================================================
// 2. APPLICATION STATE
// ==================================================

const PAGE_SIZE = 25;

let allResults = [];
let filteredResults = [];

let displayedCount = 0;


// ==================================================
// 3. SAMPLE DATA
// ==================================================

const sampleData = [
    "L17110MH1973PLC019786",
    "AAA-1234",
    "U72900TN2016OPC112987",
    "L99999MH1863PLC000002",
    "U25209GJ1993NIL019235",
    "AAA1234",
    "L17110MH1973PLC01978A",
    "AAA-1234"
];


// ==================================================
// 4. SVG ICONS
// ==================================================

// Each icon is defined using SVG path coordinates.
// The icon colour is controlled through CSS.

const iconPaths = {

    entity:
        "M4 21V5a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v16 " +
        "M17 9h3v12 M2 21h20 M8 7h1 M12 7h1 " +
        "M8 11h1 M12 11h1 M9 21v-5h3v5",

    listing:
        "M3 17l6-6 4 4 8-9 M15 6h6v6",

    state:
        "M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z " +
        "M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0",

    year:
        "M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5" +
        "a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z " +
        "M8 3v4 M16 3v4 M3 10h18 M8 14h2 M14 14h2 M8 17h2",

    company:
        "M4 7h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4" +
        "a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2Z " +
        "M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2 " +
        "M2 12h20 M10 12v3h4v-3",

    industry:
        "M3 21V5h4v9l6-4v4l8-5v12H3Z " +
        "M7 17h1 M12 17h1 M17 17h1",

    registration:
        "M5 9h15 M4 15h15 M10 3 6 21 M18 3l-4 18",

    valid:
        "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0 " +
        "M8 12l3 3 5-6",

    invalid:
        "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0 " +
        "M9 9l6 6 M15 9l-6 6",

    warning:
        "M10.3 4a2 2 0 0 1 3.4 0l8 14a2 2 0 0 1-1.7 3H4" +
        "a2 2 0 0 1-1.7-3Z M12 9v4 M12 17h.01",

    duplicate:
        "M9 8h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9" +
        "a2 2 0 0 1-2-2V10a2 2 0 0 1 2-2Z " +
        "M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9" +
        "a2 2 0 0 0 2 2h2",

    llp:
        "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2 " +
        "M13 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0 " +
        "M22 21v-2a4 4 0 0 0-3-3.87 " +
        "M16 3.13a4 4 0 0 1 0 7.75"
};


// Create an SVG icon by name.

function createIcon(name) {

    const namespace = "http://www.w3.org/2000/svg";

    const svg = document.createElementNS(namespace, "svg");

    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("width", "18");
    svg.setAttribute("height", "18");

    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "1.8");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");

    svg.setAttribute("aria-hidden", "true");

    const path = document.createElementNS(namespace, "path");

    path.setAttribute("d", iconPaths[name]);

    svg.appendChild(path);

    return svg;
}


// ==================================================
// 5. UPDATE INPUT COUNT AND BUTTONS
// ==================================================

function updateInputState() {

    const lines = inputBox.value.split(/\r\n|\n|\r/);

    let count = 0;

    for (const line of lines) {

        if (line.trim() !== "") {
            count++;
        }
    }

    identifierCount.textContent =
        count === 1 ? "1 identifier" : count + " identifiers";

    validateButton.disabled = count === 0;

    clearButton.disabled = inputBox.value.length === 0;

    sampleButton.hidden = count > 0;
}


// ==================================================
// 6. RESET PREVIOUS RESULTS
// ==================================================

function resetResults() {

    allResults = [];
    filteredResults = [];

    displayedCount = 0;

    resultsList.replaceChildren();
    summaryContainer.replaceChildren();

    resultsSection.hidden = true;

    invalidFilter.checked = false;

    loadMoreButton.hidden = true;

    exportButton.disabled = true;

    exportLabel.textContent = "Export Excel";
}


// ==================================================
// 7. VALIDATE USER INPUT
// ==================================================

function handleValidation() {

    if (inputBox.value.trim() === "") {
        return;
    }

    const output = validateList(inputBox.value);

    allResults = output.results;

    invalidFilter.checked = false;

    resultsSection.hidden = false;

    renderSummary(output.summary);

    applyFilter();
}


// ==================================================
// 8. DISPLAY RESULTS SUMMARY
// ==================================================

function addSummaryItem(count, label, className) {

    const item = document.createElement("span");

    item.className = "summary-item " + className;

    const number = document.createElement("strong");

    number.textContent = count;

    item.appendChild(number);

    item.append(label);

    summaryContainer.appendChild(item);
}


function renderSummary(summary) {

    summaryContainer.replaceChildren();

    addSummaryItem(
        summary.total,
        "Total",
        "summary-total"
    );

    addSummaryItem(
        summary.valid,
        "Valid format",
        "summary-valid"
    );

    addSummaryItem(
        summary.invalid,
        "Invalid",
        "summary-invalid"
    );

    if (summary.withWarnings > 0) {

        addSummaryItem(
            summary.withWarnings,
            "With warnings",
            "summary-warning"
        );
    }

    if (summary.duplicates > 0) {

        addSummaryItem(
            summary.duplicates,
            summary.duplicates === 1
                ? "Duplicate"
                : "Duplicates",
            "summary-duplicate"
        );
    }
}


// ==================================================
// 9. CREATE A COLOURED INFORMATION TILE
// ==================================================

function createDetail(label, value, type) {

    const detail = document.createElement("div");

    detail.className = "detail detail-" + type;


    // Company type occupies two columns.

    if (type === "company") {

        detail.classList.add("detail-wide");
    }


    // Field icon and label.

    const title = document.createElement("dt");

    title.appendChild(createIcon(type));

    title.append(label);


    // Field value.

    const content = document.createElement("dd");

    content.textContent = value;


    // Use monospace typography for numerical codes.

    if (type === "industry" || type === "registration") {

        content.classList.add("detail-code");
    }

    detail.appendChild(title);
    detail.appendChild(content);

    return detail;
}


// ==================================================
// 10. DISPLAY VALID CIN DETAILS
// ==================================================

function createCINDetails(result) {

    const grid = document.createElement("dl");

    grid.className = "details-grid";

    const state = result.state ||
        `Unrecognized (${result.stateCode})`;

    const companyType = result.companyType ||
        `Unrecognized (${result.companyTypeCode})`;


    // Label, value and icon/colour category.

    const details = [
        ["Entity", result.entity, "entity"],
        ["Listing", result.listingStatus, "listing"],
        ["State", state, "state"],
        ["Incorporation year", result.year, "year"],
        ["Company type", companyType, "company"],
        ["Industry code", result.industryCode, "industry"],
        ["Registration number", result.registrationNumber, "registration"]
    ];


    for (const [label, value, type] of details) {

        const tile = createDetail(label, value, type);

        grid.appendChild(tile);
    }

    return grid;
}


// ==================================================
// 11. DISPLAY VALID LLPIN DETAILS
// ==================================================

function createLLPINDetails() {

    const container = document.createElement("div");

    container.className = "llp-panel";

    container.appendChild(createIcon("llp"));


    const information = document.createElement("div");

    const entity = document.createElement("p");

    entity.className = "llp-description";

    entity.textContent = "Limited Liability Partnership";


    const description = document.createElement("p");

    description.className = "supporting-text";

    description.textContent =
        "State and incorporation year are not encoded in an LLPIN.";


    information.appendChild(entity);
    information.appendChild(description);

    container.appendChild(information);

    return container;
}


// ==================================================
// 12. CREATE ERROR AND WARNING PANELS
// ==================================================

function createMessageBox(messages, type) {

    const box = document.createElement("div");

    const heading = document.createElement("p");

    heading.className = "message-heading";


    if (type === "error") {

        box.className = "error-box";

        heading.appendChild(createIcon("invalid"));

        heading.append(
            messages.length === 1
                ? "Validation error"
                : "Validation errors"
        );

    } else {

        box.className = "warning-box";

        heading.appendChild(createIcon("warning"));

        heading.append(
            messages.length === 1
                ? "Warning"
                : "Warnings"
        );
    }


    const list = document.createElement("ul");

    list.className = "message-list";

    for (const message of messages) {

        const item = document.createElement("li");

        item.textContent = message;

        list.appendChild(item);
    }

    box.appendChild(heading);
    box.appendChild(list);

    return box;
}


// ==================================================
// 13. CREATE AN INDIVIDUAL RESULT CARD
// ==================================================

function createResultRow(result) {

    const row = document.createElement("article");

    row.className = "result-row";

    if (!result.isValid) {

        row.classList.add("result-invalid");
    }


    // ---------- Result header ----------

    const header = document.createElement("div");

    header.className = "result-header";

    const identity = document.createElement("div");

    identity.className = "result-identity";


    // ---------- Original line number ----------

    const lineNumber = document.createElement("span");

    lineNumber.className = "line-number";

    lineNumber.textContent =
        String(result.lineNumber).padStart(2, "0");

    lineNumber.setAttribute(
        "aria-label",
        "Line " + result.lineNumber
    );


    // ---------- Original identifier ----------

    const identifier = document.createElement("h3");

    identifier.className = "identifier";

    const preview = previewText(result.originalInput);
    identifier.textContent = preview.text + (preview.shortened ? "…" : "");

    identity.appendChild(lineNumber);
    identity.appendChild(identifier);


    // ---------- Validation status ----------

    const status = document.createElement("span");

    if (result.isValid) {

        status.className = "status status-valid";

        status.appendChild(createIcon("valid"));

        status.append("Valid format");

    } else {

        status.className = "status status-invalid";

        status.appendChild(createIcon("invalid"));

        status.append("Invalid");
    }

    header.appendChild(identity);
    header.appendChild(status);

    row.appendChild(header);


    // ---------- Result content ----------

    const content = document.createElement("div");

    content.className = "result-content";


    const notes = [];

    if (!result.isValid && (result.type === "CIN" || result.type === "LLPIN")) {
        notes.push("Likely " + result.type);
    }

    if (preview.shortened) {
        notes.push("Showing first 100 of " + preview.length + " characters");
    }

    if (notes.length > 0) {
        const note = document.createElement("p");
        note.className = "result-note";
        note.textContent = notes.join(" · ");
        content.appendChild(note);
    }

    // ---------- Decoded details or errors ----------

    if (result.isValid) {

        if (result.type === "CIN") {

            content.appendChild(
                createCINDetails(result)
            );

        } else if (result.type === "LLPIN") {

            content.appendChild(
                createLLPINDetails()
            );
        }

    } else {

        content.appendChild(
            createMessageBox(result.errors, "error")
        );
    }


    // ---------- Suggested correction ----------

    if (result.suggestion) {

        const suggestion = document.createElement("p");

        suggestion.className = "suggestion";

        suggestion.append("Suggested correction");

        const correction = document.createElement("code");

        correction.textContent = result.suggestion;

        suggestion.appendChild(correction);

        content.appendChild(suggestion);
    }


    // ---------- Warnings ----------

    if (result.warnings.length > 0) {

        content.appendChild(
            createMessageBox(result.warnings, "warning")
        );
    }


    // ---------- Duplicate information ----------

    if (result.isDuplicate) {

        const duplicate = document.createElement("p");

        duplicate.className = "duplicate-note";

        duplicate.appendChild(createIcon("duplicate"));

        duplicate.append(
            `Duplicate — first entered on line ${result.duplicateOf}.`
        );

        content.appendChild(duplicate);
    }


    row.appendChild(content);

    return row;
}


// ==================================================
// 14. FILTER RESULTS
// ==================================================

function applyFilter() {

    filteredResults = [];

    for (const result of allResults) {

        if (!invalidFilter.checked || !result.isValid) {

            filteredResults.push(result);
        }
    }

    resultsList.replaceChildren();

    displayedCount = 0;


    // Update Excel export button.

    exportButton.disabled = filteredResults.length === 0;

    exportLabel.textContent = invalidFilter.checked
        ? `Export invalid (${filteredResults.length})`
        : "Export Excel";


    // Handle empty filtered results.

    if (filteredResults.length === 0) {

        const empty = document.createElement("div");

        empty.className = "empty-results";

        empty.appendChild(createIcon("valid"));

        const message = document.createElement("p");

        message.textContent =
            "No invalid identifiers. All entries passed the format checks.";

        empty.appendChild(message);

        resultsList.appendChild(empty);

        loadMoreButton.hidden = true;

        return;
    }

    renderNextPage();
}


// ==================================================
// 15. DISPLAY RESULTS IN BATCHES
// ==================================================

function renderNextPage() {

    const end = Math.min(
        displayedCount + PAGE_SIZE,
        filteredResults.length
    );

    const fragment = document.createDocumentFragment();

    for (let i = displayedCount; i < end; i++) {

        const row = createResultRow(filteredResults[i]);

        fragment.appendChild(row);
    }

    resultsList.appendChild(fragment);

    displayedCount = end;

    const remaining = filteredResults.length - displayedCount;

    loadMoreButton.hidden = remaining === 0;

    if (remaining > 0) {

        loadMoreButton.textContent =
            `Load more (${remaining} remaining)`;
    }
}


// ==================================================
// 16. EXPORT RESULTS AS AN EXCEL FILE
// ==================================================

function prepareExcelValue(value) {
    const limit = 32767;

    // Preserve non-string values and text within Excel's limit.
    if (typeof value !== "string" || value.length <= limit) {
        return value;
    }

    const originalLength = characterCount(value);

    const notice = `[Truncated: ${originalLength} characters] `;

    // Reserve space for the notice and trailing ellipsis.
    let end = limit - notice.length - 1;

    // Avoid splitting a Unicode surrogate pair.
    if (/[\uD800-\uDBFF]/.test(value[end - 1])) {
        end--;
    }

    return notice + value.slice(0, end) + "…";
}

function exportExcel() {

    if (filteredResults.length === 0) {
        return;
    }


    // Check whether the local SheetJS library is available.

    if (typeof XLSX === "undefined") {

        alert(
            "The Excel export library could not be loaded. " +
            "Please refresh the page and try again."
        );

        return;
    }


    try {

        // ---------- Column headings ----------

        const headers = [
            "Line number",
            "Original identifier",
            "Normalized identifier",
            "Identifier type",
            "Entity",
            "Format status",
            "Listing status",
            "State code",
            "State",
            "Incorporation year",
            "Company type code",
            "Company type",
            "Industry code",
            "Registration number",
            "Errors",
            "Warnings",
            "Suggested correction",
            "Duplicate of line"
        ];


        // ---------- Prepare spreadsheet data ----------

        const rows = [headers];

        for (const result of filteredResults) {

            const row = [
                result.lineNumber,
                result.originalInput,
                result.identifier,
                result.type,
                result.entity ?? "",
                result.isValid ? "Valid format" : "Invalid",
                result.listingStatus ?? "",
                result.stateCode ?? "",
                result.state ?? "",
                result.year ?? "",
                result.companyTypeCode ?? "",
                result.companyType ?? "",

                // Preserve leading zeros as text.

                String(result.industryCode ?? ""),
                String(result.registrationNumber ?? ""),

                result.errors.join(" | "),
                result.warnings.join(" | "),
                result.suggestion ?? "",
                result.duplicateOf ?? ""
            ];

            rows.push(row.map(prepareExcelValue));
        }


        // ---------- Create worksheet ----------

        const worksheet = XLSX.utils.aoa_to_sheet(rows);


        // ---------- Set column widths ----------

        worksheet["!cols"] = [
            { wch: 14 },
            { wch: 28 },
            { wch: 28 },
            { wch: 18 },
            { wch: 15 },
            { wch: 18 },
            { wch: 18 },
            { wch: 14 },
            { wch: 32 },
            { wch: 22 },
            { wch: 22 },
            { wch: 45 },
            { wch: 18 },
            { wch: 24 },
            { wch: 65 },
            { wch: 65 },
            { wch: 25 },
            { wch: 22 }
        ];


        // ---------- Enable Excel column filters ----------

        worksheet["!autofilter"] = {
            ref: worksheet["!ref"]
        };


        // ---------- Create workbook ----------

        const workbook = XLSX.utils.book_new();

        const sheetName = invalidFilter.checked
            ? "Invalid Identifiers"
            : "Validation Results";

        XLSX.utils.book_append_sheet(
            workbook,
            worksheet,
            sheetName
        );


        // ---------- Generate local date ----------

        const today = new Date();

        const year = today.getFullYear();

        const month = String(
            today.getMonth() + 1
        ).padStart(2, "0");

        const day = String(
            today.getDate()
        ).padStart(2, "0");

        const date = `${year}-${month}-${day}`;


        // ---------- Generate filename ----------

        const fileName = invalidFilter.checked
            ? `cin-checker-invalid-${date}.xlsx`
            : `cin-checker-results-${date}.xlsx`;


        // ---------- Download Excel file ----------

        XLSX.writeFile(workbook, fileName, {
            compression: true
        });

    } catch (error) {

        console.error("Excel export failed:", error);

        alert(
            "Unable to export the Excel file. Please try again."
        );
    }
}


// ==================================================
// 17. EVENT LISTENERS
// ==================================================


// Update count and remove outdated results.

inputBox.addEventListener("input", function () {

    updateInputState();

    resetResults();
});


// Validate identifiers.

validateButton.addEventListener("click", handleValidation);


// Clear the input and previous results.

clearButton.addEventListener("click", function () {

    inputBox.value = "";

    resetResults();

    updateInputState();

    inputBox.focus();
});


// Populate and validate sample data.

sampleButton.addEventListener("click", function () {

    inputBox.value = sampleData.join("\n");

    updateInputState();

    handleValidation();
});


// Show invalid identifiers only.

invalidFilter.addEventListener("change", applyFilter);


// Load additional results.

loadMoreButton.addEventListener("click", renderNextPage);


// Export filtered results to Excel.

exportButton.addEventListener("click", exportExcel);


// Keyboard shortcut for validation.

inputBox.addEventListener("keydown", function (event) {

    if (
        (event.ctrlKey || event.metaKey) &&
        event.key === "Enter"
    ) {

        event.preventDefault();

        handleValidation();
    }
});


// ==================================================
// 18. INITIALIZE APPLICATION
// ==================================================

updateInputState();