const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// ========== MIDDLEWARE ==========
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// ========== MONGODB CONNECTION ==========
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/quizdb';

mongoose.connect(MONGODB_URI)
  .then(() => console.log('✅ MongoDB Connected Successfully!'))
  .catch(err => console.error('❌ MongoDB Connection Error:', err.message));

// ========== SCHEMAS ==========

// Subject Schema
const SubjectSchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true }
});
const Subject = mongoose.model('Subject', SubjectSchema);

// Chapter Schema
const ChapterSchema = new mongoose.Schema({
  name: { type: String, required: true },
  subject: { type: String, required: true }
});
const Chapter = mongoose.model('Chapter', ChapterSchema);

// Topic Schema
const TopicSchema = new mongoose.Schema({
  name: { type: String, required: true },
  chapter: { type: String, required: true }
});
const Topic = mongoose.model('Topic', TopicSchema);

// Question Schema
const QuestionSchema = new mongoose.Schema({
  subject: { type: String, required: true },
  chapter: { type: String, required: true },
  topic: { type: String, required: true },
  question: { type: String, required: true },
  hindi: { type: String, default: '' },
  option_a: { type: String, required: true },
  option_b: { type: String, required: true },
  option_c: { type: String, required: true },
  option_d: { type: String, required: true },
  answer: { type: String, required: true },
  source: { type: String, default: '' },
  explanation: { type: String, default: '' },
  uploadOrder: { type: Number, default: 0 }
});
const Question = mongoose.model('Question', QuestionSchema);

// Student Schema
const StudentSchema = new mongoose.Schema({
  name: { type: String, required: true },
  mobile: { type: String, required: true, unique: true },
  father: { type: String, default: '' },
  village: { type: String, default: '' },
  password: { type: String, required: true },
  banned: { type: Boolean, default: false },
  stats: {
    totalAttempted: { type: Number, default: 0 },
    correct: { type: Number, default: 0 },
    wrong: { type: Number, default: 0 },
    accuracy: { type: Number, default: 0 }
  },
  wrongQuestions: { type: Array, default: [] },
  savedQuestions: { type: Array, default: [] },
  examHistory: { type: Array, default: [] }
});
const Student = mongoose.model('Student', StudentSchema);

// Exam Schema
const ExamSchema = new mongoose.Schema({
  name: { type: String, required: true },
  qCount: { type: Number, required: true },
  time: { type: Number, required: true },
  negative: { type: Number, default: 0 },
  subject: { type: String, required: true },
  chapter: { type: String, default: '' },
  topic: { type: String, default: '' },
  shuffle: { type: Boolean, default: true },
  attempts: { type: Number, default: 0 }
});
const Exam = mongoose.model('Exam', ExamSchema);

// ========== API ROUTES ==========

// ---------- SUBJECTS ----------
app.get('/api/subjects', async (req, res) => {
  try {
    const subjects = await Subject.find().sort({ name: 1 });
    res.json(subjects.map(s => s.name));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/subjects', async (req, res) => {
  try {
    const { name } = req.body;
    const existing = await Subject.findOne({ name });
    if (existing) return res.status(400).json({ error: 'Subject already exists' });
    const subject = new Subject({ name });
    await subject.save();
    res.json({ success: true, subject: subject.name });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ---------- CHAPTERS ----------
app.get('/api/chapters/:subject', async (req, res) => {
  try {
    const chapters = await Chapter.find({ subject: req.params.subject }).sort({ name: 1 });
    res.json(chapters.map(c => c.name));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/chapters/all', async (req, res) => {
  try {
    const chapters = await Chapter.find().sort({ subject: 1, name: 1 });
    res.json(chapters);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/chapters', async (req, res) => {
  try {
    const { subject, name } = req.body;
    const existing = await Chapter.findOne({ subject, name });
    if (existing) return res.status(400).json({ error: 'Chapter already exists' });
    const chapter = new Chapter({ subject, name });
    await chapter.save();
    res.json({ success: true, chapter: chapter.name });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ---------- TOPICS ----------
app.get('/api/topics/:chapter', async (req, res) => {
  try {
    const topics = await Topic.find({ chapter: req.params.chapter }).sort({ name: 1 });
    res.json(topics.map(t => t.name));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/topics/all', async (req, res) => {
  try {
    const topics = await Topic.find().sort({ chapter: 1, name: 1 });
    res.json(topics);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/topics', async (req, res) => {
  try {
    const { chapter, name } = req.body;
    const existing = await Topic.findOne({ chapter, name });
    if (existing) return res.status(400).json({ error: 'Topic already exists' });
    const topic = new Topic({ chapter, name });
    await topic.save();
    res.json({ success: true, topic: topic.name });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ---------- QUESTIONS ----------
app.get('/api/questions', async (req, res) => {
  try {
    const { subject, chapter, topic } = req.query;
    let filter = {};
    if (subject) filter.subject = subject;
    if (chapter) filter.chapter = chapter;
    if (topic) filter.topic = topic;
    const questions = await Question.find(filter).sort({ uploadOrder: 1 });
    res.json(questions);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/questions', async (req, res) => {
  try {
    const questions = req.body;
    if (!Array.isArray(questions)) {
      return res.status(400).json({ error: 'Array of questions required' });
    }
    const saved = await Question.insertMany(questions);
    res.json({ success: true, count: saved.length });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/questions/:id', async (req, res) => {
  try {
    const updated = await Question.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!updated) return res.status(404).json({ error: 'Question not found' });
    res.json({ success: true, question: updated });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/questions/:id', async (req, res) => {
  try {
    await Question.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/questions', async (req, res) => {
  try {
    await Question.deleteMany({});
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ---------- STUDENTS ----------
app.get('/api/students', async (req, res) => {
  try {
    const students = await Student.find().sort({ name: 1 });
    res.json(students);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/students', async (req, res) => {
  try {
    const { mobile } = req.body;
    const existing = await Student.findOne({ mobile });
    if (existing) return res.status(400).json({ error: 'Student already exists' });
    const student = new Student(req.body);
    await student.save();
    res.json({ success: true, student });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/students/:mobile', async (req, res) => {
  try {
    const updated = await Student.findOneAndUpdate(
      { mobile: req.params.mobile },
      req.body,
      { new: true }
    );
    if (!updated) return res.status(404).json({ error: 'Student not found' });
    res.json({ success: true, student: updated });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/students/:mobile', async (req, res) => {
  try {
    await Student.findOneAndDelete({ mobile: req.params.mobile });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ---------- EXAMS ----------
app.get('/api/exams', async (req, res) => {
  try {
    const exams = await Exam.find().sort({ createdAt: -1 });
    res.json(exams);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/exams', async (req, res) => {
  try {
    const exam = new Exam(req.body);
    await exam.save();
    res.json({ success: true, exam });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/exams/:id', async (req, res) => {
  try {
    await Exam.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ---------- BACKUP & RESTORE ----------
app.get('/api/backup', async (req, res) => {
  try {
    const data = {
      subjects: await Subject.find(),
      chapters: await Chapter.find(),
      topics: await Topic.find(),
      questions: await Question.find(),
      students: await Student.find(),
      exams: await Exam.find(),
      exportedAt: new Date().toISOString()
    };
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/restore', async (req, res) => {
  try {
    const data = req.body;
    if (data.subjects) await Subject.insertMany(data.subjects);
    if (data.chapters) await Chapter.insertMany(data.chapters);
    if (data.topics) await Topic.insertMany(data.topics);
    if (data.questions) await Question.insertMany(data.questions);
    if (data.students) await Student.insertMany(data.students);
    if (data.exams) await Exam.insertMany(data.exams);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ---------- ROOT ----------
app.get('/', (req, res) => {
  res.json({
    message: '✅ Smart Quiz Server is running!',
    version: '1.0.0',
    endpoints: [
      '/api/subjects',
      '/api/chapters/:subject',
      '/api/topics/:chapter',
      '/api/questions',
      '/api/students',
      '/api/exams',
      '/api/backup'
    ]
  });
});

// ========== START SERVER ==========
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📍 http://localhost:${PORT}`);
  console.log(`🔗 MongoDB: ${MONGODB_URI}`);
});
