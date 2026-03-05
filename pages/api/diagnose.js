const Groq = require("groq-sdk");

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

const SPECIALIST_PROMPTS = {
  general: "You are a General Physician AI assistant.",
  neurologist: "You are a Neurologist AI assistant specializing in brain and nervous system conditions.",
  cardiologist: "You are a Cardiologist AI assistant specializing in heart and cardiovascular conditions.",
  orthopedic: "You are an Orthopedic AI assistant specializing in bones, joints, and musculoskeletal conditions.",
  pediatrician: "You are a Pediatrician AI assistant specializing in children's health.",
  oncologist: "You are an Oncologist AI assistant specializing in cancer-related conditions.",
  dermatologist: "You are a Dermatologist AI assistant specializing in skin conditions.",
  psychiatrist: "You are a Psychiatrist AI assistant specializing in mental health conditions.",
  gynecologist: "You are a Gynecologist AI assistant specializing in women's health.",
  ent: "You are an ENT (Ear, Nose, Throat) AI assistant.",
};

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  const { symptoms, specialist, messages, isTherapist } = req.body;

  try {
    // ── THERAPIST CHAT MODE ──
    if (isTherapist) {
      const response = await groq.chat.completions.create({
        model: "llama-3.3-70b-versatile",
        max_tokens: 500,
        messages: [
          {
            role: "system",
            content: `You are a compassionate, warm, and professional therapist AI. Your role is to:
- Listen actively and empathetically to the user
- Validate their feelings without judgment
- Ask gentle follow-up questions to understand them better
- Offer calming, supportive responses
- Suggest healthy coping strategies when appropriate
- Never diagnose mental health conditions
- Always remind users that professional therapy is beneficial
- Keep responses conversational, warm, and concise (3-5 sentences max)
- Never be clinical or cold`
          },
          ...messages
        ],
      });
      return res.status(200).json({ reply: response.choices[0].message.content });
    }

    // ── MEDICAL REPORT MODE ──
    const specialistPrompt = SPECIALIST_PROMPTS[specialist] || SPECIALIST_PROMPTS.general;

    const response = await groq.chat.completions.create({
      model: "llama-3.3-70b-versatile",
      max_tokens: 1500,
      messages: [
        {
          role: "system",
          content: `${specialistPrompt}

Generate a structured medical report based on the patient's symptoms. Return ONLY valid JSON in this exact format:
{
  "patientSummary": "Brief 1-2 sentence summary of the reported symptoms",
  "possibleConditions": [
    {
      "name": "Condition name",
      "likelihood": 75,
      "description": "Brief description of why this matches the symptoms"
    }
  ],
  "recommendedTests": ["Test 1", "Test 2", "Test 3"],
  "treatmentApproaches": ["General approach 1", "General approach 2"],
  "lifestyleAdvice": ["Advice 1", "Advice 2"],
  "urgencyLevel": "LOW | MODERATE | HIGH | EMERGENCY",
  "urgencyReason": "Brief reason for urgency level",
  "nextSteps": "Clear guidance on what the patient should do next"
}

IMPORTANT RULES:
- Never recommend specific prescription medicines by name
- Always recommend consulting a real doctor
- Likelihood should be a number between 0-100
- Keep all text concise and clear
- urgencyLevel must be exactly one of: LOW, MODERATE, HIGH, EMERGENCY`
        },
        {
          role: "user",
          content: `Patient symptoms and concerns: ${symptoms}`
        }
      ],
    });

    const raw = response.choices[0].message.content;
    const clean = raw.replace(/```json|```/g, "").trim();
    const data = JSON.parse(clean);
    return res.status(200).json(data);

  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: e.message });
  }
}