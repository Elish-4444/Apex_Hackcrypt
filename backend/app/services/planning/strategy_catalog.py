from typing import List, Dict, Any

DEFAULT_STRATEGIES: List[Dict[str, Any]] = [
    {
        "id": "OPT-ALPHA",
        "code": "STRAT-ALPHA",
        "title": "Strategy Alpha: Dynamic Radial Surge Dispersal",
        "subtitle": "One-way counter-clockwise evacuation ring via Tapovan Egress Corridor",
        "riskScore": 24,
        "containmentEtaMinutes": 18,
        "resourceCommitmentPercentage": 65,
        "projectedDissipationPercent": 28.5,
        "interventions": [
            "Deploy 4-tier barricade cordon at Laxman Jhula & Tapovan Footbridge",
            "Dispatch 12 static megaphone marshals to direct ingress crowd away from river steps",
            "Hold traffic signals on inward Panchavati lanes for 90 seconds"
        ],
        "reversibility": "High — can reopen bidirectional flow within 5 minutes if choke clears",
        "tradeoffs": [
            "Increases walking distance for pilgrims heading toward Panchavati by 450 meters",
            "Requires reassigning 2 Traffic reserve platoons from Sector 5"
        ],
        "directives": [
            {
                "agency": "police",
                "callsign": "RAF-Platoon-Delta",
                "action": "Deploy 4-tier barricade cordon at Laxman Jhula",
                "status": "dispatched"
            },
            {
                "agency": "traffic",
                "callsign": "Traffic-Sector-North",
                "action": "Hold inward traffic signals on Panchavati lanes",
                "status": "dispatched"
            }
        ]
    },
    {
        "id": "OPT-BETA",
        "code": "STRAT-BETA",
        "title": "Strategy Beta: Staggered Ingress Metering & Transit Surge",
        "subtitle": "Station concourse throttling combined with rapid electrical shuttle return loops",
        "riskScore": 38,
        "containmentEtaMinutes": 25,
        "resourceCommitmentPercentage": 45,
        "projectedDissipationPercent": 35.0,
        "interventions": [
            "Throttle ticket turnstiles to 45 passengers/min at Nashik Road Station",
            "Mobilize 24 electric shuttle buses to provide immediate return loops to railway hub",
            "Reserve 25 trauma beds at Apollo Super Specialty as precautionary buffer"
        ],
        "reversibility": "Medium — transit loops take 15 minutes to re-route once dispatched",
        "tradeoffs": [
            "Creates secondary queue outside railway gates (shaded holding area required)",
            "Requires continuous synchronization with Central Railway divisional controller"
        ],
        "directives": [
            {
                "agency": "transit",
                "callsign": "MSRTC-Citilinc-Fleet",
                "action": "Mobilize 24 electric shuttle buses for feeder loops",
                "status": "dispatched"
            },
            {
                "agency": "medical",
                "callsign": "Apollo-EMS-Reserve",
                "action": "Stage trauma bay readiness for 25 beds",
                "status": "dispatched"
            }
        ]
    },
    {
        "id": "OPT-GAMMA",
        "code": "STRAT-GAMMA",
        "title": "Strategy Gamma: Total Defensive Perimeter Containment",
        "subtitle": "Full isolation of core sanctum zone with maximum inter-agency staging",
        "riskScore": 52,
        "containmentEtaMinutes": 12,
        "resourceCommitmentPercentage": 90,
        "projectedDissipationPercent": 42.0,
        "interventions": [
            "Hard lockdown of all Ghat entry gates; allow exit only",
            "Activate all 10 reserve QRT squads across Ramkund perimeter",
            "Broadcast citywide emergency detour alerts across VMS screens and FM radio"
        ],
        "reversibility": "Low — full perimeter seal creates localized panic if not communicated clearly",
        "tradeoffs": [
            "High public friction; halts all fresh dip rituals in Ramkund for up to 45 minutes",
            "Maximum strain on frontline law enforcement personnel"
        ],
        "directives": [
            {
                "agency": "police",
                "callsign": "QRT-Alpha-01",
                "action": "Hard lockdown of all Ghat entry gates; permit exit only",
                "status": "dispatched"
            }
        ]
    }
]

def get_strategy_by_id(strategy_id: str) -> Dict[str, Any]:
    for strat in DEFAULT_STRATEGIES:
        if strat["id"] == strategy_id or strat["code"] == strategy_id:
            return strat
    return DEFAULT_STRATEGIES[0]
