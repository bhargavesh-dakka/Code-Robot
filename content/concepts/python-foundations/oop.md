---
id: oop
world: python-foundations
title: OOP
prerequisites: []
difficulty: beginner
lab: oop-lab
sources:
  - {title: "Python Tutorial: Classes", url: "https://docs.python.org/3/tutorial/classes.html"}
  - {title: "Python Language Reference: Data model (object.__repr__)", url: "https://docs.python.org/3/reference/datamodel.html#object.__repr__"}
  - {title: "Python Library Reference: Built-in Functions (super)", url: "https://docs.python.org/3/library/functions.html#super"}
  - {title: "PEP 8: Style Guide for Python Code (Designing for Inheritance)", url: "https://peps.python.org/pep-0008/"}
last_verified: 2026-12-30
questions:
  - id: q-oop-1
    type: multiple_choice
    prompt: "A class defines `tricks = []` at class level, and its methods call `self.tricks.append(...)`. What goes wrong?"
    options:
      - "Nothing; each instance automatically gets its own copy of the list"
      - "Python raises an error because lists cannot be class attributes"
      - "All instances share one list, so one object's tricks show up on every object"
      - "The list is reset to empty each time a method is called"
    correct: 2
  - id: q-oop-2
    type: fill_blank
    prompt: "When a subclass defines a method with the same name as one in its base class, it ___ the base class method for instances of the subclass."
    accepted: [overrides, overrides it, override, overriding, replaces]
  - id: q-oop-3
    type: match_pairs
    prompt: "Match each Python idea to what it does."
    pairs:
      - ["__init__", "Sets up a new instance when the class is called"]
      - ["__repr__", "Gives an unambiguous, information-rich string for debugging"]
      - ["isinstance(obj, Base)", "True if obj's class is Base or a class derived from it"]
      - ["A leading underscore, as in _cache", "A convention marking a name as non-public"]
  - id: q-oop-4
    type: multiple_choice
    prompt: "Which statement about \"private\" attributes in Python is accurate?"
    options:
      - "A name with one leading underscore is enforced as private by the interpreter"
      - "Python enforces no data hiding; a leading underscore is only a naming convention"
      - "Only attributes created in __init__ can be read from outside the class"
      - "A name with two leading underscores can never be reached from outside the class"
    correct: 1
---
## What it is

**Object-oriented programming (OOP)** organises a program around **objects**: bundles of data and the functions that work on that data. A **class** is the blueprint. Calling the class creates an **instance**, one object of that type. The tutorial describes a class as a way of bundling data and functionality together; creating a class creates a new *type* of object.

Key terms:

- **Attribute:** any name after a dot, such as `pen.name`.
- **Data attribute (instance variable):** a value stored on one object.
- **Method:** a function that belongs to an object and works on it.
- **`self`:** the first parameter of a method. The instance is passed in for you. The name is only a convention, but following it makes your code easier for others to read.

## Why it matters

Programs grow. Without structure, related values travel around as loose variables and every function must know how they fit together. A class keeps the data and the rules for it in one place: a `Cart` knows how to total itself, so callers do not have to repeat that logic.

Classes also let different kinds of object answer the same question in their own way. A cart asks every product for `final_price()` without caring whether it is a plain product or one on sale.

## When to use it

- You have **state plus behaviour** that belong together: an account with a balance, a shopping cart, a connection.
- You need **several instances** of the same shape, each with its own data.
- You want a family of related types that share most behaviour.

You can skip classes for a one-off calculation: a plain function is simpler. For a record that only holds a few named values, the tutorial calls `dataclasses` the idiomatic approach:

```python
from dataclasses import dataclass


@dataclass
class Employee:
    name: str
    dept: str
    salary: int
```

## How it works

```python
class Dog:
    kind = "canine"             # class variable: shared by all instances

    def __init__(self, name):   # runs automatically when you call Dog("Fido")
        self.name = name        # instance variable: unique to this object

    def speak(self):
        return f"{self.name} says woof"


fido = Dog("Fido")
print(fido.speak())             # Fido says woof
```

1. Running the `class` statement creates a **class object**.
2. Calling it, `Dog("Fido")`, creates a new instance and runs `__init__` with the arguments.
3. `fido.speak()` is equivalent to `Dog.speak(fido)`: the instance becomes the first argument.
4. When you read an attribute, Python looks at the instance, then at its class. If the class has a base class, the search continues there.

**Inheritance** adds a base class in parentheses: `class SaleProduct(Product)`. If an attribute is not found in the class, Python looks in the base class. A subclass can **override** a method, and a method of the base class that calls another method on `self` will use the subclass's version. Inside a subclass, `super()` returns a proxy that delegates to the parent, which is handy for reusing the parent's `__init__`.

## Types and variants

| Idea | Use it for | Trade-off |
|---|---|---|
| Instance variable (`self.x`) | Data that differs per object | The usual choice |
| Class variable | Constants or data shared by all instances | Dangerous with mutable values such as lists |
| Inheritance | A subclass that really is a kind of its base | The subclass depends on the base class's behaviour |
| Multiple inheritance | Combining several bases | Python supports it, with a defined method resolution order; it is more complex |
| `dataclass` | Plain records | Little behaviour beyond holding data |

Nothing in Python enforces **private** attributes. The convention is that a name starting with one underscore (`_spam`) is non-public and may change without notice. A name starting with two underscores (`__spam`) is rewritten by **name mangling** to avoid clashes with subclasses, but it can still be reached. PEP 8 adds that for a simple public attribute you should just expose the attribute, and can switch to a property later if it needs behaviour.

## Worked example

A tiny shop model. `SaleProduct` inherits from `Product`, reuses its setup with `super()`, and overrides `final_price`. Prices are integer cents.

```python
class Product:
    def __init__(self, name, price_cents):
        self.name = name
        self.price_cents = price_cents

    def final_price(self):
        return self.price_cents

    def __repr__(self):
        return f"Product({self.name!r}, {self.price_cents})"


class SaleProduct(Product):
    def __init__(self, name, price_cents, percent_off):
        super().__init__(name, price_cents)
        self.percent_off = percent_off

    def final_price(self):
        return self.price_cents * (100 - self.percent_off) // 100

    def __repr__(self):
        return f"SaleProduct({self.name!r}, {self.price_cents}, {self.percent_off})"


items = [Product("Pen", 150), SaleProduct("Book", 1000, 10)]
for item in items:
    print(item, item.final_price())
print(isinstance(items[1], Product), isinstance(items[0], SaleProduct))
```

Output:

```text
Product('Pen', 150) 150
SaleProduct('Book', 1000, 10) 900
True False
```

The loop calls the same method on both items and gets each class's own answer. `isinstance` is true for an instance of the class **or of a class derived from it**, so the sale product counts as a `Product` but not the other way round.

The `__repr__` method matters too. The data model documentation says it should be information-rich and unambiguous, and, if possible, look like a valid expression that recreates the object. Without it you get a default such as `<__main__.Reverse object at 0x00A1DB50>` (the tutorial shows this form for an iterator class), which says nothing about the contents. If a class defines `__repr__` but not `__str__`, `__repr__` is used for both.

## Common mistakes

- **Sharing a mutable class variable.** The tutorial's example is a `tricks = []` class variable: every `Dog` appends to the same list. Create the list in `__init__` instead.
- **Forgetting `self`.** Inside a method, write `self.name` to reach instance data. There is no shorthand, so a bare `name` is just a local variable.
- **Skipping `super().__init__`.** When a subclass defines its own `__init__`, the base class one does not run automatically. If you do not call it, the base attributes are missing.
- **Treating underscores as security.** They signal intent. Anyone can still read the attribute, so do not store secrets that way.
- **Inheriting just to reuse code.** Use inheritance when the subclass really is a kind of its base. A plain function or an object held as an attribute is often simpler. This is design advice rather than a language rule.
- **Using `type(x) == Base` for checks.** PEP 8 recommends `isinstance`, which respects subclasses.

## Key takeaways

- A class bundles data and behaviour; calling it creates instances with their own data.
- `__init__` sets up an instance, and `self` is the instance inside a method.
- Subclasses inherit and can override methods; `super()` reaches the parent's version.
- Define `__repr__` so objects are easy to debug.
- Python has no enforced privacy: a leading underscore means "non-public by convention".
