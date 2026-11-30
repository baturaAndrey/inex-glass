# Action Required: santeh-hpl

## Before Implementation

- [ ] **Start Docker Desktop** — task 04 needs the local Postgres

## After Implementation (release, in this order)

- [ ] **Customer answers** — the 7 questions in `docs/inex/drafts/santeh-hpl-draft.md`; fill every `[…]`, resolve every `⟨?⟩`
- [ ] **Check СП 118.13330.2022 and СП 59.13330.2020** against the official texts (the numbers come from reprints)
- [ ] **Deploy, then run the `santeh-hpl` seed slice on prod** — after a DB dump, without `--force` (`docs/deploy.md` §9)
- [ ] **Publish both pages** in the admin
- [ ] **Navigation** — catalog column «Конструкции» and footer, in the admin (do not re-seed globals)
- [ ] **Add rows to `docs/inex/17-meta.md`**, perf and acceptance routes
- [ ] **inex.su redirects** — only after indexation: CSV, `rules.ts`, `12-migration-inex-su.md`

> Never run the `globals` seed with `--force` on prod: it erases the price snippets.
