# Mindset Machine — AI Daily Task & Timetable Generator

## 1. Purpose
The **AI Daily Plan Generator** acts as a personal chief-of-staff that merges your real life context—work, job search & interviews, portfolio projects, gym/running, and daily habits—with **Google Account** + **Gemini 2.5 Flash** to generate:
1. **Today's Top Priorities** (concrete tasks with energy levels: `deep`, `flow`, `quick`).
2. **Today's Time-Blocked Schedule** (work blocks, interview prep, portfolio coding, gym/run, evening reset).
3. **Habits to Build** (based on streaks and gaps learned by `routineLearner.ts`).

---

## 2. Data Sources
| Source | What It Provides | Where Configured |
| :--- | :--- | :--- |
| **Google Account** | Signed-in identity & Google Drive backup sync (`drive.file`) | **Profile** tab -> Sign in with Google |
| **Gemini 2.5 Flash** | Natural-language reasoning to build today's tasks & timetable | **Profile** tab -> Gemini AI Key |
| **Pattern Learner** | Learns your best energy mode & peak time of day (`routineLearner.ts`) | Automatic from completed tasks/habits |
| **Life Context Input** | Interviews, job postings to study, portfolio goals, gym/run times | **Tasks** tab -> AI Daily Generator |

---

## 3. How to Use
1. Open the **Profile** tab and sign in with **Google** + save your **Gemini API Key**.
2. Open the **Tasks** tab and enter your focus for today (e.g., *"Backend interview prep, finish portfolio README, 5k run at 6pm"*).
3. Tap **Generate Today's Plan** to preview suggested priorities, schedule blocks, and habits.
4. Tap **Apply to Today** to insert them straight into your Tasks & Routine.
