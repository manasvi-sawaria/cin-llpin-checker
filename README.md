# CIN & LLPIN Checker

[Live Demo](https://manasvi-sawaria.github.io/cin-llpin-checker/)

A browser-based tool to validate Indian company and LLP identifiers in bulk. Paste one identifier per line to check its format and understand the information it contains.

## Features

- Validate multiple CINs and LLPINs together.
- Decode listing status, industry code, state, incorporation year, company type and registration number from CINs.
- Identify formatting errors and suggest corrections where possible.
- Detect duplicates and flag unusual or unrecognised codes.
- Preview the first 100 characters of long inputs alongside their actual length.
- Filter invalid entries and export results to Excel while preserving leading zeros.
- Responsive layout for desktop and mobile.

## How validation works

A CIN contains 21 characters across six components. An LLPIN follows the format `AAA-1234`.

I used letter and digit patterns with Levenshtein distance to identify likely malformed identifiers. Each identifier is then checked against its expected structure. The original input is preserved, and corrections are suggested without automatically changing it.

## Research and design decisions

I analysed master data downloaded from the MCA portal, covering 3,283,971 unique CINs and 607,837 unique LLPINs.

The analysis helped identify 47 state and jurisdiction codes, 13 company type codes and seven additional codes whose meanings could not be confirmed.

I kept warnings separate from validity to avoid rejecting potentially genuine historical identifiers. Unrecognised codes trigger a warning recommending verification against official MCA records.

The incorporation year must contain four digits. India introduced its first law for registering joint-stock companies in 1850. The earliest incorporation year observed in the MCA records examined was 1857. The checker flags years before 1857 and future years with a warning while accepting the four-digit format. For years before 1850, it also explains the historical context. These warnings reflect my research and are not official MCA rules.

I chose Excel over CSV after finding that Excel automatically removed leading zeros from numerical codes when opening CSV files.

## Tech stack and setup

Built with HTML, CSS, vanilla JavaScript and SheetJS. Hosted on GitHub Pages.

Clone or download the repository and open `index.html` in a browser. No installation or build step is required.

To run the 139 automated validation tests, install Node.js and run:

```bash
node tests.js
```

## Limitations

- A valid format does not confirm registration, legal existence or current company status.
- LLPINs do not encode listing status, state, incorporation year or company type.
- Unusual historical identifiers may require manual verification.

All validation happens locally in the browser without external API calls.

## References

- [MCA Corporate Data Management Portal](https://mcacdm.nic.in/company-master-details) — Company and LLP master data.
- [Annual Survey of Industries Manual – Sections 3.3.3 and 3.3.3.1](https://mahaces.maharashtra.gov.in/files/survey/ASI%20Manual%202024-25.pdf#page=25) — CIN structure and company ownership codes.
- [Supreme Court judgment – Paragraphs 15.16 and 15.17](https://api.sci.gov.in/supremecourt/2020/212/212_2020_31_1503_27229_Judgement_26-Mar-2021.pdf#page=104) — History of company registration in India.
- [SheetJS Documentation](https://docs.sheetjs.com/) — Excel file generation and export.