---
id: project-02
label: Project 02
title: Control module for the Electric Pump Unit in a Fail-Safe Satellite Thermal Control System
role: Senior Electronics Engineer
industry: Space Grade
project_stage: Design Validation Testing
key_scope: Space-grade electronics design, hard testing, system validation, cross-functional teamwork
key_technologies: MCU, sensors, radiation-hardened components, power supply, motor control, analogue front-end, impedance control, IEEE 1355
cover_photo_1: assets/photos/project-02-overview_1.jpg
cover_photo_2: assets/photos/project-02-overview_2.jpg
cover_photo_3: assets/photos/project-02-overview_3.jpg
detail_photo_1: assets/photos/project-02-detail_1.jpg
detail_photo_2: assets/photos/project-02-detail_2.jpg
detail_photo_3: assets/photos/project-02-detail_3.jpg
testing_photo: assets/photos/project-02-testing.jpg
---

## Product
Designed and validated the electronic control module for the Electric Pump Unit within a fail-safe thermal control system for medium- and heavy-class satellites.

The unit was designed to:

- control pump motor operating modes
- acquire and process data from multiple sensors
- support prediction of potential thermal control system failures, including expected timing and failure type, using an integrated neural-network-based function

The design target was a 15+ year operational life.

As the Senior Electronics Engineer on the project, I owned the end-to-end electronics design of the unit.

I worked closely with a multidisciplinary team, including:

- a neural network specialist
- a firmware engineer
- a mechatronics engineer
- a test engineer
- a modelling engineer
- a reliability engineer

## Specific technical contribution
### Full hardware development cycle
My scope covered the full hardware development cycle, including:

- reviewing customer requirements and defining key constraints for verification, manufacture, and long-term operation
- developing the unit interconnects and electrical interfaces to external modules
- defining the hardware architecture through block diagrams and functional schematics
- selecting components, performing calculations and simulations, developing circuitry, completing PCB layout, and preparing prototype and production documentation, including BOMs, test procedures, design notes, and manufacturing data
- selecting manufacturing technologies and materials for assemblies and subassemblies
- bringing up, debugging, and testing the electronic hardware
- supporting environmental, mechanical, EMC, and EMI test campaigns and prototype delivery to the customer
- overseeing prototype assembly and integration
- supporting the customer during life testing and operational use

### Core hardware sections and cross-functional work
I designed the three core hardware sections of the unit:

- protection and filtering
- secondary power supply
- control and monitoring

I remained hands-on throughout the project and was directly involved in technical decision-making, design reviews, test result assessment, and verification activities across firmware, higher-level software, mechanical design, modelling, analysis, and test teams.

## Engineering decisions
The main hardware design decisions were driven by the customer requirements, particularly the need for long service life in harsh space conditions. This set a very high bar for reliability.

To meet that requirement, the component selection strategy and circuit design approach differed significantly from standard commercial electronics development.

Key decisions included:

- selecting only radiation-tolerant components appropriate for the mission environment
- applying strict component derating across the design
- accounting for orbit-related risks and incorporating dedicated circuit-level protection strategies
- designing for stable operation under long-duration service conditions

Working closely with the modelling engineer and mechanical engineer, I also addressed two major product-level reliability challenges:

- thermal stability across operating temperatures from -60°C to +80°C
- mechanical robustness under three-axis vibration

An optimised hardware layout was developed to support these requirements. At PCBA level, I applied DFM, DFT, and DFA principles, along with targeted material and implementation choices, to improve manufacturability, testability, assembly quality, and long-term reliability.

The customer also imposed tight size and mass constraints. To balance packaging, reliability, and electrical performance, I took a non-standard approach to the secondary power supply transformer design: I used planar transformer cores with a conventional wire-wound approach.

## Testing and validation
I contributed to defining, developing, and executing the verification strategy for the electronic assemblies and structural elements, including climatic and mechanical testing on specialised equipment for this product class, with space-representative environmental simulation.

Depending on the subsystem and verification objective, testing included:

- current consumption measurements in idle, nominal, and maximum operating modes, including stress testing for design margin
- full characterisation of the power stages, including loop stability checks during bring-up and debugging
- electrical power measurements
- signal integrity checks
- sensitivity and noise measurements of the analogue measurement paths
- thermal measurements of the electronic assemblies under varying load conditions
- verification of interface control signal quality and stability
- EMC and EMI pre-compliance testing against customer and standards requirements using approved test equipment

This work supported both design verification and confidence in long-term operation under mission-relevant conditions.

## Outcomes
The project delivered a successfully designed and tested control module for the Electric Pump Unit within a fail-safe satellite thermal control system for medium- and heavy-class satellites.

The hardware met the required functional objectives, reliability targets, and customer requirements.

By the time I finished my work on the project, a low-volume pilot build had been delivered to the customer for accelerated life testing, including simulation of several years of continuous operation under elevated load.

This project highlights:

- strong end-to-end hardware ownership
- close multidisciplinary engineering collaboration
- reliability-driven design for mission-critical space electronics