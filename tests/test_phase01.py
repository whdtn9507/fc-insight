"""파일명: test_phase01.py

역할: 콘텐츠와 산출물 회귀 검증
주요 기능: 스키마·출처·중복, 공통 레이아웃과 배포 목록 검사
관련 파일: collector/build.py, collector/layout.py, collector/validate.py
수정 시 주의사항: 예시 데이터를 사용하고 기존 파일을 덮어쓰지 않습니다.
"""

import copy
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

from collector.build import ASSETS, DATA_STATUS, INDEX_MAX_BYTES, OWNER_RECORDS, PLAYER_INDEXES, build, check_links, owner_records, player_indexes
from collector.layout import page_paths, pages_config, render_layout
from collector.validate import CONTENT, ROOT, read_json, validate_content


class ContentValidationTests(unittest.TestCase):
    def setUp(self):
        self.data = read_json(CONTENT)

    def test_examples_validate(self):
        self.assertEqual(validate_content(self.data), [])

    def test_unknown_before_rejects_value_or_source(self):
        before = self.data["patches"][0]["items"][1]["before"]
        for key, value in [("value", "추정 수치"), ("sourceUrl", "https://example.com/fc-insight/before")]:
            with self.subTest(key=key):
                before[key] = value
                self.assertTrue(validate_content(self.data))
                before[key] = None

    def test_patch_requires_sources(self):
        missing_patch_source = copy.deepcopy(self.data)
        del missing_patch_source["patches"][0]["sourceUrl"]
        self.assertTrue(validate_content(missing_patch_source))
        self.data["patches"][0]["items"][0]["sources"] = []
        self.assertTrue(validate_content(self.data))

    def test_sources_require_example_https_origin(self):
        self.data["patches"][0]["sourceUrl"] = "https://example.invalid/fc-insight/patch"
        self.assertTrue(validate_content(self.data))

    def test_duplicate_patch_and_change_ids_rejected(self):
        patch = self.data["patches"][0]
        patch["items"].append(copy.deepcopy(patch["items"][0]))
        self.data["patches"].append(copy.deepcopy(patch))
        errors = validate_content(self.data)
        self.assertTrue(any("Duplicate patch ID" in error for error in errors))
        self.assertTrue(any("Duplicate change ID" in error for error in errors))

    def test_news_requires_sources_and_valid_related_patches(self):
        del self.data["notices"][0]["sourceUrl"]
        self.assertTrue(any("sourceUrl" in error for error in validate_content(self.data)))
        self.data = read_json(CONTENT)
        self.data["updates"][0]["relatedPatchId"] = "unknown-patch"
        self.assertTrue(any("Unknown related patch" in error for error in validate_content(self.data)))

    def test_event_end_cannot_precede_start(self):
        event = self.data["events"][0]
        event["endAt"] = "2025-02-19T23:59:00+09:00"
        self.assertTrue(any("endAt precedes startAt" in error for error in validate_content(self.data)))

    def test_optional_official_link_requires_https_fc_online_host(self):
        notice = self.data["notices"][0]
        notice["officialUrl"] = "https://fconline.nexon.com/news/notice/list"
        self.assertEqual(validate_content(self.data), [])
        notice["officialUrl"] = "https://fconline.nexon.com.example.com/news/notice"
        self.assertTrue(any("officialUrl" in error for error in validate_content(self.data)))

    def test_update_application_date_can_be_unknown_but_must_be_valid_if_given(self):
        update = self.data["updates"][0]
        update["appliedAt"] = None
        self.assertEqual(validate_content(self.data), [])
        update["appliedAt"] = "2025.02.30"
        self.assertTrue(any("Invalid calendar date" in error for error in validate_content(self.data)))

    def test_event_uses_valid_kst_instants_and_unique_ids(self):
        event = self.data["events"][0]
        event["startAt"] = "2025-02-20T00:00:00+00:00"
        self.assertTrue(validate_content(self.data))
        event["startAt"] = "2025-02-30T00:00:00+09:00"
        self.assertTrue(validate_content(self.data))
        self.data = read_json(CONTENT)
        self.data["events"].append(copy.deepcopy(self.data["events"][0]))
        self.assertTrue(any("Duplicate ID" in error for error in validate_content(self.data)))

    def test_catalog_duplicates_and_numeric_identifier_mismatch(self):
        self.data["classes"].append(copy.deepcopy(self.data["classes"][0]))
        self.data["players"].append(copy.deepcopy(self.data["players"][0]))
        player = self.data["players"][0]
        player.update(spid="123000001", pid="1", classCode="124")
        player_copy = self.data["players"][-1]
        player_copy.update(spid="123000001", pid="EX-PID-001", classCode="123")
        errors = validate_content(self.data)
        self.assertIn("Duplicate class code", errors)
        self.assertIn("Duplicate player spid", errors)
        self.assertTrue(any("Player identifiers disagree" in error for error in errors))

    def test_absent_first_seen_and_missing_class_metadata_are_valid(self):
        self.data["classes"][0].pop("firstSeenAt")
        self.data["classes"][1]["firstSeenAt"] = None
        self.data["players"][0]["classCode"] = "EXUNKNOWN"
        self.assertEqual(validate_content(self.data), [])
        self.data["classes"][1]["firstSeenAt"] = "2026-02-30T00:00:00+09:00"
        self.assertTrue(validate_content(self.data))

    def test_owner_and_match_schema_rejects_internal_ids_and_opponent_names(self):
        self.data["owners"][0]["ouid"] = "test-only"
        self.data["matches"][0]["opponentStats"]["nickname"] = "test-only"
        errors = validate_content(self.data)
        self.assertTrue(any("ouid" in error for error in errors))
        self.assertTrue(any("nickname" in error for error in errors))

    def test_owner_and_match_identity_validation(self):
        self.data["owners"].append(copy.deepcopy(self.data["owners"][0]))
        self.data["matches"].append(copy.deepcopy(self.data["matches"][0]))
        self.data["matches"][1]["ownerKey"] = "demo-missing"
        errors = validate_content(self.data)
        self.assertIn("Duplicate owner key", errors)
        self.assertTrue(any("Duplicate match key" in error for error in errors))
        self.assertTrue(any("Unknown owner key" in error for error in errors))


class SiteBuildTests(unittest.TestCase):
    def test_web_briefing_excludes_held_overlay(self):
        pages = page_paths(pages_config())
        self.assertIn("broadcast/presentation.html", pages)
        self.assertNotIn("broadcast/overlay.html", pages)
        self.assertFalse(any("overlay" in asset for asset in ASSETS))

    def test_shared_markup_is_current(self):
        config = pages_config()
        for page in page_paths(config):
            with self.subTest(page=page):
                actual = (ROOT / page).read_text(encoding="utf-8")
                self.assertEqual(actual, render_layout(ROOT, page, config))
                for required in ('<!doctype html>', '<html lang="ko">', '<head>', '<title>',
                                 'name="viewport"', '<body', '<main', '</html>'):
                    self.assertIn(required, actual)

    def test_build_allowlist_and_project_path(self):
        with TemporaryDirectory(dir=ROOT) as directory:
            out = Path(directory) / "fc-insight"
            pages = page_paths(pages_config())
            expected = set(pages) | set(ASSETS) | {".nojekyll", "data/v1/site.json", OWNER_RECORDS, DATA_STATUS} | set(PLAYER_INDEXES)
            self.assertEqual(build(ROOT, out), len(expected))
            self.assertEqual(build(ROOT, out), len(expected))
            self.assertEqual(expected, {p.relative_to(out).as_posix() for p in out.rglob("*") if p.is_file()})
            public_data = read_json(out / "data/v1/site.json")
            self.assertTrue(public_data["example"])
            self.assertNotIn("players", public_data)
            self.assertNotIn("owners", public_data)
            self.assertNotIn("matches", public_data)
            self.assertEqual(public_data["playerIndexes"], [Path(name).name for name in PLAYER_INDEXES])
            indexed = [record for name in PLAYER_INDEXES for record in read_json(out / name)]
            self.assertEqual(indexed, sorted(read_json(CONTENT)["players"], key=lambda player: player["spid"]))
            self.assertTrue(all((out / name).stat().st_size <= INDEX_MAX_BYTES for name in PLAYER_INDEXES))
            source = read_json(CONTENT)
            self.assertEqual(read_json(out / OWNER_RECORDS), owner_records(source["owners"], source["matches"]))
            status = read_json(out / DATA_STATUS)
            self.assertEqual(status["mode"], "example")
            self.assertTrue(all(row["succeededAt"] is None for row in status["datasets"]))
            self.assertFalse(any("fc-insight-backend" in path for path in expected))
            check_links(out, pages)

    def test_owner_records_exclude_unregistered_and_nonconsenting_profiles_and_matches(self):
        data = read_json(CONTENT)
        owners = data["owners"]
        owners[0]["consented"] = False
        owners[1]["registered"] = False
        result = owner_records(owners, data["matches"])
        allowed = owners[2]["ownerKey"]
        self.assertEqual([owner["ownerKey"] for owner in result["owners"]], [allowed])
        self.assertTrue(result["matches"])
        self.assertTrue(all(match["ownerKey"] == allowed for match in result["matches"]))
        self.assertNotIn("consented", result["owners"][0])
        self.assertNotIn("registered", result["owners"][0])

    def test_oversized_player_search_index_is_rejected(self):
        with self.assertRaisesRegex(ValueError, "Player search index exceeds"):
            player_indexes([{"spid": "EX-SPID-001-A", "name": "가" * INDEX_MAX_BYTES}])

    def test_build_preserves_unexpected_output(self):
        with TemporaryDirectory(dir=ROOT) as directory:
            out = Path(directory)
            user_file = out / "keep.txt"
            user_file.write_text("user file", encoding="utf-8")
            with self.assertRaisesRegex(ValueError, "Unexpected output entry"):
                build(ROOT, out)
            self.assertEqual(user_file.read_text(encoding="utf-8"), "user file")
