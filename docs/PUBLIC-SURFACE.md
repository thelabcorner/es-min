# ESMIN - ExtendScript Minification for Adobe Illustrator

ESMIN is a UglifyJS-based pipeline that produces Illustrator-compatible .jsx and .jsxinc files. It extracts and restores Adobe preprocessor directives, resolves #include statements, scans for E4X and dynamic-reference risks, applies a verified conservative (or aggressive) configuration, repairs switch-case ASI bugs, runs a Node static check, and optionally validates original vs minified behavior inside Illustrator.

A minified script is only safe after the differential harness passes in the target Illustrator version. Node parsing alone does not guarantee ExtendScript compatibility.

## Installation

```bash
npm install es-min
```

Or run directly from a sibling checkout:

```bash
node ../esmin/bin/esmin.mjs --in Script.jsx --config ../esmin/configs/conservative.json --out Script.min.jsx
```

Requires Node >= 18 and Python 3. The `esmin` CLI is provided by bin/esmin.mjs.

## Quick Start

Production minification (recommended default):

```bash
esmin --in ArcFit_NativeWarp_FixedWidth.jsx \
  --config configs/conservative.json \
  --out ArcFit_NativeWarp_FixedWidth.min.jsx
```

Check-only mode (preprocess, scan, and report without writing output):

```bash
esmin --in Script.jsx --config configs/conservative.json --check-only
```

## CLI Reference

The `esmin` command (bin/esmin.mjs) forwards to scripts/minify-jsx.py.

Flags:

- `--in <path>` (required): input .jsx or .jsxinc file
- `--config <path>` (required): UglifyJS options JSON (use configs/conservative.json for distribution)
- `--out <path>` (required): output file
- `--skip-includes`: do not resolve #include directives; the body is still scanned for mid-file includes
- `--check-only`: preprocess, risk scan, and print report; do not write output or run UglifyJS

Exit codes: 0 success, 1 minification or static check failure, 2 usage or missing file error.

## Configuration

Three canonical profiles are provided in configs/:

- **baseline.json**: parse and re-emit only (no compression, no mangling). Use for debugging.
- **conservative.json** (production default): safe transforms only. Forces output.extendscript, quote_keys, keep_quoted_props, semicolons, parse.module=false. Local mangling with a reserved list covering Adobe globals. Verified on the fixture corpus.
- **aggressive.json**: additional compression (collapse_vars, conditionals, if_return, inline, merge_vars, negate_iife, reduce_funcs, sequences, hoist_props, passes:2). Use only after verifying your script meets the prerequisites below and the harness passes.

**Prerequisites for aggressive mode** (from SKILL.md and corpus evidence):
- No indirect eval (`var e = eval`), no string-referenced function names, no sparse-array hole checks, no host-object errors inside return expressions, no reliance on a file's last-expression value.
- Rerun the live harness on your exact script before shipping.

All profiles enforce the mandatory output options that prevent Illustrator parser failures.

## Mandatory Output Options and Parser Constraints

These options are required to avoid hard parse errors in Illustrator 30.6.0 / ExtendScript 4.5.6:

- `output.extendscript: true` — prevents nested-ternary "Error 25: Expected: :."
- `output.quote_keys: true` + `keep_quoted_props: true` — prevents "Error 9: Illegal use of reserved word" on keys such as `if`, `else`, `for`
- `output.semicolons: true` — prevents switch-case ASI failures ("Error 25")
- `parse.module: false` — allows `with` statements (strict mode rejects them)

Documented engine bugs the pipeline accommodates:

- Nested ternaries require parentheses or extendscript:true.
- Switch-case bodies must end with explicit `;` (or the repair pass inserts it). Empty switches fail.
- `a\n++b` is rejected by the engine but normalized by the minifier.
- Errors thrown inside `finally` silently terminate the script.
- Host-object errors inside return expressions can bypass try/catch.
- E4X XML literals (`<tag>`) and `default xml namespace` cannot be parsed by UglifyJS. Use `new XML("...")`, `.attribute()`, or `.descendants()` or keep the file unminified.
- No `Array.prototype.forEach` or other ES5 methods (ES3 runtime).

## Risks and Non-Goals

Do not rely on these in code that must be minified (see SKILL.md for full list):

- Indirect eval, `eval('identifier')`, `new Function`, or `Function.prototype.toString` dependence (BridgeTalk bodies, ScriptUI callbacks).
- Implicit globals (use `var`).
- Property mangling (`mangle.properties`).
- `unsafe*` compression options.
- Top-level mangling without a complete reserved list.
- File-mode scripts depending on the last expression value (use `$.global.__extminResult = ...` sentinel).
- `#include` outside the bundler; `//@include` that must survive comment stripping.

The pipeline warns on E4X and dynamic risks but does not auto-transform in the production CLI. Run the harness (`scripts/test_extendscript_minification.py`) for verification.

## Validation Commands

Static checks (no Illustrator required):

```bash
npm test
```

Live differential corpus (Illustrator required, uses committed ILLUSTRATOR_COM_TOOL.py path):

```bash
python scripts/test_extendscript_minification.py --input fixtures --config configs/conservative.json --output reports/full
```

Fuzz generation and test:

```bash
node scripts/fuzz-generate.mjs --count 60 --seed 42 --out reports/fuzz
python scripts/test_extendscript_minification.py --input reports/fuzz --config configs/conservative.json --output reports/fuzz-run
```

Generate compatibility report:

```bash
python scripts/report-generator.py --output references/COMPATIBILITY_REPORT.md --results reports/full/results.jsonl ...
```

Production minify (no live execution):

```bash
node bin/esmin.mjs --in Script.jsx --config configs/conservative.json --out Script.min.jsx
```

Check-only parse guard for a production script:

```bash
python scripts/test_extendscript_minification.py --input Script.jsx --config configs/conservative.json --parse-guard
```

See references/COMPATIBILITY_REPORT.md for per-option results, failures, and size metrics (3350 recorded executions, median reduction 6.49%).

## Unreleased changes

Experimental ESTC/COMTool integration, new npm scripts (`ci:static`, `verify:engine`, `ci:local`), `comtoolEffects` fixture fields, and test-harness updates are not part of the released 1.0.0 contract. Use the commands and behavior documented above for the stable surface.