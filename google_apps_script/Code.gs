/**
 * =========================================================================================
 * CLOUDNEX 2K26 — GOOGLE APPS SCRIPT BACKUP ALLOCATION & PROBLEM STATEMENT PORTAL
 * GM UNIVERSITY, DAVANGERE • DEPARTMENT OF CLOUD COMPUTING & BUSINESS SYSTEMS • IGNITRON 2K26
 * =========================================================================================
 *
 * HOW TO DEPLOY:
 * 1. Open Google Sheet (attached to your Google Form).
 * 2. Click Extensions > Apps Script.
 * 3. Delete any existing code and PASTE THIS ENTIRE FILE.
 * 4. Click the Save icon (Ctrl+S).
 * 5. Run the function `setupSheets()` once by selecting it from the dropdown and clicking "Run"
 *    (grant standard permissions when prompted).
 * 6. Click "Deploy" > "New deployment":
 *    - Select type: "Web app"
 *    - Description: "CLOUDNEX 2K26 Allocation Portal v2"
 *    - Execute as: "Me" (your Google account)
 *    - Who has access: "Anyone" (crucial for participants & website sync!)
 * 7. Click "Deploy" and copy the Web App URL (ends with /exec).
 */

// -----------------------------------------------------------------------------
// CONFIGURATION
// -----------------------------------------------------------------------------
var SHEET_ALLOCATIONS = "Allocations";
var SHEET_PROBLEMS = "ProblemStatements";
var SHEET_REGISTERED = "RegisteredTeams";
var BACKEND_URL = "https://cloudnex2k26.duckdns.org/api/v1";

// Default problem statements if none synced yet from the website
var DEFAULT_PROBLEMS = [
  {
    problem_id: "PS-01",
    problem_number: 1,
    title: "Autonomous Pit Strategy Optimizer with High-Frequency Telemetry Ingestion",
    tagline: "Real-time stream telemetry processing & dynamic tire degradation inference under variable track conditions",
    scenario: "During the high-stakes GMU Grand Prix, changing weather conditions and tire wear dictate unpredictable pit windows. Teams must ingest 100Hz telemetry feeds and deploy a fault-tolerant engine to compute optimal lap thresholds for pit entry.",
    functional_requirements: [
      "Process live multi-sensor streaming telemetry feeds",
      "Model dynamic lap delta and tire degradation curve",
      "Trigger automated pit-window recommendations with under 200ms latency"
    ],
    technical_constraints: [
      "Stateless microservices architecture with fault tolerance",
      "Sub-200ms inference response time under high ingestion loads"
    ],
    deliverables: [
      "Working microservice implementation or deployable container",
      "Live dashboard or interactive terminal telemetry display",
      "Architecture diagram and test bench demonstration"
    ]
  },
  {
    problem_id: "PS-02",
    problem_number: 2,
    title: "Distributed Fault-Tolerant Race Control & Telemetry Gateway",
    tagline: "High-throughput message queuing, automated safety car trigger engine, and zero-loss telemetry persistence",
    scenario: "F1 Stewards require an infallible Race Control monitoring infrastructure. In case of telemetry packet dropouts or telemetry broker crashes, the system must recover and maintain safety car state synchronization across all driver terminals.",
    functional_requirements: [
      "High-throughput message pipeline with automated failover",
      "Race condition handling and idempotency guarantees",
      "Live Steward dashboard with incident flagging and override controls"
    ],
    technical_constraints: [
      "Zero data-loss guarantee during network partition scenarios",
      "Real-time WebSocket or Server-Sent Events notification bus"
    ],
    deliverables: [
      "Core gateway codebase and failover simulation test script",
      "Interactive Race Control incident console",
      "Fault recovery documentation and system architecture overview"
    ]
  },
  {
    problem_id: "PS-03",
    problem_number: 3,
    title: "Real-Time AI Aerodynamic Anomaly & Sensor Drift Detection Engine",
    tagline: "Unsupervised anomaly detection across chassis pressure taps and aerodynamic telemetry streams",
    scenario: "Aero sensors on modern single-seaters degrade or miscalibrate due to debris and vibration. Race engineers require an edge or cloud anomaly detector to isolate genuine aero stall from sensor hardware failure.",
    functional_requirements: [
      "Detect sensor drift and anomalies across multi-point pressure taps",
      "Distinguish between aerodynamic stall vs sensor malfunction",
      "Generate prioritized telemetry alerts for trackside engineering crew"
    ],
    technical_constraints: [
      "Streaming ML inference pipeline with adaptive baseline drift tracking",
      "Low false-positive rate under turbulence conditions"
    ],
    deliverables: [
      "Trained model / streaming inference pipeline implementation",
      "Interactive alert dashboard showing real-time sensor anomaly scores",
      "Performance evaluation report with precision/recall metrics"
    ]
  },
  {
    problem_id: "PS-04",
    problem_number: 4,
    title: "Autonomous Aerodynamic Simulation & Cloud HPC Grid",
    tagline: "Elastic cloud compute grid orchestrating high-performance Computational Fluid Dynamics (CFD).",
    scenario: "Between practice sessions, aerodynamicists run massive 3D mesh simulations (500 million mesh cells) to optimize front-wing downforce and drag coefficients. Architect an on-demand HPC cloud cluster with spot-instance orchestration, automatic node provisioning, GPU acceleration, and cost-controlled autoscaling.",
    functional_requirements: [
      "On-demand HPC cluster scheduling massively parallel CFD batch jobs across spot instances.",
      "Distributed shared parallel file system (Lustre / EFS) maintaining > 2GB/sec throughput.",
      "Automated spot interruption handler checkpointing solver state to object storage.",
      "Web portal allowing trackside aero engineers to submit, monitor, and visualize simulation results."
    ],
    technical_constraints: [
      "Job completion window must be under 45 minutes per iteration.",
      "Spot instance interruption recovery time < 60 seconds with zero simulation state loss.",
      "Strict cost governor capping batch compute spend at $300 per Grand Prix weekend."
    ],
    deliverables: [
      "HPC Cloud Infrastructure Architecture Diagram.",
      "Spot Instance Orchestration & Fault-Tolerant Checkpointing Workflow.",
      "Storage Throughput & IOPS Benchmark Plan.",
      "Cloud Cost & FinOps Governance Breakdown."
    ]
  },
  {
    problem_id: "PS-05",
    problem_number: 5,
    title: "Zero-Trust Pit Lane Edge Security & Telemetry Encryption Mesh",
    tagline: "Military-grade mTLS service mesh, secret rotation, and anti-espionage cloud perimeter defenses.",
    scenario: "Formula 1 telemetry is top-secret intellectual property targeted by industrial espionage and unauthorized radio sniffing. Implement a comprehensive Zero-Trust architecture featuring Envoy/Istio service mesh, automated mTLS key rotation via HashiCorp Vault / AWS KMS, and cryptographic hardware tokens for pit-wall race engineering terminals.",
    functional_requirements: [
      "Service-to-service mutual TLS (mTLS) with automated 60-minute cryptographic certificate rotation.",
      "Hardware-backed multi-factor biometric authentication for pit-wall strategist consoles.",
      "Real-time intrusion detection system (IDS) analyzing anomalous telemetry packet payloads.",
      "Air-gapped telemetry isolation zone separating public broadcast feeds from raw telemetry."
    ],
    technical_constraints: [
      "Encryption and decryption overhead must add < 2ms latency to telemetry packet processing.",
      "FIPS 140-3 Level 3 compliance for all cryptographic key storage.",
      "Zero disruption to live streaming telemetry during automatic certificate rotation cycles."
    ],
    deliverables: [
      "Zero-Trust Architecture Diagram (VPCs, Envoy sidecars, CA hierarchy, security zones).",
      "Automated Certificate & Key Rotation Workflow Specification.",
      "Threat Model (STRIDE) & Anti-Espionage Mitigation Matrix.",
      "Cryptographic Performance Benchmark & Latency Impact Report."
    ]
  },
  {
    problem_id: "PS-06",
    problem_number: 6,
    title: "Autonomous Pit-Stop Telemetry & Predictive Component Failure Engine",
    tagline: "High-frequency edge AI detecting gearbox degradation, brake glaze, and hydraulic micro-leaks.",
    scenario: "Brake temperatures during deceleration from 340 km/h spike past 1,000°C. A single hydraulic micro-leak or gearbox bearing failure will cause catastrophic retirement. Build an edge AI inference engine running directly on pit-wall edge servers that ingests 100Hz vibration, acoustic, and thermal sensor data to predict mechanical failure 3 laps before it happens.",
    functional_requirements: [
      "Ingest high-frequency sensor streams (vibration, acoustics, hydraulics) via edge gateway.",
      "Real-time machine learning inference detecting anomalies against baseline digital twin models.",
      "Predictive Remaining Useful Life (RUL) score for gearbox bearings, brake pads, and MGU-K.",
      "Automated radio priority dispatch signaling pit-wall engineers to box the car."
    ],
    technical_constraints: [
      "Edge inference execution latency must remain under 10ms per sensor sample window.",
      "Model must operate reliably in disconnected edge mode during satellite link degradation.",
      "Low false-alarm rate (< 0.5%) to prevent unnecessary and race-losing pit stops."
    ],
    deliverables: [
      "Edge AI & Sensor Ingestion Architecture Diagram.",
      "Digital Twin State Estimation & Time-Series Anomaly Detection Pipeline.",
      "Edge-to-Cloud Model Retraining & Weight Synchronization Strategy.",
      "Failure Prediction Horizon & Accuracy Benchmark Documentation."
    ]
  },
  {
    problem_id: "PS-07",
    problem_number: 7,
    title: "Live 4K Ultra-HD Onboard Video Streaming & Edge CDN Fabric",
    tagline: "Low-latency HLS/WebRTC video distribution to 50M concurrent global spectators.",
    scenario: "Stream 20 simultaneous 4K 60fps cockpit onboard cameras with sub-second glass-to-glass latency to millions of viewers. Architect a distributed edge transcoding and CDN routing mesh leveraging Cloudflare Workers / CloudFront, dynamic bitrate adaptation, and multi-camera synchronized playback.",
    functional_requirements: [
      "Ingest 20 uncompressed 4K 60fps camera feeds from wireless trackside receivers.",
      "Real-time edge transcoding into multi-bitrate HLS / Low-Latency CMAF / WebRTC streams.",
      "Dynamic geo-routed edge caching with automated origin shielding and cache collapse.",
      "Synchronized multi-camera audio/video alignment with vehicle live telemetry overlays."
    ],
    technical_constraints: [
      "Glass-to-glass latency must be under 800ms globally for WebRTC interactive streams.",
      "Bandwidth optimization: adaptive bitrate scaling from 1.5 Mbps (mobile) to 25 Mbps (4K).",
      "99.999% stream availability during peak 50M spectator concurrency bursts."
    ],
    deliverables: [
      "Live Video Streaming & Edge CDN Topology Diagram.",
      "Low-Latency Transcoding & Origin Shielding Pipeline Specification.",
      "Telemetry-to-Video Synchronization Protocol.",
      "CDN Edge Cache Hit Ratio & Cost Optimization Strategy."
    ]
  },
  {
    problem_id: "PS-08",
    problem_number: 8,
    title: "Sustainable Cloud FinOps & Dynamic Green Compute Autoscaler",
    tagline: "Carbon-aware cloud workload placement with automated cost governor keeping sprint spend below $500.",
    scenario: "In alignment with the FIA Net Zero Carbon by 2030 directive, all cloud engineering workloads must automatically track carbon intensity and schedule heavy batch processing in regions powered by renewable energy, while enforcing strict budget circuit breakers under $500/month.",
    functional_requirements: [
      "Carbon-aware scheduler querying live regional grid carbon intensity APIs (e.g. WattTime / Electricity Maps).",
      "Dynamic workload migration dispatching CFD batch processing to regions with highest green energy mix.",
      "Real-time FinOps dashboard attributing cloud spend per car, per aerodynamic update, and per race.",
      "Automated budget circuit breakers triggering aggressive downscaling when spend velocity exceeds target."
    ],
    technical_constraints: [
      "CFD batch completion deadlines must be preserved while prioritizing green energy windows.",
      "Multi-cloud telemetry ingestion (AWS, GCP, Azure) normalized into single FinOps data schema.",
      "Zero unbudgeted cost overruns: hard automated shutdown of non-essential clusters."
    ],
    deliverables: [
      "Carbon-Aware Cloud Architecture & FinOps Governance Topology.",
      "Dynamic Workload Migration & Regional Green Dispatch Algorithm.",
      "Multi-Cloud Cost Attribution Schema & Real-Time Alerting Model.",
      "Sustainability Audit & Carbon Footprint Calculation Report."
    ]
  },
  {
    problem_id: "PS-09",
    problem_number: 9,
    title: "AI-Driven Tire Degradation & Weather Predictive Microservices",
    tagline: "MLOps pipeline serving real-time micro-climate rain radar and Pirelli compound degradation models.",
    scenario: "Track conditions change by the minute as rain clouds approach Turn 4. Build an automated MLOps inference pipeline serving sub-second tire degradation curves and rain radar probability forecasts directly to live race telemetry dashboards with continuous model drift monitoring.",
    functional_requirements: [
      "Feature store (Feast / Hopsworks) ingesting asphalt temperature, car cornering G-force, and lap telemetry.",
      "Low-latency model serving cluster (Triton / TorchServe) delivering sub-20ms inference responses.",
      "Automated continuous training pipeline triggered when model drift exceeds 5% error margin.",
      "Ensemble model predicting tire degradation percentage and rain arrival countdown by track sector."
    ],
    technical_constraints: [
      "P99 model inference latency must be under 20ms under 5,000 queries per second.",
      "Model redeployment must occur with zero downtime via canary rollout or shadow routing.",
      "Strict model reproducibility and lineage tracking (MLflow / DVC)."
    ],
    deliverables: [
      "MLOps Architecture Diagram (Feature Store, Training Pipeline, Inference Cluster).",
      "Real-Time Feature Engineering & Drift Monitoring Specification.",
      "Zero-Downtime Model Deployment & Canary Strategy Document.",
      "Inference Latency & Model Accuracy Benchmark Report."
    ]
  },
  {
    problem_id: "PS-10",
    problem_number: 10,
    title: "Grand Prix Ticket Rush: DDoS-Resilient Serverless Microservices",
    tagline: "Ultra-scalable serverless booking fabric handling 1M transactions/sec with zero double-booking.",
    scenario: "Over 500,000 fans rush to book Grand Prix grandstand seats within 90 seconds of release. Design a serverless, event-driven ticketing architecture with distributed locking, Redis token bucket rate limiters, optimistic concurrency control, and bot-mitigating Web Application Firewalls.",
    functional_requirements: [
      "Serverless event-driven architecture (AWS Lambda / Cloud Run / EventBridge) scaling instantaneously to 100k RPS.",
      "Distributed lock manager (Redlock / DynamoDB conditional writes) guaranteeing zero seat overbooking.",
      "Virtual waiting room queueing system (FIFO) regulating incoming checkouts without crashing backends.",
      "Anti-bot WAF layer enforcing rate-limits, Proof-of-Work puzzles, and IP reputation scores."
    ],
    technical_constraints: [
      "Zero double-bookings permitted under extreme race conditions (ACID guarantees).",
      "Checkout process latency must remain < 150ms even during peak 100,000 RPS burst.",
      "Cost optimization: Idle cost must be zero when ticket rush concludes."
    ],
    deliverables: [
      "Serverless High-Concurrency Architecture Diagram.",
      "Distributed Locking & Concurrency Control Specification.",
      "Virtual Waiting Room & Anti-Bot Defense Topology.",
      "Stress-Testing Methodology & Idempotency Verification Plan."
    ]
  },
  {
    problem_id: "PS-11",
    problem_number: 11,
    title: "Autonomous Pit-Stop Computer Vision & Pneumatic Telemetry Edge Mesh",
    tagline: "Edge AI computer vision and sensor telemetry synchronizing sub-2.0s pit stop wheel-gun torque validation.",
    scenario: "In Formula 1, pit stops are won or lost in milliseconds. A loose wheel nut causes catastrophic retirements. Teams deploy 240fps high-speed cameras above the pit box and IoT pressure sensors on wheel-guns. Build an ultra-low latency edge cloud architecture that synchronizes wheel nut seating validation, detects cross-threading anomalies, and triggers the automated driver release green-light safely in under 1.8 seconds.",
    functional_requirements: [
      "Ingest 240fps multi-angle camera streams and pneumatic torque telemetry at the trackside edge node.",
      "Real-time object detection and pose estimation confirming 4 wheels fitted and locked.",
      "Automated driver traffic light control with hardware failsafe circuit breaker.",
      "Low-bandwidth asynchronous replication of pit metrics to global engineering headquarters."
    ],
    technical_constraints: [
      "Total edge decision latency must be under 35 milliseconds to authorize pit release.",
      "Zero internet connectivity tolerance: edge cluster must function entirely disconnected from public cloud.",
      "Harsh RF environment tolerance: robust against radio interference and pit lane vibration."
    ],
    deliverables: [
      "Edge Architecture & Real-Time Computer Vision Pipeline Diagram.",
      "Torque Sensor Telemetry & Safety-Critical Interlock Specification.",
      "Disconnection-Tolerant Local Storage & Cloud Sync Protocol.",
      "Latency Budget & Failure-Mode Analysis Report."
    ]
  },
  {
    problem_id: "PS-12",
    problem_number: 12,
    title: "Grand Prix Global Supply Chain & Budget-Cap Asset Tracking ERP",
    tagline: "Event-driven microservices tracking 50,000 serialized race components across 24 countries under FIA cost-cap rules.",
    scenario: "With 24 global Grands Prix spanning Melbourne to Las Vegas, teams transport sea freight, air cargo, and chassis components across international borders under strict FIA Cost Cap auditing ($135M annual limit). Design a real-time event-driven supply chain ERP that tracks serialized component mileage, forecasts customs clearance delays, triggers automated emergency parts manufacturing, and maintains cryptographic audit trails for FIA financial compliance.",
    functional_requirements: [
      "Event-driven component lifecycle tracker recording stress-hours and mileage for 50,000 serialized parts.",
      "Predictive air/sea freight logistics optimizer with customs delay anomaly detection.",
      "Automated cost-cap ledger verifying each replacement part against team expenditure limits.",
      "Immutable audit trail (QDB / cryptographically hashed ledger) for FIA financial scrutiny."
    ],
    technical_constraints: [
      "Global asset lookup across 5 continents with p95 response time < 80ms.",
      "Strict financial data isolation and role-based access control (RBAC).",
      "Zero component history tampering guarantee via cryptographic block hashing."
    ],
    deliverables: [
      "Global Supply Chain & ERP Microservices Architecture Diagram.",
      "Component Lifecycle & Event-Driven State Machine Schema.",
      "Cost-Cap Compliance & Audit Ledger Specification.",
      "Logistics Routing & Predictive Delay Mitigation Plan."
    ]
  },
  {
    problem_id: "PS-13",
    problem_number: 13,
    title: "FIA Race Steward AI Video Analytics & Track-Limit Infringement Engine",
    tagline: "Automated track boundary infringement detection and incident classification in under 500ms.",
    scenario: "During intense qualifying laps, 20 cars cross track boundaries by millimeters across 18 corners. Human stewards cannot manually verify 1,200 corner crossings per hour in real time. Design a cloud AI video analytics pipeline that analyzes 4K 60fps trackside cameras, automatically flags 4-wheel over-the-white-line violations, and generates timestamped evidence packages with telemetry overlays directly to the Chief Steward's console.",
    functional_requirements: [
      "Process multi-camera 4K video feeds with AI edge segmentation detecting track boundary breaches.",
      "Synchronize video frames with vehicle GPS and onboard transponder telemetry down to 10ms accuracy.",
      "Automated incident packaging: clip generation, telemetry graph overlay, and steward docket creation.",
      "Real-time Steward dashboard with single-click penalty confirmation and driver notification broadcast."
    ],
    technical_constraints: [
      "End-to-end processing latency from corner exit to steward notification must be < 500ms.",
      "False positive rate must be < 0.1% to prevent unfair sporting penalties.",
      "Secure legal video evidence storage with 10-year retention policy compliance."
    ],
    deliverables: [
      "Video Stream Processing & AI Detection Pipeline Diagram.",
      "Video-to-Telemetry Monotonic Clock Synchronization Architecture.",
      "Steward Incident Console UI/UX Workflow Specification.",
      "Accuracy Validation & Edge-Case Benchmark Framework."
    ]
  },
  {
    problem_id: "PS-14",
    problem_number: 14,
    title: "Connected Cockpit Biometrics & Driver Cognitive Fatigue Telemetry",
    tagline: "HIPAA/GDPR-compliant IoT biometric stream monitoring driver heart rate, G-force strain, and thermal stress.",
    scenario: "In extreme races like the Qatar and Singapore Grands Prix, cockpit temperatures exceed 50°C and drivers experience sustained 5G lateral forces, risking dehydration and cognitive collapse. Design a medical-grade IoT biometric telemetry architecture that continuously streams driver physiological metrics (ECG, skin temperature, core hydration, breathing rate) through the cockpit wireless gateway to the medical car and team doctor while strictly isolating health records.",
    functional_requirements: [
      "Ingest real-time biometric IoT sensor streams from driver race suits and cockpit telemetry units.",
      "Edge anomaly detection alerting trackside doctors to heat exhaustion, arrhythmia, or abnormal spikes.",
      "Strict cryptographic isolation between performance telemetry (shared with engineers) and medical telemetry (doctors only).",
      "Automated Medical Car crash dispatch trigger when vehicle G-sensor registers impact exceeding 15G."
    ],
    technical_constraints: [
      "Biometric transmission must be encrypted with end-to-end zero-knowledge encryption.",
      "Full compliance with HIPAA, GDPR, and medical device streaming standards.",
      "Ultra-low power edge transmission protocol maximizing biometric battery life for 3+ hours."
    ],
    deliverables: [
      "Medical IoT Stream & Dual-Tier Telemetry Architecture Diagram.",
      "Security & Cryptographic Data Isolation Specification (Doctors vs Engineers).",
      "Biometric Anomaly Detection & Emergency Dispatch State Machine.",
      "Regulatory Compliance & Data Privacy Governance Blueprint."
    ]
  },
  {
    problem_id: "PS-15",
    problem_number: 15,
    title: "Grand Prix Hybrid Energy Recovery (ERS-K / ERS-H) Predictive Cloud Optimizer",
    tagline: "Thermodynamic battery simulation optimizing 120kW MGU-K harvesting and overtake boost per sector.",
    scenario: "Formula 1 hybrid power units generate 120kW of electrical boost from the Kinetic (MGU-K) and Heat (MGU-H) energy recovery systems. However, battery capacity is capped at 4MJ per lap by FIA technical regulations. Design a cloud simulation and optimization engine that models track topography, headwind resistance, and braking zones to compute the optimal harvesting and deployment curve for every sector, predicting overtake opportunities with maximum battery efficiency.",
    functional_requirements: [
      "Cloud simulation cluster modeling vehicle thermodynamics, kinetic recovery zones, and battery State of Charge (SoC).",
      "Real-time lap energy optimizer computing optimal MGU-K deployment maps under varying track conditions.",
      "Competitor energy reserve estimator analyzing competitor acceleration deltas to predict overtake vulnerability.",
      "Pit-wall strategist dashboard displaying real-time battery energy reserves and recommended boost modes."
    ],
    technical_constraints: [
      "Simulation optimization cycle must complete in < 250ms per sector to update steering wheel engine maps.",
      "Strict adherence to FIA 4MJ lap deployment limits in all mathematical models.",
      "High-throughput parallel simulation handling 1,000 scenario permutations per second."
    ],
    deliverables: [
      "Energy Simulation & High-Performance Cloud Architecture Diagram.",
      "Dynamic Energy Harvesting & Deployment Optimization Algorithm Spec.",
      "Competitor Energy Depletion Estimation Model Overview.",
      "Real-Time Pit-Wall Power Unit Dashboard Mockup & Telemetry Flow."
    ]
  },
  {
    problem_id: "PS-16",
    problem_number: 16,
    title: "Grand Prix Distributed Brake-by-Wire & Dynamic Thermal Dissipation Telemetry",
    tagline: "Carbon-composite rotor thermomechanical modeling and distributed brake-by-wire hydraulic telemetry with active thermal dissipation tracking.",
    scenario: "Formula 1 braking systems generate rotor temperatures exceeding 1,000°C within 1.8 seconds of decelerating from 340 km/h to 80 km/h. Design a distributed edge-cloud telemetry pipeline that monitors front-to-rear brake bias, hydraulic line pressures, and aerodynamic brake duct cooling airflow in real-time, predicting rotor glazing and thermal failure before catastrophic loss of braking occurs.",
    functional_requirements: [
      "Edge ingestion pipeline collecting 200Hz hydraulic pressure sensors and infrared rotor temperature sensors.",
      "Thermal dissipation and carbon rotor wear modeling algorithm executing dynamic thermal decay curves.",
      "Real-time brake balance (BBW) drift detection alerting race engineers of hydraulic degradation.",
      "Driver cockpit warning and pit-wall telemetry visualization for thermal threshold exceedances."
    ],
    technical_constraints: [
      "Telemetry pipeline p99 latency must remain strictly under 25ms.",
      "High-temperature anomaly detection trigger within 50ms of thermal spike.",
      "Fault-tolerant multi-region failover ensuring zero dropped brake telemetry packets."
    ],
    deliverables: [
      "Brake-by-Wire Edge-to-Cloud Telemetry Architecture Spec.",
      "Rotor Thermodynamic Degradation & Glazing Prediction Algorithm.",
      "High-Throughput Stream Ingestion & Alerting Pipeline Implementation.",
      "Race Control & Pit-Wall Brake Health Dashboard Mockup."
    ]
  },
  {
    problem_id: "PS-17",
    problem_number: 17,
    title: "Autonomous Safety Car & Virtual Safety Car (VSC) Speed Delta Compliance Cloud Monitor",
    tagline: "Microsecond-precision GPS tracking and marshalling sector speed delta compliance engine for FIA race control.",
    scenario: "Under Safety Car (SC) and Virtual Safety Car (VSC) conditions, all 20 cars must maintain a positive lap time delta across 20+ mini-sectors to avoid penalties. Design an FIA cloud surveillance architecture that ingests 100Hz RTK-GPS coordinates and ECU speed signals, computes real-time delta adherence down to 1ms tolerance, and instantly alerts stewards of telemetry anomalies or unauthorized accelerations.",
    functional_requirements: [
      "High-frequency spatial ingestion engine processing 100Hz RTK-GPS coordinates and speed vectors from all cars.",
      "Dynamic VSC target time calculator generating reference delta matrices across 20+ track mini-sectors.",
      "Automated steward infringement detection engine flagging negative deltas with millisecond-accurate timestamps.",
      "Live marshalling sector telemetry map visualizing vehicle spacing and safety car neutralization adherence."
    ],
    technical_constraints: [
      "Infringement verification and notification emitted within < 1.0 second of sector boundary crossing.",
      "Sub-centimeter spatial accuracy via differential GPS filtering.",
      "Cryptographically signed event audit logs for post-race steward appeals."
    ],
    deliverables: [
      "FIA VSC Cloud Ingestion & Compliance Architecture Diagram.",
      "Mini-Sector Speed Delta Comparison & Infringement Algorithm Spec.",
      "Real-Time Steward Race Control Event Stream & Audit Trail Engine.",
      "Interactive Live Track Sector Delta Monitoring Display."
    ]
  },
  {
    problem_id: "PS-18",
    problem_number: 18,
    title: "Grand Prix Pit Stop Crew Computer Vision & Sub-Two-Second Gantry Synchronizer",
    tagline: "Low-latency edge vision AI and cloud telemetry synchronizing wheel gun torque, car jack release, and traffic release safety.",
    scenario: "Modern F1 pit stops occur in under 1.9 seconds, requiring 20 mechanics operating 4 pneumatic wheel guns, front/rear jacks, and lollipop release systems. Design an edge-compute IoT and computer vision cloud platform that ingests high-speed camera feeds, validates lug nut seating and torque targets, detects cross-threading, and automatically controls pit exit lights to prevent unsafe releases into oncoming pit lane traffic.",
    functional_requirements: [
      "Edge computer vision pipeline analyzing 240fps pit gantry camera streams to detect tire placement and mechanic clearance.",
      "IoT telemetry aggregator reading torque and rotation pulses from 4 digital pneumatic wheel guns.",
      "Automated pit exit light sequencer triggering green light only when all 4 corners confirm torque lock.",
      "Pit lane traffic gap estimator calculating incoming vehicle speeds to prevent unsafe release penalties."
    ],
    technical_constraints: [
      "Total end-to-end processing latency from wheel lock to green light signal must be < 15ms.",
      "Zero false positive wheel-lock detections to prevent catastrophic wheel detachment on track.",
      "Edge resilience: full offline operational capability during pit lane network partition."
    ],
    deliverables: [
      "Pit Stop Gantry Edge-Cloud IoT & Vision Architecture Diagram.",
      "Wheel Lock Detection & Torque Verification Algorithm Spec.",
      "Pit Lane Traffic Gap & Release Safety Prediction Engine.",
      "Pit Crew Gantry Visual HUD & Telemetry Interface."
    ]
  },
  {
    problem_id: "PS-19",
    problem_number: 19,
    title: "Race Control Distributed Multi-Camera Track Limits & Acoustic Curb Telemetry Engine",
    tagline: "Edge acoustic sensors and computer vision AI verifying four-wheel white line transgressions with cryptographic tamper-evident steward logging.",
    scenario: "Track limit infringements decide pole positions and race penalties. Design a distributed multi-camera edge vision and acoustic curb vibration analysis cloud platform that detects whenever all four wheels cross outside the painted boundary lines with sub-millimeter precision, outputting timestamped, tamper-evident telemetry logs directly to the Chief Steward within 2 seconds of infringement.",
    functional_requirements: [
      "Multi-camera synchronous edge vision pipeline monitoring corner exit curbs with sub-millimeter edge detection.",
      "Acoustic and piezoelectric curb sensor telemetry pipeline detecting wheel contact and chassis bottoming.",
      "Automated rule verification engine cross-referencing visual bounding boxes and acoustic contact data.",
      "Steward review portal with synchronized multi-angle video playback and automated lap time invalidation."
    ],
    technical_constraints: [
      "Infringement alert and synchronized clip packaged and sent to race control in < 2.0 seconds.",
      "Sub-millimeter edge segmentation tolerance across variable shadows and lighting conditions.",
      "Tamper-proof cryptographic hashing on all telemetry proof packages."
    ],
    deliverables: [
      "Distributed Track Limits Sensor & Edge Cloud Architecture Design.",
      "Computer Vision Four-Wheel Transgression & Acoustic Fusion Algorithm.",
      "Cryptographic Steward Proof-of-Infringement Pipeline Spec.",
      "Race Control Rapid Review Interface & Telemetry Console."
    ]
  },
  {
    problem_id: "PS-20",
    problem_number: 20,
    title: "Pit-to-Car Multi-Channel Encrypted Radio & Acoustic AI Speech-to-Telemetry Synthesizer",
    tagline: "Noise-cancelling DSP pipeline converting high-G cockpit acoustic audio into real-time structured telemetry events with automated priority classification.",
    scenario: "In cockpit environments with 130dB engine roar and 5G cornering loads, driver radio communication is degraded by extreme acoustic noise. Design an edge-to-cloud acoustic processing pipeline that applies deep learning beamforming and speech-to-text synthesis to extract driver feedback, tag sentiment, link keywords to vehicle ECU telemetry timestamps, and automatically prioritize tactical calls on the engineer's console.",
    functional_requirements: [
      "Real-time acoustic noise cancellation and beamforming DSP pipeline filtering 130dB engine and wind harmonics.",
      "Low-latency streaming Automatic Speech Recognition (ASR) tuned to motorsport technical jargon and multilingual accents.",
      "Natural Language Processing (NLP) entity extraction identifying vehicle symptoms (e.g., 'front-left vibration', 'clutch slipping').",
      "Automated correlation engine linking transcribed driver complaints directly to corresponding ECU sensor timestamps."
    ],
    technical_constraints: [
      "Audio stream ingestion to transcript display latency must not exceed 400ms.",
      "Speech word error rate (WER) < 8% under 125dB simulated cockpit acoustic noise.",
      "End-to-end military-grade AES-256 encryption on all voice and telemetry data streams."
    ],
    deliverables: [
      "Acoustic DSP & Deep Learning Edge-to-Cloud Speech Architecture.",
      "Motorsport ASR & Telemetry Entity Tagging Pipeline Specification.",
      "Real-Time Speech-to-ECU Correlation & Priority Classification Engine.",
      "Pit-Wall Race Engineer Acoustic Dashboard & Transcript Console."
    ]
  }
];

// -----------------------------------------------------------------------------
// GET REQUEST HANDLER (Crucial: Fixes "Script function not found: doGet")
// -----------------------------------------------------------------------------
function doGet(e) {
  var action = (e && e.parameter && e.parameter.action) ? e.parameter.action.toUpperCase() : "";
  var teamParam = (e && e.parameter && e.parameter.team) ? e.parameter.team.trim() : "";

  // 1. API: Cloudnex website pulling allocations
  if (action === "GET_ALLOCATIONS") {
    return handleGetAllocationsJson();
  }

  // 2. API: Cloudnex website pulling problem statements
  if (action === "GET_PROBLEMS") {
    return handleGetProblemsJson();
  }

  // 3. API: JSON Lookup for a specific team
  if (action === "LOOKUP") {
    var lookupResult = lookupTeamProblem(teamParam);
    return ContentService.createTextOutput(JSON.stringify(lookupResult))
      .setMimeType(ContentService.MimeType.JSON);
  }

  // 4. Default: User-facing HTML Portal for participants to view their Problem Statement
  return renderParticipantHtmlPortal(teamParam);
}

// -----------------------------------------------------------------------------
// POST REQUEST HANDLER (Handles Syncs from Cloudnex Website)
// -----------------------------------------------------------------------------
function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) {
      return ContentService.createTextOutput(JSON.stringify({ status: "ERROR", message: "No payload received" }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    var payload = JSON.parse(e.postData.contents);
    var action = (payload.action || "").toUpperCase();

    // Sync Allocations from Cloudnex Website into Google Sheet
    if (action === "SYNC_ALLOCATIONS") {
      var teamsList = payload.teams || [];
      var updatedCount = saveAllocationsToSheet(teamsList);
      return ContentService.createTextOutput(JSON.stringify({
        status: "SUCCESS",
        action: "SYNC_ALLOCATIONS",
        count: updatedCount,
        message: "Successfully synchronized " + updatedCount + " team allocations into Google Sheet."
      })).setMimeType(ContentService.MimeType.JSON);
    }

    // Sync Problem Statements from Cloudnex Website into Google Sheet
    if (action === "SYNC_PROBLEM_STATEMENTS") {
      var problemsList = payload.problems || [];
      var savedCount = saveProblemsToSheet(problemsList);
      return ContentService.createTextOutput(JSON.stringify({
        status: "SUCCESS",
        action: "SYNC_PROBLEM_STATEMENTS",
        count: savedCount,
        message: "Successfully synchronized " + savedCount + " problem statements into Google Sheet."
      })).setMimeType(ContentService.MimeType.JSON);
    }

    // Direct lookup API via POST
    if (action === "LOOKUP") {
      var team = payload.team || payload.team_id || "";
      var result = lookupTeamProblem(team);
      return ContentService.createTextOutput(JSON.stringify(result))
        .setMimeType(ContentService.MimeType.JSON);
    }

    return ContentService.createTextOutput(JSON.stringify({
      status: "IGNORED",
      message: "Unrecognized action: " + action
    })).setMimeType(ContentService.MimeType.JSON);

  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({
      status: "ERROR",
      message: err.toString()
    })).setMimeType(ContentService.MimeType.JSON);
  }
}

// -----------------------------------------------------------------------------
// SHEET INITIALIZATION & SETUP
// -----------------------------------------------------------------------------
function setupSheets() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();

  // 1. Setup Allocations Sheet
  var allocSheet = ss.getSheetByName(SHEET_ALLOCATIONS);
  if (!allocSheet) {
    allocSheet = ss.insertSheet(SHEET_ALLOCATIONS);
  }
  if (allocSheet.getLastRow() === 0) {
    allocSheet.appendRow([
      "Team ID",
      "Team Name",
      "Leader Name",
      "Leader Email",
      "Problem ID",
      "Problem Title",
      "Allocated At",
      "Sync Status"
    ]);
    allocSheet.getRange("A1:H1").setFontWeight("bold").setBackground("#8B0000").setFontColor("#FFFFFF");
    allocSheet.setFrozenRows(1);
  }

  // 2. Setup Problem Statements Sheet
  var probSheet = ss.getSheetByName(SHEET_PROBLEMS);
  if (!probSheet) {
    probSheet = ss.insertSheet(SHEET_PROBLEMS);
  }
  if (probSheet.getLastRow() === 0) {
    probSheet.appendRow([
      "Problem ID",
      "Problem Number",
      "Title",
      "Tagline",
      "Scenario",
      "Description",
      "Functional Requirements",
      "Technical Constraints",
      "Deliverables",
      "Updated At"
    ]);
    probSheet.getRange("A1:J1").setFontWeight("bold").setBackground("#1E293B").setFontColor("#FFFFFF");
    probSheet.setFrozenRows(1);

    // Populate with default problems
    saveProblemsToSheet(DEFAULT_PROBLEMS);
  }

  // 3. Setup RegisteredTeams Sheet (Synced from Cloudnex Webpage)
  var regSheet = ss.getSheetByName(SHEET_REGISTERED);
  if (!regSheet) {
    regSheet = ss.insertSheet(SHEET_REGISTERED);
  }
  if (regSheet.getLastRow() === 0) {
    regSheet.appendRow(["Team ID", "Team Name", "Leader Name", "Leader Email", "Synced At"]);
    regSheet.getRange("A1:E1").setFontWeight("bold").setBackground("#0F172A").setFontColor("#FFFFFF");
    regSheet.setFrozenRows(1);
  }

  Logger.log("CLOUDNEX Sheets initialized successfully!");
}

/**
 * Run this once from the Apps Script editor if you want instant auto-allocation
 * the moment a participant submits the Google Form.
 */
function installFormTrigger() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var triggers = ScriptApp.getProjectTriggers();
  for (var i = 0; i < triggers.length; i++) {
    if (triggers[i].getHandlerFunction() === "onFormSubmit") {
      ScriptApp.deleteTrigger(triggers[i]);
    }
  }
  ScriptApp.newTrigger("onFormSubmit").forSpreadsheet(ss).onFormSubmit().create();
  Logger.log("Installed onFormSubmit auto-allocation trigger for CLOUDNEX 2K26.");
}

function getRegisteredTeamsMap(forceFetch) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var map = {};
  var regSheet = ss.getSheetByName(SHEET_REGISTERED);

  if (regSheet && regSheet.getLastRow() > 1) {
    var rData = regSheet.getDataRange().getValues();
    for (var i = 1; i < rData.length; i++) {
      var r = rData[i];
      var tid = String(r[0] || "").trim();
      var tname = String(r[1] || "").trim();
      var obj = {
        team_id: tid,
        team_name: tname,
        leader_name: String(r[2] || "").trim(),
        leader_email: String(r[3] || "").trim().toLowerCase()
      };
      if (tid) map[tid.toLowerCase()] = obj;
      if (tname) map[tname.toLowerCase()] = obj;
    }
  }

  var allocSheet = ss.getSheetByName(SHEET_ALLOCATIONS);
  if (allocSheet && allocSheet.getLastRow() > 1) {
    var aData = allocSheet.getDataRange().getValues();
    for (var j = 1; j < aData.length; j++) {
      var ar = aData[j];
      var atid = String(ar[0] || "").trim();
      var atname = String(ar[1] || "").trim();
      var aobj = {
        team_id: atid,
        team_name: atname,
        leader_name: String(ar[2] || "").trim(),
        leader_email: String(ar[3] || "").trim().toLowerCase()
      };
      if (atid && !map[atid.toLowerCase()]) map[atid.toLowerCase()] = aobj;
      if (atname && !map[atname.toLowerCase()]) map[atname.toLowerCase()] = aobj;
    }
  }

  if (forceFetch || Object.keys(map).length === 0) {
    try {
      var resp = UrlFetchApp.fetch(BACKEND_URL + "/integrations/allocations-list", {
        muteHttpExceptions: true
      });
      if (resp.getResponseCode() === 200) {
        var parsed = JSON.parse(resp.getContentText());
        var list = parsed.teams || [];
        saveRegisteredTeamsToSheet(list);
        for (var k = 0; k < list.length; k++) {
          var t = list[k];
          var ltid = String(t.team_id || "").trim();
          var ltname = String(t.team_name || "").trim();
          var lobj = {
            team_id: ltid,
            team_name: ltname,
            leader_name: String(t.leader_name || "").trim(),
            leader_email: String(t.leader_email || t.email || "").trim().toLowerCase()
          };
          if (ltid) map[ltid.toLowerCase()] = lobj;
          if (ltname) map[ltname.toLowerCase()] = lobj;
        }
      }
    } catch (err) {
      Logger.log("Registered teams fetch skipped: " + err);
    }
  }

  return map;
}

function saveRegisteredTeamsToSheet(teamsList) {
  if (!teamsList || teamsList.length === 0) return;
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var regSheet = ss.getSheetByName(SHEET_REGISTERED);
  if (!regSheet) {
    regSheet = ss.insertSheet(SHEET_REGISTERED);
    regSheet.appendRow(["Team ID", "Team Name", "Leader Name", "Leader Email", "Synced At"]);
    regSheet.getRange("A1:E1").setFontWeight("bold").setBackground("#0F172A").setFontColor("#FFFFFF");
    regSheet.setFrozenRows(1);
  }

  var existingMap = {};
  if (regSheet.getLastRow() > 1) {
    var existing = regSheet.getDataRange().getValues();
    for (var i = 1; i < existing.length; i++) {
      var eid = String(existing[i][0] || "").trim();
      if (eid) {
        existingMap[eid.toLowerCase()] = {
          team_id: eid,
          team_name: String(existing[i][1] || ""),
          leader_name: String(existing[i][2] || ""),
          leader_email: String(existing[i][3] || ""),
          synced_at: String(existing[i][4] || "")
        };
      }
    }
  }

  var now = new Date().toISOString();
  for (var j = 0; j < teamsList.length; j++) {
    var t = teamsList[j];
    var tid = String(t.team_id || "").trim();
    if (!tid) continue;
    existingMap[tid.toLowerCase()] = {
      team_id: tid,
      team_name: t.team_name || "",
      leader_name: t.leader_name || "",
      leader_email: t.leader_email || t.email || "",
      synced_at: now
    };
  }

  var keys = Object.keys(existingMap).sort();
  var rows = [];
  for (var k = 0; k < keys.length; k++) {
    var it = existingMap[keys[k]];
    rows.push([it.team_id, it.team_name, it.leader_name, it.leader_email, it.synced_at]);
  }
  if (regSheet.getLastRow() > 1) {
    regSheet.getRange(2, 1, regSheet.getLastRow() - 1, regSheet.getLastColumn()).clearContent();
  }
  if (rows.length > 0) {
    regSheet.getRange(2, 1, rows.length, rows[0].length).setValues(rows);
  }
}

function pickBalancedProblemForTeam(problems, allocations) {
  if (!problems || problems.length === 0) return null;
  var counts = {};
  for (var p = 0; p < problems.length; p++) {
    counts[String(problems[p].problem_id || "").toUpperCase()] = 0;
  }
  for (var a = 0; a < allocations.length; a++) {
    var pid = String(allocations[a].assigned_problem_id || "").trim().toUpperCase();
    if (pid && counts[pid] !== undefined) counts[pid]++;
  }
  var minCnt = 999999;
  for (var k in counts) {
    if (counts[k] < minCnt) minCnt = counts[k];
  }
  var candidates = [];
  for (var p2 = 0; p2 < problems.length; p2++) {
    var pid2 = String(problems[p2].problem_id || "").toUpperCase();
    if (counts[pid2] === minCnt) candidates.push(problems[p2]);
  }
  var idx = Math.floor(Math.random() * candidates.length);
  return candidates[idx] || problems[0];
}

// -----------------------------------------------------------------------------
// DATA HELPERS: PROBLEM STATEMENTS
// -----------------------------------------------------------------------------
function getProblemsFromSheet() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SHEET_PROBLEMS);
  if (!sheet || sheet.getLastRow() <= 1) {
    return DEFAULT_PROBLEMS;
  }

  var data = sheet.getDataRange().getValues();
  var problems = [];
  for (var i = 1; i < data.length; i++) {
    var row = data[i];
    var pid = String(row[0] || "").trim();
    if (!pid) continue;

    var funcReqs = [];
    try {
      funcReqs = typeof row[6] === "string" && row[6].indexOf("[") === 0 ? JSON.parse(row[6]) : String(row[6] || "").split("\n").filter(Boolean);
    } catch (e) {
      funcReqs = [String(row[6] || "")];
    }

    var constraints = [];
    try {
      constraints = typeof row[7] === "string" && row[7].indexOf("[") === 0 ? JSON.parse(row[7]) : String(row[7] || "").split("\n").filter(Boolean);
    } catch (e) {
      constraints = [String(row[7] || "")];
    }

    var deliverables = [];
    try {
      deliverables = typeof row[8] === "string" && row[8].indexOf("[") === 0 ? JSON.parse(row[8]) : String(row[8] || "").split("\n").filter(Boolean);
    } catch (e) {
      deliverables = [String(row[8] || "")];
    }

    problems.push({
      problem_id: pid,
      problem_number: Number(row[1]) || (i),
      title: String(row[2] || ""),
      tagline: String(row[3] || ""),
      scenario: String(row[4] || ""),
      description: String(row[5] || ""),
      functional_requirements: funcReqs,
      technical_constraints: constraints,
      deliverables: deliverables,
      updated_at: String(row[9] || "")
    });
  }

  // Merge any missing DEFAULT_PROBLEMS (e.g., PS-11..PS-20 if sheet only had 10 rows)
  var seenProbIds = {};
  for (var k = 0; k < problems.length; k++) {
    seenProbIds[String(problems[k].problem_id || "").trim().toUpperCase()] = true;
  }
  for (var d = 0; d < DEFAULT_PROBLEMS.length; d++) {
    var dp = DEFAULT_PROBLEMS[d];
    var dpid = String(dp.problem_id || "").trim().toUpperCase();
    if (dpid && !seenProbIds[dpid]) {
      problems.push(dp);
      seenProbIds[dpid] = true;
    }
  }

  return problems.length > 0 ? problems : DEFAULT_PROBLEMS;
}

function saveProblemsToSheet(problemsList) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SHEET_PROBLEMS);
  if (!sheet) {
    setupSheets();
    sheet = ss.getSheetByName(SHEET_PROBLEMS);
  }

  // Clear existing problem rows except header
  if (sheet.getLastRow() > 1) {
    sheet.getRange(2, 1, sheet.getLastRow() - 1, sheet.getLastColumn()).clearContent();
  }

  var rows = [];
  var now = new Date().toISOString();

  for (var i = 0; i < problemsList.length; i++) {
    var p = problemsList[i];
    rows.push([
      p.problem_id || ("PS-" + ("0" + (p.problem_number || (i + 1))).slice(-2)),
      p.problem_number || (i + 1),
      p.title || "",
      p.tagline || "",
      p.scenario || "",
      p.description || "",
      JSON.stringify(p.functional_requirements || []),
      JSON.stringify(p.technical_constraints || []),
      JSON.stringify(p.deliverables || []),
      p.updated_at || now
    ]);
  }

  if (rows.length > 0) {
    sheet.getRange(2, 1, rows.length, rows[0].length).setValues(rows);
  }

  return rows.length;
}

// -----------------------------------------------------------------------------
// DATA HELPERS: ALLOCATIONS
// -----------------------------------------------------------------------------
function getAllocationsFromSheet(skipFormAutoAllocate) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var problems = getProblemsFromSheet();
  var probTitleById = {};
  for (var p = 0; p < problems.length; p++) {
    if (problems[p].problem_id) {
      probTitleById[String(problems[p].problem_id).trim().toLowerCase()] = problems[p].title || "";
    }
  }

  var allocations = [];
  var seenTeams = {};

  var sheet = ss.getSheetByName(SHEET_ALLOCATIONS);
  if (sheet && sheet.getLastRow() > 1) {
    var data = sheet.getDataRange().getValues();
    for (var i = 1; i < data.length; i++) {
      var row = data[i];
      var tid = String(row[0] || "").trim();
      var tname = String(row[1] || "").trim();
      if (!tid && !tname) continue;

      var pid = String(row[4] || "").trim();
      if (pid.toUpperCase() === "UNASSIGNED") pid = "";
      var ptitle = String(row[5] || "").trim();
      if (ptitle.toLowerCase() === "pending allocation") ptitle = "";
      if (!ptitle && pid && probTitleById[pid.toLowerCase()]) {
        ptitle = probTitleById[pid.toLowerCase()];
      }

      var item = {
        team_id: tid,
        team_name: tname,
        leader_name: String(row[2] || ""),
        leader_email: String(row[3] || ""),
        assigned_problem_id: pid,
        assigned_problem_title: ptitle,
        problem_id: pid,
        problem_title: ptitle,
        allocated_at: String(row[6] || ""),
        sync_status: String(row[7] || "SYNCED")
      };
      allocations.push(item);
      if (tid) seenTeams[tid.toLowerCase()] = allocations.length - 1;
    }
  }

  // Fallback & auto-allocation from Form Responses sheet (ONLY for registered webpage teams)
  var sheets = ss.getSheets();
  var formSheet = null;
  for (var s = 0; s < sheets.length; s++) {
    var sname = sheets[s].getName().toLowerCase();
    if (
      sname !== SHEET_ALLOCATIONS.toLowerCase() &&
      sname !== SHEET_REGISTERED.toLowerCase() &&
      sname !== SHEET_PROBLEMS.toLowerCase() &&
      (sname.indexOf("form") !== -1 || sname.indexOf("response") !== -1)
    ) {
      formSheet = sheets[s];
      break;
    }
  }

  if (formSheet && formSheet.getLastRow() > 1) {
    var fData = formSheet.getDataRange().getValues();
    var headers = fData[0];
    var colTid = -1, colTname = -1, colLeader = -1, colEmail = -1, colProb = -1;
    for (var c = 0; c < headers.length; c++) {
      var h = String(headers[c] || "").toLowerCase();
      if (colTid === -1 && (h.indexOf("team id") !== -1 || h === "teamid" || h === "team_id")) colTid = c;
      else if (colTname === -1 && (h.indexOf("team name") !== -1 || h === "team")) colTname = c;
      else if (colLeader === -1 && (h.indexOf("leader") !== -1 || h.indexOf("name") !== -1)) colLeader = c;
      else if (colEmail === -1 && h.indexOf("email") !== -1) colEmail = c;
      if (colProb === -1 && (h.indexOf("problem") !== -1 || h.indexOf("statement") !== -1)) colProb = c;
    }

    if (colTid !== -1 || colTname !== -1) {
      var regMap = skipFormAutoAllocate ? {} : getRegisteredTeamsMap(false);
      var newAutoAllocated = [];

      for (var r = 1; r < fData.length; r++) {
        var fRow = fData[r];
        var fTid = colTid !== -1 ? String(fRow[colTid] || "").trim() : "";
        var fTname = colTname !== -1 ? String(fRow[colTname] || "").trim() : "";
        var fProb = colProb !== -1 ? String(fRow[colProb] || "").trim() : "";
        if (!fTid && !fTname) continue;

        // Verify this Team ID / Name belongs to a registered webpage team
        var lookupKey = (fTid || fTname).toLowerCase();
        var regTeam = regMap[lookupKey] || null;
        if (!regTeam && !skipFormAutoAllocate && Object.keys(regMap).length > 0) {
          // Force-refresh registered list once in case team registered very recently
          regMap = getRegisteredTeamsMap(true);
          regTeam = regMap[lookupKey] || null;
        }
        if (!regTeam) {
          continue; // Only allocate for teams registered on the webpage
        }

        var canonicalTid = regTeam.team_id || fTid;
        var canonicalTname = regTeam.team_name || fTname;
        var canonicalKey = canonicalTid.toLowerCase();

        var fPid = "";
        var fPtitle = "";
        if (fProb) {
          var m = fProb.match(/^(PS-\d+)\s*[:\-–]?\s*(.*)$/i);
          if (m) {
            fPid = m[1].toUpperCase();
            fPtitle = (m[2] || "").trim();
            if (!fPtitle && probTitleById[fPid.toLowerCase()]) {
              fPtitle = probTitleById[fPid.toLowerCase()];
            }
          } else {
            fPtitle = fProb;
          }
        }

        // If already assigned in Allocations sheet, keep existing allocation untouched
        if (seenTeams[canonicalKey] !== undefined && (allocations[seenTeams[canonicalKey]].assigned_problem_id || allocations[seenTeams[canonicalKey]].assigned_problem_title)) {
          continue;
        }

        // Auto-allocate a balanced problem if Google Form didn't specify one
        if (!fPid && !fPtitle && !skipFormAutoAllocate) {
          var picked = pickBalancedProblemForTeam(problems, allocations);
          if (picked) {
            fPid = picked.problem_id;
            fPtitle = picked.title;
          }
        }

        if (!fPid && !fPtitle) continue;

        var allocEntry = {
          team_id: canonicalTid,
          team_name: canonicalTname,
          leader_name: regTeam.leader_name || (colLeader !== -1 ? String(fRow[colLeader] || "") : ""),
          leader_email: regTeam.leader_email || (colEmail !== -1 ? String(fRow[colEmail] || "") : ""),
          assigned_problem_id: fPid,
          assigned_problem_title: fPtitle,
          problem_id: fPid,
          problem_title: fPtitle,
          allocated_at: fRow[0] ? String(fRow[0]) : new Date().toISOString(),
          sync_status: "GOOGLE_FORM_AUTO",
          submitted: true
        };

        if (seenTeams[canonicalKey] !== undefined) {
          allocations[seenTeams[canonicalKey]] = allocEntry;
        } else {
          allocations.push(allocEntry);
          seenTeams[canonicalKey] = allocations.length - 1;
        }
        newAutoAllocated.push(allocEntry);
      }

      if (newAutoAllocated.length > 0 && sheet) {
        saveAllocationsToSheet(newAutoAllocated);
      }
    }
  }

  return allocations;
}

function saveAllocationsToSheet(teamsList) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SHEET_ALLOCATIONS);
  if (!sheet) {
    setupSheets();
    sheet = ss.getSheetByName(SHEET_ALLOCATIONS);
  }

  saveRegisteredTeamsToSheet(teamsList);

  var existing = getAllocationsFromSheet(true);
  var teamMap = {};
  for (var i = 0; i < existing.length; i++) {
    teamMap[existing[i].team_id.toLowerCase()] = existing[i];
  }

  for (var j = 0; j < teamsList.length; j++) {
    var t = teamsList[j];
    var tid = String(t.team_id || "").trim();
    if (!tid) continue;

    var incomingPid = String(t.assigned_problem_id || t.problem_id || "").trim();
    if (incomingPid.toUpperCase() === "UNASSIGNED") incomingPid = "";
    var incomingTitle = String(t.assigned_problem_title || t.problem_title || "").trim();
    if (incomingTitle.toLowerCase() === "pending allocation") incomingTitle = "";

    var prev = teamMap[tid.toLowerCase()];
    var finalPid = incomingPid || (prev ? prev.assigned_problem_id : "");
    var finalTitle = incomingTitle || (prev ? prev.assigned_problem_title : "");

    teamMap[tid.toLowerCase()] = {
      team_id: tid,
      team_name: t.team_name || (prev ? prev.team_name : ""),
      leader_name: t.leader_name || (prev ? prev.leader_name : ""),
      leader_email: t.email || t.leader_email || (prev ? prev.leader_email : ""),
      assigned_problem_id: finalPid,
      assigned_problem_title: finalTitle,
      allocated_at: finalPid ? (t.allocated_at || (prev ? prev.allocated_at : "") || new Date().toISOString()) : "",
      sync_status: t.sync_status || (finalPid ? "SYNCED_CLOUDNEX" : "REGISTERED_ONLY")
    };
  }

  // Clear existing allocation rows except header
  if (sheet.getLastRow() > 1) {
    sheet.getRange(2, 1, sheet.getLastRow() - 1, sheet.getLastColumn()).clearContent();
  }

  var sortedKeys = Object.keys(teamMap).sort();
  var rows = [];
  for (var k = 0; k < sortedKeys.length; k++) {
    var item = teamMap[sortedKeys[k]];
    rows.push([
      item.team_id,
      item.team_name,
      item.leader_name,
      item.leader_email,
      item.assigned_problem_id,
      item.assigned_problem_title,
      item.allocated_at,
      item.sync_status
    ]);
  }

  if (rows.length > 0) {
    sheet.getRange(2, 1, rows.length, rows[0].length).setValues(rows);
  }

  return rows.length;
}

/**
 * Installable onFormSubmit Trigger:
 * Automatically validates Team ID against registered webpage teams,
 * allocates a balanced problem statement if needed, saves to Allocations sheet,
 * and pushes immediately to the Cloudnex backend (locking webpage re-allocation).
 */
function onFormSubmit(e) {
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = (e && e.range) ? e.range.getSheet() : ss.getActiveSheet();
    var rowIdx = (e && e.range) ? e.range.getRow() : sheet.getLastRow();
    var headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
    var values = (e && e.values) ? e.values : sheet.getRange(rowIdx, 1, 1, sheet.getLastColumn()).getValues()[0];

    var teamId = "", teamName = "", leaderEmail = "", explicitProb = "";
    for (var c = 0; c < headers.length; c++) {
      var h = String(headers[c] || "").toLowerCase();
      var v = String(values[c] || "").trim();
      if (!v) continue;
      if (!teamId && (h.indexOf("team id") !== -1 || h === "teamid" || h === "team_id")) teamId = v;
      else if (!teamName && (h.indexOf("team name") !== -1 || h === "team")) teamName = v;
      else if (!leaderEmail && h.indexOf("email") !== -1) leaderEmail = v;
      if (!explicitProb && (h.indexOf("problem") !== -1 || h.indexOf("statement") !== -1)) explicitProb = v;
    }

    if (!teamId && !teamName && !leaderEmail) return;

    var regMap = getRegisteredTeamsMap(true);
    var regKey = (teamId || teamName).toLowerCase();
    var regTeam = regMap[regKey] || null;
    if (!regTeam) {
      Logger.log("Ignoring Google Form submission for unregistered team: " + (teamId || teamName));
      return;
    }

    var explicitPid = "", explicitTitle = "";
    if (explicitProb) {
      var m = explicitProb.match(/^(PS-\d+)\s*[:\-–]?\s*(.*)$/i);
      if (m) {
        explicitPid = m[1].toUpperCase();
        explicitTitle = (m[2] || "").trim();
      } else {
        explicitTitle = explicitProb;
      }
    }

    var nowIso = new Date().toISOString();
    var allocatedPid = explicitPid;
    var allocatedTitle = explicitTitle;

    // Ask Cloudnex backend first so website Admin & Participant dashboards update live immediately
    try {
      var apiResp = UrlFetchApp.fetch(BACKEND_URL + "/integrations/google-form-allocate", {
        method: "post",
        contentType: "application/json",
        payload: JSON.stringify({
          team_id: regTeam.team_id,
          team_name: regTeam.team_name,
          leader_email: regTeam.leader_email || leaderEmail,
          assigned_problem_id: explicitPid,
          assigned_problem_title: explicitTitle,
          allocated_at: nowIso,
          source: "GOOGLE_FORM_AUTO"
        }),
        muteHttpExceptions: true
      });
      if (apiResp.getResponseCode() === 200) {
        var resJson = JSON.parse(apiResp.getContentText());
        if (resJson.status === "IGNORED_UNREGISTERED") return;
        allocatedPid = resJson.assigned_problem_id || allocatedPid;
        allocatedTitle = resJson.assigned_problem_title || allocatedTitle;
      }
    } catch (apiErr) {
      Logger.log("Backend webhook unavailable during onFormSubmit, falling back to local sheet allocation: " + apiErr);
    }

    var currentAllocs = getAllocationsFromSheet(true);
    if (!allocatedPid && !allocatedTitle) {
      var problems = getProblemsFromSheet();
      var picked = pickBalancedProblemForTeam(problems, currentAllocs);
      if (picked) {
        allocatedPid = picked.problem_id;
        allocatedTitle = picked.title;
      }
    }

    if (allocatedPid || allocatedTitle) {
      saveAllocationsToSheet([{
        team_id: regTeam.team_id,
        team_name: regTeam.team_name,
        leader_name: regTeam.leader_name,
        leader_email: regTeam.leader_email || leaderEmail,
        assigned_problem_id: allocatedPid,
        assigned_problem_title: allocatedTitle,
        allocated_at: nowIso,
        sync_status: "GOOGLE_FORM_AUTO"
      }]);
    }
  } catch (err) {
    Logger.log("onFormSubmit error: " + err);
  }
}

// -----------------------------------------------------------------------------
// TEAM PROBLEM LOOKUP (Matches Website & Backup Allocations)
// -----------------------------------------------------------------------------
function findMatchingProblem(problems, assignedPid, assignedTitle) {
  var pidClean = String(assignedPid || "").trim().toLowerCase();
  var titleClean = String(assignedTitle || "").trim().toLowerCase();
  if (pidClean === "unassigned") pidClean = "";

  var normalizedNum = null;
  if (pidClean) {
    var mNum = pidClean.match(/(\d+)/);
    if (mNum) normalizedNum = parseInt(mNum[1], 10);
  }

  for (var p = 0; p < problems.length; p++) {
    var cur = problems[p];
    var curPid = String(cur.problem_id || "").trim().toLowerCase();
    if (pidClean && curPid === pidClean) return cur;
    if (normalizedNum !== null && (curPid === ("ps-" + ("0" + normalizedNum).slice(-2)) || Number(cur.problem_number) === normalizedNum)) {
      return cur;
    }
    if (titleClean && String(cur.title || "").trim().toLowerCase() === titleClean) {
      return cur;
    }
  }
  return null;
}

function fetchLiveBackendTeamProblem(teamQuery) {
  try {
    var url = BACKEND_URL + "/integrations/team-problem?team=" + encodeURIComponent(teamQuery);
    var resp = UrlFetchApp.fetch(url, { muteHttpExceptions: true });
    if (resp.getResponseCode() === 200) {
      var data = JSON.parse(resp.getContentText());
      if (data && data.status === "ALLOCATED") {
        saveAllocationsToSheet([{
          team_id: data.team_id,
          team_name: data.team_name,
          leader_name: data.leader_name,
          assigned_problem_id: data.problem_id,
          assigned_problem_title: data.problem_title,
          allocated_at: data.allocated_at || new Date().toISOString(),
          sync_status: "GOOGLE_FORM_AUTO"
        }]);
        return data;
      }
    } else if (resp.getResponseCode() === 404) {
      return {
        status: "NOT_FOUND",
        query: teamQuery,
        message: "Team '" + teamQuery + "' is not registered on the CLOUDNEX webpage. Only registered teams are eligible for problem allocation."
      };
    }
  } catch (err) {
    Logger.log("Live backend lookup skipped: " + err);
  }
  return null;
}

function lookupTeamProblem(teamQuery) {
  if (!teamQuery) {
    return { status: "ERROR", message: "Please enter your Team ID." };
  }

  var clean = teamQuery.trim().toLowerCase();
  var allocations = getAllocationsFromSheet(false);
  var matchedTeam = null;

  for (var i = 0; i < allocations.length; i++) {
    var a = allocations[i];
    if (
      a.team_id.toLowerCase() === clean ||
      a.team_name.toLowerCase() === clean ||
      a.leader_name.toLowerCase() === clean ||
      (a.leader_email && a.leader_email.toLowerCase() === clean)
    ) {
      matchedTeam = a;
      break;
    }
  }

  var problems = getProblemsFromSheet();
  var assignedPid = matchedTeam ? String(matchedTeam.assigned_problem_id || "").trim() : "";
  if (assignedPid.toUpperCase() === "UNASSIGNED") assignedPid = "";
  var assignedTitle = matchedTeam ? String(matchedTeam.assigned_problem_title || "").trim() : "";
  if (assignedTitle.toLowerCase() === "pending allocation") assignedTitle = "";

  // If not yet allocated locally, auto-allocate via Cloudnex backend immediately for registered teams (no admin approval required)
  if (!matchedTeam || (!assignedPid && !assignedTitle)) {
    var liveData = fetchLiveBackendTeamProblem(teamQuery.trim());
    if (liveData && (liveData.status === "ALLOCATED" || liveData.status === "NOT_FOUND")) {
      return liveData;
    }

    // Fallback if backend is unreachable: check local RegisteredTeams/Allocations and auto-allocate locally for registered teams only
    var regMap = getRegisteredTeamsMap(false);
    var regTeam = regMap[clean] || matchedTeam;
    if (regTeam) {
      var picked = pickBalancedProblemForTeam(problems, allocations);
      if (picked) {
        var nowIso = new Date().toISOString();
        saveAllocationsToSheet([{
          team_id: regTeam.team_id,
          team_name: regTeam.team_name,
          leader_name: regTeam.leader_name,
          leader_email: regTeam.leader_email || "",
          assigned_problem_id: picked.problem_id,
          assigned_problem_title: picked.title,
          allocated_at: nowIso,
          sync_status: "GOOGLE_FORM_AUTO"
        }]);
        return {
          status: "ALLOCATED",
          team_id: regTeam.team_id,
          team_name: regTeam.team_name,
          leader_name: regTeam.leader_name,
          problem_id: picked.problem_id,
          problem_number: picked.problem_number,
          problem_title: picked.title,
          tagline: picked.tagline || "",
          scenario: picked.scenario || "",
          description: picked.description || "",
          functional_requirements: picked.functional_requirements || [],
          technical_constraints: picked.technical_constraints || [],
          deliverables: picked.deliverables || []
        };
      }
    }

    return {
      status: "NOT_FOUND",
      query: teamQuery,
      message: "Team '" + teamQuery + "' is not registered on the CLOUDNEX webpage. Please register on the portal first."
    };
  }

  var matchedProblem = findMatchingProblem(problems, assignedPid, assignedTitle);

  if (!matchedProblem) {
    var liveCustom = fetchLiveBackendTeamProblem(matchedTeam.team_id || teamQuery.trim());
    if (liveCustom && liveCustom.status === "ALLOCATED") {
      return liveCustom;
    }
    return {
      status: "ALLOCATED",
      team_id: matchedTeam.team_id,
      team_name: matchedTeam.team_name,
      leader_name: matchedTeam.leader_name,
      problem_id: assignedPid || "PS-01",
      problem_number: 1,
      problem_title: assignedTitle || ("Assigned Problem " + assignedPid),
      tagline: "Synced from Race Control Allocation",
      scenario: assignedTitle || "Refer to official problem statement briefing on Cloudnex participant portal.",
      description: assignedTitle || "",
      functional_requirements: [],
      technical_constraints: [],
      deliverables: []
    };
  }

  return {
    status: "ALLOCATED",
    team_id: matchedTeam.team_id,
    team_name: matchedTeam.team_name,
    leader_name: matchedTeam.leader_name,
    problem_id: matchedProblem.problem_id,
    problem_number: matchedProblem.problem_number,
    problem_title: matchedProblem.title,
    tagline: matchedProblem.tagline || "",
    scenario: matchedProblem.scenario || "",
    description: matchedProblem.description || "",
    functional_requirements: matchedProblem.functional_requirements || [],
    technical_constraints: matchedProblem.technical_constraints || [],
    deliverables: matchedProblem.deliverables || []
  };
}

function findTeamInFormResponses(teamQuery) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheets = ss.getSheets();
  var formSheet = null;

  for (var i = 0; i < sheets.length; i++) {
    var name = sheets[i].getName().toLowerCase();
    if (name.indexOf("form") !== -1 || name.indexOf("response") !== -1) {
      formSheet = sheets[i];
      break;
    }
  }

  if (!formSheet || formSheet.getLastRow() <= 1) return null;

  var data = formSheet.getDataRange().getValues();
  for (var r = 1; r < data.length; r++) {
    var row = data[r];
    var rowStr = row.join(" ").toLowerCase();
    if (rowStr.indexOf(teamQuery) !== -1) {
      return {
        team_id: teamQuery.toUpperCase(),
        team_name: String(row[2] || "Team " + teamQuery.toUpperCase()),
        leader_name: String(row[1] || "Participant"),
        leader_email: String(row[3] || "")
      };
    }
  }
  return null;
}

// -----------------------------------------------------------------------------
// JSON RESPONDERS FOR CLOUDNEX WEBSITE
// -----------------------------------------------------------------------------
function handleGetAllocationsJson() {
  var allocations = getAllocationsFromSheet();
  return ContentService.createTextOutput(JSON.stringify({
    status: "SUCCESS",
    count: allocations.length,
    allocations: allocations,
    teams: allocations,
    synced_at: new Date().toISOString()
  })).setMimeType(ContentService.MimeType.JSON);
}

function handleGetProblemsJson() {
  var problems = getProblemsFromSheet();
  return ContentService.createTextOutput(JSON.stringify({
    status: "SUCCESS",
    count: problems.length,
    problems: problems,
    synced_at: new Date().toISOString()
  })).setMimeType(ContentService.MimeType.JSON);
}

// -----------------------------------------------------------------------------
// HTML PORTAL RENDERER (Clean, Mobile-Friendly UI for Participants)
// -----------------------------------------------------------------------------
function renderParticipantHtmlPortal(initialTeam) {
  var safeInitial = initialTeam ? initialTeam.replace(/"/g, '&quot;') : "";
  
  var html = '<!DOCTYPE html>\n' +
    '<html>\n' +
    '<head>\n' +
    '  <base target="_top">\n' +
    '  <meta charset="utf-8">\n' +
    '  <meta name="viewport" content="width=device-width, initial-scale=1">\n' +
    '  <title>CLOUDNEX 2K26 — Official Problem Statement Portal</title>\n' +
    '  <link rel="preconnect" href="https://fonts.googleapis.com">\n' +
    '  <link href="https://fonts.googleapis.com/css2?family=Orbitron:wght@500;700;900&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;600&display=swap" rel="stylesheet">\n' +
    '  <style>\n' +
    '    :root {\n' +
    '      --f1-red: #E10600;\n' +
    '      --f1-red-dark: #8B0000;\n' +
    '      --bg-dark: #0a0c10;\n' +
    '      --card-bg: #11151c;\n' +
    '      --border: #232a36;\n' +
    '      --text-main: #f1f5f9;\n' +
    '      --text-muted: #94a3b8;\n' +
    '      --accent-cyan: #38bdf8;\n' +
    '      --accent-green: #10b981;\n' +
    '    }\n' +
    '    * { box-sizing: border-box; margin: 0; padding: 0; }\n' +
    '    body {\n' +
    '      background-color: var(--bg-dark);\n' +
    '      color: var(--text-main);\n' +
    '      font-family: "Inter", sans-serif;\n' +
    '      min-height: 100vh;\n' +
    '      padding: 24px 16px;\n' +
    '      display: flex;\n' +
    '      flex-direction: column;\n' +
    '      align-items: center;\n' +
    '    }\n' +
    '    .container { width: 100%; max-width: 860px; margin: 0 auto; }\n' +
    '    .header-card {\n' +
    '      background: linear-gradient(135deg, #161c26 0%, #0d1117 100%);\n' +
    '      border: 1px solid var(--border);\n' +
    '      border-top: 4px solid var(--f1-red);\n' +
    '      border-radius: 16px;\n' +
    '      padding: 28px 24px;\n' +
    '      text-align: center;\n' +
    '      margin-bottom: 24px;\n' +
    '      box-shadow: 0 10px 30px rgba(0,0,0,0.5);\n' +
    '    }\n' +
    '    .brand {\n' +
    '      font-family: "Orbitron", sans-serif;\n' +
    '      font-size: 24px;\n' +
    '      font-weight: 900;\n' +
    '      letter-spacing: 2px;\n' +
    '      color: #fff;\n' +
    '      margin-bottom: 6px;\n' +
    '    }\n' +
    '    .brand span { color: var(--f1-red); }\n' +
    '    .sub-brand {\n' +
    '      font-size: 11px;\n' +
    '      text-transform: uppercase;\n' +
    '      letter-spacing: 1.5px;\n' +
    '      color: var(--text-muted);\n' +
    '      font-weight: 600;\n' +
    '    }\n' +
    '    .badge {\n' +
    '      display: inline-block;\n' +
    '      background: rgba(225, 6, 0, 0.15);\n' +
    '      color: #ff6b6b;\n' +
    '      border: 1px solid rgba(225, 6, 0, 0.3);\n' +
    '      padding: 4px 12px;\n' +
    '      border-radius: 999px;\n' +
    '      font-size: 10px;\n' +
    '      font-weight: 700;\n' +
    '      text-transform: uppercase;\n' +
    '      letter-spacing: 1px;\n' +
    '      margin-top: 14px;\n' +
    '    }\n' +
    '    .search-card {\n' +
    '      background: var(--card-bg);\n' +
    '      border: 1px solid var(--border);\n' +
    '      border-radius: 16px;\n' +
    '      padding: 24px;\n' +
    '      margin-bottom: 24px;\n' +
    '      box-shadow: 0 4px 20px rgba(0,0,0,0.3);\n' +
    '    }\n' +
    '    .search-label {\n' +
    '      font-size: 12px;\n' +
    '      font-weight: 700;\n' +
    '      text-transform: uppercase;\n' +
    '      letter-spacing: 1px;\n' +
    '      color: var(--text-muted);\n' +
    '      margin-bottom: 10px;\n' +
    '      display: block;\n' +
    '    }\n' +
    '    .search-row {\n' +
    '      display: flex;\n' +
    '      gap: 12px;\n' +
    '    }\n' +
    '    .search-input {\n' +
    '      flex: 1;\n' +
    '      background: #080b0f;\n' +
    '      border: 1px solid #2d3748;\n' +
    '      color: #fff;\n' +
    '      padding: 14px 18px;\n' +
    '      border-radius: 12px;\n' +
    '      font-size: 15px;\n' +
    '      font-family: "JetBrains Mono", monospace;\n' +
    '      text-transform: uppercase;\n' +
    '      outline: none;\n' +
    '      transition: all 0.2s;\n' +
    '    }\n' +
    '    .search-input:focus {\n' +
    '      border-color: var(--f1-red);\n' +
    '      box-shadow: 0 0 0 3px rgba(225,6,0,0.2);\n' +
    '    }\n' +
    '    .search-btn {\n' +
    '      background: linear-gradient(135deg, #E10600 0%, #B30000 100%);\n' +
    '      color: #fff;\n' +
    '      border: none;\n' +
    '      padding: 14px 24px;\n' +
    '      border-radius: 12px;\n' +
    '      font-size: 13px;\n' +
    '      font-weight: 700;\n' +
    '      font-family: "Orbitron", sans-serif;\n' +
    '      letter-spacing: 1px;\n' +
    '      cursor: pointer;\n' +
    '      transition: all 0.2s;\n' +
    '      white-space: nowrap;\n' +
    '    }\n' +
    '    .search-btn:hover { background: #ff1e19; transform: translateY(-1px); }\n' +
    '    .result-card {\n' +
    '      display: none;\n' +
    '      background: var(--card-bg);\n' +
    '      border: 1px solid var(--border);\n' +
    '      border-radius: 16px;\n' +
    '      overflow: hidden;\n' +
    '      margin-bottom: 24px;\n' +
    '      box-shadow: 0 10px 30px rgba(0,0,0,0.5);\n' +
    '    }\n' +
    '    .result-header {\n' +
    '      background: linear-gradient(90deg, #1e2634 0%, #161c26 100%);\n' +
    '      padding: 18px 24px;\n' +
    '      border-bottom: 1px solid var(--border);\n' +
    '      display: flex;\n' +
    '      justify-content: space-between;\n' +
    '      align-items: center;\n' +
    '      flex-wrap: wrap;\n' +
    '      gap: 12px;\n' +
    '    }\n' +
    '    .team-badge {\n' +
    '      font-family: "Orbitron", sans-serif;\n' +
    '      font-weight: 900;\n' +
    '      color: #fff;\n' +
    '      font-size: 16px;\n' +
    '    }\n' +
    '    .team-badge span { color: var(--accent-cyan); }\n' +
    '    .status-badge {\n' +
    '      background: rgba(16, 185, 129, 0.15);\n' +
    '      border: 1px solid rgba(16, 185, 129, 0.4);\n' +
    '      color: #34d399;\n' +
    '      font-size: 11px;\n' +
    '      font-weight: 700;\n' +
    '      padding: 4px 10px;\n' +
    '      border-radius: 999px;\n' +
    '      text-transform: uppercase;\n' +
    '      letter-spacing: 0.5px;\n' +
    '    }\n' +
    '    .result-body { padding: 24px; }\n' +
    '    .ps-id-badge {\n' +
    '      display: inline-block;\n' +
    '      background: var(--f1-red);\n' +
    '      color: #fff;\n' +
    '      font-family: "Orbitron", sans-serif;\n' +
    '      font-weight: 900;\n' +
    '      font-size: 12px;\n' +
    '      letter-spacing: 1px;\n' +
    '      padding: 4px 12px;\n' +
    '      border-radius: 6px;\n' +
    '      margin-bottom: 12px;\n' +
    '    }\n' +
    '    .ps-title {\n' +
    '      font-size: 20px;\n' +
    '      font-weight: 700;\n' +
    '      color: #fff;\n' +
    '      line-height: 1.4;\n' +
    '      margin-bottom: 8px;\n' +
    '    }\n' +
    '    .ps-tagline {\n' +
    '      color: var(--accent-cyan);\n' +
    '      font-size: 13px;\n' +
    '      font-weight: 500;\n' +
    '      margin-bottom: 20px;\n' +
    '    }\n' +
    '    .section-title {\n' +
    '      font-size: 12px;\n' +
    '      font-weight: 700;\n' +
    '      text-transform: uppercase;\n' +
    '      letter-spacing: 1px;\n' +
    '      color: var(--text-muted);\n' +
    '      margin-top: 20px;\n' +
    '      margin-bottom: 10px;\n' +
    '      display: flex;\n' +
    '      align-items: center;\n' +
    '      gap: 8px;\n' +
    '    }\n' +
    '    .section-title::before {\n' +
    '      content: "";\n' +
    '      display: inline-block;\n' +
    '      width: 4px;\n' +
    '      height: 14px;\n' +
    '      background: var(--f1-red);\n' +
    '      border-radius: 2px;\n' +
    '    }\n' +
    '    .ps-scenario {\n' +
    '      background: #080b0f;\n' +
    '      border: 1px solid #1e2634;\n' +
    '      border-radius: 10px;\n' +
    '      padding: 16px;\n' +
    '      font-size: 13.5px;\n' +
    '      line-height: 1.6;\n' +
    '      color: #cbd5e1;\n' +
    '    }\n' +
    '    .ps-list {\n' +
    '      list-style-type: none;\n' +
    '      display: flex;\n' +
    '      flex-direction: column;\n' +
    '      gap: 8px;\n' +
    '    }\n' +
    '    .ps-list li {\n' +
    '      background: #0d1117;\n' +
    '      border-left: 3px solid var(--accent-cyan);\n' +
    '      padding: 10px 14px;\n' +
    '      border-radius: 0 8px 8px 0;\n' +
    '      font-size: 13px;\n' +
    '      color: #e2e8f0;\n' +
    '    }\n' +
    '    .error-card {\n' +
    '      display: none;\n' +
    '      background: rgba(225, 6, 0, 0.1);\n' +
    '      border: 1px solid rgba(225, 6, 0, 0.3);\n' +
    '      border-radius: 12px;\n' +
    '      padding: 18px 20px;\n' +
    '      color: #fca5a5;\n' +
    '      font-size: 13.5px;\n' +
    '      margin-bottom: 24px;\n' +
    '      text-align: center;\n' +
    '    }\n' +
    '    .footer-text {\n' +
    '      text-align: center;\n' +
    '      font-size: 11px;\n' +
    '      color: #64748b;\n' +
    '      line-height: 1.6;\n' +
    '    }\n' +
    '    @media(max-width: 600px) {\n' +
    '      .search-row { flex-direction: column; }\n' +
    '      .search-btn { width: 100%; }\n' +
    '    }\n' +
    '  </style>\n' +
    '</head>\n' +
    '<body>\n' +
    '  <div class="container">\n' +
    '    <div class="header-card">\n' +
    '      <div class="brand">CLOUDNEX <span>2K26</span></div>\n' +
    '      <div class="sub-brand">GM UNIVERSITY, DAVANGERE &bull; DEPT. OF CLOUD COMPUTING &amp; BUSINESS SYSTEMS</div>\n' +
    '      <div class="badge">Official Problem Statement Allocation Portal</div>\n' +
    '    </div>\n' +
    '\n' +
    '    <div class="search-card">\n' +
    '      <label class="search-label" for="teamInput">Enter Your Registered Team ID</label>\n' +
    '      <div class="search-row">\n' +
    '        <input type="text" id="teamInput" class="search-input" placeholder="e.g. T-01, T-02, T-15" value="' + safeInitial + '" autofocus />\n' +
    '        <button id="searchBtn" class="search-btn" onclick="fetchTeamProblem()">Reveal Problem Statement</button>\n' +
    '      </div>\n' +
    '    </div>\n' +
    '\n' +
    '    <div id="errorCard" class="error-card"></div>\n' +
    '\n' +
    '    <div id="resultCard" class="result-card">\n' +
    '      <div class="result-header">\n' +
    '        <div class="team-badge" id="teamBadge">TEAM <span id="teamIdDisplay"></span></div>\n' +
    '        <div class="status-badge">Allocated &amp; Verified</div>\n' +
    '      </div>\n' +
    '      <div class="result-body">\n' +
    '        <div class="ps-id-badge" id="psIdBadge">PS-01</div>\n' +
    '        <div class="ps-title" id="psTitle"></div>\n' +
    '        <div class="ps-tagline" id="psTagline"></div>\n' +
    '\n' +
    '        <div class="section-title">Championship Scenario</div>\n' +
    '        <div class="ps-scenario" id="psScenario"></div>\n' +
    '\n' +
    '        <div class="section-title">Core Functional Deliverables</div>\n' +
    '        <ul class="ps-list" id="psDeliverables"></ul>\n' +
    '      </div>\n' +
    '    </div>\n' +
    '\n' +
    '    <div class="footer-text">\n' +
    '      Ignitron 2K26 &bull; Cloudnex Autonomous Pit Strategy Hackathon &bull; Race Control\n' +
    '    </div>\n' +
    '  </div>\n' +
    '\n' +
    '  <script>\n' +
    '    function fetchTeamProblem() {\n' +
    '      var team = document.getElementById("teamInput").value.trim();\n' +
    '      var errorCard = document.getElementById("errorCard");\n' +
    '      var resultCard = document.getElementById("resultCard");\n' +
    '      var btn = document.getElementById("searchBtn");\n' +
    '\n' +
    '      if (!team) {\n' +
    '        errorCard.innerText = "Please enter your Team ID (e.g. T-01).";\n' +
    '        errorCard.style.display = "block";\n' +
    '        resultCard.style.display = "none";\n' +
    '        return;\n' +
    '      }\n' +
    '\n' +
    '      btn.innerText = "Searching...";\n' +
    '      btn.disabled = true;\n' +
    '      errorCard.style.display = "none";\n' +
    '\n' +
    '      google.script.run\n' +
    '        .withSuccessHandler(function(data) {\n' +
    '          btn.innerText = "Reveal Problem Statement";\n' +
    '          btn.disabled = false;\n' +
    '          if (!data || data.status === "ERROR" || data.status === "NOT_FOUND" || data.status === "PENDING_ALLOCATION") {\n' +
    '            errorCard.innerText = (data && data.message) ? data.message : "Problem statement has not yet been allocated by Race Control HQ. Please wait for the Chief Steward to finalize grid allocations.";\n' +
    '            errorCard.style.display = "block";\n' +
    '            resultCard.style.display = "none";\n' +
    '            return;\n' +
    '          }\n' +
    '\n' +
    '          document.getElementById("teamIdDisplay").innerText = (data.team_id || team).toUpperCase();\n' +
    '          document.getElementById("psIdBadge").innerText = data.problem_id || "PS-01";\n' +
    '          document.getElementById("psTitle").innerText = data.problem_title || "Assigned Problem";\n' +
    '          document.getElementById("psTagline").innerText = data.tagline || "";\n' +
    '          document.getElementById("psScenario").innerText = data.scenario || data.description || "Refer to Race Control briefing.";\n' +
    '\n' +
    '          var list = document.getElementById("psDeliverables");\n' +
    '          list.innerHTML = "";\n' +
    '          var items = data.deliverables && data.deliverables.length ? data.deliverables : (data.functional_requirements || []);\n' +
    '          if (items.length === 0) items = ["1. Working Prototype / API", "2. Live Technical Demo", "3. Architecture Overview"];\n' +
    '          for (var i = 0; i < items.length; i++) {\n' +
    '            var li = document.createElement("li");\n' +
    '            li.innerText = items[i];\n' +
    '            list.appendChild(li);\n' +
    '          }\n' +
    '\n' +
    '          errorCard.style.display = "none";\n' +
    '          resultCard.style.display = "block";\n' +
    '        })\n' +
    '        .withFailureHandler(function(err) {\n' +
    '          btn.innerText = "Reveal Problem Statement";\n' +
    '          btn.disabled = false;\n' +
    '          errorCard.innerText = "Lookup error: " + (err.message || err.toString());\n' +
    '          errorCard.style.display = "block";\n' +
    '          resultCard.style.display = "none";\n' +
    '        })\n' +
    '        .lookupTeamProblem(team);\n' +
    '    }\n' +
    '\n' +
    '    window.onload = function() {\n' +
    '      var initial = document.getElementById("teamInput").value.trim();\n' +
    '      if (initial) fetchTeamProblem();\n' +
    '    };\n' +
    '  </script>\n' +
    '</body>\n' +
    '</html>';

  return HtmlService.createHtmlOutput(html)
    .setTitle("CLOUDNEX 2K26 — Problem Statement Portal")
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}
