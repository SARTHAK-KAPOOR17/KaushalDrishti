"""Synthetic LMIS dataset generator for KaushalDrishti (Phase 1).

Generates 36 months of labour-market demand signals, e-Shram/PLFS employment
statistics, annual training capacities, and individual job postings across all
districts of Punjab, Maharashtra, and Tamil Nadu for ~50 NSQF trades.

Planted scenarios ensure downstream forecasting, gap-ranking, and alert rules
can exercise every flag:
  - oversupply
  - acute_shortage
  - approaching_saturation
  - normal
"""

from __future__ import annotations

from pathlib import Path

import numpy as np
import pandas as pd

RANDOM_SEED = 42
NUM_MONTHS = 36
START_MONTH = "2023-01"
CAPACITY_YEARS = (2023, 2024, 2025)
TARGET_POSTINGS = 35_000

DATA_DIR = Path(__file__).resolve().parent
OCCUPATIONS_CSV = DATA_DIR / "occupations.csv"
DISTRICTS_CSV = DATA_DIR / "districts.csv"
OUTPUT_DIR = DATA_DIR / "generated"

# Planted (nsqf_trade, district_code) scenario mappings
OVERSUPPLY_PAIRS: set[tuple[str, str]] = {
    ("Electrician", "PB-LDH"),
    ("Electrician", "PB-ASR"),
    ("Electrician", "PB-JAL"),
    ("Electrician", "PB-PAT"),
    ("Electrician", "MH-NGP"),
    ("Electrician", "MH-NSK"),
    ("Electrician", "TN-MDU"),
    ("Electrician", "TN-CBE"),
}

ACUTE_SHORTAGE_PAIRS: set[tuple[str, str]] = {
    # Solar Technician
    ("Solar Technician", "MH-PUN"),
    ("Solar Technician", "MH-NSK"),
    ("Solar Technician", "MH-NGP"),
    ("Solar Technician", "PB-LDH"),
    ("Solar Technician", "PB-BTI"),
    ("Solar Technician", "TN-CBE"),
    ("Solar Technician", "TN-TRY"),
    ("Solar Technician", "TN-MDU"),
    # Data Analyst
    ("Data Analyst", "PB-SAS"),
    ("Data Analyst", "MH-PUN"),
    ("Data Analyst", "MH-MBS"),
    ("Data Analyst", "MH-THN"),
    ("Data Analyst", "TN-CHE"),
    ("Data Analyst", "TN-KPM"),
    # EV Technician
    ("EV Technician", "MH-PUN"),
    ("EV Technician", "MH-AUR"),
    ("EV Technician", "TN-CHE"),
    ("EV Technician", "TN-KRI"),
    ("EV Technician", "PB-LDH"),
    ("EV Technician", "PB-PAT"),
}

APPROACHING_SATURATION_PAIRS: set[tuple[str, str]] = {
    ("Desktop Support Engineer", "PB-SAS"),
    ("CNC Operator", "PB-LDH"),
    ("Medical Laboratory Technician", "PB-ASR"),
    ("Domestic Data Entry Operator", "MH-NGP"),
    ("PCB Assembly Technician", "TN-KPM"),
}

# Major economic hubs receive higher baseline demand & capacity multipliers
TIER1_HUBS: set[str] = {
    "PB-LDH",
    "PB-ASR",
    "PB-JAL",
    "PB-SAS",
    "MH-MUC",
    "MH-MBS",
    "MH-PUN",
    "MH-THN",
    "MH-NGP",
    "MH-NSK",
    "MH-AUR",
    "TN-CHE",
    "TN-CBE",
    "TN-KPM",
    "TN-CGL",
    "TN-MDU",
    "TN-TRY",
    "TN-SLM",
}

POSTING_SOURCES = ["NCS", "Naukri", "Apna", "Indeed", "IndustryPortal"]
SOURCE_PROBS = [0.30, 0.28, 0.18, 0.14, 0.10]

DESCRIPTION_TEMPLATES: dict[str, list[str]] = {
    "IT-ITeS": [
        "Hiring {alias} in {district} for enterprise software and cloud operations.",
        "Immediate opening for {alias} ({trade}) with hands-on troubleshooting skills.",
        "Seeking certified {alias} for regional IT delivery center in {district}.",
    ],
    "Healthcare": [
        "Multi-specialty hospital in {district} requires {alias} for clinical support.",
        "Diagnostic and patient-care opportunity for NSQF-certified {alias} ({trade}).",
        "Full-time {alias} role in {district} healthcare network; immediate joining.",
    ],
    "Electronics": [
        "Manufacturing & field service opening for {alias} in {district} industrial belt.",
        "Certified {alias} ({trade}) needed for installation, QA, and maintenance.",
        "Urgent hiring for {alias} across {district} EV, solar, and electronics units.",
    ],
}


def classify_scenario(nsqf_trade: str, district_code: str) -> str:
    """Return the planted scenario label for a (trade, district) pair."""
    key = (nsqf_trade, district_code)
    if key in OVERSUPPLY_PAIRS:
        return "oversupply"
    if key in ACUTE_SHORTAGE_PAIRS:
        return "acute_shortage"
    if key in APPROACHING_SATURATION_PAIRS:
        return "approaching_saturation"
    return "normal"


def build_month_labels(start_ym: str, count: int) -> list[str]:
    """Generate consecutive YYYY-MM month strings."""
    periods = pd.period_range(start=start_ym, periods=count, freq="M")
    return [str(p) for p in periods]


def generate_datasets() -> dict[str, object]:
    """Generate synthetic monthly signals, capacity, employment stats, and postings."""
    rng = np.random.default_rng(RANDOM_SEED)
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

    occ_df = pd.read_csv(OCCUPATIONS_CSV)
    dist_df = pd.read_csv(DISTRICTS_CSV)
    months = build_month_labels(START_MONTH, NUM_MONTHS)
    t_idx = np.arange(NUM_MONTHS, dtype=float)

    n_occ = len(occ_df)
    n_dist = len(dist_df)
    n_pairs = n_occ * n_dist

    # Build Cartesian product of (occupation, district) pairs
    occ_rep = occ_df.loc[np.repeat(np.arange(n_occ), n_dist)].reset_index(drop=True)
    dist_rep = pd.concat([dist_df] * n_occ, ignore_index=True)

    pairs = pd.DataFrame(
        {
            "nco_code": occ_rep["nco_code"].astype(str),
            "title": occ_rep["title"].astype(str),
            "aliases": occ_rep["aliases"].astype(str),
            "nsqf_trade": occ_rep["nsqf_trade"].astype(str),
            "nsqf_level": occ_rep["nsqf_level"].astype(int),
            "sector": occ_rep["sector"].astype(str),
            "district_code": dist_rep["district_code"].astype(str),
            "district_name": dist_rep["name"].astype(str),
            "state_code": dist_rep["state_code"].astype(str),
        }
    )

    pairs["scenario"] = [
        classify_scenario(t, d)
        for t, d in zip(pairs["nsqf_trade"], pairs["district_code"], strict=True)
    ]
    is_hub = pairs["district_code"].isin(TIER1_HUBS).to_numpy()
    hub_mult = np.where(is_hub, 2.2, 1.0)

    # Scenario-specific parameters for 36-month curves
    scenario_arr = pairs["scenario"].to_numpy()
    base_demand = rng.uniform(18.0, 48.0, size=n_pairs) * hub_mult
    monthly_trend = rng.uniform(-0.002, 0.008, size=n_pairs)
    phase = rng.uniform(0.0, 2 * np.pi, size=n_pairs)
    season_amp = rng.uniform(0.08, 0.22, size=n_pairs)

    # Adjust curves for planted scenarios
    over_mask = scenario_arr == "oversupply"
    short_mask = scenario_arr == "acute_shortage"
    sat_mask = scenario_arr == "approaching_saturation"

    base_demand[over_mask] = rng.uniform(24.0, 38.0, size=over_mask.sum()) * hub_mult[over_mask]
    monthly_trend[over_mask] = rng.uniform(-0.004, 0.001, size=over_mask.sum())

    base_demand[short_mask] = rng.uniform(35.0, 62.0, size=short_mask.sum()) * hub_mult[short_mask]
    monthly_trend[short_mask] = rng.uniform(0.028, 0.044, size=short_mask.sum())

    base_demand[sat_mask] = rng.uniform(38.0, 56.0, size=sat_mask.sum()) * hub_mult[sat_mask]
    monthly_trend[sat_mask] = rng.uniform(-0.020, -0.012, size=sat_mask.sum())

    # Vectorized 2D arrays: shape (n_pairs, NUM_MONTHS)
    trend_factor = 1.0 + monthly_trend[:, None] * t_idx[None, :]
    # For approaching saturation, steepen decline in the second half (months 18..35)
    late_drop = np.where(
        sat_mask[:, None] & (t_idx[None, :] >= 18),
        1.0 - 0.018 * (t_idx[None, :] - 17),
        1.0,
    )
    trend_factor = np.clip(trend_factor * late_drop, 0.25, 3.6)

    seasonality = 1.0 + season_amp[:, None] * np.sin(
        2 * np.pi * t_idx[None, :] / 12.0 + phase[:, None]
    )
    noise = rng.normal(1.0, 0.09, size=(n_pairs, NUM_MONTHS))

    postings_mat = np.clip(
        np.round(base_demand[:, None] * trend_factor * seasonality * noise), 1, None
    ).astype(int)

    hiring_ratio = rng.uniform(0.32, 0.55, size=(n_pairs, NUM_MONTHS))
    hiring_mat = np.clip(np.round(postings_mat * hiring_ratio), 1, None).astype(int)

    vacancy_ratio = rng.uniform(0.45, 0.85, size=(n_pairs, NUM_MONTHS))
    vacancies_mat = np.clip(np.round(postings_mat * vacancy_ratio), 1, None).astype(int)

    # e-Shram / PLFS employment stats (stock + steady drift)
    emp_base = rng.uniform(350, 1400, size=n_pairs) * hub_mult
    emp_drift = 1.0 + (monthly_trend[:, None] * 0.4) * t_idx[None, :]
    emp_noise = rng.normal(1.0, 0.03, size=(n_pairs, NUM_MONTHS))
    employed_mat = np.clip(np.round(emp_base[:, None] * emp_drift * emp_noise), 50, None).astype(
        int
    )
    reg_mult = rng.uniform(1.12, 1.38, size=(n_pairs, NUM_MONTHS))
    registered_mat = np.clip(np.round(employed_mat * reg_mult), employed_mat, None).astype(int)

    # Assign e-Shram vs PLFS based on NSQF level (<=4 -> e-Shram, >=5 -> PLFS)
    emp_source_pair = np.where(pairs["nsqf_level"].to_numpy() <= 4, "e-Shram", "PLFS")

    # Flatten into monthly_signals DataFrame
    pair_idx_flat = np.repeat(np.arange(n_pairs), NUM_MONTHS)
    month_flat = np.tile(np.array(months), n_pairs)

    monthly_df = pd.DataFrame(
        {
            "nsqf_trade": pairs["nsqf_trade"].to_numpy()[pair_idx_flat],
            "nco_code": pairs["nco_code"].to_numpy()[pair_idx_flat],
            "district_code": pairs["district_code"].to_numpy()[pair_idx_flat],
            "month": month_flat,
            "postings_count": postings_mat.ravel(),
            "industry_hiring": hiring_mat.ravel(),
            "employment_employed": employed_mat.ravel(),
            "employment_registered": registered_mat.ravel(),
            "employment_source": emp_source_pair[pair_idx_flat],
            "ncs_vacancies": vacancies_mat.ravel(),
            "scenario": scenario_arr[pair_idx_flat],
        }
    )

    monthly_path = OUTPUT_DIR / "monthly_signals.csv"
    monthly_df.to_csv(monthly_path, index=False)

    # Employment stats CSV matching Mongoose EmploymentStat schema
    emp_df = monthly_df[
        [
            "district_code",
            "nco_code",
            "month",
            "employment_employed",
            "employment_registered",
            "employment_source",
        ]
    ].rename(
        columns={
            "employment_employed": "employed",
            "employment_registered": "registered",
            "employment_source": "source",
        }
    )
    emp_path = OUTPUT_DIR / "employment_stats.csv"
    emp_df.to_csv(emp_path, index=False)

    # Annual training capacity per (trade, district) for 2023, 2024, 2025
    cap_rows = []
    base_seats = rng.integers(30, 110, size=n_pairs).astype(float) * np.where(is_hub, 1.8, 1.0)
    base_seats[over_mask] = rng.integers(420, 760, size=over_mask.sum()).astype(float)
    base_seats[short_mask] = rng.integers(0, 36, size=short_mask.sum()).astype(float)
    base_seats[sat_mask] = rng.integers(140, 240, size=sat_mask.sum()).astype(float)

    for year_idx, year in enumerate(CAPACITY_YEARS):
        growth = np.ones(n_pairs)
        growth += rng.uniform(-0.02, 0.05, size=n_pairs) * year_idx
        growth[over_mask] = 1.0 + 0.06 * year_idx
        growth[short_mask] = 1.0 + 0.02 * year_idx
        growth[sat_mask] = 1.0 + 0.14 * year_idx  # Supply creeping up while demand declines

        seats = np.clip(np.round(base_seats * growth), 0, None).astype(int)
        enroll_rate = rng.uniform(0.78, 0.96, size=n_pairs)
        enroll_rate[over_mask] = rng.uniform(0.90, 0.99, size=over_mask.sum())
        enrolled = np.minimum(seats, np.round(seats * enroll_rate).astype(int))

        pass_rate_target = rng.uniform(0.72, 0.88, size=n_pairs)
        pass_rate_target[over_mask] = rng.uniform(0.84, 0.93, size=over_mask.sum())
        pass_rate_target[short_mask] = rng.uniform(0.76, 0.90, size=short_mask.sum())
        certified = np.minimum(enrolled, np.round(enrolled * pass_rate_target).astype(int))

        place_rate_target = rng.uniform(0.55, 0.78, size=n_pairs)
        place_rate_target[over_mask] = rng.uniform(0.28, 0.42, size=over_mask.sum())
        place_rate_target[short_mask] = rng.uniform(0.84, 0.96, size=short_mask.sum())
        place_rate_target[sat_mask] = np.clip(
            rng.uniform(0.52, 0.65, size=sat_mask.sum()) - 0.09 * year_idx, 0.30, 0.75
        )
        placed = np.minimum(certified, np.round(certified * place_rate_target).astype(int))

        pass_rate = np.where(enrolled > 0, np.round(certified / enrolled, 4), 0.0)
        placement_rate = np.where(certified > 0, np.round(placed / certified, 4), 0.0)

        cap_rows.append(
            pd.DataFrame(
                {
                    "district_code": pairs["district_code"],
                    "nsqf_trade": pairs["nsqf_trade"],
                    "year": year,
                    "sanctioned_seats": seats,
                    "enrolled": enrolled,
                    "certified": certified,
                    "placed": placed,
                    "pass_rate": pass_rate,
                    "placement_rate": placement_rate,
                    "scenario": pairs["scenario"],
                }
            )
        )

    capacity_df = pd.concat(cap_rows, ignore_index=True)
    capacity_path = OUTPUT_DIR / "training_capacity.csv"
    capacity_df.to_csv(capacity_path, index=False)

    # Individual synthetic job postings weighted by monthly postings counts
    weights = monthly_df["postings_count"].to_numpy(dtype=float)
    probs = weights / weights.sum()
    sampled_rows = rng.choice(len(monthly_df), size=TARGET_POSTINGS, replace=True, p=probs)

    sampled_monthly = monthly_df.iloc[sampled_rows].reset_index(drop=True)
    sampled_pairs = pairs.iloc[pair_idx_flat[sampled_rows]].reset_index(drop=True)

    raw_titles = []
    descriptions = []
    for title_str, aliases_str, sector_str, dist_name, trade_str in zip(
        sampled_pairs["title"],
        sampled_pairs["aliases"],
        sampled_pairs["sector"],
        sampled_pairs["district_name"],
        sampled_pairs["nsqf_trade"],
        strict=True,
    ):
        candidates = [title_str] + [a.strip() for a in aliases_str.split("|") if a.strip()]
        chosen_alias = candidates[int(rng.integers(0, len(candidates)))]
        raw_titles.append(chosen_alias)
        templates = DESCRIPTION_TEMPLATES.get(sector_str, DESCRIPTION_TEMPLATES["IT-ITeS"])
        tmpl = templates[int(rng.integers(0, len(templates)))]
        descriptions.append(tmpl.format(alias=chosen_alias, district=dist_name, trade=trade_str))

    days = rng.integers(1, 29, size=TARGET_POSTINGS)
    posted_dates = [
        f"{ym}-{day:02d}" for ym, day in zip(sampled_monthly["month"], days, strict=True)
    ]
    sources = rng.choice(POSTING_SOURCES, size=TARGET_POSTINGS, p=SOURCE_PROBS)
    confidences = np.round(rng.uniform(0.75, 1.0, size=TARGET_POSTINGS), 3)

    postings_df = pd.DataFrame(
        {
            "external_id": [f"seed-post-{i + 1:06d}" for i in range(TARGET_POSTINGS)],
            "raw_title": raw_titles,
            "description": descriptions,
            "nco_code": sampled_monthly["nco_code"],
            "nsqf_trade": sampled_monthly["nsqf_trade"],
            "district_code": sampled_monthly["district_code"],
            "posted_date": posted_dates,
            "source": sources,
            "confidence": confidences,
        }
    )
    postings_path = OUTPUT_DIR / "postings.csv"
    postings_df.to_csv(postings_path, index=False)

    return {
        "occupations": n_occ,
        "districts": n_dist,
        "pairs": pairs,
        "monthly_signals": len(monthly_df),
        "employment_stats": len(emp_df),
        "training_capacity": len(capacity_df),
        "postings": len(postings_df),
        "capacity_df": capacity_df,
        "monthly_df": monthly_df,
    }


def print_summary(stats: dict[str, object]) -> None:
    """Print dataset counts and a planted-scenario summary."""
    pairs: pd.DataFrame = stats["pairs"]  # type: ignore[assignment]
    cap_df: pd.DataFrame = stats["capacity_df"]  # type: ignore[assignment]
    monthly_df: pd.DataFrame = stats["monthly_df"]  # type: ignore[assignment]

    print("=" * 72)
    print("KaushalDrishti Synthetic Data Generation Summary (seed=42)")
    print("=" * 72)
    print(f"Reference Occupations : {stats['occupations']:,}")
    print(f"Reference Districts   : {stats['districts']:,}")
    print(f"Trade-District Pairs  : {len(pairs):,}")
    print(f"monthly_signals.csv   : {stats['monthly_signals']:,} rows")
    print(f"employment_stats.csv  : {stats['employment_stats']:,} rows")
    print(f"training_capacity.csv : {stats['training_capacity']:,} rows")
    print(f"postings.csv          : {stats['postings']:,} rows")

    print("\nPlanted Scenario Breakdown (Trade-District Pairs):")
    scenario_counts = pairs["scenario"].value_counts()
    latest_cap = cap_df[cap_df["year"] == 2025]
    recent_dem = (
        monthly_df[monthly_df["month"] >= "2025-07"]
        .groupby(["nsqf_trade", "district_code", "scenario"], as_index=False)["postings_count"]
        .mean()
    )
    merged = latest_cap.merge(
        recent_dem, on=["nsqf_trade", "district_code", "scenario"], how="left"
    )

    for scenario in ["oversupply", "acute_shortage", "approaching_saturation", "normal"]:
        cnt = int(scenario_counts.get(scenario, 0))
        sub = merged[merged["scenario"] == scenario]
        avg_seats = sub["sanctioned_seats"].mean() if len(sub) else 0.0
        avg_postings = sub["postings_count"].mean() if len(sub) else 0.0
        avg_place = sub["placement_rate"].mean() if len(sub) else 0.0
        print(
            f"  - {scenario:<22}: {cnt:>4} pairs | "
            f"2025 avg seats={avg_seats:6.1f} | "
            f"H2-2025 avg monthly postings={avg_postings:6.1f} | "
            f"avg placement_rate={avg_place:.2f}"
        )

    print("\nSample Planted Pairs:")
    for scenario in ["oversupply", "acute_shortage", "approaching_saturation"]:
        sample = merged[merged["scenario"] == scenario].head(4)
        print(f"  [{scenario}]")
        for row in sample.itertuples(index=False):
            print(
                f"    {row.nsqf_trade} @ {row.district_code}: "
                f"seats={row.sanctioned_seats}, certified={row.certified}, "
                f"placed={row.placed}, avg_postings={row.postings_count:.1f}"
            )
    print("=" * 72)


def main() -> None:
    stats = generate_datasets()
    print_summary(stats)


if __name__ == "__main__":
    main()
