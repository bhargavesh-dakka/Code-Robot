---
id: clean-code
world: python-foundations
title: Clean Code
prerequisites: []
difficulty: beginner
lab: clean-code-lab
sources:
  - {title: "PEP 8: Style Guide for Python Code", url: "https://peps.python.org/pep-0008/"}
  - {title: "PEP 20: The Zen of Python", url: "https://peps.python.org/pep-0020/"}
last_verified: 2026-12-30
questions:
  - id: q-clean-code-1
    type: multiple_choice
    prompt: "Your team's own style guide disagrees with PEP 8 on line length. What does PEP 8 itself say about this situation?"
    options:
      - "PEP 8 always wins, because it is the official Python style"
      - "Project-specific guides take precedence for that project"
      - "The shorter limit always wins, to keep lines readable"
      - "Each developer should follow their own preference"
    correct: 1
  - id: q-clean-code-2
    type: fill_blank
    prompt: "By PEP 8 convention, a module-level constant such as the maximum retry count is written in ___ letters with underscores between words."
    accepted: [capital, capitals, uppercase, "upper case", "all capital", "all caps", caps, "all uppercase", "all capitals", "all capital letters", "capital letters", "upper-case"]
  - id: q-clean-code-3
    type: match_pairs
    prompt: "Match each readability problem to a common remedy."
    pairs:
      - ["An unexplained 5000 in the middle of an expression", "Give it a named constant"]
      - ["Four levels of nested if/else", "Return early to keep the code flat"]
      - ["One function that validates, calculates and prints", "Split it into small functions, each doing one job"]
      - ["The name d for a discount percentage", "Rename it to something descriptive such as discount_percent"]
  - id: q-clean-code-4
    type: multiple_choice
    prompt: "Which comment does PEP 8 say is distracting?"
    options:
      - "One that explains why a surprising adjustment is made, such as compensating for a border"
      - "One that states the obvious, such as incrementing x on the line `x = x + 1`"
      - "A docstring on a public function"
      - "A block comment indented to the level of the code it describes"
    correct: 1
---
## What it is

**Clean code** is code that other people, and you in six months, can read and change without effort. It is not a single rulebook. It is a set of widely used habits: choosing clear names, keeping functions small and focused, avoiding unexplained numbers, and keeping the structure flat.

For Python the most important written source is **PEP 8**, the style guide for the standard library, together with **PEP 20**, the "Zen of Python". PEP 8 states the reason plainly: code is read much more often than it is written. PEP 20 says it in three words: "Readability counts."

## Why it matters

Unclear code is slow to review, easy to break and hard to debug. A function called `f(a, b, c)` with nested `if` statements forces every reader to reverse-engineer it. A function called `order_total_cents(subtotal_cents, is_member, units)` explains itself.

Consistency matters as well. PEP 8 notes that consistency within a project is more important than consistency with the guide, and consistency within one module or function is the most important of all.

## When to use it

- When writing new code: name things well the first time; it is easier than renaming later.
- When you **touch** old code: leave it a bit clearer than you found it.
- During review: ask whether the next reader will understand this without asking you.

Clean code is a trade-off, not a goal in itself. PEP 8 says to know when to be inconsistent and to use your best judgment. Its good reasons to ignore a guideline include: following it would make the code less readable, you need to match surrounding code that already breaks it, or the code must stay compatible with older Python versions. It also says not to break backwards compatibility just to comply with the guide. Do not rewrite working code purely for style when nobody needs to change it.

## How it works

There is no algorithm, but several habits recur. Some are written conventions (PEP 8 or PEP 20); the rest are common practice. Each item says which.

1. **Names that say what and why.** Choosing descriptive names is common practice. The spelling rules are PEP 8: functions and variables use `lowercase_with_underscores`, classes use `CapWords`, constants use `UPPER_CASE_WITH_UNDERSCORES`. It also says never to use `l`, `O` or `I` as single-character names, because they look like digits in some fonts.
2. **No magic numbers.** An unexplained literal such as `5000` forces the reader to guess its meaning. Giving it a constant name documents it and gives you one place to change. PEP 8 only says how to spell constants; this habit is common practice.
3. **Flat structure with early returns.** PEP 20 says flat is better than nested. Checking the unusual case first and returning keeps the main path unindented. PEP 8 does not require this shape: its "correct" return examples show both an `if`/`else` and an early `return None`, and ask only that returns be consistent. Early returns are a common practice, not a PEP 8 rule.
4. **One job per function.** A function that validates, calculates and prints is hard to test and reuse. Many teams call this the single responsibility principle. It is a design heuristic and not part of PEP 8.
5. **Comments for the why.** PEP 8: comments that contradict the code are worse than none, and inline comments that state the obvious are distracting. Write docstrings for public modules, functions, classes and methods.
6. **Simple tests and idioms.** PEP 8 recommends `is None` (not `== None`), `if seq:` for empty sequences, and `if greeting:` instead of `if greeting == True:`.

## Types and variants

Not every guideline carries the same weight.

| Kind | Example | How firm |
|---|---|---|
| Written convention (PEP 8) | `snake_case` functions, 4-space indentation, UPPER_CASE constants | Strong default for Python; a project guide can override it |
| Language-level principle (PEP 20) | Simple is better than complex; explicit is better than implicit | A guide for judgment, not a checklist |
| Common practice | Small functions, no magic numbers, early returns | Widely used and useful, but use judgment |
| Team choice | Line length | PEP 8 says 79 characters, and allows teams to agree on up to 99 for code, keeping comments and docstrings at 72 |

Take line length. It looks like a rule, but PEP 8 itself says some teams strongly prefer a longer limit and may raise it. The "right" answer depends on the team.

## Worked example

A tangled function and its rewrite. Prices are in whole cents. Rules: members get 10% off, otherwise an order of 10 or more units gets 5% off. Shipping costs 499 unless the amount after the discount is at least 5000.

Before:

```python
def f(a, b, c):
    if a > 0:
        if b == True:
            d = 10
        else:
            if c >= 10:
                d = 5
            else:
                d = 0
        t = a - a * d // 100
        if t < 5000:
            t = t + 499
        return t
    else:
        return 0
```

After:

```python
MEMBER_DISCOUNT_PERCENT = 10
BULK_DISCOUNT_PERCENT = 5
BULK_MIN_UNITS = 10
FREE_SHIPPING_MIN_CENTS = 5000
SHIPPING_FEE_CENTS = 499


def discount_percent(is_member, units):
    if is_member:
        return MEMBER_DISCOUNT_PERCENT
    if units >= BULK_MIN_UNITS:
        return BULK_DISCOUNT_PERCENT
    return 0


def shipping_cents(amount_cents):
    if amount_cents >= FREE_SHIPPING_MIN_CENTS:
        return 0
    return SHIPPING_FEE_CENTS


def order_total_cents(subtotal_cents, is_member, units):
    if subtotal_cents <= 0:
        return 0
    percent = discount_percent(is_member, units)
    discounted = subtotal_cents - subtotal_cents * percent // 100
    return discounted + shipping_cents(discounted)
```

For a member ordering 5500 cents of goods, both versions return `5449`: the discount makes it 4950, which is under the free-shipping line, so the 499 fee applies. For 10000 cents they both return `9000`.

What improved: every number has a name, each rule can be tested alone, nesting is gone, and the rule "shipping depends on the discounted amount" is now visible in one line. Behaviour is unchanged, which is the point of refactoring. Check that with tests before and after.

## Common mistakes

- **Treating guidelines as laws.** PEP 8 calls itself a guide for consistency and readability and lists good reasons to break it.
- **Over-abstracting.** Ten one-line functions can be harder to follow than one clear function. PEP 20 also says simple is better than complex.
- **Comments that repeat the code, or that go stale.** A wrong comment misleads more than none.
- **Renaming and changing behaviour at once.** Refactor in small steps and keep behaviour fixed, so a test failure points at one change.
- **Mixing styles in one file.** Follow the style of the surrounding code and the project's agreed guide, even if you prefer another.
- **Naming constants for everything.** A `TWO = 2` constant adds noise. Name a value when its meaning is not obvious or when it may change.

## Key takeaways

- Code is read far more often than it is written, so optimise for the reader.
- Follow PEP 8 conventions for names, layout and comments, but remember project guides take precedence and judgment applies.
- Common habits help: descriptive names, named constants, flat code with early returns, small focused functions.
- Refactoring means improving structure without changing behaviour, so protect it with tests.
