
import unittest
import pandas as pd
import numpy as np

from data_preprocessing import preprocess_data
from tax_engine import calculate_tax
from audit_engine import detect_discrepancies


class TestPreprocessing(unittest.TestCase):

    def test_missing_column(self):
        df = pd.DataFrame({
            "property_id": ["P1"],
            "ward_no": [1]
        })

        with self.assertRaises(ValueError):
            preprocess_data(df)

    def test_duplicate_id(self):
        df = pd.DataFrame({
            "property_id": ["P1", "P1"],
            "ward_no": [1, 1],
            "property_type": ["Residential", "Residential"],
            "latitude": [13.05, 13.06],
            "longitude": [80.20, 80.21],
            "area_sqft": [1000, 1200],
            "built_up_area_sqft": [900, 1000],
            "land_area_sqft": [1100, 1300],
            "construction_type": ["RCC", "Tiled"],
            "building_age": [10, 15],
            "assessment_year": [2026, 2026],
            "usage_type": ["Residential", "Residential"],
            "recorded_tax": [2000, 2500]
        })

        result = preprocess_data(df)

        self.assertEqual(
            result["duplicate_id_flag"].sum(), 2
        )


class TestTaxCalculation(unittest.TestCase):

    def test_tax_calculation(self):
        df = pd.DataFrame({
            "property_type": ["Residential"],
            "construction_type": ["RCC"],
            "built_up_area_sqft": [1000],
            "building_age": [10]
        })

        result = calculate_tax(df)

        self.assertTrue(
            np.isfinite(result["estimated_tax"].iloc[0])
        )

        self.assertGreater(
            result["estimated_tax"].iloc[0], 0
        )


class TestAuditEngine(unittest.TestCase):

    def test_under_assessment(self):
        df = pd.DataFrame({
            "estimated_tax": [150],
            "recorded_tax": [100]
        })

        result = detect_discrepancies(df)

        self.assertEqual(
            result["audit_status"].iloc[0],
            "Under-assessed"
        )

    def test_over_assessment(self):
        df = pd.DataFrame({
            "estimated_tax": [80],
            "recorded_tax": [100]
        })

        result = detect_discrepancies(df)

        self.assertEqual(
            result["audit_status"].iloc[0],
            "Over-assessed"
        )

    def test_missing_data(self):
        df = pd.DataFrame({
            "estimated_tax": [100],
            "recorded_tax": [np.nan]
        })

        result = detect_discrepancies(df)

        self.assertEqual(
            result["audit_status"].iloc[0],
            "Missing data"
        )

    def test_invalid_tolerance(self):
        df = pd.DataFrame({
            "estimated_tax": [100],
            "recorded_tax": [100]
        })

        for tolerance in [-1, 101, np.nan]:
            with self.assertRaises(ValueError):
                detect_discrepancies(df, tolerance)


if __name__ == "__main__":
    unittest.main()
