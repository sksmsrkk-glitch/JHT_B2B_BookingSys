# JHT CJK Regular

This OFL-1.1 derivative of Noto Sans CJK KR provides fallback characters for PDFs. It is not a localized Chinese/Japanese document template. Korean regional forms are the default. Unsupported characters cause a visible failed issuance; no missing-glyph substitution is accepted.

Official source: https://raw.githubusercontent.com/notofonts/noto-cjk/f8d157532fbfaeda587e826d4cd5b21a49186f7c/Sans/Variable/TTF/NotoSansCJKkr-VF.ttf

- Source SHA-256: 7715af52f5fe77153ce5678546258993982d2da61abea8d25fb89eb5aaec5ca6 (36,140,528 bytes).
- Derivative SHA-256: 45541612aaefcb13b8c5a37424aa6aee250db46accb928e39f6088d07b586315 (21,753,688 bytes).
- FontTools 4.61.1: freeze wght=400 (source defaults to Thin 100), rename primary names to JHT CJK Regular, remove DSIG, preserve Unicode coverage (44,810 codepoints), pad glyf entries to 4 bytes. No glyph shapes intentionally changed beyond weight instancing.
- Reproduce offline: `python scripts/fonts/prepare-cjk.py <original-VF.ttf> <output.ttf>` with fonttools==4.61.1 installed. The script checks both original and derived hashes.
- License: `/licenses/JHT-CJK-OFL.txt`. Original copyright, attribution and license records remain in the font. The font is not sold separately.

The existing Nanum Gothic face remains the default for covered document text. The larger fallback is a static public asset, not Worker JavaScript. A documents.settings operator can prepare its private R2 cache. Only the fixed public mirror URL is fetched, without customer content or credentials; exact size and SHA-256 must match before caching. First CJK issuance can lazily prepare the same cache. Download/cache errors leave PDF issuance failed and retryable. Every document embeds only needed fallback glyphs. Font cache readiness does not validate a particular customer's characters or hosted capacity.

Visual QA covers a mixed Korean/Chinese/Japanese/accented Latin fixture in Poppler and MuPDF, plus current single/consolidated PDFs. It does not prove every Unicode glyph, regional variants, or hosted concurrent PDF performance.

## Thai support added in v0.27

Thai source text uses the separate48KB JHT Thai Regular glyph outlines plus a canonical Unicode text layer; it is not supplied by the CJK face. See [Thai source/license/reproduction](THAI-NOTICE.md) and [document scope](../../docs/agent-vouchers.md). Existing CJK default regional forms and limits remain.
