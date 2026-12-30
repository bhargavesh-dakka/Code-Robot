---
id: integration-testing
world: python-foundations
title: Integration Testing
prerequisites: [unit-testing-with-pytest]
difficulty: intermediate
lab: integration-testing-lab
sources:
  - {title: "pytest docs: Flaky tests", url: "https://docs.pytest.org/en/stable/explanation/flaky.html"}
  - {title: "pytest docs: How to use fixtures", url: "https://docs.pytest.org/en/stable/how-to/fixtures.html"}
  - {title: "pytest docs: How to mark test functions with attributes", url: "https://docs.pytest.org/en/stable/how-to/mark.html"}
  - {title: "pytest docs: How to monkeypatch/mock modules and environments", url: "https://docs.pytest.org/en/stable/how-to/monkeypatch.html"}
  - {title: "pytest docs: Anatomy of a test", url: "https://docs.pytest.org/en/stable/explanation/anatomy.html"}
  - {title: "Python docs: unittest.mock, mock object library", url: "https://docs.python.org/3/library/unittest.mock.html"}
last_verified: 2026-12-30
questions:
  - id: q-integration-testing-1
    type: multiple_choice
    prompt: "A service and its repository each pass all their unit tests, yet the app saves users under the wrong key. What kind of test is designed to catch this?"
    options:
      - "A unit test that adds more assertions for the service alone"
      - "A test that replaces the repository with a mock that always succeeds"
      - "An integration test that runs the service and repository together"
      - "A unit test that only checks the service's log messages"
    correct: 2
  - id: q-integration-testing-2
    type: fill_blank
    prompt: "After registering a custom pytest ___ named integration on your tests, you can skip them with pytest -m \"not integration\"."
    accepted: [marker, markers, mark]
  - id: q-integration-testing-3
    type: ordering
    prompt: "Put the steps of an integration test that uses in-memory fakes in order."
    items:
      - "Create fresh fakes: an in-memory repository, a fake mailer and a fake clock"
      - "Wire the fakes into the real service"
      - "Call the service the way a real caller would"
      - "Assert on what the fakes hold: stored records and recorded messages"
  - id: q-integration-testing-4
    type: multiple_choice
    prompt: "According to the pytest docs, why are higher-level tests more likely to be flaky?"
    options:
      - "They always spawn threads, which pytest cannot run"
      - "pytest skips assertion rewriting for them"
      - "pytest runs them in random order by default"
      - "They depend on more state that has to be controlled"
    correct: 3
---
## What it is

An **integration test** checks that two or more parts of a program work correctly **together**. A unit test looks at one function or class on its own. An integration test looks at the **seam** between parts: the place where one component calls another and they must agree on names, data shapes, error behaviour and order of operations.

Related terms:

- **Component:** a piece of the system with its own job, such as a service, a repository or an HTTP client.
- **Dependency:** something a component uses to do its work.
- **Fake:** a lightweight working replacement for a dependency, for example a repository that keeps data in a dictionary instead of a database. (People use words like fake, stub and mock loosely, so check what a team means by them.)
- **Test double:** any stand-in used during a test.

## Why it matters

Unit tests can all pass while the product is broken. Component A may return a dictionary with the key `email_address` while component B reads `email`. Each is correct against its own tests, and the mistake sits between them.

Integration tests find mistakes like these: wrong assumptions about data formats, wrong call order, error handling that never fires because the other side reports failure in a different way, and wiring that nobody tested.

## When to use it

- A feature spans several components (a signup that validates, stores a record and sends an email).
- You want to test how your code reacts when a dependency **fails**, such as a mail server being down.
- You are connecting to something external like a database, where only the real thing can confirm that your queries work.

Skip heavy integration tests for plain calculation, which unit tests cover faster and more precisely. If an integration test fails and you cannot tell which part is at fault, add unit tests lower down.

## How it works

The pytest docs split a test into **arrange, act, assert and cleanup**. Integration tests follow the same four steps with more to arrange:

1. **Arrange:** build the components, usually with fakes for the slow or unpredictable edges (storage, network, clock). Give the real component its dependencies through its constructor, so nothing needs global patching.
2. **Act:** call the entry point once, the way a caller would.
3. **Assert:** check results across the seam: what was returned, what the fake repository stored and what the fake mailer received.
4. **Cleanup:** leave nothing behind. With fixtures, fresh fakes per test make this automatic, and `yield` fixtures run teardown code afterwards.

Passing dependencies in, rather than patching them globally, is a design habit (not something the pytest docs prescribe) that keeps the wiring visible. When you cannot change the code, `monkeypatch.setattr` replaces an attribute for one test and undoes it afterwards.

## Types and variants

| Style | What is real | Trade-off |
|---|---|---|
| Fakes in memory | Your components; fake edges | Fast and repeatable, but the fake must behave like the real thing |
| Real dependency | Your components and, say, a real database | Higher confidence, slower, needs set-up and clean-up |
| Mock objects | Your component; `unittest.mock.Mock` objects record calls | Quick to write; asserts how something was called rather than what state resulted |
| End to end | The whole system | Most realistic, slowest, and hardest to diagnose |

The standard library's `unittest.mock` provides `Mock` objects that record how they were used and can be told to return values or raise exceptions (`side_effect`). pytest's marks help organise a suite. You register a custom marker such as `integration` in your configuration file (an unregistered mark triggers a warning), apply `@pytest.mark.integration`, and select tests with `-m`, for example `pytest -m "not integration"`. Splitting unit and integration suites is a strategy the pytest docs mention: use the quick unit suite as the merge gate, and watch the slower suite's results with extra care.

```ini
[pytest]
markers =
    integration: tests that run several components together
```

## Worked example

A `SignupService` takes a repository, a mailer and a clock. It lowercases the email, rejects duplicates, tries to send a welcome email, and stores the user with a flag saying whether the email went out. The test supplies in-memory fakes:

```python
import pytest

from signup import DuplicateEmail, SignupService


class FakeClock:
    def __init__(self, now):
        self._now = now

    def now(self):
        return self._now


class InMemoryUserRepo:
    def __init__(self):
        self._users = {}

    def exists(self, email):
        return email in self._users

    def save(self, user):
        self._users[user["email"]] = dict(user)

    def get(self, email):
        user = self._users.get(email)
        return dict(user) if user else None


class FakeMailer:
    def __init__(self):
        self.sent = []
        self.down = False

    def send(self, to, subject):
        if self.down:
            raise ConnectionError("smtp down")
        self.sent.append((to, subject))


@pytest.fixture
def repo():
    return InMemoryUserRepo()


@pytest.fixture
def mailer():
    return FakeMailer()


@pytest.fixture
def service(repo, mailer):
    return SignupService(repo, mailer, FakeClock(1000))


@pytest.mark.integration
def test_register_stores_user_and_sends_welcome(service, repo, mailer):
    service.register(" Ann@Example.com ")

    assert repo.get("ann@example.com") == {
        "email": "ann@example.com",
        "created_at": 1000,
        "welcome_sent": True,
    }
    assert mailer.sent == [("ann@example.com", "Welcome!")]


@pytest.mark.integration
def test_duplicate_is_rejected_and_not_mailed_twice(service, mailer):
    service.register("ann@example.com")
    with pytest.raises(DuplicateEmail):
        service.register("ANN@example.com")
    assert len(mailer.sent) == 1


@pytest.mark.integration
def test_mail_outage_still_saves_the_user(service, repo, mailer):
    mailer.down = True
    service.register("ann@example.com")
    assert repo.get("ann@example.com")["welcome_sent"] is False
```

We ran these three tests with pytest, with the `integration` marker registered as shown above, and they pass. Notice the design choices. Each test gets new fakes because function-scoped fixtures run once per test. The fake clock makes `created_at` an exact value. The fake repository copies dictionaries on save and read, like a real store would, so a test cannot pass by accident through shared references. The last test exercises the failure path across the seam.

## Common mistakes

- **Fakes that lie.** If the fake accepts input the real dependency rejects, the test passes and production fails. Keep fakes honest, and run a few tests against the real thing.
- **Shared state between tests.** The pytest docs say a flaky test usually relies on system state that is not controlled, for example data that another test left behind. Give every test fresh data.
- **Real clocks and sleeping.** Real time makes assertions timing-dependent. Inject a clock you control.
- **Mocking everything.** If every collaborator is a mock, the test only restates the implementation and never exercises the seam.
- **Testing too much at once.** The docs note that higher-level tests rely on more state and are more likely to be flaky and slower. Cover the logic with unit tests and keep integration tests for the seams.
- **Ignoring the failure path.** The most valuable integration test is often "what if the dependency raises?".

## Key takeaways

- Integration tests verify that components cooperate across their boundaries, which unit tests cannot show.
- Inject dependencies and use honest in-memory fakes so tests stay fast and repeatable.
- Arrange fresh components for every test, and assert on the state the fakes recorded.
- Mark integration tests so you can run or skip them separately.
- Always test at least one failure of a dependency.
