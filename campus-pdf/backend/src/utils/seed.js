/**
 * Seed script — creates an initial admin user, default categories/subjects/courses,
 * and sample PDF metadata for development.
 * Run: npm run seed
 */
require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');
const PDF = require('../models/PDF');
const Category = require('../models/Category');

const ADMIN_EMAIL = process.env.SEED_ADMIN_EMAIL || 'admin@campuspdf.in';
const ADMIN_PASSWORD = process.env.SEED_ADMIN_PASSWORD || 'Admin@123456';

const defaultTaxonomies = [
  { name: 'Assignment', type: 'category' },
  { name: 'Lab Manual', type: 'category' },
  { name: 'Lecture Notes', type: 'category' },
  { name: 'Question Bank', type: 'category' },
  { name: 'Project Report', type: 'category' },
  { name: 'Data Structures', type: 'subject' },
  { name: 'Operating Systems', type: 'subject' },
  { name: 'Database Management', type: 'subject' },
  { name: 'Computer Networks', type: 'subject' },
  { name: 'Digital Electronics', type: 'subject' },
  { name: 'Engineering Mathematics', type: 'subject' },
  { name: 'B.Tech CSE', type: 'course' },
  { name: 'B.Tech ECE', type: 'course' },
  { name: 'B.Tech ME', type: 'course' },
  { name: 'BCA', type: 'course' },
  { name: 'MCA', type: 'course' },
  { name: 'B.Sc CS', type: 'course' },
];

const samplePDFs = [
  {
    title: 'Data Structures & Algorithms Complete Solved Assignments',
    description:
      'Step-by-step reference solutions covering Arrays, Linked Lists, Stacks, Queues, Binary Trees, AVL Trees, Graph Traversals (BFS/DFS), and Sorting Algorithms with complexity analysis.',
    subject: 'Data Structures',
    course: 'B.Tech CSE',
    semester: '3',
    college: 'VTU / Autonomous',
    category: 'Assignment',
    price: 49,
    pageCount: 42,
    previewExcerpt:
      'Unit 1: Asymptotic Notations & Recurrence Relations — Big-O, Omega, Theta proofs, Master Theorem solved examples, and Singly/Doubly Linked List implementations in C/C++.',
    isPublished: true,
    storageKey: 'pdfs/sample-dsa.pdf',
  },
  {
    title: 'Operating Systems Lab Manual & Viva Reference',
    description:
      'Complete OS lab programs with C code, sample outputs, and viva questions covering FCFS, SJF, Round Robin, Banker’s Algorithm, Page Replacement, and Semaphores.',
    subject: 'Operating Systems',
    course: 'B.Tech CSE',
    semester: '5',
    college: 'SPPU / Pune University',
    category: 'Lab Manual',
    price: 59,
    pageCount: 56,
    previewExcerpt:
      'Experiment 1: Process Creation using fork(), exec(), and wait() system calls. Experiment 2: CPU Scheduling simulation with Gantt charts and turnaround time metrics.',
    isPublished: true,
    storageKey: 'pdfs/sample-os.pdf',
  },
  {
    title: 'Database Management Systems (DBMS) Unit Notes & SQL Workbook',
    description:
      'Structured study notes on ER diagrams, relational algebra, normalization (1NF to BCNF), ACID properties, concurrency control, and 50+ solved SQL queries.',
    subject: 'Database Management',
    course: 'BCA',
    semester: '4',
    college: 'Mumbai University',
    category: 'Lecture Notes',
    price: 45,
    pageCount: 64,
    previewExcerpt:
      'Module 3: Normalization — Functional dependencies, Armstrong axioms, canonical cover, lossless join decomposition, and BCNF worked problems.',
    isPublished: true,
    storageKey: 'pdfs/sample-dbms.pdf',
  },
  {
    title: 'Digital Electronics & Logic Design Assignment Set',
    description:
      'Detailed solutions for Boolean algebra, K-Map minimization, combinational circuits, flip-flops, shift registers, and synchronous/asynchronous counters.',
    subject: 'Digital Electronics',
    course: 'B.Tech ECE',
    semester: '3',
    college: 'GTU',
    category: 'Assignment',
    price: 39,
    pageCount: 34,
    previewExcerpt:
      'Problem 1: Simplify the 4-variable Boolean function using Karnaugh Map and realize the minimal SOP expression using only NAND gates.',
    isPublished: true,
    storageKey: 'pdfs/sample-de.pdf',
  },
];

async function seed() {
  if (!process.env.MONGODB_URI) {
    throw new Error('MONGODB_URI is required');
  }

  await mongoose.connect(process.env.MONGODB_URI);
  console.log('Connected to MongoDB');

  let admin = await User.findOne({ email: ADMIN_EMAIL });
  if (!admin) {
    admin = await User.create({
      name: 'CampusPDF Admin',
      email: ADMIN_EMAIL,
      password: ADMIN_PASSWORD,
      role: 'admin',
    });
    console.log(`Created admin account: ${ADMIN_EMAIL}`);
  } else {
    console.log('Admin account already exists');
  }

  for (const item of defaultTaxonomies) {
    await Category.updateOne(
      { name: item.name, type: item.type },
      { $setOnInsert: { ...item, isActive: true } },
      { upsert: true }
    );
  }
  console.log('Seeded default categories, subjects, and courses');

  const existingPdfs = await PDF.countDocuments({});
  if (existingPdfs === 0) {
    for (const pdf of samplePDFs) {
      await PDF.create({ ...pdf, uploadedBy: admin._id });
    }
    console.log(`Seeded ${samplePDFs.length} sample PDFs`);
  } else {
    console.log('PDFs already present, skipping sample PDFs');
  }

  await mongoose.disconnect();
  console.log('Seed completed successfully');
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
