import { DEFAULT_ROLES } from './utils.js';

const roles = [];
function role(id, group, years, summary, duties, name, required, preferred) {
  const existing = DEFAULT_ROLES[id];
  const skills =
    existing?.skills ??
    [required, preferred].flatMap((list, i) =>
      list.split('|').map((name) => ({ name, importance: i ? 'Recommended' : 'Critical' })),
    );
  name = existing?.name ?? name;
  const experience = years
    ? years + '+ years of experience'
    : 'Entry level. Coursework, internships and personal projects count.';
  const lines = [
    name,
    summary,
    'Responsibilities\n' + duties.map((d) => '- ' + d).join('\n'),
    'Experience\n' + experience,
  ];
  for (const [priority, label] of [
    ['Critical', 'Required skills'],
    ['Recommended', 'Preferred skills'],
    ['Nice-to-Have', 'Nice to have'],
  ]) {
    const names = skills.filter((s) => s.importance === priority).map((s) => s.name);
    if (names.length) lines.push(label + '\n' + names.join(', '));
  }
  roles.push({
    id,
    group,
    name,
    skills,
    summary,
    duties,
    experience,
    years,
    description: lines.join('\n\n'),
  });
}

const web = 'Software engineering';
role(
  'fullstack',
  web,
  2,
  'Build customer-facing web applications from the browser through to the database.',
  [
    'Implement responsive React screens backed by Node.js APIs.',
    'Design database schemas and improve slow queries.',
    'Write integration tests and deploy changes through a review process.',
  ],
);
role('frontend', web, 2, 'Own the interface for a web product used across desktop and mobile.', [
  'Translate design files into accessible React components.',
  'Manage client state and handle API loading and error states.',
  'Measure rendering performance and fix browser compatibility issues.',
]);
role(
  'backend',
  web,
  2,
  'Develop reliable cloud services that handle business transactions and background processing.',
  [
    'Design documented APIs with validation and access controls.',
    'Tune relational queries and implement caching for busy endpoints.',
    'Deploy containerized services and investigate production incidents.',
  ],
);
role(
  'graduate',
  web,
  0,
  'Join an engineering team as a junior developer and deliver small features with a mentor.',
  [
    'Implement application features from written requirements.',
    'Reproduce bugs and write tests that prevent regressions.',
    'Submit changes through Git and respond to code review feedback.',
  ],
  'Graduate Software Engineer',
  'Data structures|Algorithms|Git|SQL',
  'Unit testing|REST APIs|Linux',
);
role(
  'java',
  web,
  2,
  'Build transaction services for a Java application platform.',
  [
    'Implement Spring Boot endpoints with validation and exception handling.',
    'Model relational data and manage transactions with JPA.',
    'Write automated tests and debug service failures.',
  ],
  'Java Backend Developer',
  'Java|Spring Boot|REST APIs|SQL|Git',
  'Hibernate|JUnit|Kafka|Docker',
);
role(
  'python',
  web,
  1,
  'Develop Python services that connect internal systems and automate data processing.',
  [
    'Build web APIs with Django or FastAPI.',
    'Implement database migrations and background jobs.',
    'Test service integrations and troubleshoot failures using logs.',
  ],
  'Python Developer',
  'Python|Django or FastAPI|SQL|REST APIs|Git',
  'pytest|Celery|Redis|Docker',
);
role(
  'mern',
  web,
  1,
  'Deliver full web features using the MERN stack.',
  [
    'Build reusable React views and connect them to Express routes.',
    'Design MongoDB collections and indexes for common queries.',
    'Implement authentication and test API error handling.',
  ],
  'MERN Stack Developer',
  'MongoDB|Express|React|Node.js|JavaScript',
  'TypeScript|Redux|Jest|Docker',
);
role(
  'dotnet',
  web,
  2,
  'Maintain business applications and integrations on the .NET platform.',
  [
    'Develop ASP.NET Core APIs and background services.',
    'Map data with Entity Framework Core and optimize SQL queries.',
    'Write unit tests and support versioned deployments.',
  ],
  '.NET Developer',
  'C#|ASP.NET Core|SQL|REST APIs',
  'Entity Framework Core|Azure|xUnit|Docker',
);
role(
  'qa',
  web,
  1,
  'Improve release quality by automating browser and API checks.',
  [
    'Turn acceptance criteria into repeatable test scenarios.',
    'Maintain automated browser tests and API checks in CI.',
    'Investigate failures and document reproducible defects.',
  ],
  'QA Automation Engineer',
  'Test automation|Selenium or Playwright|API testing|Git',
  'Postman|SQL|Jenkins|Cypress',
);
role(
  'android',
  web,
  1,
  'Develop Android features for phones and tablets.',
  [
    'Implement accessible screens in Kotlin using Jetpack Compose.',
    'Integrate network APIs and local storage for offline use.',
    'Diagnose crashes and verify releases on multiple Android versions.',
  ],
  'Android Developer',
  'Kotlin|Android SDK|Jetpack Compose|REST APIs',
  'Room|Coroutines|Firebase|JUnit',
);
role(
  'flutter',
  web,
  1,
  'Deliver a shared mobile application for iOS and Android.',
  [
    'Create responsive Flutter widgets and manage application state.',
    'Integrate APIs and persist user data locally.',
    'Profile slow screens and write widget tests before release.',
  ],
  'Flutter Developer',
  'Flutter|Dart|REST APIs|Git',
  'Firebase|Riverpod|Bloc|SQLite',
);

const data = 'Data and AI';
role('aiml', data, 2, 'Develop and operate machine learning models for user-facing products.', [
  'Prepare training datasets and check for leakage.',
  'Train models and evaluate them against a reproducible baseline.',
  'Serve predictions through APIs and monitor quality over time.',
]);
role(
  'analyst',
  data,
  0,
  'Help product teams understand customer behavior with reliable reports.',
  [
    'Clean and join data from multiple sources using SQL.',
    'Build dashboards that track agreed business metrics.',
    'Explain trends and recommend actions to stakeholders.',
  ],
  'Data Analyst',
  'SQL|Excel|Power BI or Tableau|Data visualization',
  'Python|Pandas|Statistics',
);
role(
  'scientist',
  data,
  2,
  'Use statistical analysis and predictive models to inform product decisions.',
  [
    'Design controlled experiments and interpret uncertainty.',
    'Build predictive models and validate performance on unseen data.',
    'Communicate findings and limitations to business stakeholders.',
  ],
  'Data Scientist',
  'Python|SQL|Statistics|Machine Learning|Pandas',
  'Scikit-learn|A/B testing|Spark',
);
role(
  'data-engineer',
  data,
  2,
  'Build a dependable analytics platform for reporting and machine learning.',
  [
    'Ingest source data through scheduled ETL pipelines.',
    'Design warehouse tables and optimize transformation queries.',
    'Monitor freshness and recover failed jobs without duplicating records.',
  ],
  'Data Engineer',
  'Python|SQL|ETL|Data modeling|Spark',
  'Airflow|dbt|Snowflake|Kafka',
);
role(
  'genai',
  data,
  1,
  'Build language model applications grounded in internal documents.',
  [
    'Implement document retrieval and answer generation with citations.',
    'Evaluate factual accuracy and test responses to adversarial instructions.',
    'Track inference latency and cost per request.',
  ],
  'Generative AI Engineer',
  'Python|LLMs|RAG|Embeddings|REST APIs',
  'LangChain|Vector databases|FastAPI|Docker',
);

const infra = 'Cloud and security';
role('devops', infra, 2, 'Keep production services available and make releases repeatable.', [
  'Provision environments using infrastructure as code.',
  'Automate deployments and rollback procedures for containers.',
  'Monitor service health and lead incident reviews.',
]);
role(
  'cloud',
  infra,
  2,
  'Operate secure AWS environments for application teams.',
  [
    'Configure virtual networks and least-privilege access.',
    'Automate resource provisioning and backup recovery.',
    'Investigate service alerts and identify unnecessary cloud spending.',
  ],
  'AWS Cloud Engineer',
  'AWS|Linux|Networking|IAM|Terraform',
  'CloudWatch|Docker|Python|Kubernetes',
);
role(
  'security',
  infra,
  1,
  'Support a security operations team monitoring endpoints and network activity.',
  [
    'Triage security alerts and correlate logs across systems.',
    'Document incident timelines and escalate confirmed issues.',
    'Review access controls and track remediation with system owners.',
  ],
  'Cybersecurity Analyst',
  'SIEM|Networking|Incident response|Linux',
  'Splunk|Python|Windows|Cloud security',
);

const hardware = 'Electronics and hardware';
role(
  'embedded',
  hardware,
  0,
  'Develop firmware for microcontroller-based products and validate it on hardware.',
  [
    'Write peripheral drivers and handle interrupts in C.',
    'Interface sensors over I2C and SPI and verify timing.',
    'Debug firmware on target boards and document test results.',
  ],
  'Embedded Systems Engineer',
  'C|Microcontrollers|I2C|SPI|UART',
  'STM32|FreeRTOS|C++|Oscilloscope',
);
role(
  'vlsi',
  hardware,
  0,
  'Design and verify digital hardware blocks for FPGA or ASIC projects.',
  [
    'Translate design specifications into synthesizable RTL.',
    'Create testbenches and investigate simulation waveforms.',
    'Review synthesis reports and correct timing issues.',
  ],
  'VLSI Design Engineer',
  'Digital electronics|Verilog or SystemVerilog|RTL|Simulation',
  'FPGA|UVM|Vivado|Static timing analysis',
);
role(
  'iot',
  hardware,
  1,
  'Connect sensors and edge devices to a cloud monitoring service.',
  [
    'Integrate sensors with microcontrollers and calibrate readings.',
    'Transmit telemetry over MQTT and recover from network outages.',
    'Validate device power consumption and diagnose field failures.',
  ],
  'IoT Engineer',
  'Microcontrollers|MQTT|C or C++|Networking',
  'ESP32|Python|AWS IoT|Bluetooth',
);

const product = 'Product, design and business';
role(
  'design',
  product,
  1,
  'Design accessible web and mobile experiences from discovery to delivery.',
  [
    'Interview users and map the steps in important tasks.',
    'Create interactive prototypes and run usability tests.',
    'Maintain a design system and work with engineers on implementation.',
  ],
  'UI/UX Designer',
  'Figma|Wireframing|Prototyping|User research',
  'Usability testing|Design systems|Accessibility',
);
role(
  'business',
  product,
  1,
  'Translate operational problems into requirements for internal software.',
  [
    'Interview stakeholders and document current business processes.',
    'Write user stories with measurable acceptance criteria.',
    'Coordinate user acceptance testing and track unresolved issues.',
  ],
  'Business Analyst',
  'Requirements gathering|Process mapping|Excel|Stakeholder management',
  'SQL|Jira|Power BI|Agile',
);
role(
  'pm',
  product,
  3,
  'Own the roadmap and delivery of a customer-facing software product.',
  [
    'Use customer interviews and product metrics to prioritize problems.',
    'Define release scope and coordinate design and engineering work.',
    'Measure adoption after launch and decide what to improve next.',
  ],
  'Product Manager',
  'Product strategy|Roadmapping|Prioritization|Stakeholder management',
  'SQL|Product analytics|A/B testing|Jira',
);

export const catalog = Object.fromEntries(roles.map((r) => [r.id, r]));
