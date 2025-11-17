import { GoogleGenAI, Type } from "@google/genai";
import type { LessonPlanInput, FileWithPreview, LessonPlan, LessonPlan1001, LessonPlan5512 } from '../types';

const fileToGenerativePart = async (file: File) => {
  const base64EncodedData = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve((reader.result as string).split(',')[1]);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

  return {
    inlineData: {
      mimeType: file.type,
      data: base64EncodedData,
    },
  };
};

// --- SCHEMA and PROMPT for CV 1001 ---
const lessonPlan1001ObjectSchema = {
  type: Type.OBJECT,
  properties: {
    subject: { type: Type.STRING, description: "Môn học" },
    grade: { type: Type.STRING, description: "Lớp học" },
    lessonTitle: { type: Type.STRING, description: "Tên bài học" },
    periods: { type: Type.INTEGER, description: "Tổng số tiết của toàn bộ bài học này. Bắt buộc chỉ trả về MỘT SỐ NGUYÊN DUY NHẤT. Ví dụ: nếu bài học có 2 tiết, chỉ trả về số 2." },
    executionTime: { type: Type.STRING, description: "Thời gian thực hiện cho tiết học cụ thể này. BẮT BUỘC phải theo định dạng 'Tiết [số tiết] - Tuần [số tuần]' hoặc 'Period [period number] - Week [week number]'." },
    requiredOutcomes: {
      type: Type.OBJECT,
      properties: {
        generalCompetencies: { type: Type.STRING, description: "Các năng lực chung cần đạt được." },
        specificCompetencies: { type: Type.STRING, description: "Các năng lực đặc thù của môn học." },
        qualities: { type: Type.STRING, description: "Các phẩm chất cần hình thành cho học sinh." },
        integratedContent: { type: Type.STRING, description: "Nội dung tích hợp liên môn (nếu có)." },
        digitalCompetencies: { type: Type.STRING, description: "Năng lực số theo TT02/2025/TT-BGDĐT. Nếu không yêu cầu tích hợp, trả về 'Không áp dụng.'." }
      },
      required: ['generalCompetencies', 'specificCompetencies', 'qualities', 'integratedContent', 'digitalCompetencies']
    },
    teachingAids: {
      type: Type.OBJECT,
      properties: {
        teacher: { type: Type.STRING, description: "Đồ dùng, thiết bị của giáo viên." },
        student: { type: Type.STRING, description: "Đồ dùng, sách vở của học sinh." },
      },
      required: ['teacher', 'student']
    },
    teachingActivities: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          activityName: { type: Type.STRING, description: "Tên hoạt động. Bắt buộc phải là một trong các giá trị sau: '1. Hoạt động mở đầu'/'1. Warm-up Activity', '2. Hình thành kiến thức mới'/'2. New Knowledge Formation', '3. Hoạt động luyện tập - thực hành'/'3. Practice Activity', '4. Hoạt động vận dụng'/'4. Application Activity'" },
          objective: { type: Type.STRING, description: "Mục tiêu của hoạt động." },
          teacherActivity: { type: Type.STRING, description: "Các bước và lời nói của giáo viên, sử dụng xuống dòng để phân tách." },
          studentActivity: { type: Type.STRING, description: "Các hành động tương ứng của học sinh, sử dụng xuống dòng để phân tách." },
        },
        required: ['activityName', 'objective', 'teacherActivity', 'studentActivity']
      },
    },
    postLessonAdjustments: { type: Type.STRING, description: "Nội dung cần điều chỉnh, rút kinh nghiệm sau bài dạy. AI không cần tạo nội dung cho phần này, chỉ cần trả về một chuỗi rỗng ''." },
  },
  required: ['subject', 'grade', 'lessonTitle', 'periods', 'executionTime', 'requiredOutcomes', 'teachingAids', 'teachingActivities', 'postLessonAdjustments']
};

const lessonPlan1001Schema = {
    type: Type.ARRAY,
    items: lessonPlan1001ObjectSchema,
};

const getDigitalCompetencyPrompt = (integrate: boolean, locale: 'vi' | 'en'): string => {
    if (locale === 'en') {
        if (integrate) {
            return `
8.  **DIGITAL COMPETENCY INTEGRATION (MANDATORY):**
    - **Critical Requirement:** Instead of only listing in a separate section, you MUST directly embed digital competency applications into the description of student activities (\`studentActivity\` for template 1001, or within \`content\`/\`product\`/\`implementation\` for template 5512).
    - **How to Implement:** When describing a student's activity, clearly state which digital tool/skill they are using (e.g., "Students use a search engine to find images," "Students use presentation software to create a summary"). Immediately following this, you MUST note the corresponding digital competency domain AND the specific component in parentheses, e.g., "(Information & Data Literacy - 1.1: Browsing, searching and filtering data...)" or "(Digital Content Creation - 3.1: Developing digital content)".
    - **Content for the \`digitalCompetencies\` field:** In the separate \`digitalCompetencies\` field, you should only summarize the competencies (both domain and component) that have been integrated into the activities. For example: "Information & Data Literacy (1.1), Digital Content Creation (3.1)".
    - 6 Core Competency Domains & Key Components (Circular 02/2025/TT-BGDĐT):
        1.  **Information & Data Literacy:**
            - 1.1. Browsing, searching and filtering data, information and digital content.
            - 1.2. Evaluating data, information and digital content.
            - 1.3. Managing data, information and digital content.
        2.  **Communication & Collaboration:**
            - 2.1. Interacting and sharing through digital technologies.
            - 2.2. Collaborating through digital technologies.
            - 2.3. Netiquette and managing digital identity.
        3.  **Digital Content Creation:**
            - 3.1. Developing digital content.
            - 3.2. Integrating and re-elaborating digital content.
            - 3.3. Copyright and licenses.
        4.  **Digital Safety:**
            - 4.1. Protecting devices and personal data.
            - 4.2. Protecting health, well-being, and the environment.
        5.  **Problem Solving:**
            - 5.1. Solving technical problems.
            - 5.2. Creatively using digital technologies to solve problems.
        6.  **AI Application (using AI tools ethically)**
`;
        }
        return `
8.  **DIGITAL COMPETENCY INTEGRATION:** This is not requested. You MUST fill the \`digitalCompetencies\` field with the exact string "Not applicable.".
`;
    }

    if (integrate) {
        return `
8.  **TÍCH HỢP NĂNG LỰC SỐ (BẮT BUỘC):**
    - **Yêu cầu quan trọng:** Thay vì chỉ liệt kê trong mục riêng, bạn BẮT BUỘC phải lồng ghép trực tiếp các hoạt động ứng dụng năng lực số vào phần mô tả hoạt động của học sinh (\`studentActivity\` cho mẫu 1001, hoặc trong \`content\`/\`product\`/\`implementation\` cho mẫu 5512).
    - **Cách thực hiện:** Khi mô tả hoạt động của học sinh, hãy nêu rõ họ sử dụng công cụ/kỹ năng số nào (ví dụ: "HS sử dụng công cụ tìm kiếm để thu thập thông tin", "HS dùng phần mềm trình chiếu để tạo bài thuyết trình"). Ngay sau đó, BẮT BUỘC ghi chú tên miền năng lực số VÀ năng lực thành phần tương ứng trong ngoặc đơn, ví dụ: "(Khai thác dữ liệu & thông tin - 1.1: Duyệt, tìm kiếm và lọc dữ liệu...)" hoặc "(Sáng tạo nội dung số - 3.1: Phát triển nội dung số)".
    - **Nội dung cho trường \`digitalCompetencies\`:** Trong trường \`digitalCompetencies\` riêng, bạn chỉ cần tóm tắt lại các năng lực số (cả miền và thành phần) đã được tích hợp trong các hoạt động. Ví dụ: "Khai thác dữ liệu & thông tin (1.1), Sáng tạo nội dung số (3.1)".
    - Tóm tắt 6 miền năng lực số và các thành phần chính theo Thông tư 02/2025/TT-BGDĐT:
        1.  **Khai thác dữ liệu & thông tin:**
            - 1.1. Duyệt, tìm kiếm và lọc dữ liệu, thông tin và nội dung số.
            - 1.2. Đánh giá dữ liệu, thông tin và nội dung số.
            - 1.3. Quản lí dữ liệu, thông tin và nội dung số.
        2.  **Giao tiếp & hợp tác:**
            - 2.1. Tương tác và chia sẻ thông qua công nghệ số.
            - 2.2. Hợp tác thông qua công nghệ số.
            - 2.3. Nghi thức mạng và quản lí định danh số.
        3.  **Sáng tạo nội dung số:**
            - 3.1. Phát triển nội dung số.
            - 3.2. Tích hợp và chế biến lại nội dung số.
            - 3.3. Bản quyền và giấy phép.
        4.  **An toàn số:**
            - 4.1. Bảo vệ thiết bị và dữ liệu cá nhân.
            - 4.2. Bảo vệ sức khỏe thể chất, tinh thần và môi trường.
        5.  **Giải quyết vấn đề:**
            - 5.1. Giải quyết các vấn đề kĩ thuật.
            - 5.2. Sử dụng công nghệ số một cách sáng tạo để giải quyết vấn đề.
        6.  **Ứng dụng AI (sử dụng công cụ AI có đạo đức)**
`;
    }
    return `
8.  **TÍCH HỢP NĂNG LỰC SỐ:** Không yêu cầu tích hợp. Bạn BẮT BUỘC phải điền vào trường \`digitalCompetencies\` chuỗi "Không áp dụng.".
`;
};


const getPrompt1001 = (data: LessonPlanInput, files: FileWithPreview[], locale: 'vi' | 'en') => {
    const digitalCompetencyInstruction = getDigitalCompetencyPrompt(data.integrateDigitalCompetency, locale);
    const integrationNoteInstruction = data.integrateDigitalCompetency
        ? (locale === 'en'
            ? `\n    9.  **INTEGRATION NOTE:** Since the focus is on Digital Competency integration, you MUST NOT integrate other interdisciplinary content. You must fill the \`integratedContent\` field with the exact string 'Not applicable.'.`
            : `\n    9.  **LƯU Ý VỀ TÍCH HỢP:** Vì đã yêu cầu tập trung tích hợp Năng lực số, bạn KHÔNG ĐƯỢC tích hợp thêm các nội dung liên môn khác. Hãy điền vào trường \`integratedContent\` chuỗi 'Không áp dụng.'.`
          )
        : '';

    if (locale === 'en') {
        return `
    You are an expert in creating lesson plans, with deep experience in modern educational curricula.
    Your task is to create a detailed set of Lesson Plans based on the provided information, following the 'Official Letter 1001' format.

    Input Information:
    - Teacher: ${data.teacherName}
    - Subject: ${data.subject}
    - Grade: ${data.grade}
    - Total required periods: ${data.periods}
    - Language for generated content: English

    VERY IMPORTANT REQUIREMENTS:
    1.  **AUTOMATICALLY DETERMINE THE LESSON:** Based on the given Subject and Grade, automatically determine the most suitable lesson title (including the lesson number, e.g., "Lesson 10: Green Trees") according to the current curriculum distribution. You have full authority to decide on the lesson title logically and reasonably.
    2.  **CREATE A LESSON PLAN FOR EACH PERIOD:** Based on the "Total required periods" of ${data.periods}, create a COMPLETE and SEPARATE lesson plan for EACH PERIOD. If the user requests 2 periods, you must generate exactly 2 lesson plan objects in the output JSON array.
    3.  **Content Allocation:** Allocate content and teaching activities logically across the periods to ensure the continuity and completeness of the entire lesson.
    4.  **Structure:** Each lesson plan for a period must strictly adhere to the standard template, including: I. Required Outcomes, II. Teaching Aids, III. Teaching Activities, IV. Post-lesson Adjustments.
    5.  **Teaching Activities (MOST IMPORTANT):** Section "III. Teaching Activities" is the focus and needs to be carefully drafted:
        a.  **Activity Name:** Must include all 4 activities with the exact English names: "1. Warm-up Activity", "2. New Knowledge Formation", "3. Practice Activity", and "4. Application Activity".
        b.  **Teacher's Activity (\`teacherActivity\`):** Describe the steps for organizing the activity. **Crucially, you must integrate and explicitly name relevant Teaching Techniques (e.g., KWL, Jigsaw, Think-Pair-Share), Teaching Methods (e.g., Project-Based Learning, Problem-Solving), or Educational Games (e.g., "Who is faster?", "Kahoot! quiz") that are appropriate for the content and objective of each activity.** If there are attachments (e.g., textbook images), ask direct, open-ended questions based on the content in the file, but do not mention the specific file name in this activity description.
        c.  **Student's Activity (\`studentActivity\`):** Describe the corresponding actions of the students in detail. **Specifically, describe how students answer the teacher's questions, showing their understanding of the content in the attached file.**
    6.  **File Integration (MANDATORY REQUIREMENT):** If there are attachments, you MUST carefully analyze the content. Based on this, in the "Teaching Activities" section, the teacher will ask questions directly related to the file's content, and students will answer those questions, highlighting knowledge from the file. Do NOT mention the specific file name in the "Teaching Aids" section; instead, refer to them generically, for example, "Textbook images," "Worksheets," etc.
    7.  **OUTPUT FORMAT:** The result MUST be an ARRAY of JSON objects. Each object in the array is a complete lesson plan for ONE PERIOD and must adhere to the provided schema.
    ${digitalCompetencyInstruction}
    ${integrationNoteInstruction}
    `;
    }

    return `
    Bạn là một chuyên gia soạn giáo án tại Việt Nam với kinh nghiệm sâu sắc về chương trình giáo dục phổ thông 2018.
    Nhiệm vụ của bạn là tạo một bộ Kế hoạch bài dạy (giáo án) chi tiết theo chuẩn Công văn 1001.

    Thông tin đầu vào:
    - Giáo viên: ${data.teacherName}
    - Môn học: ${data.subject}
    - Lớp: ${data.grade}
    - Tổng số tiết yêu cầu: ${data.periods}
    - Ngôn ngữ cho nội dung được tạo: Tiếng Việt

    Yêu cầu ĐẶC BIỆT QUAN TRỌNG:
    1.  **TỰ ĐỘNG XÁC ĐỊNH BÀI HỌC:** Dựa vào Môn học và Lớp đã cho, hãy tự động xác định tên bài học (bao gồm cả số thứ tự bài, ví dụ: "Bài 10: Cây xanh") phù hợp nhất theo phân phối chương trình học hiện hành. Bạn có toàn quyền quyết định tên bài học sao cho logic và hợp lý nhất.
    2.  **SOẠN GIÁO ÁN CHO TỪNG TIẾT:** Dựa vào "Tổng số tiết yêu cầu" là ${data.periods}, hãy soạn một giáo án HOÀN CHỈNH và RIÊNG BIỆT cho TỪNG TIẾT HỌC. Nếu người dùng yêu cầu 2 tiết, bạn phải tạo ra chính xác 2 đối tượng giáo án trong mảng JSON đầu ra.
    3.  **Phân bổ nội dung:** Phân bổ nội dung và hoạt động dạy học một cách hợp lý và logic qua các tiết để đảm bảo tính liên tục và hoàn chỉnh của toàn bộ bài học.
    4.  **Cấu trúc:** Mỗi giáo án cho một tiết phải tuân thủ nghiêm ngặt mẫu Công văn 1001, bao gồm: I. Yêu cầu cần đạt, II. Đồ dùng dạy học, III. Các hoạt động dạy học, IV. Điều chỉnh sau bài dạy.
    5.  **Hoạt động dạy học (QUAN TRỌNG NHẤT):** Phần "III. Các hoạt động dạy học" là trọng tâm, cần được soạn thảo kỹ lưỡng:
        a.  **Tên hoạt động:** Phải bao gồm đủ 4 hoạt động với tên chính xác: "1. Hoạt động mở đầu", "2. Hình thành kiến thức mới", "3. Hoạt động luyện tập - thực hành", và "4. Hoạt động vận dụng".
        b.  **Hoạt động của Giáo viên (\`teacherActivity\`):** Mô tả các bước tổ chức hoạt động. **Đặc biệt, phải lồng ghép và nêu rõ tên các Kĩ thuật dạy học (ví dụ: KWL, Khăn trải bàn, Mảnh ghép), Phương pháp dạy học (PPDH - ví dụ: Dạy học theo dự án, Dạy học giải quyết vấn đề), hoặc các Trò chơi học tập (ví dụ: Ai nhanh hơn, Rung chuông vàng) phù hợp với nội dung và mục tiêu của từng hoạt động.** Nếu có tệp đính kèm (ví dụ: hình ảnh SGK), hãy đặt các câu hỏi khai thác, gợi mở trực tiếp về nội dung trong tệp đó, nhưng không đề cập đến tên tệp cụ thể trong phần mô tả hoạt động này.
        c.  **Hoạt động của Học sinh (\`studentActivity\`):** Cần mô tả chi tiết các hành động tương ứng của học sinh. **Đặc biệt, phải mô tả rõ học sinh trả lời các câu hỏi của giáo viên như thế nào, thể hiện sự hiểu biết về nội dung trong tệp đính kèm.**
    6.  **Tích hợp tệp (YÊU CẦU BẮT BUỘC):** Nếu có tệp đính kèm, bạn PHẢI phân tích kỹ nội dung trong tệp. Dựa vào đó, trong phần "Hoạt động dạy học", giáo viên sẽ đặt các câu hỏi trực tiếp liên quan đến nội dung tệp, và học sinh sẽ trả lời các câu hỏi đó, nêu bật kiến thức từ tệp. KHÔNG đề cập đến tên tệp cụ thể trong phần "Đồ dùng dạy học", thay vào đó hãy mô tả chung chung, ví dụ: "Tranh ảnh SGK", "Phiếu bài tập", v.v.
    7.  **ĐỊNH DẠNG ĐẦU RA:** Kết quả trả về BẮT BUỘC phải là một MẢNG (ARRAY) các đối tượng JSON. Mỗi đối tượng trong mảng là một giáo án hoàn chỉnh cho MỘT TIẾT HỌC và phải tuân thủ theo schema đã cung cấp.
    ${digitalCompetencyInstruction}
    ${integrationNoteInstruction}
    `;
};


// --- SCHEMA and PROMPT for CV 5512 ---
const lessonPlan5512ObjectSchema = {
    type: Type.OBJECT,
    properties: {
        school: { type: Type.STRING, description: "Tên trường học. Nếu không có thông tin, điền '......................................................'" },
        department: { type: Type.STRING, description: "Tên tổ chuyên môn. Nếu không có thông tin, điền '.........................................'" },
        teacherName: { type: Type.STRING, description: "Họ và tên giáo viên, lấy từ thông tin đầu vào." },
        lessonTitle: { type: Type.STRING, description: "Tên bài dạy. AI tự động xác định tên bài học phù hợp nhất." },
        subject: { type: Type.STRING, description: "Môn học/Hoạt động giáo dục, lấy từ thông tin đầu vào." },
        grade: { type: Type.STRING, description: "Lớp, lấy từ thông tin đầu vào." },
        periods: { type: Type.INTEGER, description: "Tổng số tiết của toàn bộ bài học này. Bắt buộc chỉ trả về MỘT SỐ NGUYÊN DUY NHẤT. Ví dụ: nếu bài học có 3 tiết, chỉ trả về số 3." },
        objectives: {
            type: Type.OBJECT,
            properties: {
                knowledge: { type: Type.STRING, description: "Kiến thức học sinh cần chiếm lĩnh." },
                skills: { type: Type.STRING, description: "Các biểu hiện năng lực chung và đặc thù mà học sinh thể hiện." },
                qualities: { type: Type.STRING, description: "Các hành vi, thái độ tích cực học sinh cần hình thành." },
                digitalCompetencies: { type: Type.STRING, description: "Năng lực số theo TT02/2025/TT-BGDĐT. Nếu không yêu cầu tích hợp, trả về 'Không áp dụng.'." }
            },
            required: ['knowledge', 'skills', 'qualities', 'digitalCompetencies']
        },
        teachingAidsAndMaterials: { type: Type.STRING, description: "Liệt kê đầy đủ thiết bị, học liệu được sử dụng." },
        teachingProcess: {
            type: Type.ARRAY,
            items: {
                type: Type.OBJECT,
                properties: {
                    activityName: { type: Type.STRING, description: "Tên hoạt động. Phải là một trong các giá trị: '1. Hoạt động 1: Mở đầu ...', '2. Hoạt động 2: Hình thành kiến thức mới ...', '3. Hoạt động 3: Luyện tập', '4. Hoạt động 4: Vận dụng'" },
                    objective: { type: Type.STRING, description: "Mục tiêu của hoạt động." },
                    content: { type: Type.STRING, description: "Nội dung, yêu cầu hoặc nhiệm vụ cụ thể học sinh phải thực hiện." },
                    product: { type: Type.STRING, description: "Sản phẩm, kết quả học sinh phải hoàn thành." },
                    implementation: { type: Type.STRING, description: "Các bước tổ chức thực hiện hoạt động (Giao nhiệm vụ, Thực hiện, Báo cáo, Kết luận), sử dụng xuống dòng để phân tách." },
                },
                required: ['activityName', 'objective', 'content', 'product', 'implementation']
            },
        },
    },
    required: ['school', 'department', 'teacherName', 'lessonTitle', 'subject', 'grade', 'periods', 'objectives', 'teachingAidsAndMaterials', 'teachingProcess']
};

const lessonPlan5512Schema = {
    type: Type.ARRAY,
    items: lessonPlan5512ObjectSchema,
};

const getPrompt5512 = (data: LessonPlanInput, files: FileWithPreview[], locale: 'vi' | 'en') => {
    const digitalCompetencyInstruction = getDigitalCompetencyPrompt(data.integrateDigitalCompetency, locale);
    const integrationNoteInstruction = data.integrateDigitalCompetency
        ? (locale === 'en'
            ? `\n    11. **INTEGRATION NOTE:** Since the focus is on Digital Competency integration, you MUST NOT integrate other interdisciplinary content or other integrated topics into the lesson plan.`
            : `\n    11. **LƯU Ý VỀ TÍCH HỢP:** Vì đã yêu cầu tập trung tích hợp Năng lực số, bạn KHÔNG ĐƯỢC tích hợp thêm các nội dung liên môn hoặc các nội dung tích hợp khác vào giáo án.`
          )
        : '';

    if (locale === 'en') {
        return `
    You are an AI expert in creating lesson plans according to the Vietnamese 'Official Letter 5512' standard.
    Your task is to create a detailed set of Lesson Plans based on the provided information.

    Input Information:
    - Teacher: ${data.teacherName}
    - Subject: ${data.subject}
    - Grade: ${data.grade}
    - Total required periods: ${data.periods}
    - Language for generated content: English

    STRICT REQUIREMENTS for 'Official Letter 5512' format:
    1.  **AUTOMATICALLY DETERMINE THE LESSON:** Based on the Subject and Grade, determine the most suitable lesson title.
    2.  **CREATE A LESSON PLAN FOR EACH PERIOD:** If the user requests ${data.periods} periods, generate exactly ${data.periods} complete lesson plan objects in the output JSON array. Allocate content logically across the periods.
    3.  **HEADER:** Include fields for 'School', 'Department', and 'Teacher's Name'. Use placeholders like '....................' if school/department is unknown.
    4.  **STRUCTURE:** Each lesson plan must have three main sections: I. OBJECTIVES, II. TEACHING AIDS AND LEARNING MATERIALS, III. TEACHING PROCESS.
    5.  **I. OBJECTIVES:** Must include three sub-sections: '1. Knowledge', '2. Skills' (Competencies), and '3. Qualities'.
    6.  **II. TEACHING AIDS AND LEARNING MATERIALS:** List all necessary equipment and materials for the lesson.
    7.  **III. TEACHING PROCESS (MOST IMPORTANT):** This section must contain exactly four activities:
        a.  **Activity 1: Introduction / Problem Identification:** Objective is to identify the learning task.
        b.  **Activity 2: New Knowledge Formation / Problem Solving:** Objective is for students to acquire new knowledge.
        c.  **Activity 3: Practice:** Objective is for students to apply new knowledge.
        d.  **Activity 4: Application:** Objective is for students to apply knowledge to real-world situations.
    8.  **ACTIVITY STRUCTURE:** Each of the four activities MUST have the following properties: 'objective', 'content' (specific tasks for students), 'product' (what students must produce), and 'implementation' (detailed steps: task assignment, execution, reporting, conclusion).
    9.  **FILE INTEGRATION:** If files are attached, analyze them. Teacher's questions in the 'content' or 'implementation' and student's expected 'product' should be directly related to the file content.
    10. **OUTPUT FORMAT:** The result MUST be an ARRAY of JSON objects. Each object is a complete lesson plan for ONE PERIOD and must adhere to the provided 5512 schema.
    ${digitalCompetencyInstruction}
    ${integrationNoteInstruction}
    `;
    }
    return `
    Bạn là một chuyên gia soạn giáo án tại Việt Nam, am hiểu sâu sắc về mẫu giáo án theo Công văn 5512.
    Nhiệm vụ của bạn là tạo một bộ Kế hoạch bài dạy (giáo án) chi tiết.

    Thông tin đầu vào:
    - Giáo viên: ${data.teacherName}
    - Môn học: ${data.subject}
    - Lớp: ${data.grade}
    - Tổng số tiết yêu cầu: ${data.periods}
    - Ngôn ngữ cho nội dung được tạo: Tiếng Việt

    Yêu cầu BẮT BUỘC theo mẫu CV 5512:
    1.  **TỰ ĐỘNG XÁC ĐỊNH BÀI HỌC:** Dựa vào Môn học và Lớp, hãy tự động xác định tên bài học phù hợp nhất.
    2.  **SOẠN GIÁO ÁN CHO TỪNG TIẾT:** Nếu người dùng yêu cầu ${data.periods} tiết, bạn phải tạo ra chính xác ${data.periods} đối tượng giáo án trong mảng JSON đầu ra. Phân bổ nội dung logic qua các tiết.
    3.  **PHẦN ĐẦU:** Điền đầy đủ 'Trường', 'Tổ chuyên môn', 'Họ và tên giáo viên'. Nếu không có thông tin trường/tổ, dùng '....................'.
    4.  **CẤU TRÚC:** Mỗi giáo án phải có 3 phần chính: I. MỤC TIÊU, II. THIẾT BỊ DẠY HỌC VÀ HỌC LIỆU, III. TIẾN TRÌNH DẠY HỌC.
    5.  **I. MỤC TIÊU:** Phải có đủ 3 mục nhỏ: '1. Kiến thức', '2. Năng lực', và '3. Phẩm chất'.
    6.  **II. THIẾT BỊ DẠY HỌC VÀ HỌC LIỆU:** Liệt kê đầy đủ thiết bị, học liệu cần thiết.
    7.  **III. TIẾN TRÌNH DẠY HỌC (QUAN TRỌNG NHẤT):** Phải có đủ 4 hoạt động:
        a.  **Hoạt động 1: Mở đầu / Xác định vấn đề – nhiệm vụ học tập.**
        b.  **Hoạt động 2: Hình thành kiến thức mới / Giải quyết vấn đề.**
        c.  **Hoạt động 3: Luyện tập.**
        d.  **Hoạt động 4: Vận dụng.**
    8.  **CẤU TRÚC HOẠT ĐỘNG:** Mỗi hoạt động trong 4 hoạt động trên BẮT BUỘC phải có đủ các thuộc tính: 'objective' (mục tiêu), 'content' (nội dung, nhiệm vụ cho HS), 'product' (sản phẩm HS cần hoàn thành), và 'implementation' (tổ chức thực hiện, mô tả đủ 4 bước: Giao nhiệm vụ, Thực hiện, Báo cáo-thảo luận, Kết luận).
    9.  **TÍCH HỢP TỆP:** Nếu có tệp đính kèm, phải phân tích kỹ. Nội dung câu hỏi của GV và sản phẩm của HS phải liên quan trực tiếp đến nội dung tệp.
    10. **ĐỊNH DẠNG ĐẦU RA:** Kết quả trả về BẮT BUỘC phải là một MẢNG (ARRAY) các đối tượng JSON. Mỗi đối tượng là một giáo án hoàn chỉnh cho MỘT TIẾT HỌC và phải tuân thủ schema 5512 đã cung cấp.
    ${digitalCompetencyInstruction}
    ${integrationNoteInstruction}
    `;
}

export const generateLessonPlan = async (data: LessonPlanInput, files: FileWithPreview[], locale: 'vi' | 'en', apiKey: string): Promise<LessonPlan[]> => {
  const ai = new GoogleGenAI({ apiKey });

  const isCv5512 = data.template === 'cv5512';
  const prompt = isCv5512 ? getPrompt5512(data, files, locale) : getPrompt1001(data, files, locale);
  const schema = isCv5512 ? lessonPlan5512Schema : lessonPlan1001Schema;

  const imageParts = await Promise.all(
    files.filter(file => file.type.startsWith('image/')).map(fileToGenerativePart)
  );

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: { parts: [{ text: prompt }, ...imageParts] },
      config: {
        responseMimeType: 'application/json',
        responseSchema: schema,
      }
    });

    const jsonText = response.text.trim();
    const result = JSON.parse(jsonText);

    const finalResult = result.map((plan: any) => {
      // Defensively parse the 'periods' field to ensure it's a number,
      // as the model might occasionally return a string like "(3)" or "3 tiết".
      const rawPeriods = plan.periods ?? 1;
      const parsedPeriods = parseInt(String(rawPeriods).replace(/\D/g, ''), 10);
      
      // New logic for CV1001 digital competency integration
      if (data.template === 'cv1001' && data.integrateDigitalCompetency && plan.requiredOutcomes?.digitalCompetencies && plan.requiredOutcomes.digitalCompetencies !== 'Không áp dụng.') {
          const competencyText = locale === 'vi' 
              ? `\n- Tích hợp năng lực số: ${plan.requiredOutcomes.digitalCompetencies}` 
              : `\n- Digital Competency Integration: ${plan.requiredOutcomes.digitalCompetencies}`;

          if (plan.requiredOutcomes.integratedContent && plan.requiredOutcomes.integratedContent.trim() !== '' && !/không|not applicable/i.test(plan.requiredOutcomes.integratedContent)) {
              plan.requiredOutcomes.integratedContent += competencyText;
          } else {
              // Replace placeholder text (like "Không") with the competency text.
              plan.requiredOutcomes.integratedContent = competencyText.trim();
          }

          // This will hide the separate "5. Năng lực số" section in the UI and DOCX by making it match the filter condition.
          plan.requiredOutcomes.digitalCompetencies = 'Không áp dụng.';
      }

      return {
        ...plan,
        template: data.template,
        periods: isNaN(parsedPeriods) ? 1 : parsedPeriods,
      };
    });

    return finalResult as LessonPlan[];
  } catch (error) {
    console.error("Gemini API call failed:", error);

    if (error instanceof Error && (error.message.includes('API key not valid') || error.message.includes('API_KEY_INVALID'))) {
        throw new Error('API_KEY_INVALID');
    }

    if (error instanceof Error && (error.message.includes('RESOURCE_EXHAUSTED') || error.message.includes('429'))) {
        const quotaErrorMessage = locale === 'en' 
            ? `You have exceeded your API quota. Please check your plan and billing details.\nTo monitor your current usage, head to: https://ai.dev/usage?tab=rate-limit\nFor more information on this error, head to: https://ai.google.dev/gemini-api/docs/rate-limits`
            : `Bạn đã vượt quá hạn ngạch API. Vui lòng kiểm tra gói cước và chi tiết thanh toán.\nĐể theo dõi mức sử dụng của bạn, hãy truy cập: https://ai.dev/usage?tab=rate-limit\nĐể biết thêm thông tin về lỗi này, hãy truy cập: https://ai.google.dev/gemini-api/docs/rate-limits`;
        throw new Error(quotaErrorMessage);
    }

    if (error instanceof Error && (error.message.includes('500') || error.message.includes('UNKNOWN') || error.message.includes('Rpc failed'))) {
        const serverErrorMessage = locale === 'en'
         ? "The AI service encountered a temporary internal error (Code: 500). Please wait a moment and try again. If the problem persists, the service may be temporarily unavailable."
         : "Dịch vụ AI đang gặp lỗi nội bộ tạm thời (Mã: 500). Vui lòng đợi một lát và thử lại. Nếu sự cố vẫn tiếp diễn, dịch vụ có thể đang tạm thời gián đoạn.";
        throw new Error(serverErrorMessage);
    }

    const errorMessage = locale === 'en' 
        ? "Could not generate lesson plan from AI. Please check the information and try again."
        : "Không thể tạo giáo án từ AI. Vui lòng kiểm tra lại thông tin và thử lại.";
    throw new Error(errorMessage);
  }
};