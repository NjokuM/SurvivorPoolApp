"""Only regular-season rounds are gameweeks; play-offs and split-season
rounds are 0 so they never mix into a regular gameweek."""
from app.services.football_api import extract_gameweek


def test_regular_season_rounds():
    assert extract_gameweek("Regular Season - 1") == 1
    assert extract_gameweek("Regular Season - 38") == 38


def test_numbered_non_regular_rounds_are_not_gameweeks():
    assert extract_gameweek("Relegation Round - 3") == 0
    assert extract_gameweek("Championship Round - 2") == 0
    assert extract_gameweek("Playoffs - 2") == 0


def test_play_offs_are_not_gameweeks():
    assert extract_gameweek("Promotion Play-offs - Semi-finals") == 0
    assert extract_gameweek("Final") == 0


def test_missing_round():
    assert extract_gameweek(None) == 0
    assert extract_gameweek("") == 0
