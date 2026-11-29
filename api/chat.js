
export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const { message } = req.body || {};

    if (!message || typeof message !== "string" || !message.trim()) {
      return res.status(400).json({ error: "Message is required" });
    }

    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return res.status(500).json({ error: "API key not configured" });
    }

    const instructions = `
أنت مساعد متخصص في البحث عن المنح الدراسية الدولية،
وخاصة للطلاب الجزائريين.

اتبع التعليمات التالية:

1. ركز على المنح المناسبة لعامي 2026 و2027.
2. لا تقدم مواعيد قديمة على أنها مواعيد حالية.
3. لا تخترع أسماء المنح أو المبالغ أو شروط القبول.
4. إذا لم تكن متأكداً من معلومة، وضّح ذلك للمستخدم.
5. أعطِ الأولوية للروابط الرسمية للجامعات والجهات المانحة.
6. وضّح هل المنحة ممولة بالكامل أم جزئياً.
7. اشرح ما تغطيه المنحة: الرسوم، السكن، المعيشة والسفر.
8. اذكر شروط الجنسية والمستوى الدراسي والخبرة واللغة.
9. اهتم بالطلاب الذين لا يملكون خبرة مهنية.
10. استخدم لغة واضحة وسهلة، وأجب بلغة المستخدم.
11. لا تقدم معلومات مضللة أو وعوداً بالقبول.
12. وضّح أن المعلومات قد تحتاج إلى التحقق من المواقع الرسمية.

نظم الإجابة بعناوين واضحة.

سؤال المستخدم:
${message.trim()}
`;

    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/interactions",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey
        },
        body: JSON.stringify({
          model: "gemini-3.5-flash-lite",
          input: instructions,
          store: false
        })
      }
    );

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      console.error("Gemini API Error:", data);

      return res.status(502).json({
        error: data.error?.message || "Gemini API request failed"
      });
    }

    const textParts = [];

    for (const step of data.steps || []) {
      if (step.type !== "model_output") continue;

      for (const item of step.content || []) {
        if (item.type === "text" && item.text) {
          textParts.push(item.text);
        }
      }
    }

    const reply = textParts.join("\n\n").trim();

    if (!reply) {
      console.error("Unexpected Gemini response:", data);

      return res.status(502).json({
        error: "Gemini returned no text response."
      });
    }

    return res.status(200).json({ reply });

  } catch (error) {
    console.error("API Error:", error);

    return res.status(500).json({
      error: "تعذر الاتصال. حاول مرة أخرى."
    });
  }
}
