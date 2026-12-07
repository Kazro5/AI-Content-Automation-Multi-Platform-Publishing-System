# Contributing

Thanks for your interest in the project. Bug reports, fixes, documentation and tests are
all welcome.

The project is licensed under the [MIT License](LICENSE). By submitting a contribution,
you agree that it is licensed under the same terms. Only submit code you wrote yourself or
that is available under a licence compatible with MIT, and say where any copied code
comes from.

By taking part you agree to follow the [Code of Conduct](CODE_OF_CONDUCT.md).

## Reporting bugs

Open an issue using the **Bug report** template and include:

- what you did, what you expected, and what happened;
- the relevant output of `docker compose logs backend` or the browser console;
- your operating system and, if relevant, Docker, Node.js and Python versions.

Remove secrets, tokens and personal data from logs before posting them.
**Security problems should not be reported in issues**: follow [SECURITY.md](SECURITY.md).

## Suggesting features

Open an issue using the **Feature request** template. Describe the problem first, then
the solution you have in mind.

## Where to start

The [developer guide](backend/docs/developer_guide.md) explains how a post flows through
the code and walks through common changes. Good places to contribute:

- **Smaller tasks:** add a platform to the registry (the guide has a worked example),
  improve an error message, add a test for an untested path, or fix a documentation gap
  you ran into while setting up.
- **Larger tasks:** connect a real platform API in the n8n publish workflow, real file
  upload, real media analysis, database migrations, or publishing several platforms at
  once from the review screen. Please open an issue first to agree on the approach.

See also [Known limitations](README.md#known-limitations).

## Development setup

Follow [Getting started](README.md#getting-started) to run the full stack. For backend
work you only need Python 3.12; the tests do not need Docker:

```bash
cd backend
python -m venv .venv
source .venv/bin/activate          # Windows PowerShell: .venv\Scripts\Activate.ps1
pip install -r requirements-dev.txt
python -m pytest
```

Open an issue before starting a large change, so the approach can be agreed first.

For the dashboard: `cd frontend && npm ci && npm run dev`.

## Branches and pull requests

1. Fork the repository and create a branch from `main`, named after the change, for
   example `fix/schedule-timezone` or `docs/n8n-setup`.
2. Keep each pull request to one logical change.
3. Add or update tests for any behaviour change, and update the documentation if setup,
   configuration or the API changes.
4. Run the checks below; CI runs the same ones.
5. Open the pull request and fill in the template. Link the issue it closes.

Commit messages use a short type prefix: `fix:`, `feat:`, `docs:`, `test:`, `build:`,
`security:`, `chore:`. Write the subject in the imperative ("add", not "added").

## Checks

```bash
# backend
cd backend
ruff check .
python -m pytest

# frontend
cd frontend
npm run lint
npm test
npm run build
```

## Coding conventions

**Backend**

- Keep the existing layout: routes in `app/api/routes`, database models in `app/models`,
  request and response schemas in `app/schemas`, logic shared between routes in
  `app/services`.
- Validate input in Pydantic schemas rather than inside route functions.
- Every endpoint must either require a logged-in user (`get_current_user`) and filter by
  that user, or be meant for n8n and require `require_n8n_secret`.
- Never pass client-supplied values to the filesystem, a shell or an external program.
- Do not log secrets, tokens or the content of users' posts.

**Frontend**

- Use `API_URL` from `src/lib/api.js`; do not hardcode backend addresses.
- Put logic that does not need React in `src/lib/` and cover it with tests in `tests/`.
- Show errors to the user instead of hiding them; do not display invented data.

**Tests**

- Test behaviour that a user or n8n can observe through the API, including failure cases.
- A test must fail if the behaviour it describes breaks; avoid tests that only check that
  code runs.
- Tests must not need network access or real credentials.

**Database**

There is no migration tool yet. If you change a model, update `backend/init_db.sql` too
and describe the manual upgrade step in the pull request.
