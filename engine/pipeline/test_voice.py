import unittest
from voice import spread_words, apply_lexicon, phrases
class T(unittest.TestCase):
    def test_spread_covers_duration_in_order(self):
        w = spread_words("न हुआ रावण-संहार?", 10.0, 2.0)
        self.assertEqual([x["text"] for x in w], ["न", "हुआ", "रावण-संहार?"])
        self.assertAlmostEqual(w[0]["start"], 10.0); self.assertAlmostEqual(w[-1]["end"], 12.0)
        self.assertTrue(all(a["end"] <= b["start"] + 1e-9 for a, b in zip(w, w[1:])))
    def test_lexicon_changes_spoken_text_only(self):
        self.assertEqual(apply_lexicon("शिव धनुष टूटा", {"शिव धनुष": "शिव-धनुष"}), "शिव-धनुष टूटा")
    def test_phrases_split_after_commas(self):
        self.assertEqual(phrases("सुनो सुनो, कथा पुरानी, आज सुनाएँ"), ["सुनो सुनो,", "कथा पुरानी,", "आज सुनाएँ"])
    def test_phrases_keep_a_line_without_commas_whole(self):
        self.assertEqual(phrases("न हुआ रावण-संहार?"), ["न हुआ रावण-संहार?"])
class Pace(unittest.TestCase):
    def test_cuts_only_long_gaps_and_shifts_later_words(self):
        from pace import cut_plan, shift
        words = [{"start": 1.0, "end": 1.5}, {"start": 1.6, "end": 2.0}, {"start": 3.0, "end": 3.5}]
        cuts = cut_plan(words, 0.5, 0.2)
        self.assertEqual(len(cuts), 1)  # only the 1.0 s gap
        self.assertAlmostEqual(cuts[0][1] - cuts[0][0], 0.8)
        self.assertAlmostEqual(shift(3.0 - 0.5, cuts), 2.5 - 0.8)  # after the cut: moved back by 0.8
        self.assertAlmostEqual(shift(1.0 - 0.5, cuts), 0.5)        # before the cut: unchanged
class Verse(unittest.TestCase):
    def test_tag_is_dropped_from_alignment(self):
        from voice_elevenlabs import untag
        ch, st, en = untag(list("[x] ab"), list(range(6)), list(range(1, 7)), "ab")
        self.assertEqual(("".join(ch), st, en), ("ab", [4, 5], [5, 6]))
    def test_next_line_starts_on_a_beat(self):
        from voice_elevenlabs import beat_gap
        gap = beat_gap(0.0, 3.3, 0.5, 0.15)
        self.assertAlmostEqual(3.3 + gap, 3.5)
        self.assertGreaterEqual(beat_gap(0.0, 3.45, 0.5, 0.15), 0.15)
if __name__ == "__main__": unittest.main()
