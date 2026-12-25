# Offline CIN and LLPIN validator design

[Claude shared conversation](https://claude.ai/share/232d44b0-b4f0-43a2-90fe-f5faafe034bb)

## User

i am building an offline cin and llpin validator using vanilla javascript. users can paste multiple identifiers in a single input box, one per line, and the application should identify, validate and decode each identifier.

i already have a data.js file containing recognised state codes, company type codes, listing statuses, undocumented codes and incorporation year limits.

a cin consists of exactly 21 characters in the following structure

L17110MH1973PLC019786

first character – l or u for listed or unlisted  
next 5 digits – industry code  
next 2 letters – state code  
next 4 digits – incorporation year  
next 3 letters – company type  
last 6 digits – registration number

an llpin consists of exactly 8 characters in the following structure

AAA-1234

first 3 characters must be english letters  
followed by a standard hyphen  
followed by 4 digits

the main challenge im facing is identifying whether an incorrect input is an attempted cin, llpin or completely unrelated text before validating it.

for example

```text
AAA--1234
AAA-12-34
AAA-1234-
AA A-1234
AAA1234
AAA_1234
A1A_12B4
AAA-1
A1A1234
L17110M1973PLC019786
L17110MH1973PLCABCDEF
X17A10M12099PT001978B
11-57679
HELLO-2026
ABCDEFGHIJKLMNOPQRSTU
123456789012345678901
```

if i make the identification rules too strict, malformed identifiers get classified as unknown before reaching the validation logic. if i make them too flexible, random strings get classified as cin or llpin.

handling every possible mistake individually through multiple regex patterns and conditions is making the code unnecessarily complicated and there will always be more edge cases.

these are my requirements

identify the likely intended identifier type even when multiple mistakes exist  
classify genuinely unrelated inputs as unknown  
avoid relying on length alone for identification  
if a likely cin has incorrect length, return only a length error since shifted positions can lead to incorrect decoding  
if the cin length is correct, report all independent errors with reasons and preserve correctly decoded fields  
handle missing, incorrect and multiple hyphens, internal spaces and incorrect character types in llpins  
suggest corrections only when they are unambiguous  
preserve original input while accepting lowercase and trimming outer spaces  
treat unrecognised but structurally correct codes as valid format with warnings  
reject incorporation years before 1850 and future years  
preserve duplicates and flag them separately  
keep format validation independent of actual company existence

i want you to approach this problem from scratch and suggest a simple, smart, scalable and maintainable algorithm that handles these cases without hardcoding individual mistakes or writing endless conditions.

is there a better way to identify the intended format, or can identification and validation be combined intelligently?

feel free to challenge my assumptions. explain the possible approaches, their tradeoffs and limitations, and recommend the most suitable one. demonstrate how your proposed logic would handle the examples above.

keep the solution beginner friendly, efficient for bulk inputs and easy to explain in an interview. discuss the logic first before writing the complete code.

## Claude

Don't try to recognise mistakes. Measure how far an input is from each valid shape, then validate strictly. Identification is forgiving, validation isn't, and they stay separate.

One assumption to challenge first: intent can't always be known from text. HELLO-2026 could be a badly typed LLPIN. You can only choose a cutoff and accept some wrong calls at the edges.

### Approaches

| Approach | Good | Bad |
| --- | --- | --- |
| Regex per mistake | Easy to start | Combined mistakes multiply |
| Feature points (hyphen +2, starts with L +1) | Simple | Arbitrary weights; shifted characters break it |
| Shape + edit distance | One function handles missing, extra and wrong characters | Needs tuned cutoffs |
| ML classifier | Flexible | Needs data, hard to explain, overkill |

I'd use the third.

### Identification

Turn the input into a shape: uppercase it, drop punctuation and spaces, then write L for a letter and D for a digit.

```text
CIN mask:   LDDDDDLLDDDDLLLDDDDDD
LLPIN mask: LLLDDDD
AA A_1234 → LLLDDDD → distance 0
```

The distance is Levenshtein distance: the fewest insertions, deletions or substitutions needed to turn one shape into the other.

- CIN: distance ≤ 7, with at least 3 letters and 3 digits. A clean start of the mask (8+ characters) also counts, to catch truncated pastes.
- LLPIN: distance ≤ 3, with at least 1 letter and 1 digit, and at most 8 letters and digits.
- Otherwise: unknown.

The letter and digit minimums matter. 123456789012345678901 is only about 6 edits from the CIN mask, because the mask is mostly digits.

### Validation

CIN: check the length of the trimmed original. If it isn't 21, return only that error. Otherwise, loop over a field table (start, end, check) and collect every error. Unrecognised codes add warnings, and the year must fall between 1850 and the current year.

LLPIN: check two things independently:

- Characters: if there are 7 letters and digits, check 3 letters then 4 digits. If not, report only the count.
- Separators: expect exactly one -, after the third character. Report missing, extra, misplaced or wrong symbols, and spaces.

Suggestions: only remove or move separators, and only if the result is then valid. Never guess O → 0 or invent a missing character.

Duplicates: count the trimmed, uppercased lines in a Map, and keep every row.

### Your examples

| Input | Result |
| --- | --- |
| AAA--1234 | LLPIN: multiple hyphens; suggest AAA-1234 |
| AAA-12-34 | LLPIN: extra hyphen; suggest |
| AAA-1234- | LLPIN: extra hyphen; suggest |
| AA A-1234 | LLPIN: internal space; suggest |
| AAA1234 | LLPIN: missing hyphen; suggest |
| AAA_1234 | LLPIN: wrong separator; suggest |
| A1A_12B4 | LLPIN: separator, one bad letter, one bad digit |
| AAA-1 | LLPIN: needs 4 digits |
| A1A1234 | LLPIN: missing hyphen, bad letter |
| L17110M1973PLC019786 | CIN: length 20, expected 21 |
| L17110MH1973PLCABCDEF | CIN: registration number must be digits |
| X17A10M12099PT001978B | CIN: all six fields fail (2099 is a future year) |
| 11-57679 | Unknown: no letters |
| HELLO-2026 | Unknown: too many characters for an LLPIN |
| ABCDEFGHIJKLMNOPQRSTU | Unknown: no digits |
| 123456789012345678901 | Unknown: no letters |

### Limitations

- COVID-19 and ROOM-12 would be classed as LLPINs. Tightening the cutoff would also reject AAA-1.
- The cutoffs are judgement calls, so keep them in one config object and test them against your examples.
- The LLPIN size cap does use length, but only to rule things out, never as the sole evidence.

Speed isn't a concern: each line needs a few hundred simple operations at most. Mark very long lines unknown before comparing.

Interview version: "I classify by structural similarity, then validate by exact rules. New mistake types need no new regex."

If this logic works for you, the next step is four small functions: shape, distance, identify and validate.

## User

i think we can probably handle identification using levenshtein distance as you suggested, but i still have some concerns regarding verification.

if the cin length is incorrect, simply returning a length error and stopping there might not be enough since we can still identify other mistakes like internal spaces, special characters, extra hyphens or commas.

i was thinking we could compare the input with the expected pattern of each component and identify where something seems missing or incorrect. for example, if there is only one letter where the state code should have two, we could highlight that.

also, what if someone adds an extra character somewhere and misses another one elsewhere? the total length would still be 21 but the positions would be shifted, making fixed slicing unreliable.

similar ambiguities can occur with llpins too.

can we use levenshtein alignment for this as well or is there a simpler and smarter approach? how can we identify as many independent mistakes as possible without making incorrect assumptions or reporting misleading errors when multiple interpretations are possible?

think through different edge cases and suggest a practical and maintainable logic. lets discuss the approach first before writing any code.

## Claude

Yes, Levenshtein alignment works here, with one rule: report only what every best alignment agrees on. This also exposes a flaw in my earlier answer, which sliced any 21-character CIN at fixed positions.

Take L117110MH193PLC019786. It has 21 characters, and two explanations cost two edits each:

- two wrong characters at fixed positions
- an extra digit in the industry code and a missing digit in the year

You can't know which happened. But both read PLC and 019786 identically, so report those and mark characters 2–12 as unclear.

### CIN logic

1. Remove noise. Report each space, comma, hyphen or symbol with its original position. These findings are certain.
2. Align what's left against LDDDDDLLDDDDLLLDDDDDD, keeping the distance table.
3. Walk back through the table along every minimum-cost path. An extra character between two fields goes to the neighbour with the same type (letter or digit).
4. Compare the fields across paths:
   - Same value and valid: show it as a likely reading.
   - Same value but invalid: report why, such as "state code has 1 letter, expected 2".
   - Different values: "can't determine where the error is".

Cap the walk at about 200 paths. If you hit the cap, don't decode anything.

This handles L17110M1973PLC019786 well: every path gives state M, so you can say one state letter is missing, without guessing which.

This changes your "length error only" rule. I'd keep length as the headline and list the other findings below it. If that rule came from a spec you were given, follow the spec.

### LLPIN logic

Here the hyphen is a useful anchor, so try these in order:

1. If the cleaned text is exactly LLLDDDD, only the separator is wrong.
2. Otherwise, if there's exactly one hyphen, check each side separately. AAAA-123 becomes "4 letters, expected 3; 3 digits, expected 4".
3. Otherwise, use the same alignment function.

Plain alignment would call AAAA-123 one wrong character, because that's the cheapest edit. Cheapest doesn't mean what actually happened.

### Edge cases to test

| Case | Expected behaviour |
| --- | --- |
| L17110 MH1973,PLC019786 | Two separator errors, fields read normally |
| L17110MHH1973PLC019786 | State has 3 letters |
| L17110M#1973PLC019786 | Report the # and the short state; don't assume # replaced a letter |
| Two digits swapped | Undetectable if the result is still valid |
| Extra and missing digit in one field | Also undetectable |
| O typed for 0 | Report a wrong type, don't auto-correct |
| AA-A123 | The hyphen itself may be misplaced, so phrase errors as "before/after the hyphen" |

Known state and company codes could help rank tied readings, but I wouldn't use them to pick one. Your rules allow unrecognised codes, so a match isn't proof.

For structure, keep one field table (name, length, type, check) and build the masks from it. You then need an aligner, a function that compares paths and a validator. A valid input can skip alignment altogether.

Before coding, I'd settle one choice: should likely readings from a wrong-length CIN be shown with a warning or hidden? I'd show only the fields that every path agrees on, clearly labelled as unverified.

## User

there can be many wrong and ambigious possibilities can we anyway consider it all? or may be when unknown occurs we can invalid with expected format

## Claude

No, you can't cover every possibility, and you don't need to. When the app isn't sure, it should say so and show the expected format. A vague but correct message beats a precise wrong one.

I'd keep "unknown" separate from "invalid", though. In both cases the input fails, but they tell the user different things:

| Situation | What to show |
| --- | --- |
| Looks like neither | Unknown: "Not recognised as a CIN or LLPIN", plus both formats |
| Likely CIN, wrong length | Invalid CIN: the length and any stray symbols or spaces, plus the CIN format |
| Likely CIN, right length | Valid or invalid: check each field |
| Likely LLPIN | Valid or invalid: check the hyphen, letters and digits |

Expected formats:

CIN: L17110MH1973PLC019786 (21 characters)  
LLPIN: AAA-1234 (3 letters, hyphen, 4 digits)

This means you can drop the alignment path-walking I suggested. It's clever, but it adds a lot of code and testing for a small gain in error messages. Keep Levenshtein only for identification.

You need just one safeguard for shifted characters. If two neighbouring CIN fields have the wrong type of characters, add: "Characters may be missing or extra, so the decoded fields may be wrong." It won't catch every shift, but it's one condition and easy to explain.

In an interview you could say: "I report only what I can check reliably. I considered full alignment, but the extra complexity wasn't worth it."
