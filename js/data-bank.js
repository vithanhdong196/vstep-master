/* ============================================================================
 * VSTEP Master — Built-in Question Bank (v1.0.0) & Simulated Remote Feed Packs
 * Format supports continuous incremental sync via id, version, updatedAt, status
 * ============================================================================ */

window.VSTEP_SEED_BANK = {
  bankVersion: "1.0.0",
  updatedAt: "2026-12-01T08:00:00Z",
  items: [
    // ======================= LISTENING =======================
    {
      id: "lis-p1-001",
      version: 1,
      status: "published",
      skill: "listening",
      part: "Part 1",
      level: "B1",
      topic: "Announcements & Daily Life",
      title: "Thông báo thay đổi cổng lên máy bay",
      accent: "en-US",
      durationSec: 45,
      updatedAt: "2026-12-01T08:00:00Z",
      source: "core",
      script:
        "Attention all passengers traveling on Flight VN214 to Da Nang. Please be informed that your departure gate has been changed from Gate 12 to Gate 18 due to routine maintenance. Boarding will now begin at 10:15 AM instead of 10:00 AM. We apologize for the inconvenience and thank you for your patience.",
      questions: [
        {
          id: "lis-p1-001-q1",
          stem: "What is the main reason for the gate change?",
          options: [
            "Severe weather conditions",
            "Routine maintenance",
            "A delay in the incoming flight",
            "Overbooking on the aircraft"
          ],
          answer: 1,
          explanation: "Trong thông báo có câu: 'due to routine maintenance' (do bảo trì định kỳ)."
        }
      ]
    },
    {
      id: "lis-p1-002",
      version: 1,
      status: "published",
      skill: "listening",
      part: "Part 1",
      level: "B1",
      topic: "University Life",
      title: "Thông báo giờ mở cửa thư viện mùa thi",
      accent: "en-GB",
      durationSec: 45,
      updatedAt: "2026-12-01T08:00:00Z",
      source: "core",
      script:
        "Good morning, students. Starting next Monday, the central library will extend its opening hours for the final exam period. From Monday to Friday, the reading rooms will stay open until 11 PM. On weekends, the library will open at 8 AM and close at 9 PM. Please remember to carry your student ID card after 8 PM.",
      questions: [
        {
          id: "lis-p1-002-q1",
          stem: "What must students bring if they stay in the library after 8 PM?",
          options: [
            "A printed exam schedule",
            "A special evening pass",
            "Their student ID card",
            "A library membership fee"
          ],
          answer: 2,
          explanation: "Người nói nhắc: 'Please remember to carry your student ID card after 8 PM.'"
        }
      ]
    },
    {
      id: "lis-p2-001",
      version: 1,
      status: "published",
      skill: "listening",
      part: "Part 2",
      level: "B2",
      topic: "Workplace & Study",
      title: "Hội thoại: Tổ chức hội thảo trực tuyến cho công ty",
      accent: "en-US",
      durationSec: 95,
      updatedAt: "2026-12-01T08:00:00Z",
      source: "core",
      script:
        "Woman: Hi David, have we finalized the agenda for next week's online workshop on digital marketing? " +
        "Man: Almost, Linh. The keynote speaker confirmed her slot at 9 AM on Thursday, and the registration link has already been sent to all departments. " +
        "Woman: That's great. How many people have signed up so far? " +
        "Man: About 85, which is a bit higher than the 60 we expected. We might need to upgrade our meeting room license so everyone can join smoothly. " +
        "Woman: Good catch. I'll ask the IT team to increase the participant limit to 150 by Tuesday. Also, should we record the session? " +
        "Man: Definitely. Several colleagues in the branch office are traveling that day and asked for a recording link afterwards. " +
        "Woman: Alright, I'll add a short Q&A segment at the end and send the slides to participants one day in advance.",
      questions: [
        {
          id: "lis-p2-001-q1",
          stem: "When will the keynote speaker present?",
          options: [
            "Tuesday morning",
            "Wednesday afternoon",
            "Thursday at 9 AM",
            "Friday at 10 AM"
          ],
          answer: 2,
          explanation: "David nói: 'The keynote speaker confirmed her slot at 9 AM on Thursday.'"
        },
        {
          id: "lis-p2-001-q2",
          stem: "Why does the team need to upgrade the meeting license?",
          options: [
            "To enable video recording",
            "Because more people registered than expected",
            "To invite external sponsors",
            "Because the current platform crashed"
          ],
          answer: 1,
          explanation: "Số lượng đăng ký là 85 người, cao hơn mức dự kiến 60 người."
        },
        {
          id: "lis-p2-001-q3",
          stem: "Who specifically requested a recording of the workshop?",
          options: [
            "New interns in the marketing team",
            "The keynote speaker",
            "Colleagues in the branch office who are traveling",
            "Senior managers from headquarters"
          ],
          answer: 2,
          explanation: "'Several colleagues in the branch office are traveling that day and asked for a recording link afterwards.'"
        },
        {
          id: "lis-p2-001-q4",
          stem: "What will Linh send to participants one day before the event?",
          options: [
            "The presentation slides",
            "A feedback survey",
            "The certificate template",
            "A recording link"
          ],
          answer: 0,
          explanation: "Câu cuối: 'send the slides to participants one day in advance.'"
        }
      ]
    },
    {
      id: "lis-p3-001",
      version: 1,
      status: "published",
      skill: "listening",
      part: "Part 3",
      level: "C1",
      topic: "Science & Environment",
      title: "Bài giảng: Đảo nhiệt đô thị và giải pháp kiến trúc xanh",
      accent: "en-AU",
      durationSec: 120,
      updatedAt: "2026-12-01T08:00:00Z",
      source: "core",
      script:
        "Welcome to today's environmental science lecture. Today we are examining the Urban Heat Island effect, a phenomenon in which metropolitan areas experience significantly higher temperatures than their surrounding rural regions. " +
        "The primary cause is human modification of land surfaces. Dark asphalt roads, concrete buildings, and metal roofs absorb and re-emit the sun's heat far more intensely than natural landscapes like forests or rivers. In addition, waste heat from vehicles, air conditioners, and industrial factories compounds the problem, especially during calm summer nights when cities fail to cool down rapidly. " +
        "Interestingly, the temperature gap can range from 1 to 3 degrees Celsius during the day, and up to 8 degrees Celsius at night. This does not only affect human comfort; it increases peak electricity demand for cooling, worsens air pollution through ground-level ozone formation, and poses health risks to elderly residents. " +
        "To mitigate this effect, urban planners are turning to practical strategies. Installing green roofs covered with vegetation, using light-colored reflective pavements, and expanding urban tree canopies can noticeably lower surface temperatures while also reducing stormwater runoff.",
      questions: [
        {
          id: "lis-p3-001-q1",
          stem: "What is the lecture mainly about?",
          options: [
            "The economic cost of building rural highways",
            "The causes, impacts, and solutions of the Urban Heat Island effect",
            "How solar panels generate electricity in cities",
            "The history of modern factory construction"
          ],
          answer: 1,
          explanation: "Bài giảng trình bày khái niệm, nguyên nhân, tác động và các giải pháp giảm thiểu hiệu ứng đảo nhiệt đô thị."
        },
        {
          id: "lis-p3-001-q2",
          stem: "According to the speaker, why do cities stay hotter than rural areas?",
          options: [
            "Cities receive more direct sunlight from the equator",
            "Built materials absorb and re-emit heat more intensely than nature",
            "Rural areas have taller buildings that block heat",
            "Cities have fewer winds during the winter"
          ],
          answer: 1,
          explanation: "Nhựa đường tối màu, bê tông và mái kim loại hấp thụ và bức xạ lại nhiệt mạnh hơn cảnh quan tự nhiên."
        },
        {
          id: "lis-p3-001-q3",
          stem: "When is the temperature difference between cities and rural areas usually largest?",
          options: [
            "Early morning in winter",
            "Midday during rainy seasons",
            "Calm summer nights",
            "Windy autumn afternoons"
          ],
          answer: 2,
          explanation: "Đêm hè lặng gió (calm summer nights), chênh lệch nhiệt độ có thể lên tới 8 độ C."
        },
        {
          id: "lis-p3-001-q4",
          stem: "Which of the following is NOT mentioned as a consequence of the Urban Heat Island effect?",
          options: [
            "Higher electricity demand for cooling",
            "Worse air pollution",
            "Health risks to elderly residents",
            "Rising sea levels along the coast"
          ],
          answer: 3,
          explanation: "Bài giảng không nhắc tới nước biển dâng (rising sea levels)."
        },
        {
          id: "lis-p3-001-q5",
          stem: "What additional benefit do green roofs and urban trees provide?",
          options: [
            "They reduce stormwater runoff",
            "They eliminate all traffic noise",
            "They lower public transport fares",
            "They replace the need for street lighting"
          ],
          answer: 0,
          explanation: "Câu cuối: 'while also reducing stormwater runoff' (đồng thời giảm lượng nước mưa chảy tràn)."
        }
      ]
    },

    // ======================= READING =======================
    {
      id: "rd-001",
      version: 1,
      status: "published",
      skill: "reading",
      part: "Passage 1",
      level: "B1",
      topic: "Education & Technology",
      title: "Học tập kết hợp (Blended Learning) tại trường đại học",
      updatedAt: "2026-12-01T08:00:00Z",
      source: "core",
      passage: [
        "Over the past decade, blended learning—an educational approach that combines face-to-face classroom instruction with online learning activities—has become increasingly common in universities worldwide. Instead of listening to long lectures in a crowded hall, students often watch short recorded videos or read digital materials before coming to class. This allows valuable classroom time to be spent on group discussions, problem-solving, and practical exercises.",
        "Proponents of blended learning point out several major advantages. First, it offers greater flexibility. Students who commute long distances or work part-time can review online lessons at their own pace whenever their schedule allows. Second, digital platforms provide instant feedback through automated quizzes, helping learners identify their weaknesses early before midterm exams. Finally, shy students who rarely speak up in large rooms often feel more comfortable contributing ideas in online discussion forums.",
        "However, the model is not without challenges. Not all learners possess the strong self-discipline required to keep up with online modules on their own. Without regular reminders, some fall behind and struggle during live workshops. In addition, unequal access to reliable internet connections and modern laptops can create a gap between wealthier students and those from rural or low-income backgrounds.",
        "To ensure blended learning succeeds, experts recommend that universities train both lecturers and students thoroughly. Well-designed courses should balance screen time with meaningful human interaction, and campuses should keep computer labs open to support students who lack devices at home."
      ],
      questions: [
        {
          id: "rd-001-q1",
          stem: "What is the best definition of 'blended learning' according to paragraph 1?",
          options: [
            "Studying exclusively through mobile applications",
            "Combining in-person teaching with online learning activities",
            "Attending lectures only during weekend seminars",
            "Replacing all exams with group presentations"
          ],
          answer: 1,
          explanation: "Đoạn 1 định nghĩa rõ: 'combines face-to-face classroom instruction with online learning activities'."
        },
        {
          id: "rd-001-q2",
          stem: "According to the passage, how is classroom time typically used in blended learning?",
          options: [
            "Watching long pre-recorded videos together",
            "Copying notes directly from digital slides",
            "Engaging in discussions, problem-solving, and practical exercises",
            "Completing automated attendance quizzes"
          ],
          answer: 2,
          explanation: "Câu cuối đoạn 1 nêu thời gian trên lớp dành cho 'group discussions, problem-solving, and practical exercises'."
        },
        {
          id: "rd-001-q3",
          stem: "The word 'Proponents' in paragraph 2 is closest in meaning to:",
          options: ["Critics", "Supporters", "Beginners", "Inspectors"],
          answer: 1,
          explanation: "'Proponents' nghĩa là những người ủng hộ (supporters)."
        },
        {
          id: "rd-001-q4",
          stem: "Which advantage of blended learning specifically helps shy students?",
          options: [
            "They can skip all midterm examinations",
            "They can buy cheaper laptops from the university",
            "They feel more comfortable participating in online forums",
            "They never have to meet their classmates face to face"
          ],
          answer: 2,
          explanation: "Đoạn 2: 'shy students... often feel more comfortable contributing ideas in online discussion forums.'"
        },
        {
          id: "rd-001-q5",
          stem: "What challenge is mentioned in paragraph 3 regarding students' study habits?",
          options: [
            "Lack of self-discipline to stay on track with online modules",
            "Too many printed textbooks to carry daily",
            "Difficulty remembering classroom room numbers",
            "Refusal to attend group discussions"
          ],
          answer: 0,
          explanation: "Đoạn 3: 'Not all learners possess the strong self-discipline required to keep up with online modules on their own.'"
        },
        {
          id: "rd-001-q6",
          stem: "What solution does the author suggest for students without laptops or reliable internet?",
          options: [
            "Excusing them from all online assignments",
            "Keeping campus computer labs open to support them",
            "Canceling blended learning programs nationwide",
            "Switching all classes back to evening lectures"
          ],
          answer: 1,
          explanation: "Đoạn 4: 'campuses should keep computer labs open to support students who lack devices at home.'"
        }
      ]
    },
    {
      id: "rd-002",
      version: 1,
      status: "published",
      skill: "reading",
      part: "Passage 2",
      level: "B2",
      topic: "Work & Psychology",
      title: "Tuần làm việc 4 ngày: Năng suất hay chỉ là xu hướng?",
      updatedAt: "2026-12-01T08:00:00Z",
      source: "core",
      passage: [
        "For nearly a century, the five-day, forty-hour workweek has been the standard template for modern employment. Recently, however, a growing number of companies and pilot programs across Europe, Asia, and North America have experimented with a four-day workweek—typically maintaining full pay while reducing working hours by twenty percent.",
        "Supporters argue that the shorter schedule challenges the outdated assumption that longer hours automatically produce better results. In knowledge-based industries, fatigue often lowers creativity and increases costly errors. When employees know they have three full days to rest, run personal errands, and spend time with family, they tend to return on Monday with greater focus. Pilot results in several nations reported steady or even higher revenue, accompanied by noticeable drops in absenteeism and employee burnout.",
        "Still, critics caution that a four-day week is not a universal remedy. In sectors requiring continuous physical coverage—such as healthcare, hospitality, retail, and emergency services—cutting hours without lowering output often forces employers to hire additional staff, which raises operating costs significantly. Moreover, compressing five days of meetings and deadlines into four can inadvertently intensify daily stress, leaving workers exhausted by Thursday evening.",
        "Ultimately, researchers suggest that the success of the model depends less on the exact number of days and more on intentional workplace redesign: eliminating unnecessary meetings, granting autonomy over deep-work blocks, and measuring performance by outcomes rather than desk time."
      ],
      questions: [
        {
          id: "rd-002-q1",
          stem: "What is a key feature of most four-day workweek pilot programs described in paragraph 1?",
          options: [
            "Cutting employee salaries by twenty percent",
            "Reducing hours while keeping full pay",
            "Requiring twelve-hour shifts every day",
            "Eliminating annual vacation leave"
          ],
          answer: 1,
          explanation: "'typically maintaining full pay while reducing working hours by twenty percent.'"
        },
        {
          id: "rd-002-q2",
          stem: "According to paragraph 2, what outdated assumption do supporters challenge?",
          options: [
            "Remote workers are always less loyal",
            "Longer working hours automatically lead to better results",
            "Family life has no effect on office morale",
            "Revenue only grows in traditional factories"
          ],
          answer: 1,
          explanation: "'the outdated assumption that longer hours automatically produce better results.'"
        },
        {
          id: "rd-002-q3",
          stem: "The word 'remedy' in paragraph 3 is closest in meaning to:",
          options: ["Solution", "Penalty", "Tradition", "Delay"],
          answer: 0,
          explanation: "'a universal remedy' nghĩa là giải pháp chung cho mọi trường hợp (solution)."
        },
        {
          id: "rd-002-q4",
          stem: "Why might hospitals and retail stores struggle with a four-day week?",
          options: [
            "Employees refuse to accept an extra day off",
            "They need continuous physical coverage, often requiring extra hiring",
            "Their customers only visit on Mondays",
            "They rely entirely on automated software"
          ],
          answer: 1,
          explanation: "Đoạn 3 nêu các ngành cần trực liên tục phải tuyển thêm nhân sự, làm tăng chi phí vận hành."
        },
        {
          id: "rd-002-q5",
          stem: "What negative effect can happen if companies simply squeeze five days of work into four?",
          options: [
            "Meetings become too short to finish",
            "Workers may experience higher daily stress and exhaustion",
            "Customers lose access to online banking",
            "Managers lose track of employee attendance"
          ],
          answer: 1,
          explanation: "'can inadvertently intensify daily stress, leaving workers exhausted by Thursday evening.'"
        },
        {
          id: "rd-002-q6",
          stem: "What do researchers say matters most for making the model succeed?",
          options: [
            "Requiring employees to answer emails on weekends",
            "Measuring performance by outcomes and cutting unnecessary meetings",
            "Copying the exact schedule of European banks",
            "Banning part-time contracts entirely"
          ],
          answer: 1,
          explanation: "Đoạn 4 nhấn mạnh thiết kế lại cách làm việc, bỏ họp thừa và đo lường theo kết quả (outcomes)."
        }
      ]
    },

    // ======================= WRITING =======================
    {
      id: "wr-t1-001",
      version: 1,
      status: "published",
      skill: "writing",
      part: "Task 1",
      level: "B1",
      topic: "Email / Letter (Informal)",
      title: "Viết thư mời bạn nước ngoài đến thăm thành phố của bạn",
      minWords: 120,
      recommendedMin: 20,
      updatedAt: "2026-12-01T08:00:00Z",
      source: "core",
      prompt:
        "You received an email from your English-speaking friend, Alex, who is planning to visit Vietnam next month.\n\n" +
        "Read part of Alex's email below:\n" +
        "\"I finally booked my flight to Vietnam for next month and I will spend three days in your city! Could you suggest the best places to visit and some local dishes I shouldn't miss? Also, what kind of clothes should I pack for the weather?\"\n\n" +
        "Write an email responding to Alex. You should write at least 120 words. You do NOT need to include your name or address.",
      checklist: [
        "Gợi ý ít nhất 2 địa điểm nên tham quan",
        "Giới thiệu các món ăn địa phương đặc trưng",
        "Tư vấn trang phục phù hợp thời tiết",
        "Giọng văn thân mật (informal) & đủ tối thiểu 120 từ"
      ],
      sample:
        "Hi Alex,\n\nI was so thrilled to hear that you've finally booked your flight! It's going to be wonderful showing you around my city next month.\n\nSince you have three days here, I suggest visiting the Old Quarter on your first morning to experience the lively atmosphere and historic architecture. On the second day, we can take a relaxing trip to the city museum and enjoy sunset by the lake. If you love coffee, there are plenty of cozy rooftop cafes with amazing views.\n\nAs for food, you definitely must try pho and banh mi from the local street stalls—they are delicious and very affordable. I will also take you to my favorite family restaurant for bun cha.\n\nNext month, the weather is usually warm and slightly humid during the day, with occasional light showers. I recommend packing lightweight cotton clothes, comfortable walking shoes, and a compact umbrella.\n\nLet me know your exact arrival time so I can pick you up at the airport!\n\nBest wishes,\nMinh"
    },
    {
      id: "wr-t2-001",
      version: 1,
      status: "published",
      skill: "writing",
      part: "Task 2",
      level: "B2",
      topic: "Technology & Society",
      title: "Ảnh hưởng của AI đến việc học tập của sinh viên",
      minWords: 250,
      recommendedMin: 40,
      updatedAt: "2026-12-01T08:00:00Z",
      source: "core",
      prompt:
        "Read the following extract from an education magazine:\n\n" +
        "\"Artificial intelligence tools such as chatbots and automated writing assistants are now widely used by university students. While many educators praise these tools for personalizing learning, others worry they weaken students' critical thinking and academic honesty.\"\n\n" +
        "Write an essay to an educated reader to discuss BOTH the advantages and disadvantages of using AI tools in university education, and give your own opinion. Include reasons and any relevant examples from your own knowledge or experience.\n\n" +
        "You should write at least 250 words.",
      checklist: [
        "Đủ 4 đoạn: Mở bài (paraphrase + thesis), Thân bài 1 (Lợi ích), Thân bài 2 (Hạn chế), Kết bài (quan điểm cá nhân)",
        "Có ví dụ cụ thể và từ nối học thuật (However, Furthermore, Consequently...)",
        "Văn phong trang trọng (không viết tắt don't/can't)",
        "Độ dài tối thiểu 250 từ"
      ],
      sample:
        "In recent years, artificial intelligence tools have rapidly transformed higher education. Although some scholars argue that these technologies undermine independent thinking, I believe that AI brings substantial benefits as long as universities teach students how to use it responsibly.\n\nOn the one hand, AI offers remarkable advantages for personalized learning. Firstly, intelligent chatbots can explain complex concepts at any hour, acting as accessible tutors for learners who struggle in crowded lecture halls. For instance, an undergraduate studying programming can ask an AI assistant to debug code and explain each mistake step by step. Furthermore, automated language tools help non-native speakers improve their grammar, expand academic vocabulary, and build confidence when drafting essays.\n\nOn the other hand, relying too heavily on AI carries clear risks. The most serious concern is academic dishonesty, as some students submit AI-generated assignments without genuine effort. Consequently, they miss the opportunity to practice critical thinking, research skills, and original argumentation—abilities that employers strongly value. In addition, AI systems occasionally produce inaccurate facts or biased explanations, which can mislead learners who fail to verify information from reliable sources.\n\nIn conclusion, while the misuse of AI poses real threats to critical thinking and fairness, banning such tools outright is neither practical nor beneficial. Instead, universities should integrate AI literacy into their curriculum and design assessments that emphasize reflection, problem-solving, and authentic understanding. When guided properly, AI can become a powerful partner that enriches university education rather than replacing human effort."
    },

    // ======================= SPEAKING =======================
    {
      id: "sp-p1-001",
      version: 1,
      status: "published",
      skill: "speaking",
      part: "Part 1",
      level: "B1",
      topic: "Free Time & Reading",
      title: "Tương tác xã hội: Thời gian rảnh & Thói quen đọc sách",
      prepSec: 0,
      speakSec: 180,
      updatedAt: "2026-12-01T08:00:00Z",
      source: "core",
      prompts: [
        "Let's talk about your free time.",
        "1. What do you usually do when you have free time?",
        "2. Do you prefer spending your free time alone or with friends? Why?",
        "Now let's talk about reading.",
        "3. Do you like reading books? What kinds of books do you enjoy?",
        "4. Do you think paper books will disappear in the future?"
      ],
      sample:
        "In my free time, I usually listen to podcasts, go jogging in the park near my house, or catch up with close friends over coffee. I actually enjoy a balance of both—being alone helps me recharge after a busy week, while meeting friends keeps me cheerful and motivated.\n\nRegarding reading, yes, I really enjoy non-fiction books about psychology and self-development because they give me practical ideas I can apply to my studies. Even though e-books are convenient, I don't think paper books will completely disappear because many people still love the physical feeling of turning pages and reading without eye strain."
    },
    {
      id: "sp-p2-001",
      version: 1,
      status: "published",
      skill: "speaking",
      part: "Part 2",
      level: "B2",
      topic: "Daily Decisions",
      title: "Thảo luận giải pháp: Chọn nơi ở cho sinh viên năm nhất",
      prepSec: 60,
      speakSec: 180,
      updatedAt: "2026-12-01T08:00:00Z",
      source: "core",
      situation:
        "A freshman from another province is moving to your city for university and asks for your advice on accommodation. There are THREE options:\n" +
        "1. Living in the university dormitory\n" +
        "2. Renting a private apartment alone\n" +
        "3. Sharing a rented house with friends\n\n" +
        "Which option would you recommend? Explain your choice and why you do not choose the other two.",
      options: [
        "Living in the university dormitory",
        "Renting a private apartment alone",
        "Sharing a rented house with friends"
      ],
      sample:
        "If I were advising a freshman moving to the city, I would strongly recommend living in the university dormitory.\n\nFirst of all, it is the most affordable option because the rent and utility bills are subsidized by the university, which reduces financial pressure on their parents. Secondly, living on campus saves a lot of commuting time and allows students to use the library and sports facilities easily. More importantly, it helps newcomers make friends quickly and adapt to university life.\n\nI would not choose renting a private apartment alone because it is quite expensive and can feel lonely for someone who has just left home. Sharing a rented house with friends sounds fun, but it often requires managing bills, housework, and potential conflicts over daily habits, which can distract a first-year student from their studies."
    },
    {
      id: "sp-p3-001",
      version: 1,
      status: "published",
      skill: "speaking",
      part: "Part 3",
      level: "C1",
      topic: "Lifestyle & Health",
      title: "Phát triển chủ đề: Lợi ích của việc tập thể dục thường xuyên",
      prepSec: 60,
      speakSec: 240,
      updatedAt: "2026-12-01T08:00:00Z",
      source: "core",
      topicMain: "Regular physical exercise brings many benefits",
      branches: [
        "Improves physical health",
        "Reduces stress & anxiety",
        "Builds discipline & social bonds",
        "(Your own idea)"
      ],
      followUps: [
        "Why do many young people today find it difficult to exercise regularly?",
        "What can universities or companies do to encourage a healthier lifestyle?"
      ],
      sample:
        "It is widely acknowledged that regular physical exercise offers tremendous benefits for both individuals and society. First, it significantly improves physical health by strengthening the heart, boosting immunity, and helping maintain a healthy weight. Second, working out is an effective way to relieve stress and anxiety because physical activity stimulates the release of endorphins, which naturally improve our mood after long hours of studying or working. Third, joining a sports club or running group fosters self-discipline and creates valuable social connections with people who share similar goals.\n\nIn my opinion, another key benefit is better sleep quality and sharper concentration the following day. As for why many young people struggle to stay active, busy schedules, academic pressure, and addiction to smartphones are the main barriers. To change this, universities and companies can organize friendly sports tournaments, provide free gym memberships, or offer flexible breaks for light stretching."
    }
  ]
};

/* Simulated Remote Feed Packs for Continuous Update Demo */
window.VSTEP_UPDATE_PACKS = [
  {
    version: "1.1.0",
    releasedAt: "2026-12-10T09:00:00Z",
    changelog: "Thêm 1 bài Reading B2 về Du lịch bền vững, 1 đề Writing Task 1 (khiếu nại dịch vụ) và 1 đề Listening Part 1 (thông báo sự kiện).",
    items: [
      {
        id: "lis-p1-003",
        version: 1,
        status: "published",
        skill: "listening",
        part: "Part 1",
        level: "B1",
        topic: "Campus Events",
        title: "Thông báo đổi địa điểm buổi nói chuyện hướng nghiệp",
        accent: "en-US",
        durationSec: 40,
        updatedAt: "2026-12-10T09:00:00Z",
        source: "remote-v1.1.0",
        script:
          "Hello everyone. This is a quick reminder about this afternoon's Career Development Talk. Because more than 120 students have registered, the event has been moved from Room B204 to the Main Auditorium on the third floor. Please arrive ten minutes early to scan your QR ticket.",
        questions: [
          {
            id: "lis-p1-003-q1",
            stem: "Why was the Career Development Talk moved to the Main Auditorium?",
            options: [
              "Room B204 is under renovation",
              "The air conditioner stopped working",
              "More students registered than Room B204 can hold",
              "The guest speaker preferred the third floor"
            ],
            answer: 2,
            explanation: "Thông báo nêu lý do: 'Because more than 120 students have registered...'"
          }
        ]
      },
      {
        id: "rd-003",
        version: 1,
        status: "published",
        skill: "reading",
        part: "Passage 3",
        level: "B2",
        topic: "Tourism & Environment",
        title: "Du lịch bền vững và trách nhiệm của du khách hiện đại",
        updatedAt: "2026-12-10T09:00:00Z",
        source: "remote-v1.1.0",
        passage: [
          "As international travel rebounds strongly, popular destinations are increasingly facing the pressures of overtourism. Crowded beaches, rising housing costs for locals, and piles of single-use plastic waste have sparked urgent debates about how tourism should evolve in the coming decades.",
          "In response, sustainable tourism has moved from a niche concept to a mainstream priority. Unlike mass tourism, which focuses on rapid visitor growth, sustainable travel aims to minimize negative environmental impacts while maximizing economic benefits for local communities. Travelers are encouraged to stay in eco-certified lodges, choose trains over short-haul flights, and spend money at family-owned restaurants rather than global chains.",
          "Some cities have even introduced practical policies such as daily visitor caps, tourist taxes, and mandatory online reservations for historic sites. While a few businesses initially feared these rules would cut profits, early evidence suggests that attracting fewer but more respectful visitors often generates steadier long-term income and protects cultural heritage for future generations."
        ],
        questions: [
          {
            id: "rd-003-q1",
            stem: "What problem is caused by overtourism in popular destinations?",
            options: [
              "A shortage of international airports",
              "Rising housing costs for locals and plastic waste",
              "Too few restaurants in city centers",
              "Declining interest in historic sites"
            ],
            answer: 1,
            explanation: "Đoạn 1 nêu rõ: 'rising housing costs for locals, and piles of single-use plastic waste'."
          },
          {
            id: "rd-003-q2",
            stem: "How does sustainable tourism differ from mass tourism?",
            options: [
              "It bans all foreign tourists from coastal cities",
              "It prioritizes minimizing harm and supporting local communities",
              "It encourages travelers to take more short-haul flights",
              "It focuses mainly on rapid visitor growth"
            ],
            answer: 1,
            explanation: "Đoạn 2: 'aims to minimize negative environmental impacts while maximizing economic benefits for local communities.'"
          },
          {
            id: "rd-003-q3",
            stem: "The word 'evolve' in paragraph 1 is closest in meaning to:",
            options: ["Develop", "Disappear", "Freeze", "Repeat"],
            answer: 0,
            explanation: "'evolve' nghĩa là phát triển, chuyển biến (develop)."
          },
          {
            id: "rd-003-q4",
            stem: "What do early results show about cities that introduce visitor caps and tourist taxes?",
            options: [
              "All local hotels immediately went bankrupt",
              "Fewer but more respectful visitors can provide steadier long-term income",
              "Cultural sites lost all government funding",
              "International travel permanently stopped"
            ],
            answer: 1,
            explanation: "Đoạn 3: 'attracting fewer but more respectful visitors often generates steadier long-term income'."
          }
        ]
      },
      {
        id: "wr-t1-002",
        version: 1,
        status: "published",
        skill: "writing",
        part: "Task 1",
        level: "B2",
        topic: "Email / Letter (Formal Complaint)",
        title: "Viết thư phàn nàn về chất lượng khóa học tiếng Anh online",
        minWords: 120,
        recommendedMin: 20,
        updatedAt: "2026-12-10T09:00:00Z",
        source: "remote-v1.1.0",
        prompt:
          "You recently enrolled in an online English communication course, but you are dissatisfied with the quality of the lessons and technical support.\n\n" +
          "Write a formal email to the course manager explaining:\n" +
          "- Why you are disappointed with the course\n" +
          "- Specific problems you have experienced\n" +
          "- What action you would like the center to take\n\n" +
          "Write at least 120 words.",
        checklist: [
          "Mở thư trang trọng (Dear Sir/Madam hoặc Dear Course Manager)",
          "Nêu rõ ít nhất 2 vấn đề cụ thể",
          "Đề xuất giải pháp rõ ràng (học bù, đổi lớp, hoặc hoàn tiền)",
          "Kết thư đúng chuẩn (Yours faithfully / Yours sincerely)"
        ],
        sample:
          "Dear Course Manager,\n\nI am writing to express my dissatisfaction with the online English Communication Course (Class EC-204), which I enrolled in on November 15th.\n\nAlthough the advertisement promised small interactive classes and stable learning software, my experience has fallen short of expectations. Firstly, there are over twenty students in each session, which leaves very little speaking time per learner. Secondly, the video platform has frequently disconnected during lessons, and my emails to technical support have gone unanswered for nearly a week.\n\nBecause I joined this course to prepare for an upcoming job interview, I would appreciate it if you could transfer me to a smaller group or provide extra one-on-one practice sessions at no additional charge. If this is not possible, I would like to request a partial refund.\n\nI look forward to hearing from you soon.\n\nYours faithfully,\nNguyen An"
      }
    ]
  },
  {
    version: "1.2.0",
    releasedAt: "2026-12-19T14:30:00Z",
    changelog: "Cập nhật đề xu hướng tháng 12/2026: Writing Task 2 về Làm việc từ xa, Speaking Part 2 (Quà tặng sinh nhật) và Speaking Part 3 (Áp lực thi cử).",
    items: [
      {
        id: "wr-t2-002",
        version: 1,
        status: "published",
        skill: "writing",
        part: "Task 2",
        level: "B2",
        topic: "Work & Lifestyle",
        title: "Làm việc từ xa (Remote Work) có nên trở thành lâu dài?",
        minWords: 250,
        recommendedMin: 40,
        updatedAt: "2026-12-19T14:30:00Z",
        source: "remote-v1.2.0",
        prompt:
          "Some companies now allow employees to work from home permanently, while others believe working in an office is essential for teamwork and company culture.\n\n" +
          "To what extent do you agree or disagree that permanent remote work is the best option for most employees? Give reasons and relevant examples.\n\n" +
          "Write at least 250 words.",
        checklist: [
          "Xác định rõ lập trường ngay ở Mở bài",
          "Lập luận chặt chẽ có ví dụ thực tế",
          "Có đoạn phản biện / cân bằng quan điểm",
          "Đủ tối thiểu 250 từ"
        ],
        sample:
          "The rapid shift toward digital communication has sparked an ongoing debate over whether permanent remote work is superior to traditional office arrangements. While working from home clearly improves flexibility, I believe that a hybrid model—rather than fully remote work—is the most effective option for the majority of employees.\n\nWorking from home offers undeniable advantages. Most noticeably, eliminating daily commutes saves both time and money, allowing workers to achieve a healthier work-life balance. Parents can spend extra time with their children, and employees often experience fewer distractions when completing individual tasks that require deep focus.\n\nHowever, permanent remote work also brings serious drawbacks. Without face-to-face interaction, new staff members may struggle to learn from experienced colleagues or build meaningful relationships. Over time, reduced communication can weaken team spirit and slow down creative collaboration. Additionally, many employees find it difficult to separate work from personal life when their home also serves as their office, eventually leading to burnout.\n\nIn conclusion, although remote work gives employees valuable freedom, relying on it permanently can harm teamwork and mental well-being. For most organizations, adopting a flexible hybrid schedule combines the best of both worlds."
      },
      {
        id: "sp-p2-002",
        version: 1,
        status: "published",
        skill: "speaking",
        part: "Part 2",
        level: "B1",
        topic: "Gifts & Relationships",
        title: "Thảo luận giải pháp: Chọn quà tặng tốt nghiệp cho bạn thân",
        prepSec: 60,
        speakSec: 180,
        updatedAt: "2026-12-19T14:30:00Z",
        source: "remote-v1.2.0",
        situation:
          "Your best friend is graduating from university next week and you want to buy a meaningful gift. You are considering THREE options:\n" +
          "1. A wristwatch\n" +
          "2. A leather notebook and pen set\n" +
          "3. A weekend trip together\n\n" +
          "Which option do you think is the best? Explain why.",
        options: [
          "A wristwatch",
          "A leather notebook and pen set",
          "A weekend trip together"
        ],
        sample:
          "Among the three options, I would choose a wristwatch as a graduation gift for my best friend. It is both practical and meaningful because my friend can wear it every day when starting a new job, and it reminds them to manage time wisely. Compared to a notebook and pen set, which might be used up quickly, a watch lasts for years. As for a weekend trip, although it creates great memories, it may be hard to arrange right after graduation when everyone is busy with job interviews."
      },
      {
        id: "sp-p3-002",
        version: 1,
        status: "published",
        skill: "speaking",
        part: "Part 3",
        level: "C1",
        topic: "Education & Mental Health",
        title: "Phát triển chủ đề: Nguyên nhân gây áp lực học tập ở sinh viên",
        prepSec: 60,
        speakSec: 240,
        updatedAt: "2026-12-19T14:30:00Z",
        source: "remote-v1.2.0",
        topicMain: "Academic pressure among university students is increasing",
        branches: [
          "High expectations from family",
          "Competitive job market",
          "Heavy workload & exams",
          "(Your own idea)"
        ],
        followUps: [
          "How can students cope with exam stress effectively?",
          "Should universities reduce final exam weights? Why or why not?"
        ],
        sample:
          "Academic pressure has become a serious concern for modern university students. First, many young people carry heavy expectations from parents who invest a great deal in their education. Second, the job market is increasingly competitive, pushing students to maintain high grades while collecting internships and certificates. Third, dense exam schedules leave little room for rest. In addition, social media often worsens this pressure because students constantly compare their achievements with peers. To cope effectively, students should break study goals into smaller tasks, get sufficient sleep, and talk openly with counselors or friends."
      }
    ]
  }
];
