# ESMIN 1.0.1

Preserve the exact Node executable across the Node CLI → Python → Node worker and static syntax-check boundary. This fixes portable Windows toolchain integration, without modifying minification semantics or the configured UglifyJS profile. Direct Python callers can set ESMIN_NODE; otherwise existing PATH resolution is preserved.

Validation: 110 fixture definitions and static checks passed; the new portable-Node subprocess regression passes without the invoking Node installation on child PATH. ESTC sibling integration using ESPACK 0.5.1, ESB64 1.4.0, ESON 1.4.1 and ESARR 1.2.1 produced an ES3-validated composed artifact. This release contains source only; no new broad live-host benchmark claim.
