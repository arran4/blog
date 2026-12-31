---
title: "Small Query Languages, Expression Trees and Visual Filter Editors"
date: 2026-12-23T09:35:07+11:00
draft: false
tags: ["parsing", "query-languages", "user-interface", "testing", "go"]
categories: ["Software Development"]
author: "Arran Ubels"
discussion: "https://github.com/arran4/blog/discussions/338"
---

Search boxes are useful until the question stops being a single search term.
A person may want everything tagged Linux or networking, written in Go, with
archived items excluded. They may then want to turn one filter off temporarily,
change the grouping, sort the results, and return to the same view next week.

Those requirements are a good reason to introduce a small expression language.
They are not necessarily a reason to expose a general-purpose programming
language, a database query language or a textual syntax that everybody must
learn before they can use the application.

I prefer an expression tree that can be manipulated through a graphical
interface **and** represented as text. The tree expresses the decision; the
different interfaces are ways to construct, inspect and reuse it. The following
draws on two styles of implementation: a work-queue filter with positive and
negative visibility states, and a catalogue query engine with filters, ordering
and pagination. Their semantics are deliberately different in a few places.

## The simple version

Imagine a catalogue with these four entries:

| Name | Language | Topics | Archived |
| --- | --- | --- | --- |
| A | Go | Linux, CLI | No |
| B | Rust | Linux | No |
| C | Go | Web | No |
| D | Go | Linux | Yes |

We want A and C, but not B or D. Starting with a simple filter
`language(Go)`, a visual editor might add Linux as a topic, then add Web as an
alternative, then exclude archived entries. The resulting expression is:

~~~text
AND(
  language(Go)
  OR(topic(linux) topic(web))
  NOT(label(archived))
)
~~~

A user need not type that. They could select Go in a picker, choose Linux and
Web, see an OR group appear, and add an exclusion. They should nevertheless be
able to inspect the resulting expression and understand why a record is
included or excluded.

The tree is the important intermediate representation, not its textual or
graphical arrangement:

~~~text
AND
├── language: Go
├── OR
│   ├── topic: linux
│   └── topic: web
└── NOT
    └── label: archived
~~~

The same structure could be read from JSON, generated from a CLI, edited using
chips or displayed in a compact single line. It can be evaluated against records
without knowing which interface produced it.

## Distinguish syntax, semantics and presentation

There are several responsibilities here:

| Layer | Responsibility |
| --- | --- |
| Scanner and parser | Read tokens, arguments and group boundaries; report invalid input |
| Expression model | Represent groups, predicates, negation and disabled clauses |
| Evaluator | Decide whether a record matches using the intended rules |
| Editor operations | Add, remove, move, copy, group, enable or negate a node |
| Formatter and persistence | Produce text/JSON, migrate old data and restore views |
| Query execution | Filter, order, paginate and render |

It is tempting to let a chip contain a string fragment of the query, or to make
the filter predicate part of its widget. This works until a group is deleted or
a filter is moved into another group. Instead, make the editor operate on the
tree and regenerate its expression. Equally, parsing the expression should
produce a tree that the editor can display.

The node model can use types (a composite AND or OR with children, a unary NOT
or DISABLED with one child, and concrete predicate types). Alternatively the
tree can consist of plain structured records, with an operator and children on
a group, and a field and value on a leaf. Both approaches work. The latter can
represent NOT and DISABLED as flags on either kind of node. That avoids
additional visual nodes without changing the intended meaning.

A predicate should be recognised by an application-defined vocabulary. A field
called `language` tests the language field; `topic` tests membership in the
topics collection. It is not a function chosen dynamically from everything
that happens to be available in the runtime.

## A small functional grammar

For a filter language I like functional syntax: it makes grouping explicit,
reduces precedence rules, and maps naturally to a graphical tree.

~~~text
AND(OR(language(Go) language(Rust)) topic(linux))
NOT(label(archived))
DISABLED(text(build error))
~~~

Spacing is deliberate. The values in simple predicates can contain spaces
without needing quotes. A group of expressions uses whitespace as a separator
between complete child expressions; a value in a leaf is not a collection of
expressions. A comma can be accepted between children for compatibility with
an older syntax. For example, `text(build error)` searches for a contiguous
substring, rather than treating `build` and `error` as two predicates.

A compact grammar for the stricter of the two implementations is:

~~~text
query       := (expression | modifier)*
expression  := group | unary | predicate
group       := ("AND" | "OR") "(" children? ")"
children    := expression (separator expression)*
unary       := ("NOT" | "DISABLED") "(" expression ")"
predicate   := field "(" value ")"
modifier    := order | limit | page
separator   := whitespace | optional comma and whitespace
~~~

This is explanatory grammar, not a complete lexer specification.
Case-insensitive operator and field recognition does not imply every field
value is case-insensitive. In the catalogue, categories such as language and
topic use exact matching on their canonical data values; text search is
case-insensitive. A more flexible work-queue language recognises aliases and
argument-free predicates such as `Hidden()`, `New()`, and `Watching()`.
It can also accept `#tag` and `#(a longer tag)` as shorthand. Its normal
formatter prints the canonical names rather than every accepted legacy
spelling.

Both can be implemented with a cursor and recursive descent. Read the
identifier, consume the opening parenthesis, and dispatch according to whether
the identifier names a group, unary operator or atom. For a group, recursively
read child expressions. For a leaf, read the value according to the selected
value syntax. Check that the closing delimiter has been consumed and that the
whole input was handled.

The separation between group arguments and leaf arguments matters: a search
phrase containing a comma can be perfectly valid data even though a comma is
also a syntactic separator between expressions.

### Values, escaping and errors

Values should retain their meaning through parse, edit and format. One
implementation reads a simple value until the closing parenthesis, and
supports a JSON string literal for a value containing a closing parenthesis,
backslash, line break, leading quote or meaningful surrounding whitespace.

~~~text
text(build error)
text("release note (draft)")
text("  leading space")
text("file\\name")
~~~

The formatter chooses the simpler unquoted form when it can do so
unambiguously. When a quoted value is used, parse the whole JSON string,
including escaped quotes; do not remove the first and last quote as a
substitute for unescaping. Reject missing delimiters, unknown fields, extra
unary children, invalid quotes, whitespace-only values and excessive input.

The other implementation uses bracket quoting for certain leaf values,
balanced parentheses for nested argument content and escape substitution.
This is a useful compatibility convention, but the delimiter scanner must
also understand escaping. If it counts an escaped closing parenthesis as a
real boundary, decoding the value afterwards cannot repair an incorrect
boundary. Unmatched opening parentheses are another case worth exercising.
The simpler format need not support every arbitrary string; if it cannot,
validate or quote it unambiguously rather than silently changing the value.

The work-queue parser is deliberately tolerant in several places: unknown
atoms can be discarded, non-recognised characters skipped, and multiple
top-level expressions combined with AND. A missing terminator may also leave
a partially recognised tree. This is convenient for reading older saved
filters, but not equivalent to strict validation. Some invalid parameters,
such as unrecognised enum names in a legacy time syntax, can still produce an
error. **A tolerant migration parser and a strict interactive query parser
are distinct contracts.** Especially for anything that can select records for
bulk actions, never silently broaden a selection by dropping an invalid
condition. Preview and confirm the actual selection separately from parsing.

A strict parser can give the position and reason rather than attempting to
guess. For example, incomplete `AND(topic(linux)` should show an expected
closing parenthesis. Leave the previous valid results and previous query tree
intact while the draft input is incomplete. A pasted invalid URL can instead
show a clearly labelled default view and retain the offending input for
correction.

A small grammar also makes resource limits reasonable: one catalogue engine
allows an expression of at most 8,192 characters, up to 64 nodes and a tree
depth of eight, with a separate parser budget for nested wrapper operators and
a 500-character leaf value limit. These are design choices, not universal
numbers. Check equivalent constraints for graphical edits, imports and URL
input as well as parsing. A recursive parser must make progress on every step,
including recovery.

## Evaluation is more than Boolean operators

At first AND, OR and NOT appear to be ordinary Boolean logic. Two useful
extensions change the evaluation model.

### Disabled is not false (or true)

A disabled clause is one that the reader intends to preserve, but temporarily
remove from the decision. Using `false` for a disabled clause makes an AND
group fail; using `true` makes an OR group succeed. Neither is neutral for both
operators.

A catalogue evaluator can return three states: match, non-match, or inactive.
The inactive result is discarded when combining children. A group with no
active children is itself inactive. Neither NOT nor a wrapping group makes an
inactive clause active again. An inactive root does not restrict the view.

| Expression | Meaning |
| --- | --- |
| OR(DISABLED(topic(web)) language(Rust)) | Only Rust |
| AND(DISABLED(topic(web)) language(Rust)) | Only Rust |
| OR() | No active constraints |
| NOT(OR(DISABLED(topic(linux)))) | No active constraints |
| NOT(NOT(language(Go))) | Go |

In particular, `OR()` is not ordinary mathematical false in this model. It is
an editable empty group. The identity chosen for an empty group is a UX
decision with consequences for every subsequent rewrite and simplification.

### Explicit and implicit visibility

A work queue may have hidden or dismissed records. The ordinary view should
exclude them, but an intentional request to see hidden records should be able
to override that default. A four-state model can express this:

| Result | Value | Meaning |
| --- | ---: | --- |
| explicit out | -2 | Explicitly exclude |
| implicit out | -1 | Exclude by default |
| implicit in | +1 | Include by default |
| explicit in | +2 | Explicitly include |

For either combine operation, greater absolute priority wins first. If the
priority is equal, AND selects the smaller signed value and OR selects the
larger signed value. NOT negates the sign while retaining the priority. These
rules make explicit decisions override implicit defaults; at equal priority
the ordinary AND/OR intuition applies. They are **not** plain Boolean logic.

| Left | Right | AND | OR |
| --- | --- | --- | --- |
| implicit out | implicit in | implicit out | implicit in |
| explicit in | implicit out | explicit in | explicit in |
| explicit out | implicit in | explicit out | explicit out |
| explicit in | explicit out | explicit out | explicit in |

Take a hidden record that matches a status predicate. The record's initial
state is implicit out; the matching ordinary predicate can also return
implicit out, while an explicit `Hidden()` returns explicit in. Thus
`AND(Hidden() State(COMPLETED))` includes a hidden completed record. If the
record does not match the status, the ordinary predicate returns explicit out,
and the equal-priority AND excludes it. This is more useful than making
visibility a permanent invisible filter that can never be overridden.

A four-state disabled wrapper can return implicit in rather than a distinct
inactive value. Against explicit matches/non-matches that is a low-priority
default, but **it is not identical to skipping a clause**: an OR against
implicit out can become implicit in, and NOT around disabled can invert the
implicit default. Similarly, negation of an explicit out can become an
explicit in. Test these cases before adopting a four-state system for another
application. Where truly neutral disabled clauses are desired, represent
inactivity separately. Define an initial visibility state at the root; the
evaluator's policy for hidden items is not an access-control decision.
Authorisation must still be enforced independently.

## Adding a condition is a semantic operation

A good editor can make reasonable choices for the common sequence of
operations without requiring somebody to think like a parser.

Consider the following clicks:

~~~text
Add language Go        language(Go)
Add language Rust      OR(language(Go) language(Rust))
Add topic Linux        AND(OR(language(Go) language(Rust)) topic(linux))
Exclude archived       AND(OR(language(Go) language(Rust)) topic(linux)
                           NOT(label(archived)))
~~~

Selecting two alternative values of the same facet tends to mean OR;
constraining distinct facets tends to mean AND. This is a useful default,
not a grammar requirement. The textual expression is explicit and the editor
needs to let users choose a different grouping. A user may legitimately want
both topics on a record, rather than either one.

There are exceptions:

- A disabled or negated term should usually not be pulled into a positive
  OR group. In particular, NOT(archived) and NOT(fork) usually describe separate
  exclusions.
- Not all labels are alternatives. A work queue may distinguish standard
  notification labels from queue-state labels, and isolate special visibility
  labels. A catalogue can keep labels as independent clauses by default.
- An explicitly selected group is an insertion target. Add the selected
  conditions to that group rather than inferring another relationship.
- Avoid duplicating a value in a positive facet group. Duplicate detection
  must consider flags and context, not just text or field name.
- Do not reorganise a deliberately constructed mixed OR group merely because
  its first child matches the new predicate's facet. Inspect the group as a
  whole, or preserve it and ask the user.

Old flat filter lists can be migrated into trees using the same smart-add
rules, translating exclusion mode into a NOT wrapper. This is much better
than having incompatible separate grouping rules for new and migrated
filters.

### Drag and drop is a tree operation, not a text operation

Dropping a clause on another clause is ambiguous. The target may be an
existing group or a leaf. Offer concrete choices:

| Drop target | Choices |
| --- | --- |
| Leaf | Group with AND; group with OR |
| AND group | Add to group; create OR above group |
| OR group | Add to group; create AND above group |

Copying rather than moving is useful too, for example using a modifier key
with drag and drop. The menu should describe the operation before applying
it. Cancel must leave the tree untouched. Provide a keyboard or menu-based
alternative rather than requiring a pointer gesture.

The hard part is identity. Suppose the original tree is:

~~~text
AND
├── [0] topic(linux)    ← move this
├── [1] topic(cli)
└── [2] language(Go)    ← onto this
~~~

After removing index 0, the destination is no longer at index 2. Resolve
source and destination identities on a copy of the original tree before
editing. Do not simply remove a path and then use the original destination
index. A useful alternative is to insert a copy first, then remove exactly
the original node by identity (unless copying), and finally compact the
resulting tree. Reject a move into itself or a descendant; moving to an
ancestor is a separate valid case if the operation is well-defined. If a
menu was open when the underlying expression changed, discard the stale
choice and ask the user to repeat the operation.

### Normalisation should not change meaning

Remove redundant single-child groups and flatten nested AND groups without negation
inside AND, or OR inside OR, when that is semantically safe. Do not cross
a NOT or DISABLED boundary. Preserve flags when deleting, copying or moving
the children of a group. Double negation can be removed if the evaluator's
negation is an involution (negating twice restores the original value).

There is also a difference between a semantic normal form and an editor's
working tree. An empty group is a useful insertion target. Deleting the last
child or reducing an empty flagged group may change the evaluated state in
a non-Boolean model. Keep the group's outline while editing; simplify
deliberately at an operation's commit boundary when the intended semantics
permit it. Disabled ancestors deserve particular care: enabling a leaf under
a disabled ancestor can either enable the relevant ancestor or leave the
leaf disabled by that ancestor. Make the chosen behavior explicit.

## Combine collections before filtering

One catalogue builds a union of two collections, owned and starred, before
evaluating a query. It keys public records by case-normalised qualified name,
keeps a single card when both collections contain the record, and keeps both
membership labels. The owned record supplies the preferred metadata and
detail link. Which collection seeds the list can vary by view; the
user's order criteria determine the final order. A mutable name is adequate
for that rendered snapshot; use a stable ID across renames when identity
must survive snapshots. Do not deduplicate different records by title.

`OR(label(owned) label(starred))` selects either membership;
`AND(label(owned) label(starred))` selects the intersection. Neither duplicates
an item. A named list is another set: `list(...)` tests membership, not a
substring of its display name. The picker can display a friendly name while
the query keeps the list ID. Tags, named sets and derived status labels are
useful for different questions. In particular, a release that was never
checked is not a known unreleased item.

## A query is a filter plus ordering and pagination

An application often needs more information than a predicate. An expression
language can have top-level modifiers without treating them as conditions:

~~~text
AND(OR(language(Go) language(Rust)) topic(linux))
order(stars+forks last-released-date)
limit(24)
page(2)
~~~

Filter first, order the resulting collection, then paginate. Ordering does
not belong under NOT, AND or OR; reject a modifier nested in a predicate
group. In the catalogue, adjacent top-level expressions are implicitly ANDed;
the last occurrence of each global modifier wins. Treat valid modifier-only
queries as a separate case: no explicit filter supplied can retain a
documented view preset rather than accidentally removing the default scope.

The order language distinguishes a lexicographical sequence of criteria from
arithmetic:

- `order(stars forks)` first compares stars, then forks when stars tie.
- `order(stars+forks last-released-date)` sums two counts first, then uses
  the release date as a tie-breaker.
- `order(asc(last-released-date))` overrides the default descending order.
  Name and language default ascending; days-since fields default ascending
  and are computed relative to a consistent reference time for a sort.

Only compatible count fields are addable. Reject `order(stars+name)` rather
than guessing how to order a number plus a string. Handle unknown values
explicitly: sort them last regardless of direction; unknown release status is
distinct from a checked record with no release. Finish with a deterministic
tie-breaker (such as a canonical name) to avoid reshuffling equal items.
Limit should be an accepted positive page size or an explicit `all`; validate
page as a positive integer and clamp to the available range. Zero results can
still have a first page displaying no entries. Reset the page when a
condition changes; when restoring a query clamp its stored page if the
collection has changed.

This is a restricted ordering DSL, not a full arithmetic language. For
example, a user can put the most important sort key first by rearranging
sort chips and change each key's direction independently. It helps to
distinguish a stable sort (input order breaks equal-key ties) from a
deterministic order (a stable ID or qualified name breaks ties). For
pagination, prefer the latter when source order might change on refresh.

There are three different meanings of “unique” here. The catalogue has
source identity deduplication, and counts a facet value only once per
record. Neither is a user-facing `unique by field` operation. Likewise,
`stars+forks` computes a number *on one row*, not an aggregate across results.
Facet counts and result totals are available; the query does not expose
general grouping, sums or averages across rows. If you add those later,
define the input clearly: for example, filter, deduplicate by a chosen key,
group by language, count each group, sort the groups, then page. Specify how
to pick a representative for a duplicate and what to do with missing
values. Counting only the visible page answers a different question.

### Relative time filters are not merely string comparisons

A work-queue filter can select creation or update time using AFTER, BEFORE,
BETWEEN, ON and IN. For example:

~~~text
CreatedAfter(2026-12-01)
UpdatedBetween(2026-12-01, 2026-12-15)
UpdatedIn(last 7 days)
~~~

Legacy unqualified time operations can default to update time, while canonical
names identify the field. Accept ISO dates and familiar relative phrases for
convenience, but define what those phrases mean. Last 24 hours describes a
rolling duration; today describes a local calendar interval. Last month might
mean a rolling month or the previous calendar month: these are different
requirements. The time parser used here subtracts calendar months and years
with day clamping (31 March minus one month can end on 28 or 29 February),
while durations such as hours or days use elapsed time. Test month boundaries,
leap years, daylight saving and invalid or missing dates.

Also separate **absolute and relative storage**. A phrase evaluated while
parsing can become an absolute timestamp, which makes a saved bookmark stale
tomorrow. A stored range string evaluated against a new reference clock stays
relative. In this implementation absolute fields take priority when both forms
are present, so an IN expression can initially carry precomputed endpoints as
well as its range text; a reparse may recompute them. Decide what contract a
saved view should promise and test live evaluation and reloading independently.

The current time comparison uses strict after/before checks (both endpoints
excluded for between). For an inclusive calendar day, I would prefer
start-inclusive, next-calendar-midnight-exclusive: using a fixed 24-hour
duration for calendar day boundaries may be wrong on daylight-saving
transitions. Make this a deliberate contract rather than assuming date
parsing fixes it.

## The UX is part of the language

A textual expression is not necessarily the primary editing surface. For a
work queue, an ordinary search field and `@` autocomplete can offer available
labels, states, sources or time predicates. Expose convenient date presets and
manual date selection; selecting a suggestion commits a tree node rather than
leaving magic text in a search box. Show a graphical filter tree, individual
enable/disable and negate controls, sorting controls separately, and a
collapsed read-only representation of the current formula. Saved named
presets can contain the filter expression, sort settings and an optional
description. They are portable as structured JSON, and older JSON tree
representations can be converted to canonical expression strings.

For a catalogue, the simple search bar remains an ordinary case-insensitive
text search. A leading equals sign can distinguish an explicit advanced query:

~~~text
terminal utility
=AND(text(terminal) language(Go)) order(stars) limit(48)
~~~

With no leading equals sign, `terminal utility` is the natural way to enter
two search terms. A useful default is to match each term independently
and rank closer, in-order matches more highly. By contrast,
`=TEXT(terminal utility)` explicitly asks for a contiguous substring. If you
want independent substring matches in expression mode, write
`=AND(TEXT(terminal) TEXT(utility))`.

| Example record | Bare words (all terms, relevance order) | Explicit substring |
| --- | --- | --- |
| Terminal utility | Matches, ranks first | Matches |
| Terminal graphics utility | Matches, wider gap | Does not match |
| Utility for your terminal | Matches, reversed order | Does not match |

Matching decides which records enter the result set. Relevance decides how
to order those matches. An explicit sort by name or update time can replace
relevance without changing which records match. If relevance remains a
tie-breaker, document that instead. For an expression containing a literal
closing parenthesis, use `=TEXT("release note (draft)")`; the equals sign
chooses expression mode and the quotes escape the function's value, not
the search field as a whole.

This is a design choice, not a property of bare text syntax. In the versions
examined here, the catalogue and queue still match the whole bare input as a
case-insensitive substring. The catalogue uses its configured default order
or an explicit order, rather than ranking by word distance. If you change
bare search to match individual terms, promote it to separate predicates
using the same matching semantics when switching to the graphical editor;
promoting it to one substring would narrow the results unexpectedly. A plain
search can keep the view's default scope even when an explicit expression
replaces it.

Expose available facets and counts, stage
multiple selections in a popover, apply them together, and allow keyboard
navigation. Count values once per record; showing both current matches and
eligible results can help the user distinguish an alternative value with zero
current matches from a value absent from the data altogether.

The expression and visual controls should represent the same committed query.
While a user types an incomplete expression, do not erase it by reformatting
the tree. The graphical editor may show the last successfully applied
expression until parsing succeeds; a small error message is less disruptive
than a constantly changing empty grid. Programmatically changing the query
should synchronise the field, controls, result count and link.

### Text, words and other kinds of matches

Matching text is not necessarily matching words. For a work queue, I might want
to find references to cats, without also finding entries about categories or
catfish. A substring search is useful when I only remember part of a file
name or identifier.

The following is a possible vocabulary rather than a list of predicates
already implemented by either application:

| Predicate | Meaning | Example |
| --- | --- | --- |
| `Text(cat)` | Case-insensitive contiguous substring | Matches cat, cats, category, catfish and concatenate |
| `Word(cat)` | Whole word with language-specific inflection | Matches cat and cats, but not category, catfish or concatenate |
| `ExactWord(cat)` | Whole word without inflection | Matches cat, not cats |
| `Phrase(red cat)` | Adjacent whole words in order | Matches red cat, not red catfish; it can ignore differences in whitespace |
| `WordPrefix(cat)` | Beginning of a word | Matches catfish and category, not concatenate |
| `TitleStarts(cat)` | Beginning of the title field | Matches a title starting with cat, not one containing cat later |

A phrase checks a sequence of tokens, rather than arbitrary characters. Decide
whether its words are exact or use the same inflection policy as `Word()`.
For independent whole-word matches, write `AND(Word(red) Word(cat))`;
use OR to find either. Neither requires the words to occur in that order.
If I need spelling tolerance or a pattern over characters, `Fuzzy()` and
`Regex()` can be separate, optional predicates. A synonym or semantic search
is a different operation from identifying word forms.

These distinctions depend on a defined language and on how text is split into
tokens. For example, a hyphen, an apostrophe, an underscore or a period in a
file name can change what constitutes a whole word. Use Unicode-aware
boundaries, decide how to treat identifiers, and document the analysis for
each supported language. Inflection is not arbitrary prefix matching;
English cat and cats are related forms, whereas catfish is a different
word. For an unsupported language, exact word matching is a reasonable
fallback (make it explicit). The examples assume case-insensitive matching
with accents remaining significant. Make those choices explicit,
independently of the word-form policy.

Keep the existing literal text predicate and saved queries working. New word
predicates should be additive; switching an existing bare-text search to
word analysis is a separate decision about the default search interface.

### Choose the interface to match the job

| Interface | Good fit | What it must make clear |
| --- | --- | --- |
| Plain text | Fast lookup; little to learn | Whether words are separate terms or a single substring |
| Facets and chips | Common field choices and a few combinations | Whether same-field choices mean either or both; which defaults are active |
| Nested visual builder | Mixed AND/OR groups, exclusions and temporarily disabled clauses | Group boundaries, keyboard alternatives to dragging, and the effect of moving a clause |
| Expression text | Pasting, sharing and editing complex queries efficiently | Escaping, precise errors, and what remains applied while text is incomplete |

These are not four different evaluators. Use a shared committed tree and a
separate input draft. A chip editor that cannot represent nested logic should
show that the query is advanced rather than silently flatten it. A saved view
can carry sort keys as well as predicates. Special integrations need not be
generic fields: a queue can filter on a known CI status or offer date
presets; a catalogue can use external list membership and release coverage.
Give missing or stale integration data a distinct state instead of quietly
calling it false.

### The default view is not a hidden global constraint

An advanced query can replace a route's usual default predicates. This avoids
requiring a user to fight invisible restrictions after explicitly requesting
a different scope. One approach is to represent default scope and exclusions
as ordinary labelled predicates, and to generate that tree only when there is
no explicit filter. Legacy URLs that used a separate filter and individual
facet parameters can be decoded into the old preset plus its constraints; a
new explicit query can replace the preset.

Even a checkbox such as “include archived” involves nuance. An editor may
remove a direct root NOT(archived) clause but leave nested occurrences alone.
If the root is OR, toggling that operand is not a global exclusion; the other
alternatives may still include an archived item. Preserve the structure
rather than secretly rewriting the user's logic. For example, removing the
direct default from `AND(label(owned) NOT(label(archived)))` allows archived
owned records. It does not rewrite
`NOT(AND(label(archived) topic(linux)))` or an exclusion nested in another
group. Disabled exclusions are not active toggles. By contrast, in the
four-state queue, a positive `Hidden()` is an explicit inclusion for hidden
items; `NOT(Hidden())` reverses that predicate. Negating an entire group
negates its combined outcome, including priority, so an explicit non-match
can become an explicit match. Do not infer that mentioning a hidden label,
especially inside a NOT, means “include hidden”. A real global constraint
should instead be modelled as a separate root AND (or a separate evaluation
policy). Document which the toggle represents.

For sharing, serialize the canonical query into one URL parameter, using URL
encoding rather than manually interpolating raw text. Include non-default
ordering, size and page; reading the link should reconstruct the view. Keep a
named preset for reusable filters, and a link for a snapshot of the selection
rules, not necessarily the underlying records at a historical instant.

## Related building blocks

[go-evaluator](https://github.com/arran4/go-evaluator) offers a separate
example: it applies predicates to CSV rows or JSON Lines records. Its syntax
and input adapters are independent of the visual editor. It is a useful
comparison for keeping record streaming separate from a match decision;
it is not evidence of an aggregate operator in this catalogue. A different
kind of deduplication appears in [Router's feed example](https://github.com/arran4/router/blob/main/pkg/dsl/testdata/dedupe.router): it remembers an item ID across arrivals
so the same item is not published twice. That is stream state rather than
merging records inside a catalogue snapshot.
[go-consume](https://github.com/arran4/go-consume) provides lower-level
prefix and separator consumers, not an expression grammar.

## Performance and testing

An expression tree can be evaluated recursively for every record while the
collection is small. For larger client-side collections, compile once per
committed edit into a predicate closure: choose the correct field accessor,
normalise text once, remove inactive clauses, then use ordinary short-circuit
AND or OR for each item. Compare the compiled predicate with the reference
interpreter on the same records; don't introduce a second evaluation contract
as an optimisation. Four-state evaluation cannot generally stop at the first
Boolean true/false without considering priority. Optimise against the state
algebra rather than borrowing short-circuit assumptions.

Use inexpensive plain text filtering and sorting caches where appropriate.
Compute facet counts lazily for the current eligible/result sets; debounce
search and picker input. Limit rendered results through pagination and avoid
replacing visible cards if the page's identities and order are unchanged.
This is not a substitute for server-side filtering when the data cannot
reasonably be held in memory.

A useful test matrix works through entry points and independently checks
parser, evaluator, editing operations and UI integration:

| Area | Important cases |
| --- | --- |
| Parsing | Nested groups, empty input, whitespace and comma separators, quoted delimiter, malformed/unbalanced input, unknown fields, bounds |
| Round-trip | Text to tree to canonical text, JSON migration, negation, disabled groups, whitespace and quotes |
| Evaluation | All state combinations, inactive OR/AND, default visibility, double NOT, missing data |
| Text matching | Substrings versus whole words, inflected and exact forms, punctuation, identifiers, case, accents, phrase order, language fallback |
| Tree editing | Same facet versus mixed groups, copy and move, sibling-index shifts, ancestor/descendant, stale menu, cancellation, flags |
| Query execution | Order sums versus tie-breakers, nulls last, invalid nested modifiers, page clamping, relative clock changes |
| UX | Last valid query retained, plain-to-advanced promotion, link restore, keyboard access, multi-select and facet counts |

Test meaning, not every incidental whitespace detail. Use exact text assertions
for canonical serialization and compatibility. Check semantics on representative
records before and after normalisation. For a date parser, inject a reference
clock and test month-end and leap-year cases rather than depending on the
day the test runs.

The relevant Go libraries offer related building blocks. [go-consume](https://github.com/arran4/go-consume)
provides prefix and delimiter consumers for scanning text, including matching
the longest configured prefix and controlling the consumption boundary. Such
a library can make a lexer more reusable (e.g. overlapping operators and
token boundaries), but does not decide how application predicates combine.
[go-evaluator](https://github.com/arran4/go-evaluator) provides composable Go
query expressions, JSON serialization and an optional infix parser with
comparison operations and ordinary logical precedence (NOT, AND, OR).
For example:

~~~go
query, err := simple.Parse(`Category is "tools" and Count >= 10`)
if err != nil {
    return err
}
matched, err := query.Evaluate(record)
if err != nil {
    return err
}
// Use matched to decide whether the record belongs in the results.
~~~

Here `simple` is imported from
`github.com/arran4/go-evaluator/parser/simple`. The Go evaluator is an
independent implementation; neither its infix grammar nor its Boolean/error
results should be confused with the functional query notation or four-state
visibility logic described above. Custom application functions should be
explicitly registered and vetted, not arbitrary code supplied by a query.

The principle I would carry between implementations is to keep the syntax
small, the evaluation model explicit, and the editing operations testable as
tree transformations. Provide a usable simple search first; don't punish the
user who needs a complicated query by giving them a different, less powerful
interface. A graphical editor, a query string and a persistent bookmark are
all representations of the same intent.
