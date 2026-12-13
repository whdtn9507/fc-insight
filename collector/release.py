"""파일명 release.py

역할은 승인된 정제 데이터의 로컬 배포 산출물 계약을 검사하는 것입니다.
주요 기능은 승인 범위·내용 해시·동의 기한·수집 만료 확인입니다.
관련 파일은 preview.py, build.py, schemas/site.schema.json입니다.
입출력은 정제 JSON과 운영자 승인 기록에서 기존 화면용 JSON입니다.
수정 시 원격 전송이나 실제 응답 처리 기능을 이 모듈에 추가하지 않습니다.
"""

from datetime import datetime, timedelta, timezone
from hashlib import sha256
import re

from .build import encode_json
from .preview import preview_resources, validate_preview

KST = timezone(timedelta(hours=9))
APPROVAL_KEYS = {"version", "decision", "target", "policyReference", "bundleSha256", "validUntil", "owners"}


def digest(bundle):
    return sha256(encode_json(bundle)).hexdigest()


def date_value(value):
    if not isinstance(value, str) or "T" not in value:
        raise ValueError("Invalid release timestamp")
    parsed = datetime.fromisoformat(value)
    if parsed.tzinfo is None:
        raise ValueError("Invalid release timezone")
    return parsed


def validate_release(bundle, approval, now):
    validate_preview(bundle, now)
    if (not isinstance(approval, dict) or set(approval) != APPROVAL_KEYS
            or type(approval["version"]) is not int or approval["version"] != 1
            or approval["decision"] != "approved" or approval["target"] != "fc-insight-pages"
            or not isinstance(approval["policyReference"], str) or not approval["policyReference"].strip()
            or not isinstance(approval["bundleSha256"], str)
            or not re.fullmatch(r"[0-9a-f]{64}", approval["bundleSha256"])
            or approval["bundleSha256"] != digest(bundle)):
        raise ValueError("Missing or mismatched operator approval")

    declared = approval["owners"]
    if not isinstance(declared, dict) or set(declared) != {owner["ownerKey"] for owner in bundle["owners"]}:
        raise ValueError("Owner publication consent does not match the release")
    if not bundle["validUntil"]:
        raise ValueError("No current collection in the release")

    deadlines = [date_value(bundle["validUntil"]), date_value(approval["validUntil"])]
    deadlines.extend(date_value(value) for value in declared.values())
    for row in bundle["status"]:
        if row["count"] and row["status"] not in {"ok", "stale", "error"}:
            raise ValueError("Unavailable data included in release")
        if row["count"]:
            success, expiry = date_value(row["succeededAt"]), date_value(row["expiresAt"])
            if not success <= now < expiry or expiry != success + timedelta(days=30):
                raise ValueError("Invalid collection lifetime in release")
            deadlines.append(expiry)
    for owner in bundle["owners"]:
        fetched = date_value(owner["fetchedAt"])
        if fetched > now:
            raise ValueError("Future owner collection")
        deadlines.append(fetched + timedelta(days=30))
    deadline = min(deadlines)
    if deadline <= now:
        raise ValueError("Release data or approval expired")
    return deadline.astimezone(KST).isoformat(timespec="seconds")


def release_resources(bundle, approval, now):
    valid_until = validate_release(bundle, approval, now)
    # 운영 모드의 수동 편집 데이터는 별도 검증 계약 마련 전 빈 목록으로 제공합니다.
    site = {"schemaVersion": 1, "example": False, "patches": [], "notices": [], "updates": [], "events": []}
    return preview_resources(bundle, site, now, delivery_mode="production", valid_until=valid_until, validated=True)
