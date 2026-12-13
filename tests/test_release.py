"""파일명 test_release.py

역할은 공개 운영 데이터 승인·만료·산출물 경계의 회귀 검증입니다.
관련 파일은 collector/release.py, collector/build.py, collector/audit.py입니다.
입출력은 합성 JSON에서 로컬 테스트 산출물입니다.
수정 시 실제 API 데이터와 운영 승인 기록을 사용하지 않습니다.
"""

from copy import deepcopy
from datetime import UTC, datetime, timedelta
import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

from collector.audit import audit
from collector.build import build
from collector.release import digest, validate_release
from collector.validate import ROOT, read_json


def fixtures(now):
    start = now - timedelta(minutes=10)
    expiry = start + timedelta(days=30)
    owner = {"ownerKey": "owner-fixture", "nickname": "테스트 구단주", "level": 4, "maxDivision": None,
             "achievedAt": None, "fetchedAt": start.isoformat(timespec="seconds").replace("+00:00", "Z")}
    bundle = {"schemaVersion": 1, "mode": "private-preview", "source": "nexon-open-api", "policy": "local-only",
              "validUntil": expiry.isoformat(), "players": [], "classes": [], "owners": [owner], "matches": [], "status": []}
    for name in ("players", "classes", "owners", "matches", "matchDetails"):
        bundle["status"].append({"id": name, "status": "ok", "count": int(name == "owners"),
                                 "attemptedAt": start.isoformat(), "succeededAt": start.isoformat(),
                                 "nextAt": (start + timedelta(hours=3)).isoformat(), "expiresAt": expiry.isoformat()})
    approval = {"version": 1, "decision": "approved", "target": "fc-insight-pages", "policyReference": "synthetic-only",
                "bundleSha256": digest(bundle), "validUntil": (now + timedelta(days=1)).isoformat(),
                "owners": {"owner-fixture": (now + timedelta(hours=1)).isoformat()}}
    return bundle, approval


class ReleaseTests(unittest.TestCase):
    def setUp(self):
        self.now = datetime.now(UTC).replace(microsecond=0)
        self.bundle, self.approval = fixtures(self.now)

    def test_manifest_must_match_scope_and_exact_contents(self):
        for field, value in (("decision", "pending"), ("policyReference", ""), ("owners", {}),
                             ("target", "other"), ("bundleSha256", "0" * 64)):
            with self.subTest(field=field), self.assertRaises(ValueError):
                validate_release(self.bundle, {**self.approval, field: value}, self.now)
        tampered = deepcopy(self.bundle)
        tampered["owners"][0]["nickname"] = "다른 값"
        with self.assertRaises(ValueError):
            validate_release(tampered, self.approval, self.now)

    def test_consent_approval_and_data_expiry(self):
        self.assertEqual(datetime.fromisoformat(validate_release(self.bundle, self.approval, self.now)),
                         self.now + timedelta(hours=1))
        with self.assertRaises(ValueError):
            validate_release(self.bundle, self.approval, self.now + timedelta(hours=1))
        expired = {**self.approval, "validUntil": self.now.isoformat()}
        with self.assertRaises(ValueError):
            validate_release(self.bundle, expired, self.now)
        for cutoff in ("validUntil", "succeededAt", "expiresAt"):
            bundle = deepcopy(self.bundle)
            if cutoff == "validUntil":
                bundle[cutoff] = self.now.isoformat()
            else:
                bundle["status"][2][cutoff] = self.now.isoformat()
            with self.subTest(field=cutoff), self.assertRaises(ValueError):
                validate_release(bundle, {**self.approval, "bundleSha256": digest(bundle)}, self.now)

    def test_forbidden_private_field_rejected_even_with_approval(self):
        self.bundle["owners"][0]["ouid"] = "synthetic-fixture"
        with self.assertRaises(ValueError):
            validate_release(self.bundle, {**self.approval, "bundleSha256": digest(self.bundle)}, self.now)

    def test_approved_stage_isolated_and_unknown_asset_rejected(self):
        staging = ROOT / ".release-dist"
        staging.mkdir(exist_ok=True)
        with TemporaryDirectory(dir=staging) as temporary:
            # Build targets are new, direct children of the ignored release directory.
            out = Path(temporary)
            out.rmdir()
            total = build(ROOT, out, publication=(self.bundle, self.approval))
            self.assertEqual(audit(ROOT, out, mode="production"), total)
            with self.assertRaises(ValueError):
                build(ROOT, out, publication=(self.bundle, self.approval))
            self.assertIn('data-data-mode="production"', (out / "index.html").read_text(encoding="utf-8"))
            site = read_json(out / "data/v1/site.json")
            self.assertFalse(site["example"])
            self.assertEqual(site["patches"], [])
            self.assertEqual(site["notices"], [])
            self.assertNotIn("policyReference", (out / "data/v1/status.json").read_text(encoding="utf-8"))
            self.assertFalse((out / "broadcast/overlay.html").exists())
            records_path = out / "data/v1/owner-records.json"
            original = records_path.read_text(encoding="utf-8")
            records = read_json(records_path)
            records["owners"][0]["extraNote"] = "fixture"
            records_path.write_text(json.dumps(records), encoding="utf-8")
            with self.assertRaisesRegex(ValueError, "contract"):
                audit(ROOT, out, mode="production")
            records_path.write_text(original, encoding="utf-8")
            (out / "private-note.md").write_text("synthetic fixture", encoding="utf-8")
            with self.assertRaisesRegex(ValueError, "allowlist"):
                audit(ROOT, out, mode="production")

    def test_example_audit_detects_unknown_fields_in_existing_output(self):
        with TemporaryDirectory(dir=ROOT) as temporary:
            out = Path(temporary) / "example"
            build(ROOT, out)
            site = out / "data/v1/site.json"
            data = read_json(site)
            data["unreviewedEditorial"] = []
            site.write_text(json.dumps(data), encoding="utf-8")
            with self.assertRaisesRegex(ValueError, "verified example source"):
                audit(ROOT, out)
