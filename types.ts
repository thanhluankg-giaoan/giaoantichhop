export interface LessonPlanInput {
  teacherName: string;
  subject: string;
  grade: string;
  periods: number;
  template: 'cv1001' | 'cv5512';
  integrateDigitalCompetency: boolean;
}

export interface FileWithPreview extends File {
  preview: string;
}


// --- CV 1001 Types (Original) ---
export interface Activity1001 {
  activityName: string;
  objective: string;
  teacherActivity: string;
  studentActivity: string;
}

export interface LessonPlan1001 {
  template: 'cv1001';
  subject: string;
  grade: string;
  lessonTitle: string;
  periods: number;
  executionTime: string;
  requiredOutcomes: {
    generalCompetencies: string;
    specificCompetencies: string;
    qualities: string;
    integratedContent: string;
    digitalCompetencies: string;
  };
  teachingAids: {
    teacher: string;
    student: string;
  };
  teachingActivities: Activity1001[];
  postLessonAdjustments: string;
}


// --- CV 5512 Types (New) ---
export interface Activity5512 {
  activityName: string;
  objective: string;
  content: string;
  product: string;
  implementation: string;
}

export interface LessonPlan5512 {
  template: 'cv5512';
  school: string;
  department: string;
  teacherName: string;
  lessonTitle: string;
  subject: string;
  grade: string;
  periods: number;
  objectives: {
    knowledge: string;
    skills: string; // Năng lực
    qualities: string;
    digitalCompetencies: string;
  };
  teachingAidsAndMaterials: string;
  teachingProcess: Activity5512[];
}


// --- Union Type ---
export type LessonPlan = LessonPlan1001 | LessonPlan5512;