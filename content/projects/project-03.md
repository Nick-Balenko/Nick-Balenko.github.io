---
id: project-03
label: Project 03
title: 3D Laser Scanner
role: Senior / Lead Electronics Engineer
industry: Industrial
project_stage: Production Validation Testing
key_scope: Embedded Electronics, Mixed-Signal Hardware, Power Electronics, Motion Control, Instrumentation, cross-functional technical leadership
key_technologies: MCU, CPU, Wi-Fi, BT, navigation, MIPI CSI, FPGA, sensors, DC/DC power supply, motor control, analogue front-end, impedance control
cover_photo_1: assets/photos/project-03-overview_1.jpg
cover_photo_2: assets/photos/project-03-overview_2.jpg
cover_photo_3: assets/photos/project-03-overview_3.jpg
detail_photo_1: assets/photos/project-03-detail_1.jpg
detail_photo_2: assets/photos/project-03-detail_2.jpg
detail_photo_3: assets/photos/project-03-detail_3.jpg
testing_photo: assets/photos/project-03-testing.jpg
---

## Product
The product is a 3D scanner designed to generate highly detailed digital models of environments and objects.

On this project, I worked as both a Senior Electronics Engineer and a Lead Electronics Engineer.

As a Senior Electronics Engineer, I successfully designed three key electronic assemblies of the scanner.

As Lead Electronics Engineer, I managed the full product development lifecycle — from defining the technical specification, developing the product architecture, and assigning tasks to the electronics engineering team, through design review and implementation support, to organising electronics and system-level testing, validation, and cross-functional coordination.

## Specific technical contribution
### Senior Electronics Engineer
As Senior Electronics Engineer, I personally designed:

- the digital signal processing board
- the secondary power supply module
- the motor drive control module

This work included:

- defining and developing the operating logic of each assembly
- aligning power, control, and data interfaces with the scanner’s other subsystems
- close collaboration with the full engineering team, including firmware, application software, mechanical engineering, and the manufacturing team
- developing block and functional diagrams in line with the target technical specifications
- calculations and simulations
- selecting the component base
- circuit design and PCB layout
- preparing for prototype manufacturing
- testing, tuning, and verifying the electronic assemblies against the required technical specifications, including thermal behaviour testing
- preparing documentation, including BOM, test procedures, design notes, and manufacturing files

### Lead Electronics Engineer
As Lead Electronics Engineer, I personally developed the overall product architecture, including:

- the system-block diagram
- the functional diagram
- the interconnect scheme

I also:

- assigned, distributed, reviewed, and controlled tasks for the electronics engineering team
- led discussions and approval of the product concept, product design, and key technical decisions with mechanical, optical, and software engineers
- coordinated with the manufacturing department to achieve minimum size and weight, target product cost, and practical assembly flow
- contributed to defining assembly operations, selecting technologies and materials for manufacturing product parts and assemblies
- identified and participated in negotiations with suppliers and subcontractors

My team, including myself, also provided direct hands-on support during software debugging and bring-up while commissioning prototype electronic assemblies and the product.

## Engineering decisions
Key decisions on this project were driven by the defined product requirements, including product safety and reliability constraints.

The electronics design decisions I made were a deliberate engineering balance between:

- cost
- functionality
- optimal component arrangement for assembly and serviceability
- product design
- reliability

One of the major constraints during development was the optical architecture of the product, which drove the overall component arrangement, mechanical constraints, and the conditions for designing the electronic assemblies.

Component selection was based not only on functionality, cost, and reliability, but also on long-term component availability to support future volume production of the product.

Important PCBA design principles that I implemented — and which imposed clear technical constraints — included compliance with:

- DFM
- DFT
- DFA

while also minimising the physical size of the electronic assemblies.

From both a circuit design and PCB layout perspective, the most technically challenging assemblies were:

- the digital processing unit
- the secondary power supply module

To minimise trace lengths for high-speed interfaces, I made the engineering decision to design the digital processing unit as a single mixed-signal electronic assembly.

This assembly combined:

- an analogue front end with multi-stage amplification, filtering, and conditioning of differential input signals to achieve the required signal quality
- a high-speed digital section for processing and transferring data across various interfaces, including Ethernet, MIPI CSI, DDR3, and USB

Due to the limited space inside the product, I designed the secondary power supply module as a combined subsystem integrating:

- DC input power protection
- internal power conversion and distribution for the required voltage and current rails
- device power on/off control
- intelligent monitoring and charging of the integrated battery pack
- interconnection and distribution of internal control interfaces

## Testing and validation
During product development, tests and verification activities were defined, developed, and executed for all electronic assemblies, including environmental and mechanical testing.

To support testing and validation of the electronic assemblies for pilot operation, the required fixtures and test benches were developed under my leadership and with my direct hands-on involvement.

During bring-up, debugging, testing, and validation, either personally or under my technical leadership, the required measurements were carried out depending on the assembly and the target parameters. These included:

- current consumption measurements in idle, nominal, and maximum operating modes, including stress testing for design margin
- a full measurement cycle for the power modules, including loop stability checks during bring-up and debugging
- electrical power measurements
- battery charge-discharge cycle testing
- verification of geopositioning accuracy
- signal level measurements for wireless interfaces, including S-parameters
- signal integrity measurements
- receiver sensitivity and noise measurements
- temperature measurements of the electronic assemblies under different load conditions
- verification of the stability and quality of interface control signals
- EMC and EMI testing against applicable standards requirements, including pre-compliance checks during debugging using available measurement equipment

## Outcomes
As a result of the development work, a 3D scanner was designed with competitive performance and functionality relative to existing products in the same class on the market.

Under my technical leadership, the engineering team’s capability in the design of:

- computing hardware
- navigation systems
- wireless systems

was also strengthened.

By the time I finished working on the project, the product had reached the prototype manufacturing stage.

This project demonstrates:

- strong hands-on hardware design ownership
- lead-level product development leadership
- effective delivery within a highly constrained multidisciplinary engineering environment