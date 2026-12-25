import { t2 } from './text';
import type { Row, Tables } from './tables';

// Every name, mark and message in this file is invented.

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** A time relative to now. Negative is in the past. */
const at = (offset: number) => new Date(Date.now() + offset).toISOString();
const uuid = (group: number, n: number) =>
  `00000000-0000-4000-8000-${String(group).padStart(4, '0')}${String(n).padStart(8, '0')}`;

// ─── People ──────────────────────────────────────────────────────────────────

export const PEOPLE = {
  student: { id: uuid(1, 1), email: 'salma@massar.example' },
  teacher: { id: uuid(2, 1), email: 'hala@massar.example' },
  admin: { id: uuid(3, 1), email: 'admin@massar.example' },
};

const SECOND_TEACHER = uuid(2, 2);

const CLASSMATES: [ar: string, en: string][] = [
  ['يوسف بدر', 'Youssef Badr'],
  ['نور الشامي', 'Nour El Shamy'],
  ['آدم رفعت', 'Adam Refaat'],
  ['ليلى قنديل', 'Laila Kandil'],
  ['مازن شكري', 'Mazen Shoukry'],
  ['هنا وجدي', 'Hana Wagdy'],
  ['زياد فهمي', 'Ziad Fahmy'],
  ['مريم لطفي', 'Mariam Lotfy'],
  ['طارق عزمي', 'Tarek Azmy'],
  ['جنى صبري', 'Jana Sabry'],
  ['سيف نجيب', 'Seif Naguib'],
  ['دينا رمزي', 'Dina Ramzy'],
  ['عمرو حلمي', 'Amr Helmy'],
  ['فريدة سامح', 'Farida Sameh'],
  ['باسل منير', 'Bassel Mounir'],
  ['رنا توفيق', 'Rana Tawfik'],
  ['حازم وهبة', 'Hazem Wahba'],
];

const MAJORS = [
  t2('نظم المعلومات', 'Information Systems'),
  t2('علوم الحاسب', 'Computer Science'),
  t2('هندسة البرمجيات', 'Software Engineering'),
];

const LEVELS = [
  t2('الفرقة الأولى', 'First Year'),
  t2('الفرقة الثانية', 'Second Year'),
  t2('الفرقة الثالثة', 'Third Year'),
  t2('الفرقة الرابعة', 'Fourth Year'),
];

// The welcome line uses the first word of the profile name, so the title is only on courses.
const HALA = t2('د. هالة منصور', 'Dr. Hala Mansour');
const NABIL = t2('د. نبيل عاشور', 'Dr. Nabil Ashour');

// ─── Questions ───────────────────────────────────────────────────────────────

type Text = [ar: string, en: string];

interface Seed {
  course: number;
  level: 'easy' | 'medium' | 'hard';
  tag: Text;
  text: Text;
  why: Text;
  /** The first option is the right one. They are put in a new order below. */
  options?: Text[];
  /** For a true or false question. */
  truth?: boolean;
}

const DATABASES = 1;
const WEB = 2;
const ANALYSIS = 3;
const STATISTICS = 4;
const NETWORKS = 5;

const DATABASE_QUESTIONS: Seed[] = [
  {
    course: DATABASES, level: 'easy', tag: ['المفاتيح', 'Keys'],
    text: ['ما الذي يميز المفتاح الأساسي في الجدول؟', 'What makes a primary key special in a table?'],
    options: [['قيمته لا تتكرر ولا تكون فارغة', 'Its value is unique and never empty'], ['يكون رقما دائما', 'It is always a number'], ['يظهر أول عمود', 'It is always the first column'], ['يمكن أن يتكرر', 'It may repeat']],
    why: ['المفتاح الأساسي يحدد صفا واحدا بعينه، لذلك لا يتكرر ولا يترك فارغا.', 'A primary key points at exactly one row, so it cannot repeat or be empty.'],
  },
  {
    course: DATABASES, level: 'easy', tag: ['الاستعلامات', 'Queries'],
    text: ['أي جزء من الاستعلام يحدد الصفوف التي ترجع؟', 'Which part of a query decides which rows come back?'],
    options: [['WHERE', 'WHERE'], ['SELECT', 'SELECT'], ['ORDER BY', 'ORDER BY'], ['LIMIT', 'LIMIT']],
    why: ['SELECT يختار الأعمدة، و WHERE يختار الصفوف.', 'SELECT picks columns. WHERE picks rows.'],
  },
  {
    course: DATABASES, level: 'medium', tag: ['المفاتيح', 'Keys'],
    text: ['المفتاح الأجنبي يربط جدولا بجدول آخر.', 'A foreign key links one table to another.'],
    truth: true,
    why: ['قيمته تشير إلى مفتاح في الجدول الآخر.', 'Its value refers to a key in the other table.'],
  },
  {
    course: DATABASES, level: 'medium', tag: ['الأداء', 'Performance'],
    text: ['ما فائدة الفهرس على عمود يستخدم كثيرا في البحث؟', 'Why add an index to a column that is searched often?'],
    options: [['يسرع القراءة مقابل كتابة أبطأ قليلا', 'Reads get faster, writes get slightly slower'], ['يقلل حجم الجدول', 'It makes the table smaller'], ['يمنع القيم الفارغة', 'It stops empty values'], ['يشفر البيانات', 'It encrypts the data']],
    why: ['الفهرس نسخة مرتبة تحتاج إلى تحديث مع كل كتابة.', 'An index is a sorted copy that must be updated on every write.'],
  },
  {
    course: DATABASES, level: 'hard', tag: ['المعاملات', 'Transactions'],
    text: ['حوالة بنكية خصمت المبلغ ثم انقطع الاتصال قبل الإضافة. ما الذي يحمي البيانات؟', 'A bank transfer took the money, then the connection dropped before adding it. What protects the data?'],
    options: [['معاملة واحدة تتراجع بالكامل', 'One transaction that rolls back completely'], ['نسخة احتياطية يومية', 'A daily backup'], ['فهرس على رقم الحساب', 'An index on the account number'], ['قيد على طول النص', 'A limit on text length']],
    why: ['المعاملة إما أن تتم كلها أو لا يتم منها شيء.', 'A transaction happens as a whole or not at all.'],
  },
];

const SHORT_EXAM: Seed[] = [
  {
    course: DATABASES, level: 'easy', tag: ['الأساسيات', 'Basics'],
    text: ['في جدول "الطلاب"، ماذا يمثل الصف الواحد؟', 'In a "students" table, what does one row stand for?'],
    options: [['طالبا واحدا', 'One student'], ['كل أسماء الطلاب', 'All the student names'], ['نوع البيانات', 'A data type'], ['قاعدة البيانات كلها', 'The whole database']],
    why: ['الصف سجل واحد، والعمود معلومة تتكرر في كل السجلات.', 'A row is one record. A column is one fact that every record has.'],
  },
  {
    course: DATABASES, level: 'easy', tag: ['الأساسيات', 'Basics'],
    text: ['يمكن أن يتكرر رقم الطالب في جدول الطلاب إذا كان هو المفتاح الأساسي.', 'A student number can appear twice in the students table if it is the primary key.'],
    truth: false,
    why: ['المفتاح الأساسي لا يتكرر أبدا.', 'A primary key never repeats.'],
  },
  {
    course: DATABASES, level: 'medium', tag: ['الاستعلامات', 'Queries'],
    text: ['تريد درجات الطلاب من الأعلى إلى الأقل. ماذا تضيف إلى الاستعلام؟', 'You want student marks from highest to lowest. What do you add to the query?'],
    options: [['ORDER BY score DESC', 'ORDER BY score DESC'], ['WHERE score DESC', 'WHERE score DESC'], ['GROUP BY score', 'GROUP BY score'], ['SELECT TOP score', 'SELECT TOP score']],
    why: ['ORDER BY للترتيب، و DESC من الأكبر إلى الأصغر.', 'ORDER BY sorts, and DESC goes from largest to smallest.'],
  },
  {
    course: DATABASES, level: 'medium', tag: ['التصميم', 'Design'],
    text: ['الطالب يسجل في مواد كثيرة، والمادة فيها طلاب كثيرون. كيف تخزن هذا؟', 'A student takes many courses and a course has many students. How do you store that?'],
    options: [['جدول ثالث يربط بينهما', 'A third table that links the two'], ['عمود واحد فيه كل المواد', 'One column holding all the courses'], ['نسخة من الطالب لكل مادة', 'A copy of the student for each course'], ['قاعدة بيانات لكل مادة', 'One database per course']],
    why: ['علاقة كثير إلى كثير تحتاج إلى جدول ربط.', 'A many to many relation needs a link table.'],
  },
  {
    course: DATABASES, level: 'medium', tag: ['الأمان', 'Security'],
    text: ['ما أفضل طريقة لحفظ كلمات المرور؟', 'What is the best way to store passwords?'],
    options: [['ناتج دالة تجزئة لا يمكن عكسه', 'A one way hash'], ['نص عادي في جدول مخفي', 'Plain text in a hidden table'], ['نص معكوس', 'The text written backwards'], ['ملف على جهاز المدير', 'A file on the manager\'s laptop']],
    why: ['حتى لو تسربت البيانات، لا تعود كلمة المرور إلى أصلها.', 'Even if the data leaks, the password cannot be read back.'],
  },
];

const WEB_QUESTIONS: Seed[] = [
  {
    course: WEB, level: 'easy', tag: ['HTML', 'HTML'],
    text: ['أي عنصر هو الأنسب لزر يحفظ نموذجا؟', 'Which element fits a button that saves a form?'],
    options: [['button', 'button'], ['div', 'div'], ['span', 'span'], ['a', 'a']],
    why: ['يعمل بلوحة المفاتيح ويفهمه قارئ الشاشة بدون كود إضافي.', 'It works from the keyboard and screen readers understand it with no extra code.'],
  },
  {
    course: WEB, level: 'medium', tag: ['CSS', 'CSS'],
    text: ['الخاصية margin-inline-start تتبع اتجاه اللغة.', 'The property margin-inline-start follows the direction of the language.'],
    truth: true,
    why: ['تكون يمينا في العربية ويسارا في الإنجليزية.', 'It is the right side in Arabic and the left side in English.'],
  },
  {
    course: WEB, level: 'medium', tag: ['HTTP', 'HTTP'],
    text: ['ماذا يعني الرد 404؟', 'What does a 404 answer mean?'],
    options: [['العنوان غير موجود على الخادم', 'The server has nothing at that address'], ['الخادم متوقف', 'The server is down'], ['المستخدم غير مسجل', 'The user is not signed in'], ['الطلب بطيء', 'The request is slow']],
    why: ['الخادم يعمل ورد، لكنه لم يجد ما طلبته.', 'The server is running and replied. It just did not find what you asked for.'],
  },
  {
    course: WEB, level: 'medium', tag: ['React', 'React'],
    text: ['متى يعاد رسم المكون في React؟', 'When does a React component draw again?'],
    options: [['عندما تتغير حالته أو خصائصه', 'When its state or props change'], ['كل ثانية', 'Every second'], ['عند تحريك الفأرة', 'When the mouse moves'], ['مرة واحدة فقط', 'Only once']],
    why: ['تغير الحالة أو الخصائص هو ما يطلب رسما جديدا.', 'A change in state or props is what asks for a new draw.'],
  },
  {
    course: WEB, level: 'hard', tag: ['الأمان', 'Security'],
    text: ['لماذا لا نضع مفتاحا سريا داخل كود الواجهة؟', 'Why not keep a secret key in front end code?'],
    options: [['لأن كل زائر يستلم هذا الكود', 'Because every visitor receives that code'], ['لأنه يبطئ الصفحة', 'Because it slows the page'], ['لأن المتصفح يحذفه', 'Because the browser deletes it'], ['لأنه يشغل مساحة', 'Because it takes up space']],
    why: ['كل ما يصل إلى المتصفح يستطيع الزائر قراءته.', 'Whatever reaches the browser can be read by the visitor.'],
  },
];

const ANALYSIS_QUESTIONS: Seed[] = [
  {
    course: ANALYSIS, level: 'easy', tag: ['المتطلبات', 'Requirements'],
    text: ['"يفتح الامتحان في أقل من ثانيتين" هو متطلب من أي نوع؟', '"The exam opens in under two seconds" is what kind of requirement?'],
    options: [['غير وظيفي', 'Non functional'], ['وظيفي', 'Functional'], ['مالي', 'Financial'], ['قانوني', 'Legal']],
    why: ['يصف كيف يعمل النظام، وليس ماذا يفعل.', 'It says how well the system works, not what it does.'],
  },
  {
    course: ANALYSIS, level: 'medium', tag: ['حالات الاستخدام', 'Use cases'],
    text: ['في مخطط حالات الاستخدام، من هو الممثل؟', 'In a use case diagram, who is the actor?'],
    options: [['من يتعامل مع النظام من خارجه', 'Whoever deals with the system from outside'], ['المبرمج', 'The programmer'], ['قاعدة البيانات', 'The database'], ['مدير المشروع', 'The project manager']],
    why: ['قد يكون شخصا أو نظاما آخر.', 'It can be a person or another system.'],
  },
  {
    course: ANALYSIS, level: 'medium', tag: ['التدفق', 'Flow'],
    text: ['مخطط تدفق البيانات يوضح ترتيب تنفيذ الكود.', 'A data flow diagram shows the order in which code runs.'],
    truth: false,
    why: ['يوضح من أين تأتي البيانات وإلى أين تذهب.', 'It shows where data comes from and where it goes.'],
  },
  {
    course: ANALYSIS, level: 'medium', tag: ['المتطلبات', 'Requirements'],
    text: ['ما أول خطوة قبل كتابة أي كود؟', 'What comes first, before any code?'],
    options: [['فهم المشكلة مع أصحابها', 'Understanding the problem with the people who have it'], ['اختيار الألوان', 'Choosing colours'], ['شراء خادم', 'Buying a server'], ['كتابة الاختبارات', 'Writing tests']],
    why: ['حل المشكلة الخطأ بسرعة لا يفيد أحدا.', 'Solving the wrong problem quickly helps nobody.'],
  },
  {
    course: ANALYSIS, level: 'hard', tag: ['التصميم', 'Design'],
    text: ['اشرح في فقرة قصيرة كيف تتحقق أن متطلبات النظام كاملة.', 'In a short paragraph, explain how you would check that the requirements are complete.'],
    why: ['ابحث عن: مراجعة مع المستخدمين، أمثلة حقيقية، والحالات غير المعتادة.', 'Look for: a review with users, real examples, and unusual cases.'],
  },
];

const say = (text: Text) => t2(text[0], text[1]);

/** Moves the right answer to a place that depends on the question. */
function placed(options: Text[], seed: number): { list: Text[]; right: number } {
  const right = seed % options.length;
  const list = options.slice(1);
  list.splice(right, 0, options[0]);
  return { list, right };
}

function examQuestion(id: number, examId: number, seed: Seed, marks: number): Row {
  const base = { id, exam_id: examId, text: say(seed.text), explanation: say(seed.why), marks, image_url: null, created_at: at(-20 * DAY) };
  if (seed.truth !== undefined) return { ...base, type: 'true_false', options: null, correct_answer: String(seed.truth) };
  if (!seed.options) return { ...base, type: 'essay', options: null, correct_answer: say(seed.why) };
  const { list, right } = placed(seed.options, id);
  return { ...base, type: 'mcq', options: list.map(say), correct_answer: say(list[right]) };
}

function bankQuestion(n: number, seed: Seed): Row {
  const written = at(-(n * 2 + 1) * DAY);
  const { list, right } = placed(seed.options ?? [], n);
  return {
    id: uuid(6, n),
    teacher_id: PEOPLE.teacher.id,
    course_id: seed.course,
    content: say(seed.text),
    type: seed.truth !== undefined ? 'true_false' : seed.options ? 'multiple_choice' : 'essay',
    difficulty: seed.level,
    options: seed.options ? list.map((text, i) => ({ id: String(i + 1), text: say(text), isCorrect: i === right })) : null,
    correct_answer: seed.truth !== undefined ? String(seed.truth) : seed.options ? say(list[right]) : null,
    explanation: say(seed.why),
    tags: [say(seed.tag)],
    created_at: written,
    updated_at: written,
  };
}

// ─── Everything together ─────────────────────────────────────────────────────

export const SHORT_EXAM_ID = 101;

export function buildDemoData(): Tables {
  const studentIds = [PEOPLE.student.id, ...CLASSMATES.map((_, i) => uuid(1, i + 2))];

  const profile = (id: string, role: string, name: string, email: string, joined: number, more: Row = {}): Row => ({
    id, role, email, full_name: name, status: 'active', avatar_url: null, mobile: null, date_of_birth: null,
    two_factor_enabled: false, preferred_language: null, created_at: at(joined), updated_at: at(joined), ...more,
  });

  const profiles: Row[] = [
    profile(PEOPLE.student.id, 'student', t2('سلمى فؤاد', 'Salma Fouad'), PEOPLE.student.email, -60 * DAY),
    profile(PEOPLE.teacher.id, 'teacher', t2('هالة منصور', 'Hala Mansour'), PEOPLE.teacher.email, -120 * DAY),
    profile(SECOND_TEACHER, 'teacher', t2('نبيل عاشور', 'Nabil Ashour'), 'nabil@massar.example', -110 * DAY),
    profile(PEOPLE.admin.id, 'admin', t2('شؤون الطلاب', 'Student Affairs'), PEOPLE.admin.email, -150 * DAY),
    ...CLASSMATES.map(([ar, en], i) =>
      profile(studentIds[i + 1], 'student', t2(ar, en), `${en.split(' ')[0].toLowerCase()}@massar.example`, -((i * 7) % 29) * DAY - 3 * HOUR, {
        status: i === 11 ? 'suspended' : 'active',
      }),
    ),
  ];

  const student_profiles: Row[] = studentIds.map((id, i) => ({
    id, student_code: `2026${String(1001 + i * 7)}`, major_id: 1 + (i % 3 === 2 ? 1 : 0), level_id: 3, gpa: 2.6 + ((i * 3) % 13) / 10,
  }));

  const teacher_profiles: Row[] = [
    {
      id: PEOPLE.teacher.id, employee_code: 'T-104', department: MAJORS[0], specialization: t2('قواعد البيانات', 'Databases'),
      headline: t2('أدرس قواعد البيانات وبرمجة الويب', 'I teach databases and web programming'),
      bio: t2('شخصية وهمية لهذه النسخة التجريبية.', 'A made up person for this demo.'),
      academic_degree: t2('دكتوراه', 'PhD'), years_experience: 11,
    },
    {
      id: SECOND_TEACHER, employee_code: 'T-118', department: MAJORS[1], specialization: t2('الشبكات', 'Networks'),
      headline: null, bio: null, academic_degree: t2('دكتوراه', 'PhD'), years_experience: 8,
    },
  ];

  const course = (id: number, code: string, title: string, teacher: string, name: string, about: string, more: Row = {}): Row => ({
    id, code, title, teacher_id: teacher, instructor: name, description: about, department: MAJORS[teacher === SECOND_TEACHER ? 1 : 0],
    semester: t2('الفصل الأول', 'First term'), credits: 3, visibility: 'active', approval_status: 'approved', review_notes: null,
    reviewed_by: PEOPLE.admin.id, reviewed_at: at(-88 * DAY), created_at: at(-(90 - id) * DAY), updated_at: at(-88 * DAY), ...more,
  });

  const courses: Row[] = [
    course(DATABASES, 'IS201', t2('قواعد البيانات', 'Databases'), PEOPLE.teacher.id, HALA, t2('تصميم الجداول وكتابة الاستعلامات.', 'Designing tables and writing queries.')),
    course(WEB, 'IS305', t2('برمجة الويب', 'Web Programming'), PEOPLE.teacher.id, HALA, t2('من صفحة واحدة إلى تطبيق كامل.', 'From a single page to a full app.')),
    course(ANALYSIS, 'IS220', t2('تحليل النظم', 'Systems Analysis'), PEOPLE.teacher.id, HALA, t2('فهم المشكلة قبل كتابة الكود.', 'Understanding the problem before writing code.')),
    course(STATISTICS, 'ST101', t2('مبادئ الإحصاء', 'Statistics'), SECOND_TEACHER, NABIL, t2('قراءة الأرقام بدون أن تخدعك.', 'Reading numbers without being fooled by them.')),
    course(NETWORKS, 'CS240', t2('شبكات الحاسب', 'Computer Networks'), SECOND_TEACHER, NABIL, t2('كيف تصل الرسالة من جهاز إلى آخر.', 'How a message gets from one machine to another.')),
    course(6, 'IS330', t2('أمن المعلومات', 'Information Security'), SECOND_TEACHER, NABIL, t2('مادة جديدة تنتظر الموافقة.', 'A new course waiting for approval.'), {
      approval_status: 'pending', reviewed_by: null, reviewed_at: null, created_at: at(-2 * DAY),
    }),
  ];

  const material = (id: number, courseId: number, title: string, type: string, url: string, week: number, more: Row = {}): Row => ({
    id, course_id: courseId, title, type, url, week, description: null, duration: null, file_size: null,
    approval_status: 'approved', review_notes: null, reviewed_by: PEOPLE.admin.id, reviewed_at: at(-40 * DAY), created_at: at(-(70 - id * 3) * DAY), ...more,
  });
  const HANDOUT = '/demo-files/handout.pdf';

  const course_materials: Row[] = [
    material(1, DATABASES, t2('الجداول والمفاتيح', 'Tables and keys'), 'pdf', HANDOUT, 1, { file_size: '1 MB' }),
    material(2, DATABASES, t2('دليل الاستعلامات في PostgreSQL', 'PostgreSQL query guide'), 'link', 'https://www.postgresql.org/docs/current/queries.html', 2),
    material(3, DATABASES, t2('المعاملات بمثال من البنك', 'Transactions, with a bank example'), 'pdf', HANDOUT, 3, { file_size: '1 MB' }),
    material(4, WEB, t2('أساسيات HTML', 'HTML basics'), 'link', 'https://developer.mozilla.org/en-US/docs/Learn_web_development', 1),
    material(5, WEB, t2('الاتجاه من اليمين في CSS', 'Right to left in CSS'), 'pdf', HANDOUT, 2, { file_size: '1 MB' }),
    material(6, ANALYSIS, t2('جمع المتطلبات', 'Gathering requirements'), 'pdf', HANDOUT, 1, { file_size: '1 MB' }),
    material(7, STATISTICS, t2('المتوسط والوسيط', 'Mean and median'), 'pdf', HANDOUT, 1, { file_size: '1 MB' }),
    material(8, NETWORKS, t2('طبقات الشبكة', 'Network layers'), 'pdf', HANDOUT, 1, {
      file_size: '1 MB', approval_status: 'pending', reviewed_by: null, reviewed_at: null, created_at: at(-1 * DAY),
    }),
  ];

  const enrollments: Row[] = studentIds.flatMap((studentId, i) =>
    [DATABASES, WEB, ANALYSIS, STATISTICS, NETWORKS]
      .filter((courseId) => i === 0 || (i + courseId) % 4 !== 0)
      .map((courseId) => ({
        id: uuid(5, i * 10 + courseId), student_id: studentId, course_id: courseId, enrolled_at: at(-(50 - i) * DAY),
        enrollment_type: 'group', status: 'enrolled', academic_level: LEVELS[2], specialty: MAJORS[0], grade: null,
      })),
  );

  const exam = (id: number, courseId: number, title: string, start: number, minutes: number, status: string, count: number, more: Row = {}): Row => {
    const owner = courses[courseId - 1];
    return {
      id, course_id: courseId, title, subject: owner.title, teacher_id: owner.teacher_id, tutor_name: owner.instructor,
      description: null, start_time: at(start), end_time: at(start + minutes * MINUTE), duration_minutes: minutes, status,
      total_questions: count, total_marks: 100, passing_score: 50, instructions: null, topics: null,
      subject_color: '#6366f1', subject_icon: null, is_randomized: false, is_published: true, allow_review: true, show_correct_answers: true,
      approval_status: 'approved', review_notes: null, reviewed_by: PEOPLE.admin.id, reviewed_at: at(start - 2 * DAY),
      target_group: null, target_student_ids: null, created_at: at(Math.min(start - 5 * DAY, -1 * DAY)), ...more,
    };
  };

  const exams: Row[] = [
    exam(SHORT_EXAM_ID, DATABASES, t2('قواعد البيانات: اختبار قصير', 'Databases: short quiz'), -1 * HOUR, 5, 'ongoing', 5, {
      end_time: at(14 * DAY),
      description: t2('خمسة أسئلة في خمس دقائق. يمكنك تعليم سؤال والرجوع إليه، والإجابات تحفظ وحدها.', 'Five questions in five minutes. You can flag a question and come back to it. Answers save by themselves.'),
      instructions: [
        t2('الوقت يبدأ عندما تضغط على زر البدء، ولا يتوقف.', 'The clock starts when you press start, and it does not stop.'),
        t2('كل إجابة تحفظ لحظة اختيارها.', 'Each answer is saved the moment you choose it.'),
        t2('يمكنك تحميل الصفحة من جديد: الوقت والإجابات كما هي.', 'You can refresh the page: the time and the answers stay as they were.'),
      ],
      topics: [t2('الأساسيات', 'Basics'), t2('الاستعلامات', 'Queries'), t2('التصميم', 'Design'), t2('الأمان', 'Security')],
    }),
    exam(102, WEB, t2('برمجة الويب: نصف الفصل', 'Web Programming: midterm'), 3 * DAY, 60, 'upcoming', 5),
    exam(103, ANALYSIS, t2('تحليل النظم: حالات الاستخدام', 'Systems Analysis: use cases'), 8 * DAY, 45, 'upcoming', 4, {
      approval_status: 'pending', is_published: false, reviewed_by: null, reviewed_at: null,
    }),
    exam(104, DATABASES, t2('قواعد البيانات: نصف الفصل', 'Databases: midterm'), -12 * DAY, 60, 'finished', 5),
    exam(105, WEB, t2('برمجة الويب: اختبار ١', 'Web Programming: quiz 1'), -24 * DAY, 30, 'finished', 5),
    exam(106, ANALYSIS, t2('تحليل النظم: اختبار ١', 'Systems Analysis: quiz 1'), -5 * DAY, 40, 'finished', 5),
    exam(108, NETWORKS, t2('الشبكات: اختبار الطبقات', 'Networks: layers quiz'), 6 * DAY, 30, 'upcoming', 0),
  ];

  const questions: Row[] = [
    ...SHORT_EXAM.map((s, i) => examQuestion(1011 + i, SHORT_EXAM_ID, s, 20)),
    ...WEB_QUESTIONS.map((s, i) => examQuestion(1021 + i, 102, s, 20)),
    ...ANALYSIS_QUESTIONS.slice(0, 4).map((s, i) => examQuestion(1031 + i, 103, s, 25)),
    ...DATABASE_QUESTIONS.map((s, i) => examQuestion(1041 + i, 104, s, 20)),
    ...WEB_QUESTIONS.map((s, i) => examQuestion(1051 + i, 105, s, 20)),
    ...ANALYSIS_QUESTIONS.map((s, i) => examQuestion(1061 + i, 106, s, 20)),
  ];

  /** Answers that earn the given mark, so the review page agrees with the result page. */
  const answersFor = (examId: number, score: number): Row => {
    let left = score;
    const answers: Row = {};
    for (const q of questions.filter((x) => x.exam_id === examId)) {
      if (q.type === 'essay') {
        answers[String(q.id)] = t2('أراجعها مع المستخدمين وأجرب أمثلة من يوم عمل حقيقي.', 'I go through them with the users and try examples from a real working day.');
        continue;
      }
      const right = left >= Number(q.marks);
      if (right) left -= Number(q.marks);
      if (q.type === 'true_false') {
        answers[String(q.id)] = (q.correct_answer === 'true') === right;
      } else {
        const same = JSON.stringify(q.correct_answer);
        answers[String(q.id)] = right ? q.correct_answer : (q.options as unknown[]).find((o) => JSON.stringify(o) !== same);
      }
    }
    return answers;
  };

  const SCORES: Record<number, number[]> = {
    101: [100, 80, 60, 80],
    104: [80, 100, 60, 80, 40, 80, 100, 60, 80, 80, 60, 100, 40, 80],
    105: [100, 80, 80, 60, 100, 40, 80, 60, 80, 100, 80],
    106: [60, 80, 60, 40, 80, 60, 80, 60, 40],
  };

  const submissions: Row[] = Object.entries(SCORES).flatMap(([key, scores]) => {
    const examId = Number(key);
    const parent = exams.find((e) => e.id === examId) as Row;
    const opened = Date.parse(String(parent.start_time));
    return scores.map((score, i) => {
      // The visitor has not taken the short quiz yet, so its first row is a classmate.
      const who = studentIds[examId === SHORT_EXAM_ID ? i + 1 : i];
      const started = opened + (i + 1) * MINUTE;
      return {
        id: uuid(examId, i + 1), exam_id: examId, student_id: who, status: 'submitted', score, answers: answersFor(examId, score),
        started_at: new Date(started).toISOString(),
        submitted_at: new Date(started + Number(parent.duration_minutes) * MINUTE * (0.5 + (i % 5) / 10)).toISOString(),
      };
    });
  });

  const bank = [...DATABASE_QUESTIONS, ...SHORT_EXAM, ...WEB_QUESTIONS, ...ANALYSIS_QUESTIONS];

  const notifications: Row[] = [
    {
      id: uuid(7, 1), sender_id: PEOPLE.teacher.id, target_type: 'global', target_id: null, level: null, major: null,
      title: t2('الاختبار القصير مفتوح', 'The short quiz is open'),
      message: t2('خمسة أسئلة في خمس دقائق. جربه عندما تكون جاهزا.', 'Five questions, five minutes. Take it when you are ready.'),
      created_at: at(-1 * HOUR), updated_at: at(-1 * HOUR),
    },
    {
      id: uuid(7, 2), sender_id: PEOPLE.teacher.id, target_type: 'global', target_id: null, level: null, major: null,
      title: t2('درجات تحليل النظم ظهرت', 'Systems Analysis marks are out'),
      message: t2('راجع إجاباتك، وملاحظاتي بجوار كل سؤال.', 'Go over your answers. My notes are next to each question.'),
      created_at: at(-3 * DAY), updated_at: at(-3 * DAY),
    },
  ];

  const notification_recipients: Row[] = notifications.flatMap((n, k) =>
    studentIds.map((id, i) => ({
      id: uuid(8, k * 100 + i), notification_id: n.id, student_id: id, is_read: k === 1, read_at: k === 1 ? at(-2 * DAY) : null, created_at: n.created_at,
    })),
  );

  const LOG: [action: string, entity: string, ago: number, who?: string][] = [
    ['approve_exam', 'exams', 2 * HOUR], ['login', 'auth', 3 * HOUR], ['approve_course', 'courses', 5 * HOUR],
    ['create_user', 'profiles', 7 * HOUR], ['suspend_user', 'profiles', 20 * HOUR], ['update_settings', 'system_settings', 28 * HOUR],
    ['reject_material', 'course_materials', 2 * DAY], ['approve_exam', 'exams', 3 * DAY], ['login', 'auth', 3 * DAY + HOUR],
    ['create_user', 'profiles', 4 * DAY], ['approve_course', 'courses', 6 * DAY], ['login', 'auth', 7 * DAY],
  ];

  return {
    profiles, student_profiles, teacher_profiles, courses, course_materials, enrollments, exams, questions, submissions,
    notifications, notification_recipients,
    question_bank: bank.map((seed, i) => bankQuestion(i + 1, seed)),
    document_chunks: [],
    majors: MAJORS.map((name, i) => ({ id: i + 1, name, code: ['IS', 'CS', 'SE'][i], description: null, created_at: at(-150 * DAY) })),
    specialties: MAJORS.map((name, i) => ({ id: i + 1, name, code: ['IS', 'CS', 'SE'][i], description: null, created_at: at(-150 * DAY), updated_at: at(-150 * DAY) })),
    academic_levels: LEVELS.map((name, i) => ({ id: i + 1, name, code: String(i + 1), display_order: i + 1, created_at: at(-150 * DAY) })),
    announcements: [
      {
        id: 1, title: t2('أهلا بك في النسخة التجريبية', 'Welcome to the demo'),
        content: t2('كل ما تراه هنا وهمي، ولا شيء منه يحفظ على خادم.', 'Everything here is invented, and none of it is saved on a server.'),
        created_at: at(-1 * HOUR),
      },
      {
        id: 2, title: t2('جدول نصف الفصل', 'Midterm schedule'),
        content: t2('امتحان برمجة الويب بعد ثلاثة أيام. المواعيد في صفحة الجدول.', 'The Web Programming exam is in three days. Times are on the schedule page.'),
        created_at: at(-2 * DAY),
      },
    ],
    system_settings: [{
      id: 1, site_name: t2('مسار', 'Massar'), site_logo_url: null, favicon_url: null, maintenance_mode: false, maintenance_message: null,
      contact_email: 'office@massar.example', support_phone: null, social_links: {}, enable_student_chat: false,
      show_exam_results_immediately: true, broadcast_message: null, updated_at: at(-28 * HOUR),
    }],
    content_reports: [{
      id: uuid(9, 1), reporter_id: PEOPLE.student.id, course_id: NETWORKS, status: 'open', created_at: at(-1 * DAY),
      reason: t2('ملف الأسبوع الأول لا يفتح.', 'The file for week one does not open.'),
    }],
    audit_logs: LOG.map(([action, entity, ago], i) => ({
      id: uuid(10, i + 1), admin_id: PEOPLE.admin.id, action_type: action, entity_affected: entity, entity_id: null,
      old_data: null, new_data: null, ip_address: null, user_agent: null, created_at: at(-ago),
    })),
  };
}
