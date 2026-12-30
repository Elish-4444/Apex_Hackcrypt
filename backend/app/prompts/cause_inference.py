"""
Telemetry Cause Inference Prompt Templates for Vantage Command System.
Used to analyze multi-source sensor anomalies and infer root causes (e.g. Shahi Snan rush, transit stall).
"""

CAUSE_INFERENCE_TEMPLATE = """
Sector: {zone_name} (ID: {zone_id})
Current Observations:
- Density: {density} ppl/m² (Baseline: {nominal_density} ppl/m²)
- Velocity: {velocity} m/s (Direction: {direction})
- Arrival Surge: {arrival_surge_rate} in past 15 minutes
- Ambient Heat Index: {heat_index}°C
- Transit Status: {transit_status}

Telemetry Anomaly Indicators:
{supporting_signals}

Task:
Synthesize the probable root cause of this operational anomaly.
Return:
1. Inferred Cause (e.g., "Shahi Snan Peak Ritual Convergence", "Transit Disembarkation Wave", "Corridor Counter-Flow Blockage")
2. Confidence Score (0.00 to 1.00)
3. 3 Key Supporting Signals from field observations
4. Forecast Summary describing anticipated crowd behavior over the next 15-30 minutes if unmanaged.
"""
