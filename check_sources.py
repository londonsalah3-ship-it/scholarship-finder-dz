import json
import os
from datetime import datetime, timezone
from urllib.request import Request, urlopen
from urllib.error import HTTPError, URLError

with open("sources.json", "r", encoding="utf-8") as file:
    sources = json.load(file)["sources"]

report = [
    "# Official Scholarship Sources Check",
    f"Date: {datetime.now(timezone.utc).isoformat()}",
    "",
    "Note: Link availability does not verify scholarship eligibility or funding.",
    ""
]

for source in sources:
    name = source["name"]
    url = source["url"]

    request = Request(
        url,
        headers={"User-Agent": "ScholarshipFinderDZ/1.0"}
    )

    try:
        with urlopen(request, timeout=20) as response:
            status = f"HTTP {response.status}"
            result = "REACHABLE"
    except HTTPError as error:
        status = f"HTTP {error.code}"
        result = "REQUIRES REVIEW"
    except (URLError, TimeoutError, OSError) as error:
        status = str(error.reason if hasattr(error, "reason") else error)
        result = "REQUIRES REVIEW"

    report.append(f"- **{name}**: {result} ({status})")
    report.append(f"  - {url}")

output = "\n".join(report)

print(output)

summary_file = os.environ.get("GITHUB_STEP_SUMMARY")
if summary_file:
    with open(summary_file, "a", encoding="utf-8") as file:
        file.write(output + "\n")
