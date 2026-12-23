"""Test phần lấy tin và thư hằng ngày, không cần mạng. Chạy: python -m unittest discover tests"""
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "web"))

import fetch_live_jobs as fetch  # noqa: E402
import send_daily_alerts as alerts  # noqa: E402


class Region(unittest.TestCase):
    def test_remote_with_a_country_is_not_worldwide(self):
        for place, want in {
            "Remote, US": "US/NA", "Remote (US)": "US/NA", "Remote, AMER": "US/NA", "Remote, Israel": "Other",
            "Remote, KSA": "Other", "Remote, Global": "Worldwide", "Worldwide": "Worldwide",
            "Hanoi, Vietnam": "Vietnam", "Remote - APAC": "APAC", "Berlin": "Europe/UK",
        }.items():
            self.assertEqual(fetch.detect_region(place), want, place)

    def test_missing_place_is_not_a_promise(self):
        self.assertEqual(fetch.detect_region(""), "Unclear")
        self.assertEqual(fetch.detect_region("Remote"), "Unclear")

    def test_double_encoded_tags_are_removed(self):
        self.assertEqual(fetch.strip_html("&lt;p&gt;Hello &amp;amp; <b>you</b>&lt;/p&gt;"), "Hello & you")


class DailyMail(unittest.TestCase):
    JOBS = [
        {"id": "1", "title": "Lead <Dev>", "company": "A&B", "level": "Senior", "region": "Unclear", "location": "Remote", "url": "https://a.example/1"},
        {"id": "2", "title": "Thực tập web", "company": "C", "level": "Intern", "region": "Vietnam", "location": "Hanoi, Hanoi, Vietnam", "url": "javascript:alert(1)"},
    ]

    def test_subject_counts_what_is_inside(self):
        self.assertEqual(alerts.build_subject(self.JOBS), "2 tin tuyển dụng hôm nay, 1 tin cho người mới")
        self.assertEqual(alerts.build_subject(self.JOBS[:1]), "1 tin tuyển dụng hôm nay")
        self.assertEqual(alerts.build_subject(self.JOBS[1:]), "1 tin thực tập và mới ra trường hôm nay")

    def test_body(self):
        _, text, body = alerts.build_email_bodies(self.JOBS, {})
        self.assertLess(text.index("Thực tập web"), text.index("Lead"))
        self.assertIn("không ghi nhận người nước nào", text)
        self.assertIn("Hanoi, Vietnam", text)
        self.assertNotIn("Hanoi, Hanoi", text)
        self.assertIn("Lead &lt;Dev&gt;", body)
        self.assertNotIn("javascript:", body + text)
        self.assertIn(alerts.UNSUBSCRIBE_URL, text)

    def test_log_hides_the_reader(self):
        self.assertEqual(alerts.mask_email("nguoidung@example.com"), "n***@example.com")

    def test_unclear_place_goes_to_worldwide_readers_only(self):
        self.assertTrue(alerts.matches_region(self.JOBS[0], ["Worldwide"]))
        self.assertFalse(alerts.matches_region(self.JOBS[0], ["Vietnam"]))


if __name__ == "__main__":
    unittest.main()
