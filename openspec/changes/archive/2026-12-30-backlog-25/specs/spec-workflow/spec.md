## MODIFIED Requirements

### Requirement: Every agent commit passes the fast gates

A `git commit` run by an agent SHALL be refused unless formatting, lint, type checking and
the unit suite all pass. A gate that cannot run its checks SHALL refuse the commit, and a
refusal SHALL always exit with the code the agent harness treats as blocking. A refusal SHALL
show the agent the failing gate's own output, so the agent can see which file or test failed.

#### Scenario: A failing unit test

- **WHEN** an agent commits while a unit test fails
- **THEN** the commit is refused with exit code 2

#### Scenario: Dependencies not installed

- **WHEN** an agent commits in a checkout with no installed dependencies
- **THEN** the commit is refused with exit code 2 and told to run `pnpm install`

#### Scenario: A refusal names what failed

- **WHEN** any of the four gates fails and prints the failing file or test
- **THEN** the refusal the agent reads holds that output
