"""파일명: preview.py

역할: 로컬 미리보기 전달 계약을 검사하고 기존 화면용 JSON을 생성합니다.
주요 기능: 허용 필드 검증, 모드 구분, 만료 확인, 검색 인덱스와 상태 응답.
관련 파일: build.py, validate.py, schemas/site.schema.json, assets/js/content.js.
입출력: 가공 JSON → 메모리의 로컬 미리보기 리소스.
수정 주의: 외부 네트워크, 수집 설정, 공개 빌드 입력과 연결하지 않습니다.
"""

from collections import Counter
from datetime import UTC, datetime, timedelta
import json

from jsonschema import Draft202012Validator

from .build import INDEX_MAX_BYTES, OWNER_RECORDS, encode_json
from .validate import SCHEMA, read_json

SOURCES = ("players", "classes", "owners", "matches", "matchDetails")
STATUS_VALUES = ("ok", "stale", "error", "expired", "unknown")
OWNER_PATTERN = "^owner-[a-z0-9]+(?:-[a-z0-9]+)*$"
DATE = {"type": ["string", "null"], "format": "date-time"}


def status_item():
    properties = {"id": {"enum": SOURCES}, "status": {"enum": STATUS_VALUES},
                  "count": {"type": "integer", "minimum": 0}}
    for field in ("attemptedAt", "succeededAt", "nextAt", "expiresAt"):
        properties[field] = DATE
    return closed(properties)


def closed(properties):
    return {"type": "object", "additionalProperties": False, "required": list(properties), "properties": properties}


def preview_validator():
    definitions = read_json(SCHEMA)["$defs"]
    player = definitions["player"]["properties"]
    player["spid"] = {"type": "string", "pattern": "^[0-9]{9}$"}
    player["pid"] = {"type": "string", "pattern": "^[0-9]{1,6}$"}
    pattern = {"type": "string", "pattern": "^[0-9]{3}$"}
    player["classCode"] = {"anyOf": [pattern, {"type": "null"}]}
    definitions["playerClass"]["properties"]["code"] = pattern
    for name, fields in (("player", ("imageUrl", "baseImageUrl")), ("playerClass", ("imageUrl",))):
        for field in fields:
            definitions[name]["properties"][field] = {"type": "null"}
    owner = definitions["registeredOwner"]
    for name in ("registered", "consented"):
        del owner["properties"][name]
        owner["required"].remove(name)
    owner_key = {"type": "string", "pattern": OWNER_PATTERN, "maxLength": 64}
    owner["properties"]["ownerKey"] = owner_key
    match = definitions["matchRecord"]["properties"]
    match["ownerKey"] = owner_key
    match["key"] = {"type": "string", "pattern": "^match-[a-f0-9]{40}$"}
    match["matchType"] = {"type": "string", "minLength": 1, "maxLength": 80}
    match["endType"] = {"enum": ["정상 종료", "몰수승", "몰수패", None]}
    for name in ("rating", "controller", "passAttempts", "successfulPasses"):
        match[name] = {"type": "null"}
    opponent = match["opponentStats"]["oneOf"][0]["properties"]
    for name in ("passAttempts", "successfulPasses"):
        opponent[name] = {"type": "null"}

    contract = closed({
        "schemaVersion": {"const": 1}, "mode": {"const": "private-preview"},
        "source": {"const": "nexon-open-api"}, "policy": {"const": "local-only"}, "validUntil": DATE,
        "players": {"type": "array", "items": {"$ref": "#/$defs/player"}},
        "classes": {"type": "array", "items": {"$ref": "#/$defs/playerClass"}},
        "owners": {"type": "array", "items": {"$ref": "#/$defs/registeredOwner"}},
        "matches": {"type": "array", "items": {"$ref": "#/$defs/matchRecord"}},
        "status": {"type": "array", "minItems": len(SOURCES), "maxItems": len(SOURCES), "items": status_item()},
    })
    contract["$defs"] = definitions
    return Draft202012Validator(contract, format_checker=Draft202012Validator.FORMAT_CHECKER)


def validate_preview(data, now):
    if not preview_validator().is_valid(data):
        raise ValueError("Local preview contract validation failed")
    if len({row["id"] for row in data["status"]}) != len(SOURCES):
        raise ValueError("Duplicate status dataset")
    for group, key in (("players", "spid"), ("classes", "code"), ("owners", "ownerKey"), ("matches", "key")):
        if len({row[key] for row in data[group]}) != len(data[group]):
            raise ValueError("Duplicate preview record")
    if data["validUntil"]:
        until = datetime.fromisoformat(data["validUntil"])
        if not now < until <= now + timedelta(days=30):
            raise ValueError("Preview data is expired or has an invalid lifetime")
    elif any(data[group] for group in ("players", "classes", "owners", "matches")):
        raise ValueError("Missing preview data lifetime")

    class_codes = {row["code"] for row in data["classes"]}
    owners = {row["ownerKey"] for row in data["owners"]}
    if any(row["classCode"] is not None and row["classCode"] not in class_codes for row in data["players"]):
        raise ValueError("Unknown preview class")
    if any(row["ownerKey"] not in owners for row in data["matches"]):
        raise ValueError("Unknown preview owner")
    if any(total > 20 for total in Counter((row["ownerKey"], row["matchType"]) for row in data["matches"]).values()):
        raise ValueError("Too many matches for preview owner and type")
    for name, field in (("owners", "fetchedAt"), ("matches", "playedAt"), ("classes", "firstSeenAt")):
        for row in data[name]:
            if row.get(field) and datetime.fromisoformat(row[field]) > now:
                raise ValueError("Future timestamp in preview record")
    counts = {name: len(data[name]) for name in SOURCES if name != "matchDetails"}
    counts["matchDetails"] = counts["matches"]
    if any(row["count"] != counts[row["id"]] for row in data["status"]):
        raise ValueError("Preview status count mismatch")


def preview_indexes(players):
    indexes = {}
    group, size = [], 3
    for player in sorted(players, key=lambda row: row["spid"]):
        row = json.dumps(player, ensure_ascii=False, separators=(",", ":")).encode()
        if size + len(row) + 1 > INDEX_MAX_BYTES:
            indexes[f"players-{len(indexes) + 1:03}.json"] = b"[" + b",".join(group) + b"]\n"
            group, size = [], 3
        group.append(row)
        size += len(row) + 1
    indexes[f"players-{len(indexes) + 1:03}.json"] = b"[" + b",".join(group) + b"]\n"
    if len(indexes) > 999:
        raise ValueError("Too many preview player indexes")
    return indexes


def preview_resources(data, demo_site, now=None, *, delivery_mode="private-preview", valid_until=None, validated=False):
    if not validated:
        validate_preview(data, now if now is not None else datetime.now(UTC))
    indexes = preview_indexes(data["players"])
    provenance = {"mode": delivery_mode, "source": data["source"], "validUntil": valid_until or data["validUntil"]}
    site = {**demo_site, "classes": data["classes"], "playerIndexes": list(indexes), **provenance}
    records = {"schemaVersion": 1, "example": False, **provenance, "owners": data["owners"], "matches": data["matches"]}
    status = {"schemaVersion": 1, **provenance, "datasets": data["status"]}
    return {"data/v1/site.json": encode_json(site), OWNER_RECORDS: encode_json(records),
            "data/v1/status.json": encode_json(status),
            **{"data/v1/" + name: encoded for name, encoded in indexes.items()}}
