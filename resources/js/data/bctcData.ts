/**
 * BAUST Consultancy and Testing Centre (BCTC): public content and approved rates.
 *
 * Sources (BCTC folder): "BCTC POLICY FINAL_FULL.pdf" (policy effective 01 Sep 2025),
 * "BCTC Test List (CE).pdf", "Test Rate_Dept. of ME.pdf" and "Test Rate_Dept. of EEE.pdf".
 * The policy is marked RESTRICTED, so only its public-facing parts are used here; the
 * internal income-sharing and fund rules (sections 2.6-2.7) and committee names are not.
 * To change a rate, edit the department's `tests` below.
 */

export const BCTC_EMAIL = 'bctc@baust.edu.bd';

export const BCTC_INTRO = [
    'The Bangladesh Army University of Science and Technology (BAUST) is committed to offering high-quality, reliable and innovative technical solutions to industries, government agencies and academic institutions. The BAUST Consultancy and Testing Centre (BCTC) brings together advanced methodologies, laboratory equipment and a multidisciplinary team of faculty experts, so that theory meets practice.',
    'Its services range from prototype testing and materials evaluation to cybersecurity audits, industrial process optimisation and design consulting, tailored to both industrial and academic clients. BCTC also fosters research and development, industry-academia partnerships, and supports startups and innovators with validation tools and technical mentorship.',
];

export const BCTC_VISION =
    'To become a nationally and regionally recognised centre of excellence, known for its rigour, reliability and impact in delivering innovative, multidisciplinary consultancy and testing services: creative, cost-effective and sustainable solutions that align with national development priorities, meet international standards, and promote safer infrastructure, cleaner production and informed policy-making.';

export const BCTC_MISSION = [
    'Deliver high-quality, state-of-the-art consultancy and testing solutions that merge technical excellence with practical applicability.',
    'Maintain robust quality-assurance protocols and accredited testing methods for accurate, reliable and transparent results.',
    'Use advanced laboratories, digital platforms and skilled professionals for materials testing, environmental analysis, calibration, non-destructive testing and data analytics.',
    'Promote innovation and applied research through method development, prototyping and problem solving that links academic expertise with industry needs.',
    'Build strong connections between industry, academia and the community through training, workshops, internships and collaborative projects.',
    'Follow ethical and sustainable practice, with environmental responsibility, efficient use of resources and inclusive access to services.',
    'Support the continuous skill development of professionals and students to strengthen national technical capability.',
];

export const BCTC_SCOPE =
    'With no comparable facility in the northern region (Rangpur-Dinajpur-Bogra), BAUST is positioned to be a regional hub for consultancy, testing and measurement services: product and system characterisation and performance measurement, pre-compliance and verification, and test engineering.';

export const BCTC_OBJECTIVES = [
    'Make the best use of the University’s laboratory equipment.',
    'Apply expert knowledge to local and national problems in the design and development of products, processes and services, including embedded technology, wireless communications, imaging, clean energy and green technologies, computational intelligence and analytics, and business and market research.',
    'Build close links with other universities, institutions and industries and help them solve problems with innovative products, services and processes.',
    'Broaden the professional capabilities of teachers and staff through practical problem solving.',
    'Provide expert services to the Government and other organisations.',
    'Enable teachers to take part in the academic programmes of other universities and institutions.',
    'Offer BAUST laboratory facilities to other universities and institutions for their students’ practical classes.',
    'Stimulate research in the University.',
    'Conduct training programmes and short courses.',
];

/** Service steps for clients, from the policy's Functional Procedure (2.4). */
export const BCTC_PROCESS = [
    { title: 'Apply in writing', text: 'Send a written request describing the test or problem to the Director, BCTC. All work is taken on written request.' },
    { title: 'Assessment & assignment', text: 'The Director forwards it to the concerned department, which accepts the work subject to the availability of expert faculty and facilities and assigns a Testing/Consultancy In-charge.' },
    { title: 'Advance payment', text: 'Pay the fee from the approved rate schedule, preferably in advance and at least 50% before work starts.' },
    { title: 'Testing / consultancy', text: 'The assigned team carries out the work and keeps records of the time, materials and machines used.' },
    { title: 'Full payment & report', text: 'Pay the balance (100% before delivery); the checked and approved report is then handed over against a receipt.' },
];

export const BCTC_TERMS = [
    'If work is cancelled, a refund may be given after deducting the cost of materials and personnel time already spent.',
    'The initial deposit may be forfeited if the remaining fee is not paid on time as agreed. For consultancy, the time may be extended on request, up to the contracted period.',
    'Individual customers are not exempt from BCTC fees. Requests from military installations or government organisations for a fee exemption or reduction are decided by the Chairman, BCTC.',
    'Rates are set by the departments according to the nature of the work and are updated from time to time.',
];

/** Organisation, top to bottom (policy 2.1-2.2, Fig. 1). `perDepartment` levels exist in each department. */
export const BCTC_ORGANISATION = [
    { role: 'Chairman, BCTC', who: 'Vice-Chancellor, BAUST', duty: 'Overall supervision and strategic direction.' },
    { role: 'Director, BCTC', who: 'Senior Dean / Senior Head, nominated by the VC (2-year term)', duty: 'Runs day-to-day operations, assigns incoming work to departments and reports to the VC every six months.' },
    { role: 'Member, BCTC', who: 'Head of the concerned department', duty: 'Oversees the department’s BCTC work and approves its reports.', perDepartment: true },
    { role: 'Coordinator, BCTC', who: 'Faculty member (Assistant Professor and above), nominated by the HoD', duty: 'Links the department and BCTC, assigns faculty and staff, and checks and delivers reports.', perDepartment: true },
    { role: 'Testing / Consultancy In-charge', who: 'Faculty member with the relevant specialisation, nominated by the HoD', duty: 'Carries out the work and engages with the client.', perDepartment: true },
];

export interface BctcTest {
    lab: string;
    test: string;
    description: string;
    /** Taka per sample, as printed in the approved rate list. */
    rate: string;
}

export interface BctcDepartment {
    slug: 'ce' | 'me' | 'eee';
    short: string;
    name: string;
    summary: string;
    tests: BctcTest[];
}

const ce = (lab: string, test: string, rows: [string, string][]): BctcTest[] => rows.map(([description, rate]) => ({ lab, test, description, rate }));

export const BCTC_DEPARTMENTS: BctcDepartment[] = [
    {
        slug: 'ce',
        short: 'CE',
        name: 'Department of Civil Engineering',
        summary: 'Aggregate, brick, concrete, cement, bitumen, rebar, soil and water-quality testing.',
        tests: [
            ...ce('Engineering Materials Laboratory', 'Aggregate Test', [
                ['Sieve Analysis/Gradation/FM (CA) (Ballast)', '8,000'],
                ['Sieve Analysis of (FA)/FM', '3,800'],
                ['Aggregate Impact Value (AIV)', '5,700'],
                ['Ten Percent Fines Value (TFV)', '11,500'],
                ['Angularity Number Including Specific Gravity', '9,600'],
                ['Elongation Index', '8,700'],
                ['Flakiness Index', '8,000'],
                ['L.A. Abrasion of Coarse Aggregate', '7,700'],
                ['Unit Weight of FA', '5,000'],
                ['Unit Weight of CA', '4,500'],
                ['Absorption and Specific Gravity Test', '6,800'],
                ['Moisture Content Test', '2,900'],
                ['CBR of Base and Sub-Base Materials', '59,800'],
                ['Standard Proctor Test of Aggregate', '24,100'],
            ]),
            ...ce('Engineering Materials Laboratory', 'Brick Test', [
                ['Crushing Strength (ASTM/BS Standard)', '4,800 / 7,900'],
                ['Size and Shape', '3,100'],
                ['Efflorescence', '4,800'],
            ]),
            ...ce('Engineering Materials Laboratory', 'Cement Concrete Test', [
                ['Concrete Cylinder (100 mm x 200 mm)', '2,200'],
                ['Concrete Cylinder (150 mm x 300 mm)', '3,900'],
                ['Cubes (<200 mm)', '3,400'],
                ['Concrete Mix Design without Admixture', '66,000'],
            ]),
            ...ce('Engineering Materials Laboratory', 'Cement Test (ASTM/AASHTO Standard)', [
                ['Compressive Strength Test (3, 7 and 28 days)', '10,200'],
                ['Setting Time', '4,300'],
                ['Normal Consistency', '2,900'],
                ['Specific Gravity and Density', '5,200'],
            ]),
            ...ce('Transportation Engineering Laboratory', 'Bitumen Test', [
                ['Penetration', '5,200'],
                ['Flash and Fire Point', '5,200'],
                ['Ductility', '5,000'],
                ['Softening Point', '5,000'],
            ]),
            ...ce('Solid Mechanics Laboratory (ME)', 'Rebar Test (Rod)', [
                ['Tension Test including Unit Weight and Elongation (up to 25 mm)', '2,500'],
                ['Tension Test including Weight and Elongation (above 25 mm to 32 mm)', '3,700'],
            ]),
            ...ce('Geotechnical Engineering Laboratory', 'Soil Test', [
                ['Specific Gravity', '2,300'],
                ['Unit Weight (Wet and Dry)', '2,200'],
                ['Moisture Content Test', '1,100'],
                ['Liquid Limit and Plastic Limit', '5,000'],
                ['Grain Size Analysis by Wash Sieving Finer than #200 Sieve', '3,800'],
                ['Hydrometer and Wash Sieving', '7,000'],
                ['Maximum and Minimum Density of Cohesionless Soil', '9,000'],
                ['Standard Proctor Compaction Test', '15,000'],
                ['Modified Proctor Compaction Test', '20,000'],
                ['Permeability of Cohesive Soil by 1-Dimensional Consolidation', '24,000'],
                ['Unconfined Compression Test (Including Sp. Gr.)', '10,000'],
                ['Laboratory California Bearing Ratio', '30,000'],
            ]),
            ...ce('Environmental Engineering Laboratory', 'Water Quality Test', [
                ['pH (Chemical 200/-)', '500'],
                ['Color (True and Apparent)', '500'],
                ['Total Hardness', '1,200'],
                ['Ammonia Nitrogen', '1,100'],
                ['Nitrate-Nitrogen (NO3 – N)', '1,200'],
                ['Total Dissolved Solids (TDS)', '900'],
                ['Electrical Conductivity', '900'],
                ['Sulphate', '800'],
                ['BOD', '2,000'],
                ['DO', '600'],
                ['Total Hardness', '1,000'],
                ['Nitrite-Nitrogen (NO2 – N)', '800'],
                ['Faecal Coliform (FC)/Total Coliform (TC) (each)', '2,000'],
                ['Carbon dioxide (CO2)', '500'],
                ['P-Alkalinity/T-Alkalinity', '800'],
                ['Chlorine Content – Free Cl2', '800'],
                ['Total Suspended Solids (TSS)', '900'],
                ['Total Solids (TS)', '1,600'],
                ['COD', '2,000'],
                ['Resistivity', '500'],
                ['Salinity', '500'],
            ]),
        ],
    },
    {
        slug: 'me',
        short: 'ME',
        name: 'Department of Mechanical Engineering',
        summary: 'Material and metallurgical tests, fuel, oil and gas analysis, thermal conductivity, pumps, flow meters and valves.',
        tests: [
            ...ce('Strength of Materials & Mechanics of Machinery Lab', 'Material Tests (MS rod, flat bar, MS plate/sheet, drawing roller, steel, high-carbon steel wire, rubber, ferrous and non-ferrous alloys, concrete cube or cylinder, root bend, face bend)', [
                ['Tensile Strength, Compressive Strength, Ultimate Strength, Impact Strength (each test)', '3,500'],
                ['Mechanical Properties of Plastic Materials, Hardness, Elongation, Springs (coil, flat, leaf etc.) (each test)', '3,500'],
            ]),
            ...ce('Strength of Materials & Mechanics of Machinery Lab', 'Metallurgical Tests (pig iron, cast iron, brass, white and Babbitt metals, ferrous and non-ferrous alloys)', [
                ['Chemical Composition (each element)', '2,500'],
                ['Microstructure Test', '6,000'],
            ]),
            ...ce('Thermodynamics and Heat Transfer Lab', 'Fuels and Oil Tests (coal, crude oil, lubricating oil, grease, furnace oil, castor oil, stand oil, coal ash, carbon black etc.)', [
                ['Specific Gravity, Flash Point, Boiling Point, Melting Point, Pour Point (each test)', '4,500'],
                ['Density Test at Room Temperature', '3,500'],
                ['Density Test at Specific Temperature', '4,500'],
                ['Viscosity Test (0°C – 50°C)', '5,000'],
                ['Viscosity Test (50°C – 100°C)', '6,000'],
                ['Viscosity Test (above 100°C)', '7,000'],
                ['Calorific Value: Insoluble Percentage (w/w)', '3,500'],
                ['Calorific Value: Water Percentage (v/v)', '3,000'],
                ['Carbon Residue Test', '3,500'],
            ]),
            ...ce('Thermodynamics and Heat Transfer Lab', 'Gas Tests', [
                ['Exhaust Gas Analysis (Orsat)', '6,500'],
                ['Exhaust Gas Analysis (Chromatograph)', '15,000'],
            ]),
            ...ce('Thermodynamics and Heat Transfer Lab', 'Solid (Metal) Tests', [['Thermal Conductivity Test', '6,000']]),
            ...ce('Fluid Mechanics and Machineries Lab', 'Pumps and Flow-meter Test', [
                ['Water Flow Meter (≤ 38 mm)', '5,000'],
                ['Water Flow Meter (50 – 75 mm)', '5,000'],
                ['Water Flow Meter (≥ 100 mm)', '5,000'],
                ['Centrifugal Pump (discharge measurement)', '5,000'],
                ['Centrifugal Pump (discharge, head, output power, input power, efficiency measurement)', '20,000'],
                ['Hand Pump No-6 (dimensions and weight test of various parts)', '3,000'],
                ['Switch Valve / Gate Valve', '5,500'],
            ]),
        ],
    },
    {
        slug: 'eee',
        short: 'EEE',
        name: 'Department of Electrical and Electronic Engineering',
        summary: 'Antenna radiation pattern and SAR measurement, insulation and earth-resistance testing.',
        tests: [
            ...ce('Communication System Laboratory', 'Antenna Performance Test', [['Antenna Radiation Pattern & SAR Measurement', '2,000']]),
            ...ce('Measurement and Instrumentation Laboratory', 'Resistance Test', [
                ['Insulation Resistance Testing – LV (up to 1 kV)', '1,000'],
                ['Insulation Resistance Testing – MV/HV (3.3 kV+)', '2,000'],
                ['Earth Resistance Testing – single rod or earth electrode', '1,100'],
                ['Earth Resistance Testing – per pit (3 or more)', '1,000'],
            ]),
        ],
    },
];
