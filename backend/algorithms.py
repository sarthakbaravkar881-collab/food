"""
Explainable, transparent Python algorithms for RescuePlate AI (Indian Edition).

1. Food Demand Forecasting (Weighted Moving Average Estimate)
   - Uses historical consumption, expected attendance, and leftover quantities.
   - Clearly labeled as an estimate — no black-box or fabricated accuracy claims.

2. Smart NGO Matching (Rule-Based 100-Point Rubric)
   - Uses receiving capacity, distance, pickup availability, storage requirements,
     and time constraints.
   - Clearly labeled as rule-based recommendations with full point breakdowns.
"""

from __future__ import annotations

import math
from typing import Literal

StorageType = Literal["Ambient", "Refrigerated", "Hot-Held", "Frozen"]
WeatherType = Literal["Normal", "Monsoon", "Summer", "Rainy", "Hot"]

WEATHER_FACTORS: dict[str, tuple[float, str]] = {
    "Normal": (1.00, "No weather adjustment applied"),
    "Monsoon": (0.94, "6% lower walk-in estimate during heavy monsoon rains"),
    "Rainy": (0.94, "6% lower walk-in estimate for rainy conditions"),
    "Summer": (0.97, "3% lighter hot-meal demand estimate during peak summer heat"),
    "Hot": (0.97, "3% lighter appetite estimate for hot weather"),
}


def forecast_food_demand(
    history: list[dict],
    expected_attendance: int,
    day_of_week: str = "Friday",
    safety_buffer_pct: float = 5.0,
    weather: WeatherType = "Normal",
) -> dict:
    """
    Explainable food demand forecast using recency-weighted moving averages.
    """
    if not history:
        raise ValueError("At least one historical record is required.")

    sorted_history = sorted(history, key=lambda r: r["date"])
    n = len(sorted_history)

    # Linear recency weights (older shifts get smaller weights, newest gets weight n)
    weights = [i + 1 for i in range(n)]
    weight_sum = sum(weights)

    consumed_rates = []
    prepared_rates = []
    leftover_rates = []
    dow_rates = []

    for rec in sorted_history:
        att = max(int(rec["attendance"]), 1)
        prep = max(int(rec["prepared_qty"]), 1)
        cons = max(int(rec["consumed_qty"]), 0)
        left = max(int(rec["leftover_qty"]), 0)

        rate = cons / att
        consumed_rates.append(rate)
        prepared_rates.append(prep / att)
        leftover_rates.append(left / prep)

        if rec.get("day_of_week", "").lower() == day_of_week.lower():
            dow_rates.append(rate)

    base_per_guest = sum(w * r for w, r in zip(weights, consumed_rates)) / weight_sum
    avg_prepared_per_guest = sum(w * r for w, r in zip(weights, prepared_rates)) / weight_sum
    avg_leftover_rate = sum(w * r for w, r in zip(weights, leftover_rates)) / weight_sum

    if dow_rates:
        dow_avg = sum(dow_rates) / len(dow_rates)
        raw_dow_factor = dow_avg / base_per_guest if base_per_guest > 0 else 1.0
        dow_factor = max(0.90, min(1.12, 1.0 + 0.65 * (raw_dow_factor - 1.0)))
        dow_note = f"Based on {len(dow_rates)} past {day_of_week} shift(s) (damped factor {dow_factor:.2f}×)."
    else:
        dow_factor = 1.0
        dow_note = f"No past {day_of_week} shifts found; using 1.00× neutral factor."

    weather_factor, weather_note = WEATHER_FACTORS.get(weather, WEATHER_FACTORS["Normal"])
    clamped_buffer = max(0.0, min(20.0, float(safety_buffer_pct)))

    predicted_raw = expected_attendance * base_per_guest * dow_factor * weather_factor
    predicted_qty = max(1, round(predicted_raw))

    suggested_prep_qty = max(predicted_qty, math.ceil(predicted_qty * (1.0 + clamped_buffer / 100.0)))
    estimated_surplus_qty = max(0, suggested_prep_qty - predicted_qty)

    historical_habit_prep = max(predicted_qty, math.ceil(expected_attendance * avg_prepared_per_guest * dow_factor))
    historical_habit_surplus = max(0, historical_habit_prep - predicted_qty)
    potential_waste_reduction = max(0, historical_habit_surplus - estimated_surplus_qty)

    chart_history = [
        {
            "label": f"{r['day_of_week'][:3]} {r['date'][-2:]}",
            "date": r["date"],
            "attendance": int(r["attendance"]),
            "prepared_qty": int(r["prepared_qty"]),
            "consumed_qty": int(r["consumed_qty"]),
            "leftover_qty": int(r["leftover_qty"]),
        }
        for r in sorted_history[-7:]
    ]

    explanation_steps = [
        f"Computed recency-weighted consumption rate across {n} historical shifts: {base_per_guest:.3f} plates/guest.",
        dow_note,
        f"Weather assumption ({weather}): {weather_note} ({weather_factor:.2f}×).",
        f"Estimated consumption = {expected_attendance} guests × {base_per_guest:.3f} × {dow_factor:.2f} × {weather_factor:.2f} ≈ {predicted_qty} plates.",
        f"Applied a +{clamped_buffer:.0f}% safety buffer to suggest preparing {suggested_prep_qty} plates (estimated leftover: {estimated_surplus_qty} plates).",
        f"Recent shifts averaged {avg_leftover_rate * 100:.1f}% leftover relative to prepared quantity.",
    ]

    return {
        "is_estimate": True,
        "methodology": "Explainable recency-weighted moving average (no black-box ML claims).",
        "disclaimer": "This forecast is a planning estimate derived from synthetic Indian kitchen history and assumptions.",
        "inputs": {
            "expected_attendance": expected_attendance,
            "day_of_week": day_of_week,
            "safety_buffer_pct": clamped_buffer,
            "weather": weather,
            "history_records_used": n,
        },
        "predicted_qty": predicted_qty,
        "suggested_prep_qty": suggested_prep_qty,
        "estimated_surplus_qty": estimated_surplus_qty,
        "comparison": {
            "historical_habit_prep_qty": historical_habit_prep,
            "historical_habit_surplus_qty": historical_habit_surplus,
            "potential_waste_reduction_qty": potential_waste_reduction,
        },
        "components": {
            "base_per_guest": round(base_per_guest, 3),
            "avg_prepared_per_guest": round(avg_prepared_per_guest, 3),
            "avg_leftover_rate_pct": round(avg_leftover_rate * 100, 1),
            "dow_factor": round(dow_factor, 3),
            "weather_factor": round(weather_factor, 3),
        },
        "explanation": explanation_steps,
        "chart_series": chart_history,
        "forecast_point": {
            "label": f"{day_of_week[:3]} (Est.)",
            "attendance": expected_attendance,
            "predicted_qty": predicted_qty,
            "suggested_prep_qty": suggested_prep_qty,
            "estimated_surplus_qty": estimated_surplus_qty,
        },
    }


def _parse_hour(time_str: str) -> float:
    try:
        parts = time_str.strip().split(":")
        h = int(parts[0])
        m = int(parts[1]) if len(parts) > 1 else 0
        return h + m / 60.0
    except Exception:
        return 18.5


def match_ngos(
    ngos: list[dict],
    quantity_portions: int,
    storage_required: StorageType = "Refrigerated",
    expires_in_minutes: int = 90,
    pickup_time: str = "18:30",
    dietary_tags: list[str] | None = None,
    max_distance_km: float = 12.0,
) -> dict:
    """
    Rule-based NGO matching rubric scoring each partner out of 100 points.

    Weights (total = 100):
    - Receiving capacity:    25 pts
    - Distance proximity:    20 pts
    - Pickup availability:   20 pts
    - Storage compatibility: 20 pts
    - Time constraint fit:   15 pts
    """
    dietary_tags = dietary_tags or []
    pickup_hour = _parse_hour(pickup_time)
    results = []

    for ngo in ngos:
        reasons: list[str] = []
        warnings: list[str] = []

        # 1. Receiving capacity (25 pts)
        cap_total = int(ngo["capacity_total"])
        cap_used = int(ngo["capacity_used"])
        available_slots = max(0, cap_total - cap_used)

        if available_slots >= quantity_portions:
            capacity_score = 25
            reasons.append(f"Has {available_slots} open meal slots, covering all {quantity_portions} plates.")
        elif available_slots >= math.ceil(quantity_portions * 0.5):
            ratio = available_slots / max(quantity_portions, 1)
            capacity_score = round(18 * ratio)
            warnings.append(f"Partial capacity only ({available_slots} of {quantity_portions} plates fit).")
        elif available_slots > 0:
            capacity_score = 5
            warnings.append(f"Low remaining capacity ({available_slots} slots open vs. {quantity_portions} needed).")
        else:
            capacity_score = 0
            warnings.append("Currently at full receiving capacity.")

        # 2. Distance proximity (20 pts)
        dist = float(ngo["distance_km"])
        if dist <= 2.0:
            distance_score = 20
            reasons.append(f"Very close ({dist:.1f} km away), ideal for quick scooter pickup.")
        elif dist <= max_distance_km:
            span = max(max_distance_km - 2.0, 1.0)
            distance_score = max(4, round(20 - ((dist - 2.0) / span) * 16))
            if dist <= 4.5:
                reasons.append(f"Within convenient Bengaluru hub radius ({dist:.1f} km away).")
            else:
                warnings.append(f"Moderate city travel distance ({dist:.1f} km away).")
        else:
            distance_score = 2
            warnings.append(f"Outside preferred {max_distance_km:.0f} km radius ({dist:.1f} km away).")

        # 3. Pickup availability (20 pts)
        avail = ngo["pickup_availability"]
        open_h = float(ngo["open_hour_num"])
        close_h = float(ngo["close_hour_num"])
        within_hours = open_h <= pickup_hour <= (close_h - 0.5)

        if avail == "immediate" and within_hours:
            availability_score = 20
            reasons.append(f"Available for immediate handoff during {ngo['open_hours']}.")
        elif avail == "scheduled" and within_hours:
            availability_score = 13
            reasons.append(f"Open during {ngo['open_hours']} (scheduled rider handoff required).")
        elif within_hours and avail == "paused":
            availability_score = 4
            warnings.append("Intakes are currently paused — confirm by phone before dispatch.")
        elif avail == "immediate" and not within_hours:
            availability_score = 8
            warnings.append(f"Pickup time {pickup_time} is outside open hours ({ngo['open_hours']}).")
        else:
            availability_score = 0
            warnings.append(f"Closed or paused at requested pickup time ({pickup_time}).")

        # 4. Storage requirements (20 pts)
        supported = ngo.get("storage_types", [])
        if storage_required in supported:
            storage_score = 20
            reasons.append(f"Supports {storage_required} storage on site.")
        elif storage_required == "Ambient":
            storage_score = 20
            reasons.append("Ambient food can be safely received without cold storage.")
        elif storage_required == "Hot-Held" and "Refrigerated" in supported:
            storage_score = 10
            warnings.append("No dedicated hot-holding unit; serve immediately or cool safely.")
        else:
            storage_score = 0
            warnings.append(f"Missing required {storage_required} storage.")

        # 5. Time constraints (15 pts)
        est_arrival_min = round(dist * 4.5 + 12)
        slack_min = expires_in_minutes - est_arrival_min

        if slack_min >= 45:
            time_score = 15
            reasons.append(f"Comfortable time buffer (~{est_arrival_min} min transit vs. {expires_in_minutes} min window).")
        elif slack_min >= 20:
            time_score = 11
            reasons.append(f"Fits time window (~{est_arrival_min} min transit; {slack_min} min slack).")
        elif slack_min >= 5:
            time_score = 6
            warnings.append(f"Tight handoff window (~{slack_min} min slack before freshness cutoff).")
        else:
            time_score = 0
            warnings.append(f"Likely misses freshness cutoff (~{est_arrival_min} min transit vs. {expires_in_minutes} min left).")

        total_score = max(0, min(100, capacity_score + distance_score + availability_score + storage_score + time_score))

        if total_score >= 80:
            tier = "Best Match"
        elif total_score >= 60:
            tier = "Good Option"
        elif total_score >= 40:
            tier = "Conditional"
        else:
            tier = "Not Recommended"

        matched_tags = [t for t in dietary_tags if t in ngo.get("dietary_focus", [])]
        if matched_tags:
            reasons.append(f"Dietary focus matches: {', '.join(matched_tags)}.")

        results.append(
            {
                "id": ngo["id"],
                "name": ngo["name"],
                "neighborhood": ngo["neighborhood"],
                "contact": ngo["contact"],
                "distance_km": dist,
                "open_hours": ngo["open_hours"],
                "pickup_availability": avail,
                "storage_types": supported,
                "capacity_total": cap_total,
                "available_slots": available_slots,
                "dietary_focus": ngo.get("dietary_focus", []),
                "score": total_score,
                "tier": tier,
                "estimated_arrival_min": est_arrival_min,
                "time_slack_min": slack_min,
                "breakdown": {
                    "capacity": {"earned": capacity_score, "max": 25},
                    "distance": {"earned": distance_score, "max": 20},
                    "availability": {"earned": availability_score, "max": 20},
                    "storage": {"earned": storage_score, "max": 20},
                    "time": {"earned": time_score, "max": 15},
                },
                "reasons": reasons,
                "warnings": warnings,
            }
        )

    results.sort(key=lambda x: (-x["score"], x["distance_km"]))

    return {
        "recommendation_type": "rule_based",
        "rubric": {
            "capacity": 25,
            "distance": 20,
            "availability": 20,
            "storage": 20,
            "time": 15,
        },
        "disclaimer": "Scores are transparent rule-based recommendations computed from live synthetic NGO capacity and constraint data.",
        "inputs": {
            "quantity_portions": quantity_portions,
            "storage_required": storage_required,
            "expires_in_minutes": expires_in_minutes,
            "pickup_time": pickup_time,
            "dietary_tags": dietary_tags,
            "max_distance_km": max_distance_km,
        },
        "recommendations": results,
    }
