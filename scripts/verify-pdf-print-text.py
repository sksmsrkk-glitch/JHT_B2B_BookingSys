"""Verify every page of the owned PDF scale fixture. Requires PyMuPDF."""
from pathlib import Path
from collections import Counter
import argparse, hashlib, json, re
import pymupdf

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("folder", type=Path)
parser.add_argument("--direct-only", action="store_true")
args = parser.parse_args()
products = json.loads((args.folder / "products.json").read_text(encoding="utf-8"))
assert len(products) == (1 if args.direct_only else 20)
cases = [("direct", products[:1], "Reservation Confirmation ")]
if not args.direct_only:
    cases.append(("order", products, "Consolidated confirmation "))
results = []
for kind, source, prefix in cases:
    filename = args.folder / (kind + "-confirmation.pdf")
    document = pymupdf.open(filename)
    assert document.metadata["title"].startswith(prefix)
    number = document.metadata["title"].removeprefix(prefix)
    body, outside = [], []
    for index, page in enumerate(document):
        blocks = page.get_text("blocks", clip=pymupdf.INFINITE_RECT())
        header = "".join(b[4] for b in blocks if b[3] < 80)
        footer = "".join(b[4] for b in blocks if b[1] >= page.rect.height - 44)
        assert re.sub(r"\s+", "", header) == "JUNGHOTRAVELSERVICECO.,LTD", index
        assert re.sub(r"\s+", "", footer) == number + str(index + 1) + "/" + str(len(document)), index
        outside.extend({"page": index + 1, "bounds": b[:4]} for b in blocks
                       if b[0] < 0 or b[1] < 0 or b[2] > page.rect.width + 1 or b[3] > page.rect.height + 1)
        body.extend(b[4] for b in blocks if b[3] >= 80 and b[1] < page.rect.height - 44)
    compact = re.sub(r"\s+", "", "".join(body))
    expected = Counter(marker for product in source for marker in product["markers"])
    actual = Counter(re.findall(r"(?:BEGIN|END)_P\d+_(?:STOP\d+|RICH|BOOKINGINSTRUCTIONS|BOOKINGRESTRICTION|IMPORTANTNOTIFICATIONS|INCLUSIONS|EXCLUSIONS|INSTRUCTION)(?!\d)", compact))
    result = {"kind": kind, "pages": len(document), "products": len(source),
              "sourceCharacters": sum(p["chars"] for p in source),
              "expectedMarkers": sum(expected.values()), "markersMatch": actual == expected,
              "expectedPhrases": sum(p["patternCount"] for p in source),
              "actualPhrases": compact.count("길이검증문장"), "outsidePageBlocks": outside,
              "pdfSha256": hashlib.sha256(filename.read_bytes()).hexdigest()}
    results.append(result)
    document.close()
proof = {"reader": "PyMuPDF " + pymupdf.VersionBind, "results": results,
         "scope": "All-page text markers, body phrase count and page bounds. Generated headers/footers validated before exclusion. Pixel QA is separate."}
(args.folder / "print-text-verification.json").write_text(json.dumps(proof, ensure_ascii=False, indent=2), encoding="utf-8")
print(json.dumps(proof, ensure_ascii=True))
assert all(r["markersMatch"] and r["expectedPhrases"] == r["actualPhrases"] and not r["outsidePageBlocks"] for r in results)
