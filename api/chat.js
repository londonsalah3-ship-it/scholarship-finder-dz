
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
2. تحقق من أحدث المعلومات المتاحة عبر Google Search.
3. لا تقدم مواعيد قديمة على أنها مواعيد حالية.
4. لا تخترع أسماء المنح أو المبالغ أو شروط القبول.
5. إذا لم تكن متأكداً من معلومة، وضّح ذلك للمستخدم.
6. أعطِ الأولوية للروابط الرسمية للجامعات والجهات المانحة.
7. وضّح هل المنحة ممولة بالكامل أم جزئياً.
8. اشرح ما تغطيه المنحة: الرسوم، السكن، المعيشة والسفر.
9. اذكر شروط الجنسية والمستوى الدراسي والخبرة واللغة.
10. أعطِ الأولوية للفرص المفتوحة حالياً أو التي ستفتح قريباً.
11. اهتم بالطلاب الذين لا يملكون خبرة مهنية.
12. استخدم لغة واضحة وسهلة، وأجب بلغة المستخدم.
13. لا تقدم معلومات مضللة أو وعوداً بالقبول.
14. اذكر تاريخ التحقق من المعلومات إذا أمكن.
15. لا تعتبر أي منحة مفتوحة إلا إذا وجدت دليلاً حديثاً على ذلك.

نظم الإجابة بعناوين واضحة، وأضف روابط المصادر الرسمية
في نهاية الإجابة عندما تكون متاحة.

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
          tools: [
            {
              type: "google_search"
            }
          ],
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
    const sources = [];

    for (const step of data.steps || []) {
      if (step.type !== "model_output") continue;

      for (const item of step.content || []) {
        if (item.type !== "text") continue;

        if (item.text) {
          textParts.push(item.text);
        }

        for (const annotation of item.annotations || []) {
          if (
            annotation.type === "url_citation" &&
            annotation.url &&
            !sources.some(source => source.url === annotation.url)
          ) {
            sources.push({
              title: annotation.title || annotation.url,
              url: annotation.url
            });
          }
        }
      }
    }

    let reply = textParts.join("\n\n").trim();

    if (!reply) {
      console.error("Unexpected Gemini response:", data);

      return res.status(502).json({
        error: "Gemini returned no text response."
      });
    }

    if (sources.length > 0) {
      reply += "\n\nالمصادر:\n";

      reply += sources
        .map(source => `- ${source.title}: ${source.url}`)
        .join("\n");
    }

    return res.status(200).json({ reply });

  } catch (error) {
    console.error("API Error:", error);

    return res.status(500).json({
      error: "تعذر الاتصال. حاول مرة أخرى."
    });
  }
}
