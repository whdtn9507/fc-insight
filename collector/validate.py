"""파일명: validate.py

역할: 예시 콘텐츠 검증
주요 기능: JSON Schema, 레코드 ID, 일정 날짜와 선수·클래스 정합성 검증
관련 파일: content/site.json, schemas/site.schema.json, tests/test_phase01.py
수정 시 주의사항: 검증 규칙 변경 시 실패 사례 테스트를 확인합니다.
"""

import argparse
from datetime import date, datetime
import json
from pathlib import Path

from jsonschema import Draft202012Validator

ROOT = Path(__file__).resolve().parent.parent
CONTENT = ROOT / "content/site.json"
SCHEMA = ROOT / "schemas/site.schema.json"


def read_json(path):
    return json.loads(path.read_text(encoding="utf-8"))


def validate_content(data):
    schema = read_json(SCHEMA)
    Draft202012Validator.check_schema(schema)
    validator = Draft202012Validator(schema, format_checker=Draft202012Validator.FORMAT_CHECKER)
    errors = [
        f"{error.json_path}: {error.message}"
        for error in sorted(validator.iter_errors(data), key=lambda error: error.json_path)
    ]
    if errors:
        return errors

    seen_patches = set()
    for patch in data["patches"]:
        patch_id = patch["id"]
        if patch_id in seen_patches:
            errors.append(f"Duplicate patch ID: {patch_id}")
        seen_patches.add(patch_id)

        item_ids = [item["itemId"] for item in patch["items"]]
        if len(set(item_ids)) != len(item_ids):
            errors.append(f"Duplicate change ID in {patch_id}")

    for group in ("notices", "updates", "events"):
        seen_ids = set()
        for record in data[group]:
            record_id = record["id"]
            if record_id in seen_ids:
                errors.append(f"{group}: Duplicate ID {record_id}")
            seen_ids.add(record_id)
            try:
                datetime.fromisoformat(record["checkedAt"])
                if group == "events":
                    start = datetime.fromisoformat(record["startAt"])
                    end = datetime.fromisoformat(record["endAt"]) if record["endAt"] else None
                    if end is not None and end < start:
                        errors.append(f"{group}: endAt precedes startAt for {record_id}")
                else:
                    date.fromisoformat(record["date"].replace(".", "-"))
                    if record.get("appliedAt"):
                        date.fromisoformat(record["appliedAt"].replace(".", "-"))
                    related = record["relatedPatchId"]
                    if related is not None and related not in seen_patches:
                        errors.append(f"{group}: Unknown related patch {related} for {record_id}")
            except ValueError:
                errors.append(f"{group}: Invalid calendar date for {record_id}")
    class_codes = [row["code"] for row in data["classes"]]
    if len(set(class_codes)) != len(class_codes):
        errors.append("Duplicate class code")
    for row in data["classes"]:
        if row.get("firstSeenAt"):
            try:
                datetime.fromisoformat(row["firstSeenAt"])
            except ValueError:
                errors.append(f"Invalid firstSeenAt for {row['code']}")
    spids = [row["spid"] for row in data["players"]]
    if len(set(spids)) != len(spids):
        errors.append("Duplicate player spid")
    for row in data["players"]:
        if row["spid"].isdigit() and (
            not row["pid"].isdigit() or row["spid"][:3] != row["classCode"] or
            int(row["spid"][3:]) != int(row["pid"])
        ):
            errors.append(f"Player identifiers disagree for {row['spid']}")
    owner_keys = [owner["ownerKey"] for owner in data["owners"]]
    known_owners = set(owner_keys)
    if len(known_owners) != len(owner_keys):
        errors.append("Duplicate owner key")
    match_keys = set()
    for match in data["matches"]:
        identity = (match["ownerKey"], match["key"])
        if identity in match_keys:
            errors.append(f"Duplicate match key for {match['ownerKey']}: {match['key']}")
        match_keys.add(identity)
        if match["ownerKey"] not in known_owners:
            errors.append(f"Unknown owner key for match {match['key']}")
    for group, time_fields in (("owners", ("achievedAt", "fetchedAt")), ("matches", ("playedAt",))):
        for record in data[group]:
            try:
                for field in time_fields:
                    if record[field] is not None:
                        datetime.fromisoformat(record[field])
            except ValueError:
                errors.append(f"{group}: Invalid calendar date for {record.get('key', record['ownerKey'])}")
    return errors


def load_validated(path=CONTENT):
    data = read_json(path)
    errors = validate_content(data)
    if errors:
        raise ValueError("\n".join(errors))
    return data


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("path", nargs="?", type=Path, default=CONTENT)
    args = parser.parse_args()
    try:
        load_validated(args.path)
    except (OSError, ValueError) as error:
        parser.exit(1, f"{error}\n")
    print(f"Validated {args.path}")


if __name__ == "__main__":
    main()
