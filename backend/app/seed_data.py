from datetime import datetime, timedelta
import logging
from app.auth import get_password_hash
from app.config import settings
from app.database import db_manager
from app.models import RoundState, TeamStatus, UserRole

logger = logging.getLogger("cloudnex.seed")

def seed_database(force: bool = False):
    users_col = db_manager.get_collection("users")
    teams_col = db_manager.get_collection("teams")
    rounds_col = db_manager.get_collection("rounds")
    problems_col = db_manager.get_collection("problem_statements")
    audit_col = db_manager.get_collection("audit_logs")
    submissions_col = db_manager.get_collection("submissions")
    evaluations_col = db_manager.get_collection("evaluations")

    now = datetime.utcnow()

    # 1. Seed Race Director (Admin) if missing
    existing_admin = users_col.find_one({"role": UserRole.ADMIN})
    if force or not existing_admin:
        admin_user = {
            "username": settings.DEFAULT_ADMIN_USERNAME,
            "email": settings.DEFAULT_ADMIN_EMAIL,
            "role": UserRole.ADMIN,
            "team_id": None,
            "team_name": "Race Control HQ",
            "hashed_password": get_password_hash(settings.DEFAULT_ADMIN_PASSWORD),
            "created_at": now.isoformat()
        }
        users_col.insert_one(admin_user)
        logger.info("Admin user seeded.")
    else:
        # Automatically keep admin in sync with .env settings
        users_col.update_one(
            {"_id": existing_admin["_id"]},
            {"$set": {
                "username": settings.DEFAULT_ADMIN_USERNAME,
                "email": settings.DEFAULT_ADMIN_EMAIL,
                "hashed_password": get_password_hash(settings.DEFAULT_ADMIN_PASSWORD)
            }}
        )
        logger.info("Admin user synchronized with environment configuration.")

    # 2. Participant Teams: Do NOT auto-seed teams; teams must ONLY come from genuine participant registration.

    # 3. Seed Rounds
    if force or rounds_col.count_documents({}) == 0:
        logger.info("Seeding competition rounds...")
        r1_start = now - timedelta(hours=3)
        r1_deadline = now + timedelta(hours=5)

        rounds_data = [
            {
                "round_number": 1,
                "title": "Round 1 — Architecture Design",
                "subtitle": "Polesitter Circuit Blueprint: Scalable Cloud Architecture",
                "icon": "Cpu",
                "status": RoundState.LIVE,
                "start_time": r1_start.isoformat(),
                "deadline": r1_deadline.isoformat(),
                "is_active": True,
                "problem_published": False,
                "created_at": now.isoformat(),
                "updated_at": now.isoformat()
            },
            {
                "round_number": 2,
                "title": "Round 2 — Build & Deploy",
                "subtitle": "Grand Prix Sprint: Production Microservices & Pit-Wall API",
                "icon": "Rocket",
                "status": RoundState.LOCKED,
                "start_time": None,
                "deadline": None,
                "is_active": False,
                "problem_published": False,
                "created_at": now.isoformat(),
                "updated_at": now.isoformat()
            },
            {
                "round_number": 3,
                "title": "Round 3 — Cloud Crisis Challenge",
                "subtitle": "Final Lap: Red Flag Emergency Recovery & Chaos Engineering",
                "icon": "AlertTriangle",
                "status": RoundState.LOCKED,
                "start_time": None,
                "deadline": None,
                "is_active": False,
                "problem_published": False,
                "created_at": now.isoformat(),
                "updated_at": now.isoformat()
            }
        ]

        for r in rounds_data:
            if not rounds_col.find_one({"round_number": r["round_number"]}):
                rounds_col.insert_one(r)

    # Clean up any duplicate rounds in the database
    existing_rounds = rounds_col.find()
    seen_rnd_nums = set()
    for r in existing_rounds:
        r_num = r.get("round_number")
        if r_num in seen_rnd_nums:
            rounds_col.delete_one({"_id": r["_id"]})
            logger.info(f"Purged duplicate round entry for round {r_num}")
        else:
            seen_rnd_nums.add(r_num)

    # 4. Seed 10 Official Problem Statements for CLOUDNEX 2K26 Competition
    ten_problems_data = [
        {
            "problem_id": "PS-01",
            "problem_number": 1,
            "round_number": 1,
            "title": "Global F1 Telemetry Ingestion Mesh & Live Fan Hub",
            "tagline": "Architect an enterprise-grade cloud system handling 500k IoT events/sec with sub-15ms edge latency.",
            "scenario": "During a live Formula 1 Grand Prix weekend, 20 high-speed cars stream real-time telemetry from over 300 sensors per vehicle (engine RPM, brake temperatures, tire wear, tire pressure, aerodynamics, GPS coordinates). The race organizers require a globally distributed, resilient cloud architecture to process, store, and stream this critical data to the race pit walls, TV broadcast graphics systems, and 12 million concurrent mobile app users worldwide.",
            "description": "Your team is hired as Principal Cloud Architects for the CLOUDNEX Formula Racing Championship. Design an end-to-end cloud infrastructure that guarantees 99.999% uptime, zero telemetry data loss, and real-time visualization pipelines.",
            "functional_requirements": [
                "Ingest 500,000 real-time telemetry events/second across 20 F1 cars with p99 latency < 20ms.",
                "Edge compute processing at circuit trackside pit-wall with low-latency local buffering.",
                "Multi-region cloud synchronization (e.g. AWS us-east-1 and eu-central-1) for high availability.",
                "Real-time pub/sub event streaming for live leaderboards, tire wear telemetry, and spectator apps.",
                "Cold-tier automated archival into distributed object storage for post-race deep analytics.",
                "Zero-trust security model with end-to-end telemetry encryption in transit (mTLS) and at rest (AES-256)."
            ],
            "technical_constraints": [
                "Disaster recovery objectives: Recovery Time Objective (RTO) < 30 seconds, Recovery Point Objective (RPO) = 0.",
                "Maximum allocated cloud infrastructure cost must remain under $650 / race weekend.",
                "Stateless application tier deployed on managed Kubernetes (EKS/GKE) with horizontal pod autoscaling (HPA).",
                "Automated CI/CD GitOps deployment pipeline using Terraform/OpenTofu or CloudFormation."
            ],
            "deliverables": [
                "System Architecture Diagram (Cloud components, networking VPCs, edge nodes, security boundaries).",
                "Data Flow & Event-Streaming Pipeline Specification (Kafka/Kinesis, Redis, Time-series DB).",
                "Cloud Service Matrix detailing each selected service, pricing tier, and architectural justification.",
                "Security & Cost Optimization Strategy Document."
            ],
            "evaluation_criteria": [
                {"name": "Architectural Innovation & Clarity", "max_points": 20},
                {"name": "Scalability, High Availability & Disaster Recovery", "max_points": 25},
                {"name": "Security Posture & Cost Optimization", "max_points": 20},
                {"name": "Technical Depth & Component Justification", "max_points": 20},
                {"name": "Presentation & Documentation Structure", "max_points": 15}
            ],
            "max_capacity": 5,
            "is_published": True,
            "attachments": ["f1_telemetry_schema_v2.json", "circuit_pitwall_network_topology.png"],
            "created_at": now.isoformat(),
            "updated_at": now.isoformat()
        },
        {
            "problem_id": "PS-02",
            "problem_number": 2,
            "round_number": 1,
            "title": "Pit-Wall Real-Time Race Strategy & AI Telemetry Copilot",
            "tagline": "High-throughput in-memory state engine computing undercut/overcut pit strategies under 25ms.",
            "scenario": "Teams require millisecond-precise tactical computing during safety cars and changing track temperatures. Build an in-memory streaming computation layer aggregating sector splits, competitor interval gaps, tire degradation curves, and predicting optimal pit stop laps with zero lag under extreme traffic.",
            "description": "Architect a low-latency streaming analytics backbone that powers the chief strategist's live tactical pit wall dashboard. Must integrate live car telemetry, rival team gaps, pit window modeling, and race delta projections.",
            "functional_requirements": [
                "Process incoming vehicle lap deltas and compute dynamic undercut/overcut success probability in < 25ms.",
                "In-memory caching and stateful stream processing using Redis Enterprise / Apache Flink.",
                "Interactive WebSocket pit-wall telemetry feed with sub-second bi-directional sync.",
                "Predictive pit-window recommendations with configurable confidence intervals."
            ],
            "technical_constraints": [
                "Strict memory budget: In-memory cluster must operate under 32 GB RAM with deterministic GC pauses.",
                "High availability cluster failover without dropping in-flight lap calculation transactions.",
                "Role-based access control isolating individual team strategies from opposing teams."
            ],
            "deliverables": [
                "End-to-End Stream Analytics Architecture Diagram.",
                "State Management & Cache Eviction Topology Document.",
                "API Schema Specification for Strategy Telemetry Feeds.",
                "Fault Tolerance and Node Failure Recovery Blueprint."
            ],
            "evaluation_criteria": [
                {"name": "Stream Processing Architecture & Low Latency", "max_points": 25},
                {"name": "Strategy Engine Design & Algorithms", "max_points": 25},
                {"name": "Data Consistency & State Management", "max_points": 25},
                {"name": "Security & Multi-Tenancy Isolation", "max_points": 25}
            ],
            "max_capacity": 5,
            "is_published": True,
            "attachments": ["pit_strategy_model_spec.json"],
            "created_at": now.isoformat(),
            "updated_at": now.isoformat()
        },
        {
            "problem_id": "PS-03",
            "problem_number": 3,
            "round_number": 1,
            "title": "High-Frequency Grand Prix Lap Timing & Multi-Region Synchronization",
            "tagline": "Distributed consensus and active-active multi-region synchronization with sub-millisecond precision.",
            "scenario": "FIA race stewards require sub-millisecond precision timing across 3 sectors, 20 speed traps, and pit lane transponders. Design an active-active, conflict-free multi-region database topology guaranteeing zero split-brain, strict monotonic clock synchronization, and instant consistency across global clusters.",
            "description": "Design the official FIA-grade high-frequency timing and scoring backbone. Telemetry pulses from RFID transponders buried in asphalt must be recorded, verified, and propagated globally without drift or duplicate timestamps.",
            "functional_requirements": [
                "Sub-millisecond transponder event timestamping with NTP/PTP precision synchronization.",
                "Active-active multi-region synchronization across 3 global cloud zones with conflict resolution (CRDTs).",
                "Idempotent event ingestion preventing duplicate lap counts under unreliable trackside uplinks.",
                "Auditable immutable log of all qualifying lap times and steward penalty adjustments."
            ],
            "technical_constraints": [
                "Zero data loss (RPO = 0) even if an entire cloud region suffers catastrophic loss.",
                "Clock skew tolerance must be strictly bound under 2 milliseconds across distributed nodes.",
                "Read latency for timing query APIs must remain < 10ms for global broadcast stations."
            ],
            "deliverables": [
                "Multi-Region Database Synchronization Architecture Diagram.",
                "Conflict Resolution & Consensus Protocol Specification.",
                "Disaster Recovery & Split-Brain Mitigation Runbook.",
                "Comprehensive High-Precision Benchmarking Plan."
            ],
            "evaluation_criteria": [
                {"name": "Distributed Consensus & Consistency Model", "max_points": 30},
                {"name": "Latency Optimization & Multi-Region Design", "max_points": 25},
                {"name": "Reliability & Anti-Entropy Mechanics", "max_points": 25},
                {"name": "Precision Verification & Security", "max_points": 20}
            ],
            "max_capacity": 5,
            "is_published": True,
            "attachments": ["timing_transponder_payload.json"],
            "created_at": now.isoformat(),
            "updated_at": now.isoformat()
        },
        {
            "problem_id": "PS-04",
            "problem_number": 4,
            "round_number": 1,
            "title": "Autonomous Aerodynamic Simulation & Cloud HPC Grid",
            "tagline": "Elastic cloud compute grid orchestrating high-performance Computational Fluid Dynamics (CFD).",
            "scenario": "Between practice sessions, aerodynamicists run massive 3D mesh simulations (500 million mesh cells) to optimize front-wing downforce and drag coefficients. Architect an on-demand HPC cloud cluster (AWS Batch / Slurm / EKS) with spot-instance orchestration, automatic node provisioning, GPU acceleration, and cost-controlled autoscaling.",
            "description": "Build an elastic High Performance Computing (HPC) cloud pipeline that ingests complex STL/STEP aerodynamic meshes, distributes parallel CFD solvers, and delivers post-processed pressure distribution heatmaps within a 45-minute window.",
            "functional_requirements": [
                "Automated ingestion pipeline for multi-gigabyte aerodynamic CAD/mesh archives.",
                "Elastic orchestration of 500+ parallel compute worker cores on Spot/Preemptible instances.",
                "Automated checkpointing and job resumption when spot instances are reclaimed by cloud providers.",
                "Fast distributed scratch storage (Lustre / EFS / NVMe) achieving > 2 GB/s read throughput."
            ],
            "technical_constraints": [
                "FIA Cost Cap constraint: Simulation run cannot exceed $120 total compute expenditure per iteration.",
                "Job turnaround SLA: Complete end-to-end CFD solve and visualization rendering within 45 minutes.",
                "Zero data corruption on preempted compute worker nodes."
            ],
            "deliverables": [
                "Cloud HPC Grid Architecture & Storage Topology Diagram.",
                "Spot Preemption Handling & Checkpointing Design Document.",
                "Cost Governance & Automated Resource Termination Strategy.",
                "Worker Autoscaling & Queue Management Pipeline Specification."
            ],
            "evaluation_criteria": [
                {"name": "HPC Architecture & Job Orchestration", "max_points": 30},
                {"name": "Spot Resilience & Fault Tolerance", "max_points": 25},
                {"name": "Storage Throughput & Distributed IO", "max_points": 25},
                {"name": "Cost Cap Optimization & Compliance", "max_points": 20}
            ],
            "max_capacity": 5,
            "is_published": True,
            "attachments": ["cfd_batch_job_manifest.yaml"],
            "created_at": now.isoformat(),
            "updated_at": now.isoformat()
        },
        {
            "problem_id": "PS-05",
            "problem_number": 5,
            "round_number": 1,
            "title": "Zero-Trust Pit Lane Edge Security & Telemetry Encryption Mesh",
            "tagline": "Military-grade mTLS service mesh, secret rotation, and anti-espionage cloud perimeter defenses.",
            "scenario": "Formula 1 telemetry is top-secret intellectual property targeted by industrial espionage and unauthorized radio sniffing. Implement a comprehensive Zero-Trust architecture featuring Envoy/Istio service mesh, automated mTLS key rotation via HashiCorp Vault / AWS KMS, and cryptographic hardware token authentication.",
            "description": "Design an airtight zero-trust communication backbone securing trackside edge nodes, pit-wall strategists, and cloud headquarters. All telemetry payloads must remain cryptographically unreadable to rogue actors even during compromised Wi-Fi/LTE circuits.",
            "functional_requirements": [
                "Strict mutual TLS (mTLS) with automated certificate rotation every 60 minutes across all services.",
                "Hardware security module (HSM) or KMS integration for envelope encryption of telemetry in transit and at rest.",
                "Fine-grained IAM policy engine enforcing least-privilege telemetry access based on engineer role.",
                "Real-time intrusion detection and behavioral anomaly monitoring flagging unauthorized extraction attempts."
            ],
            "technical_constraints": [
                "Cryptographic overhead must not introduce more than 4ms latency to telemetry ingestion.",
                "Fail-secure architecture: If authentication cluster is unreachable, edge nodes buffer securely without exposing plaintext.",
                "Compliance with NIST 800-207 Zero Trust Architecture standards."
            ],
            "deliverables": [
                "Zero-Trust Architecture Diagram & Trust Boundary Map.",
                "Automated Key Management & Certificate Lifecycle Specification.",
                "Intrusion Detection & Incident Response Playbook.",
                "Security Hardening & Threat Model Assessment (STRIDE)."
            ],
            "evaluation_criteria": [
                {"name": "Cryptographic Rigor & Zero-Trust Architecture", "max_points": 30},
                {"name": "Key Lifecycle & HSM/KMS Integration", "max_points": 25},
                {"name": "Performance Overhead & Low Latency", "max_points": 25},
                {"name": "Threat Modeling & Attack Defense", "max_points": 20}
            ],
            "max_capacity": 5,
            "is_published": True,
            "attachments": ["zero_trust_mesh_policy.json"],
            "created_at": now.isoformat(),
            "updated_at": now.isoformat()
        },
        {
            "problem_id": "PS-06",
            "problem_number": 6,
            "round_number": 1,
            "title": "Chaos Engineering & Red-Flag Circuit Disaster Recovery",
            "tagline": "Active-active cross-cloud disaster recovery with automated failover and RTO under 10 seconds.",
            "scenario": "When a major cloud availability zone fails during the Monaco Grand Prix, race control telemetry cannot drop a single frame. Develop an active-active cross-cloud disaster recovery framework with Chaos Mesh / Gremlin automated chaos injection, testing real-time failovers with RPO=0 and RTO < 10 seconds.",
            "description": "Design a resilient disaster recovery architecture tested through continuous chaos engineering. Your solution must survive severed fiber connections, database leader crashes, and DNS outages with zero manual human intervention.",
            "functional_requirements": [
                "Active-active multi-cloud failover (e.g. AWS + Azure/GCP) orchestrated via Anycast BGP / Route 53.",
                "Automated chaos injection engine simulating network partitions, packet loss, and CPU throttling during live loads.",
                "Self-healing database replication with automated leader election and zero split-brain.",
                "Live health telemetry dashboard displaying circuit status, replication lag, and automated healing events."
            ],
            "technical_constraints": [
                "Recovery Time Objective (RTO) must remain strictly under 10 seconds across all failure modes.",
                "Recovery Point Objective (RPO) = 0 (zero telemetry records lost during disaster switchover).",
                "Chaos experiments must execute safely with automated abort switches if stability degrades beyond SLA."
            ],
            "deliverables": [
                "Active-Active Multi-Cloud Disaster Recovery Topology Diagram.",
                "Chaos Engineering Experiment Matrix and Automated Inoculation Scripts.",
                "Failover Orchestration & Consensus Verification Document.",
                "Disaster Simulation Verification and Post-Mortem Report."
            ],
            "evaluation_criteria": [
                {"name": "Resilience & Cross-Cloud Failover Design", "max_points": 30},
                {"name": "Chaos Engineering Methodology & Safety", "max_points": 25},
                {"name": "RTO / RPO Verification & Data Integrity", "max_points": 25},
                {"name": "Self-Healing Automation & Telemetry", "max_points": 20}
            ],
            "max_capacity": 5,
            "is_published": True,
            "attachments": ["chaos_experiment_manifest.yaml"],
            "created_at": now.isoformat(),
            "updated_at": now.isoformat()
        },
        {
            "problem_id": "PS-07",
            "problem_number": 7,
            "round_number": 1,
            "title": "Live 4K Ultra-HD Onboard Video Streaming & Edge CDN Fabric",
            "tagline": "Low-latency HLS/WebRTC video distribution to 50M concurrent global spectators.",
            "scenario": "Stream 20 simultaneous 4K 60fps cockpit onboard cameras with sub-second glass-to-glass latency to millions of viewers. Architect a distributed edge transcoding and CDN routing mesh leveraging Cloudflare Workers / CloudFront, dynamic bitrate adaptation, and multi-camera synchronized playback.",
            "description": "Build an ultra-low latency video streaming fabric. Fans watching in mobile apps must be able to switch driver angles with instant audio-video-telemetry alignment and zero buffering stalls.",
            "functional_requirements": [
                "Ingest 20 uncompressed 4K video streams from pit-wall transceivers via SRT/RTMP.",
                "Distributed edge transcoding producing adaptive bitrate HLS/LL-HLS and WebRTC packages.",
                "Timecode synchronization aligning video frames precisely with vehicle sensor telemetry graphs.",
                "Edge CDN caching fabric with dynamic origin shielding handling massive viewer spikes."
            ],
            "technical_constraints": [
                "Glass-to-glass latency must be under 1.5 seconds for live onboard streams.",
                "Buffer ratio must remain below 0.1% across all supported edge pops globally.",
                "Bandwidth cost optimization utilizing peer-assisted delivery or origin-shield compression."
            ],
            "deliverables": [
                "Edge Video Transcoding & CDN Fabric Architecture Diagram.",
                "Audio-Video-Telemetry Synchronization Protocol Specification.",
                "Adaptive Bitrate (ABR) Ladder & Origin Shielding Topology Document.",
                "Load Shedding and Massive Concurrency Stress Plan."
            ],
            "evaluation_criteria": [
                {"name": "Ultra-Low Latency Video Architecture", "max_points": 30},
                {"name": "Telemetry-Video Timecode Synchronization", "max_points": 25},
                {"name": "Edge CDN Optimization & Origin Shielding", "max_points": 25},
                {"name": "Scalability to 50M Concurrency", "max_points": 20}
            ],
            "max_capacity": 5,
            "is_published": True,
            "attachments": ["video_abr_profile.json"],
            "created_at": now.isoformat(),
            "updated_at": now.isoformat()
        },
        {
            "problem_id": "PS-08",
            "problem_number": 8,
            "round_number": 1,
            "title": "Sustainable Cloud FinOps & Dynamic Green Compute Autoscaler",
            "tagline": "Carbon-aware cloud workload placement with automated cost governor keeping sprint spend below $500.",
            "scenario": "In alignment with the FIA Net Zero Carbon by 2030 directive, all cloud engineering workloads must automatically track carbon intensity and schedule heavy batch processing in regions powered by renewable energy, while enforcing strict budget circuit breakers under $500/month.",
            "description": "Architect a carbon-intelligent FinOps platform that monitors cloud resource utilization, queries regional electric grid carbon APIs, dynamically migrates container workloads to greenest cloud regions, and terminates idle resources.",
            "functional_requirements": [
                "Real-time carbon intensity telemetry ingestion from regional energy grid APIs (e.g. Electricity Maps / WattTime).",
                "Dynamic Kubernetes scheduler plugin placing pods in low-carbon data centers.",
                "Automated cost governor enforcing hard budget caps with proactive anomaly alerts and automated resource right-sizing.",
                "Transparent carbon footprint and cloud expenditure audit dashboard for regulatory submission."
            ],
            "technical_constraints": [
                "Workload migration must incur zero downtime for production telemetry services.",
                "Total compute cost must not breach $500 threshold under continuous 48-hour operation.",
                "Audit logs of carbon calculations must be cryptographically signed for verifiable compliance."
            ],
            "deliverables": [
                "Carbon-Aware Scheduling & FinOps Architecture Diagram.",
                "Workload Relocation & Dynamic Kubernetes Scheduling Algorithm Specification.",
                "Automated Cost Governance & Right-Sizing Rule Matrix.",
                "Green Cloud KPI & FIA Sustainability Compliance Report Template."
            ],
            "evaluation_criteria": [
                {"name": "Carbon-Aware Placement Logic & Innovation", "max_points": 30},
                {"name": "FinOps Cost Governance & Circuit Breakers", "max_points": 25},
                {"name": "Zero-Downtime Migration Architecture", "max_points": 25},
                {"name": "Verifiable Auditability & Green Metrics", "max_points": 20}
            ],
            "max_capacity": 5,
            "is_published": True,
            "attachments": ["finops_budget_policy.json"],
            "created_at": now.isoformat(),
            "updated_at": now.isoformat()
        },
        {
            "problem_id": "PS-09",
            "problem_number": 9,
            "round_number": 1,
            "title": "AI-Driven Tire Degradation & Weather Predictive Microservices",
            "tagline": "MLOps pipeline serving real-time micro-climate rain radar and Pirelli compound degradation models.",
            "scenario": "Track conditions change by the minute as rain clouds approach Turn 4. Build an automated MLOps inference pipeline serving sub-second tire degradation curves and rain radar probability forecasts directly to live race telemetry dashboards with continuous model drift monitoring.",
            "description": "Develop an end-to-end MLOps architecture that ingests weather station radar, asphalt temperature probes, and car telemetry to deliver real-time predictive microservices for race engineers.",
            "functional_requirements": [
                "Feature store (Feast / Hopsworks) ingesting asphalt temperature, car cornering G-force, and lap telemetry.",
                "Low-latency model serving cluster (Triton / TorchServe) delivering sub-20ms inference responses.",
                "Automated continuous training pipeline triggered when model drift exceeds 5% error margin.",
                "Ensemble model predicting tire degradation percentage and rain arrival countdown by track sector."
            ],
            "technical_constraints": [
                "P99 model inference latency must be under 20ms under 5,000 queries per second.",
                "Model redeployment must occur with zero downtime via canary rollout or shadow routing.",
                "Strict model reproducibility and lineage tracking (MLflow / DVC)."
            ],
            "deliverables": [
                "MLOps Architecture Diagram (Feature Store, Training Pipeline, Inference Cluster).",
                "Real-Time Feature Engineering & Drift Monitoring Specification.",
                "Zero-Downtime Model Deployment & Canary Strategy Document.",
                "Inference Latency & Model Accuracy Benchmark Report."
            ],
            "evaluation_criteria": [
                {"name": "MLOps Pipeline Design & Low-Latency Serving", "max_points": 30},
                {"name": "Feature Store Architecture & Data Pipeline", "max_points": 25},
                {"name": "Model Drift Detection & Automated Retraining", "max_points": 25},
                {"name": "Canary Rollout & High Availability", "max_points": 20}
            ],
            "max_capacity": 5,
            "is_published": True,
            "attachments": ["tire_telemetry_features.json"],
            "created_at": now.isoformat(),
            "updated_at": now.isoformat()
        },
        {
            "problem_id": "PS-10",
            "problem_number": 10,
            "round_number": 1,
            "title": "Grand Prix Ticket Rush: DDoS-Resilient Serverless Microservices",
            "tagline": "Ultra-scalable serverless booking fabric handling 1M transactions/sec with zero double-booking.",
            "scenario": "Over 500,000 fans rush to book Grand Prix grandstand seats within 90 seconds of release. Design a serverless, event-driven ticketing architecture with distributed locking, Redis token bucket rate limiters, optimistic concurrency control, and bot-mitigating Web Application Firewalls.",
            "description": "Build an unbreachable, ultra-scalable transactional booking platform that prevents seat over-subscription, sheds automated scalper bot armies, and maintains sub-100ms response times under astronomical traffic bursts.",
            "functional_requirements": [
                "Serverless event-driven architecture (AWS Lambda / Cloud Run / EventBridge) scaling instantaneously to 100k RPS.",
                "Distributed lock manager (Redlock / DynamoDB conditional writes) guaranteeing zero seat overbooking.",
                "Virtual waiting room queueing system (FIFO) regulating incoming checkouts without crashing backends.",
                "Anti-bot WAF layer enforcing rate-limits, Proof-of-Work puzzles, and IP reputation scores."
            ],
            "technical_constraints": [
                "Zero double-bookings permitted under extreme race conditions (ACID guarantees).",
                "Checkout process latency must remain < 150ms even during peak 100,000 RPS burst.",
                "Cost optimization: Idle cost must be zero when ticket rush concludes."
            ],
            "deliverables": [
                "Serverless High-Concurrency Architecture Diagram.",
                "Distributed Locking & Concurrency Control Specification.",
                "Virtual Waiting Room & Anti-Bot Defense Topology.",
                "Stress-Testing Methodology & Idempotency Verification Plan."
            ],
            "evaluation_criteria": [
                {"name": "High-Concurrency Serverless Architecture", "max_points": 30},
                {"name": "Concurrency Control & Zero Double-Booking", "max_points": 25},
                {"name": "Anti-Scalper & Virtual Waiting Room Design", "max_points": 25},
                {"name": "Cost Efficiency & Cold-Start Optimization", "max_points": 20}
            ],
            "max_capacity": 5,
            "is_published": True,
            "attachments": ["ticketing_concurrency_spec.json"],
            "created_at": now.isoformat(),
            "updated_at": now.isoformat()
        },
        {
            "problem_id": "PS-11",
            "problem_number": 11,
            "round_number": 1,
            "title": "Autonomous Pit-Stop Computer Vision & Pneumatic Telemetry Edge Mesh",
            "tagline": "Edge AI computer vision and sensor telemetry synchronizing sub-2.0s pit stop wheel-gun torque validation.",
            "scenario": "In Formula 1, pit stops are won or lost in milliseconds. A loose wheel nut causes catastrophic retirements. Teams deploy 240fps high-speed cameras above the pit box and IoT pressure sensors on wheel-guns. Build an ultra-low latency edge cloud architecture that synchronizes wheel nut seating validation, detects cross-threading anomalies, and triggers the automated driver release green-light safely in under 1.8 seconds.",
            "description": "Design an on-premise circuit edge architecture that orchestrates computer vision inference models, industrial IoT wheel-gun telemetry streams, and safety override circuit breakers with zero cloud dependence during pit stop execution.",
            "functional_requirements": [
                "Ingest 240fps multi-angle camera streams and pneumatic torque telemetry at the trackside edge node.",
                "Real-time object detection and pose estimation confirming 4 wheels fitted and locked.",
                "Automated driver traffic light control with hardware failsafe circuit breaker.",
                "Low-bandwidth asynchronous replication of pit metrics to global engineering headquarters."
            ],
            "technical_constraints": [
                "Total edge decision latency must be under 35 milliseconds to authorize pit release.",
                "Zero internet connectivity tolerance: edge cluster must function entirely disconnected from public cloud.",
                "Harsh RF environment tolerance: robust against radio interference and pit lane vibration."
            ],
            "deliverables": [
                "Edge Architecture & Real-Time Computer Vision Pipeline Diagram.",
                "Torque Sensor Telemetry & Safety-Critical Interlock Specification.",
                "Disconnection-Tolerant Local Storage & Cloud Sync Protocol.",
                "Latency Budget & Failure-Mode Analysis Report."
            ],
            "evaluation_criteria": [
                {"name": "Edge Computing & Hardware Integration Architecture", "max_points": 30},
                {"name": "Low-Latency Computer Vision & Telemetry Synchronization", "max_points": 25},
                {"name": "Failsafe Safety Interlocks & Circuit Breakers", "max_points": 25},
                {"name": "Offline Resilience & Post-Pit Cloud Re-synchronization", "max_points": 20}
            ],
            "max_capacity": 5,
            "is_published": True,
            "attachments": ["pit_stop_edge_spec.json"],
            "created_at": now.isoformat(),
            "updated_at": now.isoformat()
        },
        {
            "problem_id": "PS-12",
            "problem_number": 12,
            "round_number": 1,
            "title": "Grand Prix Global Supply Chain & Budget-Cap Asset Tracking ERP",
            "tagline": "Event-driven microservices tracking 50,000 serialized race components across 24 countries under FIA cost-cap rules.",
            "scenario": "With 24 global Grands Prix spanning Melbourne to Las Vegas, teams transport sea freight, air cargo, and chassis components across international borders under strict FIA Cost Cap auditing ($135M annual limit). Design a real-time event-driven supply chain ERP that tracks serialized component mileage, forecasts customs clearance delays, triggers automated emergency parts manufacturing, and maintains cryptographic audit trails for FIA financial compliance.",
            "description": "Architect a multi-region cloud ERP and logistics telemetry platform that tracks component lifecycle hours, automates replacement replenishment, and prevents cost-cap regulatory penalties.",
            "functional_requirements": [
                "Event-driven component lifecycle tracker recording stress-hours and mileage for 50,000 serialized parts.",
                "Predictive air/sea freight logistics optimizer with customs delay anomaly detection.",
                "Automated cost-cap ledger verifying each replacement part against team expenditure limits.",
                "Immutable audit trail (QDB / cryptographically hashed ledger) for FIA financial scrutiny."
            ],
            "technical_constraints": [
                "Global asset lookup across 5 continents with p95 response time < 80ms.",
                "Strict financial data isolation and role-based access control (RBAC).",
                "Zero component history tampering guarantee via cryptographic block hashing."
            ],
            "deliverables": [
                "Global Supply Chain & ERP Microservices Architecture Diagram.",
                "Component Lifecycle & Event-Driven State Machine Schema.",
                "Cost-Cap Compliance & Audit Ledger Specification.",
                "Logistics Routing & Predictive Delay Mitigation Plan."
            ],
            "evaluation_criteria": [
                {"name": "Event-Driven ERP & Microservices Design", "max_points": 30},
                {"name": "Cost-Cap Regulatory Compliance & Auditability", "max_points": 25},
                {"name": "Component Lifecycle & Predictive Maintenance Logic", "max_points": 25},
                {"name": "Global Multi-Region Data Consistency", "max_points": 20}
            ],
            "max_capacity": 5,
            "is_published": True,
            "attachments": ["component_lifecycle_schema.json"],
            "created_at": now.isoformat(),
            "updated_at": now.isoformat()
        },
        {
            "problem_id": "PS-13",
            "problem_number": 13,
            "round_number": 1,
            "title": "FIA Race Steward AI Video Analytics & Track-Limit Infringement Engine",
            "tagline": "Automated track boundary infringement detection and incident classification in under 500ms.",
            "scenario": "During intense qualifying laps, 20 cars cross track boundaries by millimeters across 18 corners. Human stewards cannot manually verify 1,200 corner crossings per hour in real time. Design a cloud AI video analytics pipeline that analyzes 4K 60fps trackside cameras, automatically flags 4-wheel over-the-white-line violations, and generates timestamped evidence packages with telemetry overlays directly to the Chief Steward's console.",
            "description": "Build an automated, high-precision video analytics architecture that identifies track limit infringements, detects car contact incidents, and delivers actionable steward decision dossiers in real time.",
            "functional_requirements": [
                "Process multi-camera 4K video feeds with AI edge segmentation detecting track boundary breaches.",
                "Synchronize video frames with vehicle GPS and onboard transponder telemetry down to 10ms accuracy.",
                "Automated incident packaging: clip generation, telemetry graph overlay, and steward docket creation.",
                "Real-time Steward dashboard with single-click penalty confirmation and driver notification broadcast."
            ],
            "technical_constraints": [
                "End-to-end processing latency from corner exit to steward notification must be < 500ms.",
                "False positive rate must be < 0.1% to prevent unfair sporting penalties.",
                "Secure legal video evidence storage with 10-year retention policy compliance."
            ],
            "deliverables": [
                "Video Stream Processing & AI Detection Pipeline Diagram.",
                "Video-to-Telemetry Monotonic Clock Synchronization Architecture.",
                "Steward Incident Console UI/UX Workflow Specification.",
                "Accuracy Validation & Edge-Case Benchmark Framework."
            ],
            "evaluation_criteria": [
                {"name": "AI Video Processing & Real-Time Computer Vision Mesh", "max_points": 30},
                {"name": "Telemetry & Video Clock Synchronization Accuracy", "max_points": 25},
                {"name": "Steward Decision Docket Automation & Workflow", "max_points": 25},
                {"name": "High Availability & Low-Latency Video Pipeline", "max_points": 20}
            ],
            "max_capacity": 5,
            "is_published": True,
            "attachments": ["steward_video_pipeline.json"],
            "created_at": now.isoformat(),
            "updated_at": now.isoformat()
        },
        {
            "problem_id": "PS-14",
            "problem_number": 14,
            "round_number": 1,
            "title": "Connected Cockpit Biometrics & Driver Cognitive Fatigue Telemetry",
            "tagline": "HIPAA/GDPR-compliant IoT biometric stream monitoring driver heart rate, G-force strain, and thermal stress.",
            "scenario": "In extreme races like the Qatar and Singapore Grands Prix, cockpit temperatures exceed 50°C and drivers experience sustained 5G lateral forces, risking dehydration and cognitive collapse. Design a medical-grade IoT biometric telemetry architecture that continuously streams driver physiological metrics (ECG, skin temperature, core hydration, breathing rate) through the cockpit wireless gateway to the medical car and team doctor while strictly isolating health records.",
            "description": "Architect a resilient, privacy-preserving IoT streaming health platform that detects acute thermal stress or impending driver blackout, providing instant alerts while ensuring biometric data confidentiality.",
            "functional_requirements": [
                "Ingest real-time biometric IoT sensor streams from driver race suits and cockpit telemetry units.",
                "Edge anomaly detection alerting trackside doctors to heat exhaustion, arrhythmia, or abnormal spikes.",
                "Strict cryptographic isolation between performance telemetry (shared with engineers) and medical telemetry (doctors only).",
                "Automated Medical Car crash dispatch trigger when vehicle G-sensor registers impact exceeding 15G."
            ],
            "technical_constraints": [
                "Biometric transmission must be encrypted with end-to-end zero-knowledge encryption.",
                "Full compliance with HIPAA, GDPR, and medical device streaming standards.",
                "Ultra-low power edge transmission protocol maximizing biometric battery life for 3+ hours."
            ],
            "deliverables": [
                "Medical IoT Stream & Dual-Tier Telemetry Architecture Diagram.",
                "Security & Cryptographic Data Isolation Specification (Doctors vs Engineers).",
                "Biometric Anomaly Detection & Emergency Dispatch State Machine.",
                "Regulatory Compliance & Data Privacy Governance Blueprint."
            ],
            "evaluation_criteria": [
                {"name": "IoT Stream Architecture & Dual-Plane Telemetry Security", "max_points": 30},
                {"name": "Biometric Anomaly Detection & Emergency Protocol", "max_points": 25},
                {"name": "Regulatory Compliance (HIPAA/GDPR) & Privacy Design", "max_points": 25},
                {"name": "Edge Sensor Reliability & Battery Optimization", "max_points": 20}
            ],
            "max_capacity": 5,
            "is_published": True,
            "attachments": ["driver_biometrics_stream.json"],
            "created_at": now.isoformat(),
            "updated_at": now.isoformat()
        },
        {
            "problem_id": "PS-15",
            "problem_number": 15,
            "round_number": 1,
            "title": "Grand Prix Hybrid Energy Recovery (ERS-K / ERS-H) Predictive Cloud Optimizer",
            "tagline": "Thermodynamic battery simulation optimizing 120kW MGU-K harvesting and overtake boost per sector.",
            "scenario": "Formula 1 hybrid power units generate 120kW of electrical boost from the Kinetic (MGU-K) and Heat (MGU-H) energy recovery systems. However, battery capacity is capped at 4MJ per lap by FIA technical regulations. Design a cloud simulation and optimization engine that models track topography, headwind resistance, and braking zones to compute the optimal harvesting and deployment curve for every sector, predicting overtake opportunities with maximum battery efficiency.",
            "description": "Build a high-performance cloud simulation engine that computes dynamic energy recovery profiles, simulates competitor energy depletion, and provides real-time boost management recommendations.",
            "functional_requirements": [
                "Cloud simulation cluster modeling vehicle thermodynamics, kinetic recovery zones, and battery State of Charge (SoC).",
                "Real-time lap energy optimizer computing optimal MGU-K deployment maps under varying track conditions.",
                "Competitor energy reserve estimator analyzing competitor acceleration deltas to predict overtake vulnerability.",
                "Pit-wall strategist dashboard displaying real-time battery energy reserves and recommended boost modes."
            ],
            "technical_constraints": [
                "Simulation optimization cycle must complete in < 250ms per sector to update steering wheel engine maps.",
                "Strict adherence to FIA 4MJ lap deployment limits in all mathematical models.",
                "High-throughput parallel simulation handling 1,000 scenario permutations per second."
            ],
            "deliverables": [
                "Energy Simulation & High-Performance Cloud Architecture Diagram.",
                "Dynamic Energy Harvesting & Deployment Optimization Algorithm Spec.",
                "Competitor Energy Depletion Estimation Model Overview.",
                "Real-Time Pit-Wall Power Unit Dashboard Mockup & Telemetry Flow."
            ],
            "evaluation_criteria": [
                {"name": "Thermodynamic Simulation & Cloud Architecture Design", "max_points": 30},
                {"name": "Mathematical Optimization & FIA Regulatory Compliance", "max_points": 25},
                {"name": "Competitor Energy Modeling & Tactical Overtake Logic", "max_points": 25},
                {"name": "Simulation Performance & Sub-Second Latency Execution", "max_points": 20}
            ],
            "max_capacity": 5,
            "is_published": True,
            "attachments": ["ers_energy_optimizer.json"],
            "created_at": now.isoformat(),
            "updated_at": now.isoformat()
        },
        {
            "problem_id": "PS-16",
            "problem_number": 16,
            "round_number": 1,
            "title": "Grand Prix Distributed Brake-by-Wire & Dynamic Thermal Dissipation Telemetry",
            "tagline": "Carbon-composite rotor thermomechanical modeling and distributed brake-by-wire hydraulic telemetry with active thermal dissipation tracking.",
            "scenario": "Formula 1 braking systems generate rotor temperatures exceeding 1,000°C within 1.8 seconds of decelerating from 340 km/h to 80 km/h. Design a distributed edge-cloud telemetry pipeline that monitors front-to-rear brake bias, hydraulic line pressures, and aerodynamic brake duct cooling airflow in real-time, predicting rotor glazing and thermal failure before catastrophic loss of braking occurs.",
            "description": "Build a real-time edge-cloud telemetry processing pipeline to analyze brake line pressure, rotor infrared thermal distribution, and brake-by-wire actuator response to prevent brake failure and optimize deceleration performance.",
            "functional_requirements": [
                "Edge ingestion pipeline collecting 200Hz hydraulic pressure sensors and infrared rotor temperature sensors.",
                "Thermal dissipation and carbon rotor wear modeling algorithm executing dynamic thermal decay curves.",
                "Real-time brake balance (BBW) drift detection alerting race engineers of hydraulic degradation.",
                "Driver cockpit warning and pit-wall telemetry visualization for thermal threshold exceedances."
            ],
            "technical_constraints": [
                "Telemetry pipeline p99 latency must remain strictly under 25ms.",
                "High-temperature anomaly detection trigger within 50ms of thermal spike.",
                "Fault-tolerant multi-region failover ensuring zero dropped brake telemetry packets."
            ],
            "deliverables": [
                "Brake-by-Wire Edge-to-Cloud Telemetry Architecture Spec.",
                "Rotor Thermodynamic Degradation & Glazing Prediction Algorithm.",
                "High-Throughput Stream Ingestion & Alerting Pipeline Implementation.",
                "Race Control & Pit-Wall Brake Health Dashboard Mockup."
            ],
            "evaluation_criteria": [
                {"name": "System Architecture & Low-Latency Pipeline Design", "max_points": 30},
                {"name": "Thermal Degradation Algorithm & Physics-Based Accuracy", "max_points": 25},
                {"name": "Real-Time Telemetry Alerting & Anomaly Resilience", "max_points": 25},
                {"name": "Dashboard UI & Race Engineer Telemetry Integration", "max_points": 20}
            ],
            "max_capacity": 3,
            "is_published": True,
            "attachments": ["brake_telemetry_stream.json"],
            "created_at": now.isoformat(),
            "updated_at": now.isoformat()
        },
        {
            "problem_id": "PS-17",
            "problem_number": 17,
            "round_number": 1,
            "title": "Autonomous Safety Car & Virtual Safety Car (VSC) Speed Delta Compliance Cloud Monitor",
            "tagline": "Microsecond-precision GPS tracking and marshalling sector speed delta compliance engine for FIA race control.",
            "scenario": "Under Safety Car (SC) and Virtual Safety Car (VSC) conditions, all 20 cars must maintain a positive lap time delta across 20+ mini-sectors to avoid penalties. Design an FIA cloud surveillance architecture that ingests 100Hz RTK-GPS coordinates and ECU speed signals, computes real-time delta adherence down to 1ms tolerance, and instantly alerts stewards of telemetry anomalies or unauthorized accelerations.",
            "description": "Develop a real-time race control compliance platform tracking high-precision GPS positioning and vehicle ECU speed to enforce FIA Virtual Safety Car sector pacing and detect infractions.",
            "functional_requirements": [
                "High-frequency spatial ingestion engine processing 100Hz RTK-GPS coordinates and speed vectors from all cars.",
                "Dynamic VSC target time calculator generating reference delta matrices across 20+ track mini-sectors.",
                "Automated steward infringement detection engine flagging negative deltas with millisecond-accurate timestamps.",
                "Live marshalling sector telemetry map visualizing vehicle spacing and safety car neutralization adherence."
            ],
            "technical_constraints": [
                "Infringement verification and notification emitted within < 1.0 second of sector boundary crossing.",
                "Sub-centimeter spatial accuracy via differential GPS filtering.",
                "Cryptographically signed event audit logs for post-race steward appeals."
            ],
            "deliverables": [
                "FIA VSC Cloud Ingestion & Compliance Architecture Diagram.",
                "Mini-Sector Speed Delta Comparison & Infringement Algorithm Spec.",
                "Real-Time Steward Race Control Event Stream & Audit Trail Engine.",
                "Interactive Live Track Sector Delta Monitoring Display."
            ],
            "evaluation_criteria": [
                {"name": "Real-Time GPS Ingestion & Mini-Sector Calculation", "max_points": 30},
                {"name": "Infringement Detection Accuracy & Regulatory Strictness", "max_points": 25},
                {"name": "Tamper-Proof Audit Logging & Cryptographic Integrity", "max_points": 25},
                {"name": "Steward Telemetry Interface & Visual Clarity", "max_points": 20}
            ],
            "max_capacity": 3,
            "is_published": True,
            "attachments": ["vsc_telemetry_compliance.json"],
            "created_at": now.isoformat(),
            "updated_at": now.isoformat()
        },
        {
            "problem_id": "PS-18",
            "problem_number": 18,
            "round_number": 1,
            "title": "Grand Prix Pit Stop Crew Computer Vision & Sub-Two-Second Gantry Synchronizer",
            "tagline": "Low-latency edge vision AI and cloud telemetry synchronizing wheel gun torque, car jack release, and traffic release safety.",
            "scenario": "Modern F1 pit stops occur in under 1.9 seconds, requiring 20 mechanics operating 4 pneumatic wheel guns, front/rear jacks, and lollipop release systems. Design an edge-compute IoT and computer vision cloud platform that ingests high-speed camera feeds, validates lug nut seating and torque targets, detects cross-threading, and automatically controls pit exit lights to prevent unsafe releases into oncoming pit lane traffic.",
            "description": "Construct an ultra-low latency edge computer vision and IoT cloud coordinator that synchronizes pit stop hardware, validates wheel attachment torque, and automates safe car release signaling.",
            "functional_requirements": [
                "Edge computer vision pipeline analyzing 240fps pit gantry camera streams to detect tire placement and mechanic clearance.",
                "IoT telemetry aggregator reading torque and rotation pulses from 4 digital pneumatic wheel guns.",
                "Automated pit exit light sequencer triggering green light only when all 4 corners confirm torque lock.",
                "Pit lane traffic gap estimator calculating incoming vehicle speeds to prevent unsafe release penalties."
            ],
            "technical_constraints": [
                "Total end-to-end processing latency from wheel lock to green light signal must be < 15ms.",
                "Zero false positive wheel-lock detections to prevent catastrophic wheel detachment on track.",
                "Edge resilience: full offline operational capability during pit lane network partition."
            ],
            "deliverables": [
                "Pit Stop Gantry Edge-Cloud IoT & Vision Architecture Diagram.",
                "Wheel Lock Detection & Torque Verification Algorithm Spec.",
                "Pit Lane Traffic Gap & Release Safety Prediction Engine.",
                "Pit Crew Gantry Visual HUD & Telemetry Interface."
            ],
            "evaluation_criteria": [
                {"name": "Ultra-Low Latency Edge Architecture & IoT Integration", "max_points": 30},
                {"name": "Computer Vision Accuracy & Fail-Safe Locking Logic", "max_points": 25},
                {"name": "Traffic Gap Prediction & Unsafe Release Prevention", "max_points": 25},
                {"name": "Industrial System Resilience & Offline Reliability", "max_points": 20}
            ],
            "max_capacity": 3,
            "is_published": True,
            "attachments": ["pit_gantry_telemetry.json"],
            "created_at": now.isoformat(),
            "updated_at": now.isoformat()
        },
        {
            "problem_id": "PS-19",
            "problem_number": 19,
            "round_number": 1,
            "title": "Race Control Distributed Multi-Camera Track Limits & Acoustic Curb Telemetry Engine",
            "tagline": "Edge acoustic sensors and computer vision AI verifying four-wheel white line transgressions with cryptographic tamper-evident steward logging.",
            "scenario": "Track limit infringements decide pole positions and race penalties. Design a distributed multi-camera edge vision and acoustic curb vibration analysis cloud platform that detects whenever all four wheels cross outside the painted boundary lines with sub-millimeter precision, outputting timestamped, tamper-evident telemetry logs directly to the Chief Steward within 2 seconds of infringement.",
            "description": "Architect a distributed multi-sensor edge vision and curb acoustic telemetry system to automatically identify four-wheel track limit violations and generate verifiable steward reports.",
            "functional_requirements": [
                "Multi-camera synchronous edge vision pipeline monitoring corner exit curbs with sub-millimeter edge detection.",
                "Acoustic and piezoelectric curb sensor telemetry pipeline detecting wheel contact and chassis bottoming.",
                "Automated rule verification engine cross-referencing visual bounding boxes and acoustic contact data.",
                "Steward review portal with synchronized multi-angle video playback and automated lap time invalidation."
            ],
            "technical_constraints": [
                "Infringement alert and synchronized clip packaged and sent to race control in < 2.0 seconds.",
                "Sub-millimeter edge segmentation tolerance across variable shadows and lighting conditions.",
                "Tamper-proof cryptographic hashing on all telemetry proof packages."
            ],
            "deliverables": [
                "Distributed Track Limits Sensor & Edge Cloud Architecture Design.",
                "Computer Vision Four-Wheel Transgression & Acoustic Fusion Algorithm.",
                "Cryptographic Steward Proof-of-Infringement Pipeline Spec.",
                "Race Control Rapid Review Interface & Telemetry Console."
            ],
            "evaluation_criteria": [
                {"name": "Multi-Sensor Fusion Architecture & Edge Processing Design", "max_points": 30},
                {"name": "Computer Vision Precision & Boundary Segmentation Accuracy", "max_points": 25},
                {"name": "Tamper-Evident Incident Packaging & Steward Automation", "max_points": 25},
                {"name": "User Experience & Rapid Review Console Usability", "max_points": 20}
            ],
            "max_capacity": 3,
            "is_published": True,
            "attachments": ["track_limits_telemetry.json"],
            "created_at": now.isoformat(),
            "updated_at": now.isoformat()
        },
        {
            "problem_id": "PS-20",
            "problem_number": 20,
            "round_number": 1,
            "title": "Pit-to-Car Multi-Channel Encrypted Radio & Acoustic AI Speech-to-Telemetry Synthesizer",
            "tagline": "Noise-cancelling DSP pipeline converting high-G cockpit acoustic audio into real-time structured telemetry events with automated priority classification.",
            "scenario": "In cockpit environments with 130dB engine roar and 5G cornering loads, driver radio communication is degraded by extreme acoustic noise. Design an edge-to-cloud acoustic processing pipeline that applies deep learning beamforming and speech-to-text synthesis to extract driver feedback, tag sentiment, link keywords to vehicle ECU telemetry timestamps, and automatically prioritize tactical calls on the engineer's console.",
            "description": "Build an AI-powered acoustic enhancement and real-time speech-to-telemetry translation cloud engine that filters extreme cockpit noise, transcribes tactical driver feedback, and maps verbal notes to telemetry logs.",
            "functional_requirements": [
                "Real-time acoustic noise cancellation and beamforming DSP pipeline filtering 130dB engine and wind harmonics.",
                "Low-latency streaming Automatic Speech Recognition (ASR) tuned to motorsport technical jargon and multilingual accents.",
                "Natural Language Processing (NLP) entity extraction identifying vehicle symptoms (e.g., 'front-left vibration', 'clutch slipping').",
                "Automated correlation engine linking transcribed driver complaints directly to corresponding ECU sensor timestamps."
            ],
            "technical_constraints": [
                "Audio stream ingestion to transcript display latency must not exceed 400ms.",
                "Speech word error rate (WER) < 8% under 125dB simulated cockpit acoustic noise.",
                "End-to-end military-grade AES-256 encryption on all voice and telemetry data streams."
            ],
            "deliverables": [
                "Acoustic DSP & Deep Learning Edge-to-Cloud Speech Architecture.",
                "Motorsport ASR & Telemetry Entity Tagging Pipeline Specification.",
                "Real-Time Speech-to-ECU Correlation & Priority Classification Engine.",
                "Pit-Wall Race Engineer Acoustic Dashboard & Transcript Console."
            ],
            "evaluation_criteria": [
                {"name": "Acoustic DSP Architecture & High-Noise Filtering Capability", "max_points": 30},
                {"name": "Domain-Specific Speech-to-Text & Entity Extraction Accuracy", "max_points": 25},
                {"name": "Telemetry Correlation Engine & Real-Time Performance", "max_points": 25},
                {"name": "Race Engineer Console UX & Audio Stream Visualization", "max_points": 20}
            ],
            "max_capacity": 3,
            "is_published": True,
            "attachments": ["driver_audio_telemetry.json"],
            "created_at": now.isoformat(),
            "updated_at": now.isoformat()
        }
    ]

    # Seed the 20 problem statements
    existing_r1_problems = problems_col.find({"round_number": 1})
    if force or len(existing_r1_problems) < 20:
        logger.info("Seeding the 20 official CLOUDNEX 2K26 problem statements...")
        # Clean existing round 1 problems to avoid duplicates
        problems_col.delete_many({"round_number": 1})
        for p in ten_problems_data:
            problems_col.insert_one(p)

    # Seed Round 2 & Round 3 scenario definitions if missing
    r2_doc = problems_col.find_one({"round_number": 2})
    if not r2_doc or force:
        problems_col.delete_many({"round_number": 2})
        problems_col.insert_one({
            "problem_id": "PS-R2",
            "problem_number": 1,
            "round_number": 2,
            "title": "Grand Prix Sprint: Containerized Telemetry Microservices & Pit-Wall API",
            "tagline": "Build, containerize, and deploy a resilient live telemetry streaming backend with health checks.",
            "scenario": "The qualifying session has concluded and the main Grand Prix race has begun. The race director needs a functional, deployed microservices engine that receives simulated vehicle sensor telemetry via REST/WebSocket, caches the fastest lap data, and serves live pit-wall telemetry metrics to race strategists.",
            "description": "Develop and deploy a complete backend service with containerization (Docker), live endpoints, Redis caching, structured logging, and automated health checks.",
            "functional_requirements": [
                "RESTful and WebSocket endpoints to submit and stream live race car telemetry payloads.",
                "High-performance in-memory caching for current lap times, interval gaps, and leader position.",
                "Production Dockerfile and Docker Compose configuration for multi-container orchestration.",
                "Health check probe endpoints (/healthz, /ready) reporting database and cache connectivity.",
                "Live public deployment URL accessible to the judging panel."
            ],
            "technical_constraints": [
                "Response latency for /api/telemetry/latest must be < 50ms under load.",
                "All secrets and API keys must be loaded via environment variables—no hardcoded credentials.",
                "CORS configured securely for specified race control domains."
            ],
            "deliverables": [
                "Public GitHub Repository link with clean git commit history.",
                "Live deployed application URL (Render, Railway, Fly.io, AWS, Azure, GCP).",
                "Comprehensive deployment instructions and API documentation (Swagger/Postman).",
                "Project source code archive (ZIP)."
            ],
            "evaluation_criteria": [
                {"name": "Functionality & API Design", "max_points": 25},
                {"name": "Containerization & Deployment Quality", "max_points": 25},
                {"name": "Code Cleanliness & Error Handling", "max_points": 20},
                {"name": "Performance & Caching Efficiency", "max_points": 15},
                {"name": "Documentation & Setup Clarity", "max_points": 15}
            ],
            "max_capacity": 50,
            "is_published": False,
            "attachments": ["sample_f1_car_telemetry_stream.csv", "api_specification.yaml"],
            "created_at": now.isoformat(),
            "updated_at": now.isoformat()
        })

    r3_doc = problems_col.find_one({"round_number": 3})
    if not r3_doc or force:
        problems_col.delete_many({"round_number": 3})
        problems_col.insert_one({
            "problem_id": "PS-R3",
            "problem_number": 1,
            "round_number": 3,
            "title": "Final Lap: Red Flag Emergency Protocol & Zero-Downtime Chaos Mitigation",
            "tagline": "Resolve sudden 10x traffic surges, database replica desync, and pit-wall network failures in real time.",
            "scenario": "CRISIS EVENT: Lap 52 of 57. A safety car is deployed, triggering an unexpected 10x surge of 2,000,000 concurrent fans rushing to the pit strategy dashboard. The Redis cache cluster suffered memory exhaustion (OOM), leading to a cache stampede directly hitting the primary PostgreSQL database, causing connection pool saturation, severe query latency spikes, and simulated DDoS on the API gateway.",
            "description": "Your team is thrust into the Race Control Hotseat. You have 90 minutes to diagnose the bottlenecks, activate circuit breakers, implement caching mitigations, scale the deployment, and restore live telemetry streaming with zero loss of critical telemetry data.",
            "functional_requirements": [
                "Implement adaptive circuit breaker and rate limiting to shed non-essential traffic gracefully.",
                "Resolve cache stampede with probabilistic early expiration (XFetch) or stale-while-revalidate pattern.",
                "Provide rapid horizontal scaling policy and database connection pooling mitigation.",
                "Automated chaos recovery script or configuration patch.",
                "Post-mortem incident response analysis report detailing root cause, timeline, and permanent fixes."
            ],
            "technical_constraints": [
                "Mean Time to Recovery (MTTR) must be demonstrated under test.",
                "Zero race-car safety telemetry packets lost during failover.",
                "Graceful degradation: spectator dashboards can show cached telemetry, but pit-wall safety alerts must never delay."
            ],
            "deliverables": [
                "Mitigation Code / Configuration Patch submitted to repository.",
                "Verified Deployed URL with restored operational status.",
                "Root-Cause Analysis (RCA) & Chaos Recovery Strategy Document.",
                "Live demonstration video or walkthrough explaining recovery."
            ],
            "evaluation_criteria": [
                {"name": "Crisis Resolution & System Recovery", "max_points": 25},
                {"name": "Resilience Patterns (Circuit Breakers, Throttling)", "max_points": 25},
                {"name": "Root Cause Analysis & Architectural Insight", "max_points": 20},
                {"name": "Execution Speed & Incident Response Speed", "max_points": 15},
                {"name": "Presentation & Technical Explanation", "max_points": 15}
            ],
            "max_capacity": 50,
            "is_published": False,
            "attachments": ["incident_log_crashdump.log", "traffic_spike_profile.json"],
            "created_at": now.isoformat(),
            "updated_at": now.isoformat()
        })

    # Seed Allocation Configuration if missing
    config_col = db_manager.get_collection("allocation_config")
    existing_cfg = config_col.find_one({"_id": "global_allocation_config"})
    if not existing_cfg or force:
        config_col.delete_many({"_id": "global_allocation_config"})
        config_col.insert_one({
            "_id": "global_allocation_config",
            "is_automatic_enabled": True,
            "max_teams_per_problem": 5,
            "allocation_deadline": None,
            "is_finalized": False,
            "batch_id": None,
            "last_allocated_at": None,
            "updated_at": now.isoformat()
        })

    # 5. Seed Initial Audit Log
    if force or audit_col.count_documents({}) == 0:
        audit_col.insert_one({
            "action": "SYSTEM_INITIALIZED",
            "actor": "system",
            "details": {"message": "CLOUDNEX 2K26 championship initialized with 6 teams and 3 rounds."},
            "timestamp": now.isoformat()
        })

    logger.info('Database seeding successfully completed!')
