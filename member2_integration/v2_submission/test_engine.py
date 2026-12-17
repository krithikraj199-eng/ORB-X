
import unittest
import pandas as pd
import numpy as np

from data_preprocessing import preprocess_data
from tax_engine import calculate_tax
from audit_engine import detect_discrepancies


def make_property_df():
    return pd.DataFrame({
        "property_id": ["P1"],
        "ward_no": [1],
        "property_type": ["Residential"],
        "latitude": [13.05],
        "longitude": [80.20],
        "area_sqft": [1100],
        "built_up_area_sqft": [1000],
        "land_area_sqft": [1200],
        "construction_type": ["RCC"],
        "building_age": [10],
        "assessment_year": [2026],
        "usage_type": ["Residential"],
        "recorded_tax": [2000]
    })


class TestPreprocessing(unittest.TestCase):

    def test_missing_column(self):
        df = pd.DataFrame({
            "property_id": ["P1"],
            "ward_no": [1]
        })
        with self.assertRaises(ValueError):
            preprocess_data(df)

    def test_duplicate_id(self):
        df = pd.concat(
            [make_property_df(), make_property_df()],
            ignore_index=True
        )
        result = preprocess_data(df)
        self.assertEqual(result["duplicate_id_flag"].sum(), 2)

    def test_invalid_gis_coordinates(self):
        df = make_property_df()
        df.loc[0, "latitude"] = 100

        result = preprocess_data(df)

        self.assertTrue(
            result["invalid_coordinates_flag"].iloc[0]
        )

    def test_unknown_category(self):
        df = make_property_df()
        df.loc[0, "property_type"] = "Unknown"

        result = preprocess_data(df)

        self.assertTrue(
            result["invalid_category_flag"].iloc[0]
        )

    def test_negative_area_and_age(self):
        df = make_property_df()
        df.loc[0, "built_up_area_sqft"] = -100
        df.loc[0, "building_age"] = -5

        result = preprocess_data(df)

        self.assertTrue(result["invalid_area_flag"].iloc[0])
        self.assertTrue(result["invalid_age_flag"].iloc[0])

    def test_missing_recorded_tax_flag(self):
        df = make_property_df()
        df.loc[0, "recorded_tax"] = np.nan

        result = preprocess_data(df)

        self.assertTrue(result["missing_tax_flag"].iloc[0])

    def test_required_validation_flags(self):
        result = preprocess_data(make_property_df())

        required = [
            "missing_id_flag",
            "duplicate_id_flag",
            "invalid_area_flag",
            "invalid_age_flag",
            "invalid_coordinates_flag",
            "missing_tax_flag",
            "invalid_tax_flag",
            "invalid_category_flag",
            "data_quality_issue"
        ]

        for col in required:
            self.assertIn(col, result.columns)

    def test_preprocessing_reproducibility(self):
        df = make_property_df()

        first = preprocess_data(df)
        second = preprocess_data(df)

        pd.testing.assert_frame_equal(first, second)


class TestTaxCalculation(unittest.TestCase):

    def test_tax_calculation(self):
        df = make_property_df()
        result = calculate_tax(df)

        self.assertTrue(
            np.isfinite(result["estimated_tax"].iloc[0])
        )
        self.assertGreater(result["estimated_tax"].iloc[0], 0)

    def test_exact_tax_calculation(self):
        df = make_property_df()
        result = calculate_tax(df)

        # 1000 * 2.00 * 1.20 * (1 - 0.05)
        self.assertAlmostEqual(
            result["estimated_tax"].iloc[0],
            2280.00,
            places=2
        )

    def test_tax_breakdown_columns(self):
        result = calculate_tax(make_property_df())

        required = [
            "tax_rate",
            "construction_multiplier",
            "depreciation_percentage",
            "estimated_tax",
            "invalid_estimated_tax_flag"
        ]

        for col in required:
            self.assertIn(col, result.columns)

    def test_missing_recorded_tax_still_estimates(self):
        df = make_property_df()
        df.loc[0, "recorded_tax"] = np.nan

        result = calculate_tax(df)

        self.assertTrue(
            np.isfinite(result["estimated_tax"].iloc[0])
        )
        self.assertFalse(
            result["invalid_estimated_tax_flag"].iloc[0]
        )

    def test_unknown_tax_category(self):
        df = make_property_df()
        df.loc[0, "property_type"] = "Unknown"

        result = calculate_tax(df)

        self.assertTrue(
            result["invalid_estimated_tax_flag"].iloc[0]
        )
        self.assertTrue(
            pd.isna(result["estimated_tax"].iloc[0])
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

    def test_signed_discrepancy_percentage(self):
        df = pd.DataFrame({
            "estimated_tax": [100, 100],
            "recorded_tax": [90, 110]
        })
        result = detect_discrepancies(df)

        self.assertAlmostEqual(
            result["discrepancy_percentage"].iloc[0], 10.0
        )
        self.assertAlmostEqual(
            result["discrepancy_percentage"].iloc[1], -10.0
        )

    def test_zero_recorded_tax(self):
        df = pd.DataFrame({
            "estimated_tax": [100],
            "recorded_tax": [0]
        })
        result = detect_discrepancies(df)

        self.assertEqual(
            result["audit_status"].iloc[0],
            "Under-assessed"
        )
        self.assertEqual(
            result["audit_priority"].iloc[0], "High"
        )
        self.assertAlmostEqual(
            result["discrepancy_percentage"].iloc[0], 100.0
        )

    def test_zero_estimated_tax(self):
        df = pd.DataFrame({
            "estimated_tax": [0],
            "recorded_tax": [100]
        })
        result = detect_discrepancies(df)

        self.assertEqual(
            result["audit_status"].iloc[0], "Missing data"
        )
        self.assertEqual(
            result["audit_priority"].iloc[0],
            "Needs Verification"
        )

    def test_missing_data(self):
        df = pd.DataFrame({
            "estimated_tax": [100],
            "recorded_tax": [np.nan]
        })
        result = detect_discrepancies(df)

        self.assertEqual(
            result["audit_status"].iloc[0], "Missing data"
        )
        self.assertEqual(
            result["audit_priority"].iloc[0],
            "Needs Verification"
        )

    def test_negative_recorded_tax(self):
        df = pd.DataFrame({
            "estimated_tax": [100],
            "recorded_tax": [-10]
        })
        result = detect_discrepancies(df)

        self.assertEqual(
            result["audit_status"].iloc[0], "Missing data"
        )

    def test_infinite_values(self):
        df = pd.DataFrame({
            "estimated_tax": [np.inf, 100],
            "recorded_tax": [100, np.inf]
        })
        result = detect_discrepancies(df)

        self.assertTrue(
            (result["audit_status"] == "Missing data").all()
        )

    def test_exact_five_percent_boundary(self):
        df = pd.DataFrame({
            "estimated_tax": [100, 100],
            "recorded_tax": [95, 105]
        })
        result = detect_discrepancies(df)

        self.assertTrue(
            (result["audit_status"] == "Matched").all()
        )
        self.assertTrue(
            (result["audit_priority"] == "None").all()
        )

    def test_exact_ten_percent_boundary(self):
        df = pd.DataFrame({
            "estimated_tax": [100],
            "recorded_tax": [90]
        })
        result = detect_discrepancies(df)

        self.assertEqual(
            result["audit_priority"].iloc[0], "Medium"
        )

    def test_exact_twenty_five_percent_boundary(self):
        df = pd.DataFrame({
            "estimated_tax": [100],
            "recorded_tax": [75]
        })
        result = detect_discrepancies(df)

        self.assertEqual(
            result["audit_priority"].iloc[0], "High"
        )

    def test_matched_priority_consistency(self):
        df = pd.DataFrame({
            "estimated_tax": [100],
            "recorded_tax": [98]
        })
        result = detect_discrepancies(df)

        self.assertEqual(
            result["audit_status"].iloc[0], "Matched"
        )
        self.assertEqual(
            result["audit_priority"].iloc[0], "None"
        )

    def test_custom_tolerance(self):
        df = pd.DataFrame({
            "estimated_tax": [100],
            "recorded_tax": [90]
        })

        result = detect_discrepancies(
            df, tolerance_percentage=15
        )

        self.assertEqual(
            result["audit_status"].iloc[0], "Matched"
        )

    def test_invalid_tolerance(self):
        df = pd.DataFrame({
            "estimated_tax": [100],
            "recorded_tax": [100]
        })

        for tolerance in [-1, 101, np.nan, np.inf]:
            with self.assertRaises(ValueError):
                detect_discrepancies(df, tolerance)

    def test_required_audit_columns(self):
        df = make_property_df()
        tax_df = calculate_tax(df)
        result = detect_discrepancies(tax_df)

        required = [
            "tax_rate",
            "construction_multiplier",
            "depreciation_percentage",
            "estimated_tax",
            "tax_difference",
            "discrepancy_percentage",
            "audit_status",
            "audit_reason",
            "audit_priority"
        ]

        for col in required:
            self.assertIn(col, result.columns)


class TestFinancialAggregation(unittest.TestCase):

    def test_financial_aggregation_consistency(self):
        df = pd.DataFrame({
            "estimated_tax": [100, 200, 300],
            "recorded_tax": [90, np.nan, 300]
        })

        audit = detect_discrepancies(df)

        estimated = audit["estimated_tax"]
        recorded = audit["recorded_tax"]

        valid_estimate = (
            np.isfinite(estimated) & (estimated > 0)
        )
        comparable = (
            valid_estimate
            & np.isfinite(recorded)
            & (recorded >= 0)
        )

        self.assertEqual(valid_estimate.sum(), 3)
        self.assertEqual(comparable.sum(), 2)

        comparable_estimated = estimated[comparable].sum()
        comparable_recorded = recorded[comparable].sum()

        self.assertAlmostEqual(
            comparable_estimated - comparable_recorded,
            10.0,
            places=2
        )

        self.assertAlmostEqual(
            estimated[valid_estimate & recorded.isna()].sum(),
            200.0,
            places=2
        )


if __name__ == "__main__":
    unittest.main(verbosity=2)
