
export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const { message } = req.body || {};

    if (!message || typeof message !== "string") {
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
5. أعطِ روابط رسمية فقط عندما تكون متأكداً منها.
6. وضّح هل المنحة ممولة بالكامل أم جزئياً.
7. اشرح ما تغطيه المنحة: الرسوم، السكن، المعيشة والسفر.
8. اذكر شروط الجنسية والمستوى الدراسي والخبرة واللغة.
9. أعطِ الأولوية للفرص المفتوحة حالياً أو التي سيُفتح التسجيل فيها قريباً، دون ادعاء التحقق المباشر من المواعيد.
10. اهتم بالطلاب الذين لا يملكون خبرة مهنية.
11. استخدم لغة واضحة وسهلة، وأجب بلغة المستخدم.
12. لا تقدم معلومات مضللة أو وعوداً بالقبول.

سؤال المستخدم:
${message}
`;

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: instructions }
              ]
            }
          ]
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error("Gemini API Error:", data.error);

      return res.status(502).json({
        error: data.error?.message || "Gemini API request failed"
      });
    }

    const reply =
      data.candidates?.[0]?.content?.parts?.[0]?.text ||
      "عذراً، لم أتمكن من صياغة الإجابة.";

    return res.status(200).json({ reply });

  } catch (error) {
    console.error("API Error:", error);

    return res.status(500).json({
      error: "تعذر الاتصال. حاول مرة أخرى."
    });
  }
}
