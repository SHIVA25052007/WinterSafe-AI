# WinterSafe SAM Practice — Local Setup Verification Report

- **Project:** `~/winter-hacks-practice/winter-safe-lambda-practice` (Ubuntu WSL 2, user `shiva`)
- **Verification date:** 2026-12-16, ~13:22–13:26 UTC (evening IST)
- **Scope:** Local-only verification of the existing SAM sample project.
- **Overall result:** **PASS** — the local environment is ready for development. No AWS deployment was performed and no paid AWS services were intentionally used.

## Status summary

| Area | Check | Status |
|---|---|---|
| A | Environment and tool versions | **PASS** |
| A | Docker daemon connectivity | **PASS** (observation: active context is `default`, not `ubuntu-docker`; same endpoint) |
| B | `sam validate --lint` | **PASS** |
| B | `sam build` | **PASS** |
| B | Handler / template wiring | **PASS** |
| C | `sam local invoke` (no event) | **PASS** |
| C | `sam local invoke --event events/event.json` | **PASS** |
| D | Local API `GET /hello` via curl | **PASS** |
| D | Local API stopped safely | **PASS** |
| E | Virtual environment and dependencies | **PASS** |
| E | Unit tests (`python -m pytest tests/unit/ -v`) | **PASS** — 1 passed |
| E | Integration tests | **NOT RUN** — require a deployed AWS stack and AWS credentials |
| F | Local logging and debug output | **PASS** (interactive breakpoint attachment not exercised) |
| G | Project structure and file integrity | **PASS** |
| G | Accidental deployment artifacts / credentials check | **PASS** — none found |
| — | AWS deployment / paid AWS services | **NOT RUN** — prohibited by the ₹0 rules |

---

## 1. Environment verification results

| Item | Observed result | Status |
|---|---|---|
| WSL distribution / kernel | Ubuntu 26.04.1 LTS; `6.18.58.1-microsoft-standard-WSL2`; user `shiva`; `HOME=/home/shiva` | **PASS** |
| Python | `Python 3.14.4` at `/usr/bin/python3` | **PASS** |
| pip | `pip 25.1.1` from `/usr/lib/python3/dist-packages/pip (python 3.14)` | **PASS** |
| Virtual environment Python | `Python 3.14.4` at `/home/shiva/winter-hacks-practice/.venv/bin/python`; pip 25.1.1 | **PASS** |
| Git | `git version 2.53.0` at `/usr/bin/git` | **PASS** |
| AWS CLI | `aws-cli/2.31.35 Python/3.14.4 Linux/6.18.58.1-microsoft-standard-WSL2 source/x86_64.ubuntu.26` at `/usr/bin/aws` | **PASS** |
| SAM CLI | `SAM CLI, version 1.175.0` at `/usr/local/bin/sam` | **PASS** |
| Docker CLI | `Docker version 29.10.1, build c48360f` at `/usr/bin/docker` | **PASS** |
| Node.js | `v22.22.1` at `/usr/bin/node` | **PASS** |
| npm | `9.2.0` at `/usr/bin/npm` | **PASS** |
| VS Code CLI on PATH | `/mnt/c/Users/HP/AppData/Local/Programs/Microsoft VS Code/bin/code` | **PASS** (GUI/extension integration not re-tested) |

Only `aws --version` was run with respect to the AWS CLI. No credentials were configured and no other AWS CLI command was executed.

## 2. Installed tool versions

| Tool / package | Version |
|---|---|
| Ubuntu | 26.04.1 LTS (WSL 2 kernel `6.18.58.1-microsoft-standard-WSL2`) |
| Python (system and `.venv`) | 3.14.4 |
| pip (system and `.venv`) | 25.1.1 |
| Git | 2.53.0 |
| AWS CLI | 2.31.35 |
| AWS SAM CLI | 1.175.0 |
| Docker CLI / Docker Engine | 29.10.1 (build c48360f) |
| Node.js | 22.22.1 |
| npm | 9.2.0 |
| pytest (`.venv`) | 9.2.0 |
| boto3 (`.venv`) | 1.45.1 |
| botocore (`.venv`) | 1.45.1 |
| requests (`.venv`) | 2.34.2 |
| requests bundled by `sam build` | 2.34.2 (with certifi 2026.11.20, charset_normalizer 3.5.3, idna 3.22, urllib3 2.8.0) |

## 3. Docker connectivity result

**Status: PASS**

- `docker context show` → `default` (active context, marked `*` in `docker context ls`).
- Context endpoints:
  - `default` (active) → `unix:///var/run/docker.sock`
  - `ubuntu-docker` → `unix:///var/run/docker.sock`
  - `desktop-linux` → `npipe:////./pipe/dockerDesktopLinuxEngine`
- Daemon connectivity confirmed with `docker info`:
  - `ServerVersion=29.10.1`, `OSType=linux`, `Architecture=x86_64`, `Containers=3`, `ContainersRunning=0`, `Images=4`.
- Existing images:
  - `public.ecr.aws/lambda/python:3.14-rapid-x86_64`
  - `public.ecr.aws/lambda/python:3.14-x86_64`
  - `hello-world:latest`
- During this session SAM reported `Local image is up-to-date` and used the cached public Lambda emulation image; no new image pull was needed.
- The 3 existing containers are exited `hello-world` containers from the earlier Docker verification. No containers were running before, during, or after testing, and SAM's temporary Lambda container was removed when the local server stopped.

**Observation:** The user-described context `ubuntu-docker` exists and points to `unix:///var/run/docker.sock`, but the active context is `default`, which points to the same Unix socket. Functionally there is no impact, so no global Docker configuration was changed. If you specifically want the named context active, run `docker context use ubuntu-docker` yourself (optional, not required).

## 4. SAM validation result

**Status: PASS**

Command (from the project directory):

```bash
sam validate --lint
```

Observed output:

```text
/home/shiva/winter-hacks-practice/winter-safe-lambda-practice/template.yaml is a valid SAM Template
VALIDATE_EXIT=0
```

## 5. SAM build result

**Status: PASS**

Command:

```bash
sam build
```

Observed result (exit code 0):

```text
Starting Build use cache
Manifest is not changed for (HelloWorldFunction), running incremental build
Building codeuri: /home/shiva/winter-hacks-practice/winter-safe-lambda-practice/hello_world runtime: python3.14 architecture: x86_64 functions: HelloWorldFunction
 Running PythonPipBuilder:CopySource
 Running PythonPipBuilder:CopySource

Build Succeeded

Built Artifacts  : .aws-sam/build
Built Template   : .aws-sam/build/template.yaml
```

Build verification:

- `.aws-sam/build/template.yaml` exists; built function `CodeUri` is `HelloWorldFunction`, handler `app.lambda_handler`, runtime `python3.14`, architecture `x86_64`.
- `.aws-sam/build/HelloWorldFunction/app.py` is byte-identical to `hello_world/app.py` (SHA-256 `a7aba51a902d207057807d58930f38d52e8ed5349c68a1245f75c72f4ff57808`).
- `hello_world/requirements.txt` (`requests`) was installed into the build directory: `requests`, `certifi`, `charset_normalizer`, `idna`, `urllib3` and their `.dist-info` folders are present.
- All original source files had identical SHA-256 checksums before and after `sam build`; nothing in the source tree was modified or removed.

**Handler / template correctness check — PASS:**

| Check | Result |
|---|---|
| Template `CodeUri: hello_world/` matches the `hello_world/` directory containing `app.py` | Correct |
| Template `Handler: app.lambda_handler` matches `def lambda_handler(event, context)` in `hello_world/app.py` | Correct |
| Template `Runtime: python3.14` matches the installed Python 3.14 and cached local Lambda image `public.ecr.aws/lambda/python:3.14-rapid-x86_64` | Correct |
| API event `Path: /hello`, `Method: get` matches the tested endpoint | Correct |
| `hello_world/app.py` compiles and returns `statusCode: 200` with JSON body `{"message": "hello world"}` | Correct |
| `events/event.json` and `samconfig.toml` are valid JSON / TOML | Correct |

No working project files needed to be rewritten.

## 6. Lambda invocation result

**Status: PASS** (both invocations)

| Invocation | Exit code | `statusCode` | `body` | RequestId | Duration |
|---|---|---|---|---|---|
| `sam local invoke` (no event) | 0 | 200 | `{"message": "hello world"}` | `069c3182-106f-40ca-94c7-0d47f09f293e` | 189.46 ms |
| `sam local invoke --event events/event.json` | 0 | 200 | `{"message": "hello world"}` | `f8b47442-1a0b-40f1-937f-adb483d9e314` | 67.00 ms |

Observed direct response (stdout) for both:

```json
{"statusCode": 200, "body": "{\"message\": \"hello world\"}"}
```

Parsed body in both cases: `{"message": "hello world"}`.

Typical runtime output on stderr for each invocation:

```text
No current session found, using default AWS::AccountId
Invoking app.lambda_handler (python3.14)
Local image is up-to-date
Using local image: public.ecr.aws/lambda/python:3.14-rapid-x86_64.

Mounting /home/shiva/winter-hacks-practice/winter-safe-lambda-practice/.aws-sam/build/HelloWorldFunction as /var/task:ro,delegated, inside runtime container
START RequestId: <id> Version: $LATEST
END RequestId: <id>
REPORT RequestId: <id>	Init Duration: 0.03–0.04 ms	Duration: 67.00–189.46 ms	Billed Duration: 67–190 ms	Memory Size: 128 MB	Max Memory Used: 128 MB
```

**Differences between the two invocation results:**

1. **Input event:** Without `--event`, SAM CLI assumes no event is supplied (per `sam local invoke --help`: "If this option is not specified, no event is assumed"). With `--event events/event.json`, the function receives the full API Gateway proxy event from `events/event.json` (resource `/hello`, headers, query string, request context, etc.).
2. **Function output:** Identical, because `lambda_handler` ignores the `event` argument and always returns the same fixed `statusCode: 200` payload.
3. **Execution metadata:** RequestIds, temporary Docker container IDs, and durations differ per run; the first invocation took 189.46 ms versus 67.00 ms for the second. This is normal startup/runtime variance and not an error.
4. **Meaning of "HTTP status":** Direct `sam local invoke` does not serve HTTP; `statusCode: 200` is a field inside the returned Lambda API Gateway proxy response.
5. **"Billed Duration" and "No current session found":** These are local SAM emulator messages. The billed duration is simulated local output and does not represent an AWS charge; no AWS session or credentials were used.
6. **Fixture note:** In `events/event.json` the top-level `"httpMethod"` is `"GET"` while `requestContext.httpMethod` is `"POST"`. This is the standard sample fixture and is harmless because the handler does not inspect the event. Left unchanged.

Additional invocations for logging/debug verification (`--log-file` and `--debug`) also exited 0 and returned the same `statusCode: 200` payload (details in Section 10).

## 7. Local API test result

**Status: PASS**

- Started locally with `sam local start-api --port 3000` from the project directory.
- Startup log showed `Mounting HelloWorldFunction at http://127.0.0.1:3000/hello [GET]`, `Running on http://127.0.0.1:3000`, and 1 warm container ready.
- `curl -sS -D - http://127.0.0.1:3000/hello` (exit code 0):

```http
HTTP/1.1 200 OK
Server: Werkzeug/3.1.9 Python/3.11.17
Content-Type: application/json
Content-Length: 26
Connection: close

{"message": "hello world"}
```

- Parsed JSON assertion: `{"message": "hello world"}` matched the expected value — **PASS**.
- Extra negative check: `GET /does-not-exist` returned `403` from the local API emulator (unmounted route), as expected — informational, not a failure.
- Server log captured the request (`"GET /hello HTTP/1.1" 200`) and Lambda `START` / `END` / `REPORT` lines (`Duration: 97.89 ms`, `Max Memory Used: 128 MB`).

**Safe shutdown — PASS:**

- Stopped the SAM CLI server by terminating its process group.
- After shutdown: no `sam local` processes remained; no listener on port 3000; `curl` failed to connect (exit code 7); `docker ps` showed no running containers. SAM removed its temporary warm Lambda container. Only the 3 pre-existing exited `hello-world` containers remain.

## 8. Unit test result

**Status: PASS**

Virtual environment verification:

- Activated `/home/shiva/winter-hacks-practice/.venv`; `which python` → `/home/shiva/winter-hacks-practice/.venv/bin/python`; `which pytest` → `/home/shiva/winter-hacks-practice/.venv/bin/pytest`.
- Python 3.14.4; `pytest` 9.2.0, `boto3` 1.45.1, `botocore` 1.45.1, `requests` 2.34.2 installed in the venv site-packages.
- `hello_world.app.lambda_handler` imported successfully.
- `tests/unit/ --collect-only` collected exactly 1 test.

Command run:

```bash
python -m pytest tests/unit/ -v
```

Observed output (exit code 0):

```text
============================= test session starts ==============================
platform linux -- Python 3.14.4, pytest-9.2.0, pluggy-1.7.0 -- /home/shiva/winter-hacks-practice/.venv/bin/python
cachedir: .pytest_cache
rootdir: /home/shiva/winter-hacks-practice/winter-safe-lambda-practice
collecting ... collected 1 item

tests/unit/test_handler.py::test_lambda_handler PASSED                   [100%]

============================== 1 passed in 0.01s ===============================
```

## 9. Integration test status and why it was not executed

**Status: NOT RUN**

File inspected: `tests/integration/test_api_gateway.py` (1 test collected with `--collect-only`; **not executed**).

| Test | Status |
|---|---|
| `tests/integration/test_api_gateway.py::TestApiGateway::test_api_gateway` | **NOT RUN** |

**Why it was excluded:**

1. Its `api_gateway_url` fixture requires the environment variable `AWS_SAM_STACK_NAME` (currently **not set**) and calls `boto3.client("cloudformation").describe_stacks(StackName=stack_name)`.
2. That requires a **deployed CloudFormation stack**, valid **AWS credentials**, and an AWS Region — none of which exist or are permitted here.
3. The test then sends `requests.get(api_gateway_url)` to the **deployed API Gateway URL** and asserts a live HTTP 200 response.
4. Running it would fail without a deployment, and making it pass would require `sam deploy` and creating billable AWS resources (API Gateway, Lambda, IAM role, etc.), which the ₹0 / no-AWS-changes rules strictly prohibit.

Note: do not run a bare `pytest` at the project root, because it would also collect `tests/integration/` and attempt those AWS-dependent steps. Use `python -m pytest tests/unit/ -v` for local testing.

## 10. Debugging and logging verification

**Status: PASS** (local logging and debug output verified; interactive breakpoint attachment was not exercised)

| Demonstration | Result |
|---|---|
| Inspect `sam local invoke` output | Response JSON is emitted on **stdout**; SAM operational messages and Lambda logs (`START` / `END` / `REPORT`, duration, memory) are emitted on **stderr**. Verified on all four local invocations. |
| Capture logs to a file: `sam local invoke --log-file /tmp/sam-local-checks/invoke_logfile.log --event events/event.json` | Exit 0; the log file contained `START`, `END`, `REPORT` lines and the response JSON `{"statusCode": 200, "body": "{\"message\": \"hello world\"}"}`. stdout was empty because the output was redirected into the log file. |
| Verbose diagnostics: `sam local invoke --debug --event events/event.json` | Exit 0; 163 lines of timestamped SAM CLI debug diagnostics on stderr (including `Invoking app.lambda_handler (python3.14)` and `Using local image: public.ecr.aws/lambda/python:3.14-rapid-x86_64.`) plus the normal response on stdout. RequestId `99e85a9c-f424-4495-bc92-6d8c177a721f`, duration 70.02 ms. |
| Local API logs | `sam local start-api` output captured to `/tmp/sam-api.log` showed container initialization, endpoint mounting, Werkzeug HTTP access logs (`GET /hello` → 200), and Lambda `START` / `END` / `REPORT` lines. |
| No-AWS verification | All local invocations and API requests ran against the cached public Lambda emulation image in local Docker, with no AWS credentials, config, region, or deployment. SAM printed `No current session found, using default AWS::AccountId`, confirming it used its local placeholder account rather than an AWS session. |

**How to view useful local logs (guidance):**

- **Function result vs. logs:** `sam local invoke ...` writes the function's return value to stdout and runtime/SAM logs to stderr. Redirect both (`> invoke.out 2> invoke.log`) or use `--log-file <path>` to capture runtime logs and response together.
- **Verbose troubleshooting:** add `--debug` to `sam local invoke` or `sam local start-api` to see detailed SAM CLI/Docker/container steps.
- **Local API server:** run `sam local start-api --port 3000` in the foreground (or redirect output with `tee` / `--log-file`) to watch access logs and Lambda `START`/`END`/`REPORT` lines as requests arrive. `--log-file` is also listed in `sam local start-api --help`.
- **Application logs:** the current handler emits no custom log lines. Adding `print(...)` or Python `logging` inside `lambda_handler` will make those lines appear in the local SAM output; this was not added because the sample does not need it.
- **Interactive debugger (not exercised):** both `sam local invoke --help` and `sam local start-api --help` list `-d/--debug-port`, `--debugger-path`, `--debug-args` (plus `--debug-function` for `start-api`). A typical local workflow is `sam local invoke -d 5858 --event events/event.json` and attaching VS Code / a Python debugger to port 5858. This requires debugger configuration that was not set up or tested in this session.
- **Do not use `sam logs` for local debugging:** `sam logs` targets deployed Lambda functions via AWS; local logs come from the local command output/`--log-file` shown above.

## 11. Issues encountered and how they were resolved

1. **PowerShell → WSL inline command quoting:** Passing multi-line bash with parentheses via `wsl -d Ubuntu -- bash -lc '...'` produced `/bin/bash: -c: line 4: syntax error near unexpected token '('` because quotes were mangled by the Windows/WSL argument boundary. **Resolution:** wrote each check as a `.sh` script in the temporary folder and ran it with `wsl -d Ubuntu -- bash /mnt/c/.../script.sh`. No project files were affected.
2. **Docker active context differs from the description:** Active context is `default`, not `ubuntu-docker`. Both resolve to `unix:///var/run/docker.sock`; daemon connectivity and all Docker/SAM operations succeeded. **Resolution:** reported as a non-blocking observation; no global Docker configuration was changed. Optional user action: `docker context use ubuntu-docker`.
3. **Pre-existing AWS CLI/SSO cache locations found during credential check:** In WSL, `~/.aws` is a symlink (created 14 Dec 2026) to `/mnt/c/Users/HP/.aws`. It contains only `cli/` and `sso/` cache directories. There is **no** `credentials` or `config` file in WSL or Windows `.aws`, and no AWS environment variables are set. Pre-existing cache files observed by name/metadata only: `cli/cache/session.db` and `sso/cache/kiro-auth-token.json`. **Resolution:** no contents were opened, printed, modified, or deleted; no action required for local SAM development.
4. **No failures occurred** in validation, build, local invocations, unit tests, or the local API test. The SAM messages `No current session found, using default AWS::AccountId` and `Billed Duration: ...` are normal local emulator output, not errors or charges.

## 12. Remaining tasks

- **Required for local development:** None. Local toolchain, build, invocations, API emulation, and unit tests are all working.
- **Integration tests:** remain **NOT RUN**. They can only run after a real stack is deployed with AWS credentials, which requires spending/budget authorization and is outside the ₹0 restriction. If you ever decide to deploy, review costs and give explicit authorization first.
- **Optional:** activate the `ubuntu-docker` context if you want it to be the current context (`docker context use ubuntu-docker`).
- **Optional:** set up an interactive debugger configuration (VS Code launch configuration / debugpy) if you want breakpoint debugging; local logging/debug flags already work.
- **Not started (by rule):** actual WinterSafe AI hackathon implementation — wait for the official start time.
- **Git:** the project folder is not a Git repository; no commit or push was made, as instructed.

## 13. Zero-cost and no-deployment confirmation

- **No AWS deployment was performed.** `sam deploy`, `sam sync`, `sam package`, and every other deployment or stack command were **not executed** (status: **NOT RUN**).
- **No AWS credentials were configured or modified.** `aws configure` and all other AWS CLI subcommands (except `aws --version`) were not executed.
- **No AWS resources were created or modified**, no CloudFormation stacks were created, no S3 buckets were created, no IAM roles were created, and no paid AWS services were started.
- **No billing settings, payment verification, or subscriptions** were touched.
- **No code was pushed to GitHub or published**, and no Git commit was created.
- **No paid services were intentionally used.** All execution was local: SAM CLI on WSL, local Docker containers from the already-cached public `public.ecr.aws/lambda/python:3.14-rapid-x86_64` image, localhost HTTP to `127.0.0.1:3000`, and local pytest. "Billed Duration" lines in SAM output are local emulation values, not AWS billing.
- **Configuration caution:** `samconfig.toml` is the untouched original SAM scaffold and contains pre-existing `[default.deploy.parameters]`, `[default.package.parameters]`, and `[default.sync.parameters]` sections (including `resolve_s3 = true` and `capabilities = "CAPABILITY_IAM"`). These are only configuration values and no stack was deployed with them. Running `sam deploy` or `sam sync` in the future would create real, potentially billable AWS resources; do not run them without explicit budget authorization.
- **Deployment-artifact check:** `.aws-sam/` contains only local build outputs (`build/`, `build.toml`, `cache/`, `deps/`); no packaged templates, deployment artifacts, or zip packages were found. No credential-like files or content patterns exist in the project.

---

## Appendix — Final project state and changes made

**Source files (all intact, checksums unchanged from start to finish):**

```text
.
├── .aws-sam/                     # generated by sam build (local artifacts only)
├── .gitignore
├── .pytest_cache/                # generated by pytest (cache)
├── LOCAL_SETUP_REPORT.md         # created by this verification (this file)
├── README.md                     # original sample README
├── __init__.py                   # empty (expected)
├── events/
│   └── event.json                # valid API Gateway proxy event
├── hello_world/
│   ├── __init__.py               # empty (expected)
│   ├── app.py                    # lambda_handler returns 200 / "hello world"
│   └── requirements.txt          # requests
├── samconfig.toml                # original SAM config (valid TOML)
├── template.yaml                 # valid SAM template
└── tests/
    ├── __init__.py               # empty (expected)
    ├── requirements.txt          # pytest, boto3, requests
    ├── integration/
    │   ├── __init__.py           # empty (expected)
    │   └── test_api_gateway.py   # NOT RUN (requires deployed stack)
    └── unit/
        ├── __init__.py           # empty (expected)
        └── test_handler.py       # PASSED (1 test)
```

- Missing or broken files: **none found**. The only zero-byte files are the package `__init__.py` files, which are expected to be empty.
- **Changes made:** only this report file (`LOCAL_SETUP_REPORT.md`) was added to the project. `sam build` refreshed the generated `.aws-sam/` build artifacts, and pytest refreshed `.pytest_cache/`/`__pycache__/` caches. No source, template, handler, event, test, or config file was modified, and no project files were deleted.
- Temporary helper scripts and logs used during verification were kept outside the project directory and removed afterward.
