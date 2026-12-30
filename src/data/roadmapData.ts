export interface RoadmapMilestone {
  id: string;
  week: string;
  phase: string;
  title: string;
  description: string;
  status: 'Not Started' | 'In Progress' | 'Completed';
  category: string;
  deliverables: string[];
}

export interface RoadmapTrackTopicModule {
  category: string;
  weeks: string;
  description: string;
  keySkills: string[];
}

export interface RoadmapTrackInfo {
  durationWeeks: 6 | 12 | 18;
  title: string;
  subtitle: string;
  badge: string;
  badgeColor: string;
  idealFor: string;
  weeklyCommitment: string;
  targetPackage: string;
  difficulty: 'Intensive Sprint' | 'Balanced Core' | 'Deep-Dive Mastery';
  overview: string;
  topicsSummary: RoadmapTrackTopicModule[];
  expectedDeliverables: string[];
  outcomes: string[];
}

// ---------------------------------------------------------------------------
// 6-WEEK SPRINT ROADMAP (Placement Crash Course / Fast-Track)
// ---------------------------------------------------------------------------
export const ROADMAP_6_WEEKS: RoadmapMilestone[] = [
  {
    id: 'MILE-6W-01',
    week: 'Week 1',
    phase: 'Phase 1: High-Yield Problem Solving',
    title: 'High-Frequency DSA Patterns & Two-Pointer Logic',
    description: 'Master top 5 patterns asked in fast-track screening rounds: two-pointers, sliding window, frequency hash maps, and prefix sums.',
    status: 'Not Started',
    category: 'DSA',
    deliverables: ['Solve 20 high-frequency LeetCode Easy & Medium problems', 'Implement 2-pointer & sliding window cheat sheet']
  },
  {
    id: 'MILE-6W-02',
    week: 'Week 2',
    phase: 'Phase 1: High-Yield Problem Solving',
    title: 'Essential Trees, Heaps & Recursion Essentials',
    description: 'Binary trees, DFS/BFS traversals, lowest common ancestor, and top-K heap patterns under interview timer conditions.',
    status: 'Not Started',
    category: 'DSA',
    deliverables: ['Solve 12 essential tree & heap problems', 'Build recursion memoization template']
  },
  {
    id: 'MILE-6W-03',
    week: 'Week 3',
    phase: 'Phase 2: Core Engineering & Systems',
    title: 'Relational SQL, Indexing & Database Queries',
    description: 'High-impact SQL queries, multi-table JOINs, GROUP BY aggregations, B-Tree indexes, and ACID transaction basics.',
    status: 'Not Started',
    category: 'Database',
    deliverables: ['Write 15 complex business analytical queries', 'Explain transaction isolation levels & query explain plans']
  },
  {
    id: 'MILE-6W-04',
    week: 'Week 4',
    phase: 'Phase 2: Core Engineering & Systems',
    title: 'Production REST API & Backend Architecture',
    description: 'Node.js/Express or Python FastAPI CRUD services, JWT token authentication, input validation, and clean error handling.',
    status: 'Not Started',
    category: 'Web Systems',
    deliverables: ['Build and test complete authenticated REST microservice', 'Write Postman automated test collection']
  },
  {
    id: 'MILE-6W-05',
    week: 'Week 5',
    phase: 'Phase 3: Scalability & Delivery',
    title: 'Practical System Design & Docker Containerization',
    description: 'Core system design concepts: caching (Redis), load balancers, CDN, horizontal scaling, and packaging services into Docker.',
    status: 'Not Started',
    category: 'System Design & DevOps',
    deliverables: ['Draft system design blueprint for high-throughput service', 'Containerize full-stack application with Dockerfile']
  },
  {
    id: 'MILE-6W-06',
    week: 'Week 6',
    phase: 'Phase 3: Scalability & Delivery',
    title: 'Mock Placement Drive & STAR Behavioral Mastery',
    description: 'Simulated 45-minute live coding screens, behavioral interview STAR story bank, and final ATS resume polishing.',
    status: 'Not Started',
    category: 'Interview & HR',
    deliverables: ['Complete 3 timed mock interview sessions', 'Prepare 6 STAR scenario cards for behavioral evaluation']
  }
];

// ---------------------------------------------------------------------------
// 12-WEEK COMPREHENSIVE ROADMAP (Standard Industry Curriculum)
// ---------------------------------------------------------------------------
export const ROADMAP_12_WEEKS: RoadmapMilestone[] = [
  {
    id: 'MILE-01',
    week: 'Week 1',
    phase: 'Phase 1: DSA Foundations',
    title: 'Time/Space Complexity & Array Mastery',
    description: 'Big-O notation analysis, two-pointer techniques, sliding window patterns, and in-place array transformations.',
    status: 'Not Started',
    category: 'DSA',
    deliverables: ['Solve 15 LeetCode Medium array problems', 'Implement custom dynamic array in Python']
  },
  {
    id: 'MILE-02',
    week: 'Week 2',
    phase: 'Phase 1: DSA Foundations',
    title: 'Trees, Heaps & Graph Traversals',
    description: 'Binary Search Trees, Lowest Common Ancestor, Min/Max Heaps, BFS/DFS traversal patterns, and Topological Sort.',
    status: 'Not Started',
    category: 'DSA',
    deliverables: ['Implement Dijkstra shortest path algorithm', 'Solve 10 tree traversal challenges']
  },
  {
    id: 'MILE-03',
    week: 'Week 3',
    phase: 'Phase 2: Systems & Clean Code',
    title: 'SOLID Principles & Object-Oriented Design',
    description: 'Single Responsibility, Open/Closed, Liskov Substitution, Interface Segregation, and Dependency Inversion in practice.',
    status: 'Not Started',
    category: 'OOP & Testing',
    deliverables: ['Refactor monolithic codebase into modular domain services', 'Write design doc applying Factory & Strategy patterns']
  },
  {
    id: 'MILE-04',
    week: 'Week 4',
    phase: 'Phase 2: Systems & Clean Code',
    title: 'Automated Unit Testing & Mocking Frameworks',
    description: 'Test-Driven Development (TDD), pytest fixtures, mock assertions, test coverage reports, and edge-case validation.',
    status: 'Not Started',
    category: 'OOP & Testing',
    deliverables: ['Attain >85% unit test coverage on core service module', 'Implement automated regression suite']
  },
  {
    id: 'MILE-05',
    week: 'Week 5',
    phase: 'Phase 3: Database Engineering',
    title: 'Relational Schema Normalization & Complex SQL',
    description: 'Third Normal Form (3NF), BCNF, multi-table joins, subqueries, Common Table Expressions (CTEs), and window functions.',
    status: 'Not Started',
    category: 'Database',
    deliverables: ['Design enterprise order-management ER diagram', 'Write 10 complex analytical window queries']
  },
  {
    id: 'MILE-06',
    week: 'Week 6',
    phase: 'Phase 3: Database Engineering',
    title: 'Indexing Optimization & Transaction Isolation',
    description: 'B-Tree vs GIN indexes, EXPLAIN ANALYZE query plans, deadlock resolution, and ACID transaction isolation levels.',
    status: 'Not Started',
    category: 'Database',
    deliverables: ['Optimize slow query from 850ms to 24ms using composite index', 'Document isolation anomaly safeguards']
  },
  {
    id: 'MILE-07',
    week: 'Week 7',
    phase: 'Phase 4: Web Stack & Microservices',
    title: 'RESTful API Architecture & State Management',
    description: 'Strict HTTP verb semantics, pagination schemas, rate-limiting headers, and idempotent endpoint handling.',
    status: 'Not Started',
    category: 'Web Systems',
    deliverables: ['Build versioned REST API with OpenAPI/Swagger specifications', 'Implement JWT token authentication middleware']
  },
  {
    id: 'MILE-08',
    week: 'Week 8',
    phase: 'Phase 4: Web Stack & Microservices',
    title: 'Asynchronous Event Queues & Redis Caching',
    description: 'In-memory caching patterns (Cache-Aside, Write-Through), Redis key eviction policies, and message broker basics.',
    status: 'Not Started',
    category: 'Web Systems',
    deliverables: ['Integrate Redis caching layer reducing DB load by 60%', 'Implement background task worker']
  },
  {
    id: 'MILE-09',
    week: 'Week 9',
    phase: 'Phase 5: Cloud & DevOps',
    title: 'Multi-Stage Dockerfile Containerization',
    description: 'Optimized Docker layer caching, non-root user security execution, alpine base images, and docker-compose orchestration.',
    status: 'Not Started',
    category: 'Cloud & DevOps',
    deliverables: ['Build multi-container application stack with health checks', 'Reduce container image footprint by 70%']
  },
  {
    id: 'MILE-10',
    week: 'Week 10',
    phase: 'Phase 5: Cloud & DevOps',
    title: 'Automated CI/CD Pipelines & Cloud Hosting',
    description: 'GitHub Actions workflow automation, automated linting/testing gates, Docker Hub deployment, and AWS EC2/S3 provisioning.',
    status: 'Not Started',
    category: 'Cloud & DevOps',
    deliverables: ['Deploy full-stack web application to public cloud endpoint', 'Configure branch-protection CI pass rules']
  },
  {
    id: 'MILE-11',
    week: 'Week 11',
    phase: 'Phase 6: Interview Mastery',
    title: 'System Design Interviews (Scale & Trade-Offs)',
    description: 'Horizontal vs Vertical scaling, load balancers (Layer 4 vs 7), CDN caching, CAP Theorem, and database sharding.',
    status: 'Not Started',
    category: 'System Design & HR',
    deliverables: ['Draft architectural blueprint for high-traffic URL Shortener', 'Participate in peer system design defense']
  },
  {
    id: 'MILE-12',
    week: 'Week 12',
    phase: 'Phase 6: Interview Mastery',
    title: 'STAR Method Behavioral Story Banks & Mock Final',
    description: 'Situation, Task, Action, Result structured responses for leadership, conflict resolution, technical debt, and deadline pressure.',
    status: 'Not Started',
    category: 'System Design & HR',
    deliverables: ['Draft 6 polished STAR scenario cards', 'Achieve >=80% on simulated placement interview rubric']
  }
];

// ---------------------------------------------------------------------------
// 18-WEEK MASTERY ROADMAP (Tier-1 Product Firms / Deep Architecture)
// ---------------------------------------------------------------------------
export const ROADMAP_18_WEEKS: RoadmapMilestone[] = [
  {
    id: 'MILE-18W-01',
    week: 'Week 1',
    phase: 'Phase 1: Advanced Algorithms',
    title: 'Bit Manipulation, Math & Complexity Analysis',
    description: 'Bitwise tricks, modular arithmetic, prime factorizations, and amortized complexity proofs.',
    status: 'Not Started',
    category: 'DSA',
    deliverables: ['Solve 15 bitwise & mathematical challenges', 'Implement fast exponentiation & sieve algorithms']
  },
  {
    id: 'MILE-18W-02',
    week: 'Week 2',
    phase: 'Phase 1: Advanced Algorithms',
    title: 'Monotonic Stacks, Queues & LRU Eviction',
    description: 'Next greater element, largest rectangle in histogram, sliding window maximum, and doubly linked LRU Cache design.',
    status: 'Not Started',
    category: 'DSA',
    deliverables: ['Implement thread-safe LRU Cache from scratch', 'Master monotonic queue patterns']
  },
  {
    id: 'MILE-18W-03',
    week: 'Week 3',
    phase: 'Phase 1: Advanced Algorithms',
    title: 'Segment Trees, Binary Indexed Trees & Tries',
    description: 'Range query data structures, lazy propagation, auto-complete Trie implementations, and wildcard matching.',
    status: 'Not Started',
    category: 'DSA',
    deliverables: ['Build Segment Tree with lazy propagation', 'Build high-performance Prefix Search engine']
  },
  {
    id: 'MILE-18W-04',
    week: 'Week 4',
    phase: 'Phase 1: Advanced Algorithms',
    title: 'Graph Theory & Network Flow Algorithms',
    description: 'Dijkstra, Bellman-Ford, Floyd-Warshall, Kruskal, Prim, Topological Sort, and Tarjan’s strongly connected components.',
    status: 'Not Started',
    category: 'DSA',
    deliverables: ['Implement network routing simulator with Dijkstra', 'Solve 12 hard graph algorithmic problems']
  },
  {
    id: 'MILE-18W-05',
    week: 'Week 5',
    phase: 'Phase 1: Advanced Algorithms',
    title: 'Dynamic Programming Mastery (1D, 2D & State Machines)',
    description: 'Knapsack variations, Longest Common Subsequence, matrix chain multiplication, bitmask DP, and digit DP.',
    status: 'Not Started',
    category: 'DSA',
    deliverables: ['Solve 25 classic & advanced DP problems', 'Document state transition recurrence cheat sheet']
  },
  {
    id: 'MILE-18W-06',
    week: 'Week 6',
    phase: 'Phase 2: Enterprise Software Architecture',
    title: 'SOLID Principles, Design Patterns & Domain-Driven Design',
    description: 'Creational, Structural, Behavioral patterns in enterprise frameworks; hexagonal and clean onion architecture.',
    status: 'Not Started',
    category: 'Architecture',
    deliverables: ['Build modular e-commerce service applying Strategy & Observer patterns', 'Write architectural domain boundary spec']
  },
  {
    id: 'MILE-18W-07',
    week: 'Week 7',
    phase: 'Phase 2: Enterprise Software Architecture',
    title: 'Test-Driven Development & End-to-End Test Automation',
    description: 'Unit testing, component mocking, test doubles, contract testing with Pact, and automated headless browser flows.',
    status: 'Not Started',
    category: 'Quality Engineering',
    deliverables: ['Achieve 90%+ branch test coverage on critical payment logic', 'Build automated regression testing pipeline']
  },
  {
    id: 'MILE-18W-08',
    week: 'Week 8',
    phase: 'Phase 3: Database & Distributed Data',
    title: 'Relational Database Internals & MVCC Deep Dive',
    description: 'PostgreSQL Write-Ahead Logging (WAL), transaction isolation anomalies, table partitioning, and composite index tuning.',
    status: 'Not Started',
    category: 'Database',
    deliverables: ['Benchmarking query execution plans with EXPLAIN ANALYZE', 'Partition 10M record table by time range']
  },
  {
    id: 'MILE-18W-09',
    week: 'Week 9',
    phase: 'Phase 3: Database & Distributed Data',
    title: 'Distributed Caching, Redis Cluster & Bloom Filters',
    description: 'Redis Cluster master-replica sharding, cache stampede prevention, write-behind caching, and probabilistic Bloom filters.',
    status: 'Not Started',
    category: 'Database & Caching',
    deliverables: ['Deploy Redis Sentinel cluster simulation', 'Implement Bloom filter to reject invalid username queries']
  },
  {
    id: 'MILE-18W-10',
    week: 'Week 10',
    phase: 'Phase 4: Microservices & Streaming',
    title: 'Event-Driven Architectures with Kafka / Message Brokers',
    description: 'Publish-subscribe messaging, consumer groups, partition rebalancing, idempotency keys, and dead letter queues (DLQ).',
    status: 'Not Started',
    category: 'Microservices',
    deliverables: ['Build asynchronous order-fulfillment event pipeline with Kafka', 'Test consumer failure recovery and retry logic']
  },
  {
    id: 'MILE-18W-11',
    week: 'Week 11',
    phase: 'Phase 4: Microservices & Streaming',
    title: 'High-Performance gRPC & REST Microservices',
    description: 'Protocol Buffers (Protobuf), gRPC bidirectional streaming, HTTP/2 multiplexing, and API gateway rate-limiting policies.',
    status: 'Not Started',
    category: 'Microservices',
    deliverables: ['Implement low-latency microservice with gRPC/Protobuf', 'Benchmark throughput comparison vs traditional REST']
  },
  {
    id: 'MILE-18W-12',
    week: 'Week 12',
    phase: 'Phase 5: Cloud Native & Kubernetes',
    title: 'Docker Security Hardening & Multi-Stage Builds',
    description: 'Distroless container images, rootless execution, vulnerability scanning (Trivy), and multi-architecture builds.',
    status: 'Not Started',
    category: 'DevOps & Containers',
    deliverables: ['Create vulnerability-free production container images', 'Configure local dev environment with Docker Compose']
  },
  {
    id: 'MILE-18W-13',
    week: 'Week 13',
    phase: 'Phase 5: Cloud Native & Kubernetes',
    title: 'Kubernetes Orchestration & Helm Charts',
    description: 'Pods, Deployments, Services, ConfigMaps, Secrets, Ingress controllers, Horizontal Pod Autoscaling (HPA), and Helm.',
    status: 'Not Started',
    category: 'DevOps & Cloud',
    deliverables: ['Package microservice into custom Helm chart', 'Simulate traffic surge and verify auto-scaling']
  },
  {
    id: 'MILE-18W-14',
    week: 'Week 14',
    phase: 'Phase 5: Cloud Native & Kubernetes',
    title: 'Enterprise CI/CD, GitOps & Observability',
    description: 'GitHub Actions / ArgoCD GitOps flows, Prometheus metrics scraping, Grafana alerting dashboards, OpenTelemetry traces.',
    status: 'Not Started',
    category: 'DevOps & Observability',
    deliverables: ['Instrument microservice with OpenTelemetry distributed tracing', 'Deploy complete automated CI/CD pipeline']
  },
  {
    id: 'MILE-18W-15',
    week: 'Week 15',
    phase: 'Phase 6: High-Scale System Design',
    title: 'Distributed System Design: Foundations (50K+ QPS)',
    description: 'CAP Theorem, PACELC, consistent hashing rings, distributed lock managers (Redlock), and unique ID generators (Snowflake).',
    status: 'Not Started',
    category: 'System Design',
    deliverables: ['Design Twitter/X feed generation architecture', 'Implement consistent hashing ring with virtual nodes']
  },
  {
    id: 'MILE-18W-16',
    week: 'Week 16',
    phase: 'Phase 6: High-Scale System Design',
    title: 'Distributed System Design: Massive Scale (1M+ QPS)',
    description: 'Global CDN edge caching, video chunking streaming pipelines, geo-distributed databases, and distributed consensus (Raft).',
    status: 'Not Started',
    category: 'System Design',
    deliverables: ['Architect high-scale YouTube-like video ingestion platform', 'Present trade-off analysis during peer design critique']
  },
  {
    id: 'MILE-18W-17',
    week: 'Week 17',
    phase: 'Phase 7: Engineering Rigor & Security',
    title: 'Application Security (OWASP Top 10) & Concurrency',
    description: 'SQLi, XSS, CSRF, JWT security, OAuth 2.0 PKCE, multithreading, mutexes, condition variables, and deadlock detection.',
    status: 'Not Started',
    category: 'Security & Concurrency',
    deliverables: ['Perform automated SAST/DAST security audit on code repository', 'Implement concurrent worker pool with mutex locking']
  },
  {
    id: 'MILE-18W-18',
    week: 'Week 18',
    phase: 'Phase 7: Engineering Rigor & Security',
    title: 'FAANG / Tier-1 Bar Raiser Mock & Leadership Defense',
    description: 'System design marathon rounds, coding under pressure, engineering trade-off defense, and executive salary negotiation.',
    status: 'Not Started',
    category: 'Interview Mastery',
    deliverables: ['Pass 2 simulated Tier-1 technical panel interviews', 'Finalize comprehensive placement portfolio & project demos']
  }
];

export const ROADMAP_TRACKS: Record<6 | 12 | 18, RoadmapTrackInfo> = {
  6: {
    durationWeeks: 6,
    title: '6-Week Fast-Track Sprint',
    subtitle: 'Accelerated placement preparation tailored for upcoming off-campus/on-campus drives within 1-2 months.',
    badge: 'Fast-Track Sprint',
    badgeColor: 'bg-amber-100 text-amber-800 border-amber-300',
    idealFor: 'Candidates with imminent interview rounds or who need rapid consolidation of core placement topics.',
    weeklyCommitment: '25 – 30 hrs / week',
    targetPackage: '6 – 14 LPA (Core SDE & Product roles)',
    difficulty: 'Intensive Sprint',
    overview: 'A condensed, high-yield program focusing strictly on the highest-probability interview questions, essential data structure patterns, core relational SQL queries, production REST APIs, and high-frequency behavioral STAR responses.',
    topicsSummary: [
      {
        category: 'Data Structures & Algorithms',
        weeks: 'Weeks 1 – 2',
        description: 'Two-pointer logic, sliding window, frequency hashing, binary trees, heaps, and BFS/DFS traversal fundamentals.',
        keySkills: ['Arrays & HashMaps', 'Two Pointers & Sliding Window', 'Binary Trees', 'Min/Max Heaps', 'BFS/DFS']
      },
      {
        category: 'Databases & Web APIs',
        weeks: 'Weeks 3 – 4',
        description: 'Relational schema design, complex multi-table SQL queries, B-Tree indexes, REST API development, and JWT authentication.',
        keySkills: ['PostgreSQL / MySQL', 'Complex SQL & JOINs', 'Indexing & ACID', 'RESTful Endpoints', 'JWT Auth']
      },
      {
        category: 'System Design & Placement Defense',
        weeks: 'Weeks 5 – 6',
        description: 'Scalability essentials (caching, load balancing, CDN), Docker containerization, 45-min live mock coding, and STAR behavioral answers.',
        keySkills: ['System Design Basics', 'Redis Caching', 'Docker Basics', 'Mock Interviews', 'STAR Method']
      }
    ],
    expectedDeliverables: [
      'Solve 40+ high-yield LeetCode problems across major patterns',
      'Production-ready authenticated CRUD microservice',
      'Containerized full-stack application with Dockerfile',
      '6 polished STAR scenario cards & 3 timed mock interview scores'
    ],
    outcomes: [
      '80%+ pass rate on first-round online assessments (OA)',
      'Immediate confidence in live coding screens',
      'Ready-to-deploy portfolio project for technical rounds'
    ]
  },
  12: {
    durationWeeks: 12,
    title: '12-Week Comprehensive Curriculum',
    subtitle: 'The balanced gold standard curriculum covering data structures, clean code, databases, cloud, and system design.',
    badge: 'Most Popular / Recommended',
    badgeColor: 'bg-purple-100 text-purple-800 border-purple-300',
    idealFor: 'College final year / pre-final year students and junior developers targeting Tier-1/Tier-2 product companies in 3 months.',
    weeklyCommitment: '15 – 20 hrs / week',
    targetPackage: '10 – 22 LPA (Product Engineers & SDE-1)',
    difficulty: 'Balanced Core',
    overview: 'Our benchmark, thoroughly balanced preparation track. Structured over 6 distinct phases covering foundations to advanced DSA, SOLID design principles, automated testing (TDD), relational & caching database layers, microservices, containerization, and system design trade-offs.',
    topicsSummary: [
      {
        category: 'Phase 1: DSA Foundations',
        weeks: 'Weeks 1 – 2',
        description: 'Big-O notation, arrays, two-pointers, sliding window, binary search trees, heaps, and graph traversals.',
        keySkills: ['Time/Space Complexity', 'Sliding Window', 'BST & Heaps', 'Graph BFS/DFS', 'Topological Sort']
      },
      {
        category: 'Phase 2: Clean Code & Testing',
        weeks: 'Weeks 3 – 4',
        description: 'SOLID design principles, object-oriented design patterns (Factory, Strategy), test-driven development, and unit test suites.',
        keySkills: ['SOLID Principles', 'Design Patterns', 'TDD', 'Unit Testing & Mocks', 'Clean Architecture']
      },
      {
        category: 'Phase 3: Database Engineering',
        weeks: 'Weeks 5 – 6',
        description: 'Relational normalization (3NF/BCNF), analytical window functions, B-Tree vs GIN indexing, and transaction isolation levels.',
        keySkills: ['3NF Normalization', 'Window Functions', 'EXPLAIN ANALYZE', 'ACID Transactions', 'Deadlock Resolution']
      },
      {
        category: 'Phase 4: Web Stack & Caching',
        weeks: 'Weeks 7 – 8',
        description: 'RESTful API contracts, OpenAPI specs, Redis in-memory caching patterns (Cache-Aside), and async background job queues.',
        keySkills: ['RESTful Semantics', 'OpenAPI / Swagger', 'Redis Caching', 'Task Queues', 'JWT Security']
      },
      {
        category: 'Phase 5: Cloud & DevOps',
        weeks: 'Weeks 9 – 10',
        description: 'Multi-stage Dockerfiles, image optimization, GitHub Actions CI/CD workflows, automated testing gates, and cloud deployment.',
        keySkills: ['Docker & Compose', 'Multi-stage Builds', 'GitHub Actions', 'CI/CD Gates', 'Cloud Hosting']
      },
      {
        category: 'Phase 6: System Design & HR',
        weeks: 'Weeks 11 – 12',
        description: 'High-traffic system design blueprints (URL shortener, rate limiters, CDN), trade-off defense, and behavioral STAR stories.',
        keySkills: ['High-level Architecture', 'Horizontal Scaling', 'CAP Theorem', 'STAR Story Bank', 'Interview Rubric']
      }
    ],
    expectedDeliverables: [
      'Over 90 LeetCode problems solved with verified patterns',
      'Modular microservice with >85% automated unit test coverage',
      'Optimized database queries with 90%+ latency reduction',
      'Complete cloud deployment pipeline with GitHub Actions',
      'Comprehensive system design documentation & behavioral story bank'
    ],
    outcomes: [
      'Comprehensive readiness for both Tier-1 product firms and MNCs',
      'Deep architectural maturity and interview defense capability',
      'Solid foundations ready for technical lead questions'
    ]
  },
  18: {
    durationWeeks: 18,
    title: '18-Week Deep-Dive Mastery Track',
    subtitle: 'Comprehensive tier-1 product firm track covering advanced algorithms, distributed systems, Kubernetes, and massive scale.',
    badge: 'Tier-1 & FAANG Track',
    badgeColor: 'bg-purple-100 text-purple-800 border-purple-300',
    idealFor: 'Aspiring candidates targeting high-package roles (18-35+ LPA), FAANG, high-scale startups, and senior SDE-1 positions.',
    weeklyCommitment: '10 – 15 hrs / week (Long-Term Mastery)',
    targetPackage: '18 – 35+ LPA (Tier-1 Product & Unicorns)',
    difficulty: 'Deep-Dive Mastery',
    overview: 'An elite, industry-grade master curriculum designed for candidates seeking mastery. Extends beyond standard placement topics into advanced competitive algorithms (Segment trees, Tries, Dynamic Programming), distributed systems, Kafka streaming, Kubernetes, and large-scale architecture (1M+ QPS).',
    topicsSummary: [
      {
        category: 'Advanced Algorithmic Mastery',
        weeks: 'Weeks 1 – 5',
        description: 'Bitwise tricks, monotonic stacks/queues, Segment Trees with lazy propagation, Tries, advanced graphs (Tarjan, SCC), and multidimensional dynamic programming.',
        keySkills: ['Segment Trees', 'Tries & Prefix Search', 'Graph Theory', 'Multidimensional DP', 'Monotonic Data Structures']
      },
      {
        category: 'Enterprise Architecture & Testing',
        weeks: 'Weeks 6 – 7',
        description: 'Domain-Driven Design (DDD), Gang of Four patterns, contract testing, and comprehensive automated test suites.',
        keySkills: ['Domain-Driven Design', 'GoF Patterns', 'Contract Testing', 'End-to-End Automation']
      },
      {
        category: 'Distributed Data & Streaming',
        weeks: 'Weeks 8 – 11',
        description: 'PostgreSQL MVCC & WAL internals, Redis Cluster sharding, Bloom filters, Apache Kafka event streaming, and low-latency gRPC services with Protocol Buffers.',
        keySkills: ['MVCC & WAL', 'Redis Cluster', 'Bloom Filters', 'Kafka Streaming', 'gRPC & Protobuf']
      },
      {
        category: 'Cloud-Native & Kubernetes Orchestration',
        weeks: 'Weeks 12 – 14',
        description: 'Docker security hardening, Kubernetes Pods, Deployments, Services, Helm charts, GitOps with ArgoCD, and OpenTelemetry observability.',
        keySkills: ['Docker Hardening', 'Kubernetes & Helm', 'GitOps', 'Prometheus & Grafana', 'Distributed Tracing']
      },
      {
        category: 'Large-Scale System Design (1M+ QPS)',
        weeks: 'Weeks 15 – 16',
        description: 'Consistent hashing rings, distributed unique ID generation (Snowflake), geo-distributed databases, CDN video pipelines, and consensus protocols.',
        keySkills: ['High-Scale Architecture', 'Consistent Hashing', 'Snowflake ID', 'Geo-Replication', 'Distributed Consensus']
      },
      {
        category: 'Security Rigor & Bar Raiser Rounds',
        weeks: 'Weeks 17 – 18',
        description: 'OWASP Top 10 hardening, concurrency & lock management, FAANG bar-raiser mock panel rounds, and salary negotiation.',
        keySkills: ['OWASP Security', 'Concurrency & Mutexes', 'Bar Raiser Defense', 'Executive Communication']
      }
    ],
    expectedDeliverables: [
      '150+ advanced algorithmic challenges solved',
      'Event-driven Kafka order-processing system with dead-letter queue',
      'Low-latency gRPC microservice packaged into custom Helm chart',
      'Full distributed tracing & Prometheus metrics monitoring dashboard',
      'System design whitepapers for 1M+ QPS distributed architectures',
      'Recorded 2 mock panel rounds with senior engineering reviewers'
    ],
    outcomes: [
      'Top 1% placement readiness for elite product engineering teams',
      'Mastery over complex systems design and distributed edge cases',
      'Strong competitive advantage for 20+ LPA compensation offers'
    ]
  }
};

export const ROADMAPS_BY_DURATION: Record<6 | 12 | 18, RoadmapMilestone[]> = {
  6: ROADMAP_6_WEEKS,
  12: ROADMAP_12_WEEKS,
  18: ROADMAP_18_WEEKS
};

export const ROADMAP_ROLE_OPTIONS: string[] = [
  'AI/ML Engineer',
  'Cybersecurity Analyst',
  'Data Scientist',
  'Data Analyst',
  'Java Backend Engineer',
  'Full-Stack Developer',
  'Frontend Engineer',
  'Backend Engineer',
  'Cloud/DevOps Engineer',
  'Mobile App Developer',
  'QA / Automation Engineer',
  'Software Development Engineer (SDE)'
];

