"""
Post-Incident Compliance Dossier Prompt Templates for Vantage Command System.
Used for synthesizing certified reports compliant with Section 43A IT Act and District Magistrate oversight.
"""

INCIDENT_DOSSIER_TEMPLATE = """
Generate a certified Post-Incident Command Dossier for:
- Incident ID: {incident_id}
- Sector: {zone_name}
- Event: {event_name}
- Incident Title: {incident_title}
- Duration: {start_time} to {resolved_time}
- Peak Recorded Metrics: Peak Density = {peak_density} ppl/m², Peak Population = {peak_population} pax
- Primary Selected Strategy: {selected_strategy}
- Directives Executed: {directives_count} across Police, Traffic, Transit, Medical
- Authorized Commander: {authorized_by}
- Cryptographic Audit Hash: {audit_hash}

Dossier Structure:
1. Executive Summary & Incident Timeline Chronology
2. Root Cause Analysis & Field Environmental Factors
3. Multi-Agency Directive Performance & Milestone Checklist Review
4. Compliance & Legal Attestation (Section 43A IT Act & CERT-In Chained Hash Verification)
5. Tactical Recommendations for Future Pilgrim Surge Operations
"""
