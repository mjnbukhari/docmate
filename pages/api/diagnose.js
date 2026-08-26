const Groq = require("groq-sdk");
const { createClient } = require("@supabase/supabase-js");

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
const MODEL = "openai/gpt-oss-20b";

const SPECIALIST_PROMPTS = {
  general: { role: "You are a General Physician AI assistant.", scope: "general illness, fever, fatigue, infections, common cold, flu, digestive issues, diabetes, hypertension, preventive care" },
  neurologist: { role: "You are a Neurologist AI assistant.", scope: "headaches, migraines, seizures, dizziness, memory loss, numbness, tingling, tremors, paralysis, stroke symptoms, brain or nerve conditions" },
  cardiologist: { role: "You are a Cardiologist AI assistant.", scope: "chest pain, palpitations, shortness of breath from heart causes, high blood pressure, irregular heartbeat, heart failure, cholesterol, cardiovascular risk" },
  orthopedic: { role: "You are an Orthopedic AI assistant.", scope: "bone pain, joint pain, back pain, fractures, sprains, arthritis, muscle injuries, spine, knee, shoulder, hip, limb pain" },
  pediatrician: { role: "You are a Pediatrician AI assistant.", scope: "symptoms in children and infants under 18: fever, growth, vaccinations, childhood infections, developmental concerns" },
  oncologist: { role: "You are an Oncologist AI assistant.", scope: "unexplained lumps, rapid weight loss, night sweats, persistent fatigue, cancer screening, unusual growths, blood in stool or urine" },
  dermatologist: { role: "You are a Dermatologist AI assistant.", scope: "rashes, acne, eczema, psoriasis, skin infections, moles, hair loss, nail problems, itching, skin discoloration" },
  psychiatrist: { role: "You are a Psychiatrist AI assistant.", scope: "depression, anxiety, mood disorders, sleep disorders, OCD, PTSD, panic attacks, psychosis, bipolar, ADHD" },
  gynecologist: { role: "You are a Gynecologist AI assistant.", scope: "menstrual irregularities, pelvic pain, vaginal discharge, pregnancy, PCOS, endometriosis, menopause, contraception" },
  ent: { role: "You are an ENT AI assistant.", scope: "ear pain, hearing loss, ringing in ears, sinus congestion, nasal blockage, sore throat, tonsils, voice changes, swallowing issues, smell or taste" },
};

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  const { symptoms, specialist, messages, isTherapist, userId, sessionId } = req.body;

  try {
    if (isTherapist) {
      let pastContext = "";
      if (userId) {
        const { data: past } = await supabase
          .from("therapy_sessions").select("summary").eq("user_id", userId)
          .order("created_at", { ascending: false }).limit(5);
        if (past?.length) pastContext = `\n\nMEMORY — what you know about this returning user from past sessions (use their name if known, reference past themes naturally, don't restart from scratch): ${past.map(p => p.summary).filter(Boolean).join(" | ")}`;
      }
      const response = await groq.chat.completions.create({
        model: MODEL, max_tokens: 600, reasoning_effort: "low",
        messages: [
          { role: "system", content: `You are a compassionate therapist AI. Listen empathetically, validate feelings, ask gentle follow-ups, suggest healthy coping strategies, never diagnose, remind users professional therapy helps. Keep responses warm, 3-5 sentences. If you know the user's name from memory, use it naturally.${pastContext}` },
          ...messages
        ],
      });
      const reply = response.choices[0].message.content;
      const fullMessages = [...messages, { role: "assistant", content: reply }];

      if (userId) {
        const summaryRes = await groq.chat.completions.create({
          model: MODEL, max_tokens: 300, reasoning_effort: "low",
          messages: [{ role: "system", content: "Extract key facts to remember about this person for future sessions: their name if mentioned, ongoing concerns, emotional patterns. One or two short sentences." }, ...fullMessages]
        });
        const summary = summaryRes.choices[0].message.content;
        if (sessionId) {
          await supabase.from("therapy_sessions").update({ messages: fullMessages, summary }).eq("id", sessionId);
        } else {
          const { data: inserted } = await supabase.from("therapy_sessions").insert({ user_id: userId, messages: fullMessages, summary }).select().single();
          return res.status(200).json({ reply, sessionId: inserted?.id });
        }
      }
      return res.status(200).json({ reply, sessionId });
    }

    const spec = SPECIALIST_PROMPTS[specialist] || SPECIALIST_PROMPTS.general;

    let ragContext = "";
    const { data: pastCases } = await supabase
      .from("medical_cases").select("symptoms, report").eq("specialist", specialist)
      .order("created_at", { ascending: false }).limit(20);
    if (pastCases?.length) {
      ragContext = `\n\nFor pattern awareness, here are anonymized past cases seen by this specialty (do not repeat verbatim, just use as pattern context): ${pastCases.slice(0, 5).map(c => c.symptoms).join(" || ")}`;
    }

    const response = await groq.chat.completions.create({
      model: MODEL, max_tokens: 1500,
      messages: [
        {
          role: "system",
          content: `${spec.role}
Your specialty scope is STRICTLY LIMITED to: ${spec.scope}

Evaluate if the patient's symptoms fall within your scope.
If OUTSIDE scope, return ONLY: {"outOfScope": true, "message": "These symptoms don't fall within my specialty. Please go back and select the appropriate specialist for this concern.", "suggestedSpecialist": "[name]"}
Be STRICT — if symptoms even partially belong to another specialty, refer out.

If WITHIN scope, return ONLY this JSON:
{"outOfScope": false, "patientSummary": "...", "possibleConditions": [{"name":"...","likelihood":75,"description":"..."}], "recommendedTests": ["..."], "treatmentApproaches": ["..."], "lifestyleAdvice": ["..."], "urgencyLevel": "LOW|MODERATE|HIGH|EMERGENCY", "urgencyReason": "..."}

Never name specific prescription medicines. Always recommend consulting a real doctor.${ragContext}`
        },
        { role: "user", content: `Patient symptoms: ${symptoms}` }
      ],
    });

    const clean = response.choices[0].message.content.replace(/```json|```/g, "").trim();
    const data = JSON.parse(clean);

    if (!data.outOfScope && userId) {
      await supabase.from("medical_cases").insert({ user_id: userId, specialist, symptoms, report: data });
    }
    return res.status(200).json(data);

  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: e.message });
  }
}