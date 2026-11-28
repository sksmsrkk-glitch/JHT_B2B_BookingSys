# JHT Thai Regular

OFL-1.1 derivative of Noto Sans Thai, Copyright 2022 The Noto Project Authors. Source: https://github.com/google/fonts/raw/64fcce14ed3e59cb68c3d225c016c738923ff0dc/ofl/notosansthai/NotoSansThai%5Bwdth,wght%5D.ttf

Source SHA-256 5a1c559bb539583c8a1fd99d1c5b9491e5e14478c9cd2bd0970d5c3096cc9ef8 (218652bytes). Derived SHA-256 8c049feeaf6d51369c4fe7d1aee34c908ce6f064a99bb73dbe57c3a348bf45c8 (48032bytes). FontTools4.61.1 freezes wght=400/wdth=100, renames primary names, removes DSIG and aligns glyf to4bytes. No intentional shape change beyond instancing. See /licenses/JHT-Thai-OFL.txt. Font is not sold separately.

The small static font is embedded locally for Thai PDF text; no visitor/customer text is sent to a font service. Unicode fallback and Thai mark positioning are verified per document fixture and do not imply all scripts or native editorial review.

Reproduce with fonttools==4.61.1: `python scripts/fonts/prepare-thai.py <observed-original.ttf> <output.ttf>`. The script checks source/derived hashes. PDF rendering positions Thai glyph outlines from Fontkit and adds an invisible canonical Unicode CID layer for exact source text extraction; this avoids reordered/decomposed glyph CMap artifacts.
