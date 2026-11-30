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
if __name__ == "__main__": unittest.main()
