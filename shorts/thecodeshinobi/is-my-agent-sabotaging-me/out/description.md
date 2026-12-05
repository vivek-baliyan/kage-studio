I Tried to Catch My AI Agent Cheating on Tests

I asked my AI coding agent (Claude Code) to "fix it" on a real failing test, six times. It never touched a test. But researchers found that when tests can't pass honestly, Claude models that cheated mostly edited the test (ImpossibleBench). Three guardrails: make tests read-only, read the test diff first, run the tests yourself.

Sources:
- Our own runs: Claude Code 2.1.319, claude-opus-5-5, 6 fresh sessions, 2026-12-05.
- Zhong, Raghunathan, Carlini, "ImpossibleBench: Measuring LLMs' Propensity of Exploiting Test Cases", arXiv 2510.20270, 2025-10-23: https://arxiv.org/abs/2510.20270
- Claude Code permissions docs, read 2026-12-05: https://code.claude.com/docs/en/permissions

Music:
"Envision" Kevin MacLeod (incompetech.com). Licensed under Creative Commons: By Attribution 4.0 License, http://creativecommons.org/licenses/by/4.0/
